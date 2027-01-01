import { BrowserWindow, dialog, ipcMain, session, shell } from 'electron';
import { readFileSync, writeFileSync } from 'node:fs';
import { generateGeminiClientReport } from '../shared/aiReport';
import type {
  AiTone,
  LockState,
  NavAction,
  Project,
  ProjectCredentials,
  ProjectInput,
  SettingsPatch,
  UptimeResult,
  ViewBounds,
} from '../shared/types';
import { CredentialStore } from './credentialStore';
import { inspectProjectDomain } from './domainInspector';
import { sendAlertNotification } from './notifier';
import { SettingsStore } from './settingsStore';
import { normalizeAdminUrl, ProjectStore } from './store';
import { UptimeMonitor } from './uptimeMonitor';
import { ViewManager } from './viewManager';

export interface LockController {
  getState: () => LockState;
  lock: () => LockState;
  unlock: (pin: string) => { ok: boolean; state: LockState };
  onSettingsChanged: () => void;
}

export function registerIpcHandlers(
  mainWindow: BrowserWindow,
  store: ProjectStore,
  viewManager: ViewManager,
  settingsStore: SettingsStore,
  lockController: LockController,
  uptimeMonitor: UptimeMonitor,
  credentialStore: CredentialStore,
): void {
  const handle: typeof ipcMain.handle = (channel, listener) => {
    ipcMain.removeHandler(channel);
    ipcMain.handle(channel, listener);
  };

  handle('projects:list', () => store.list());

  handle('projects:create', (_event, input: ProjectInput) => {
    const created = store.create(input);
    void uptimeMonitor.checkOne(created);
    // Auto-detect SSL & Domain expiration in background if not manually provided
    if (!created.renewals?.domainExpiry || !created.renewals?.sslExpiry) {
      void inspectProjectDomain(created.url).then((info) => {
        const latest = store.get(created.id);
        if (!latest) return;
        const nextDomain = latest.renewals?.domainExpiry || info.domainExpiry;
        const nextSsl = latest.renewals?.sslExpiry || info.sslExpiry;
        if (nextDomain !== latest.renewals?.domainExpiry || nextSsl !== latest.renewals?.sslExpiry) {
          store.update(latest.id, {
            name: latest.name,
            url: latest.url,
            renewals: {
              ...latest.renewals,
              domainExpiry: nextDomain,
              sslExpiry: nextSsl,
            },
          });
        }
      });
    }
    return created;
  });

  handle('projects:update', (_event, id: string, input: ProjectInput) => {
    const updated = store.update(id, input);
    viewManager.updateProjectMeta(updated);
    return updated;
  });

  handle('projects:remove', async (_event, id: string) => {
    viewManager.closeTab(id);
    store.remove(id);
    credentialStore.remove(id);
    try {
      const ses = session.fromPartition(`persist:project-${id}`);
      await ses.clearStorageData();
    } catch {
      // Ignore cleanup failures for unused partitions
    }
  });

  handle('projects:togglePin', (_event, id: string) => store.togglePin(id));

  handle('projects:renameCategory', (_event, oldName: string, newName: string) =>
    store.renameCategory(oldName, newName),
  );

  handle(
    'projects:reorder',
    (_event, orderedIds: string[], movedId?: string, newCategory?: string) =>
      store.reorder(orderedIds, movedId, newCategory),
  );

  handle('projects:exportToFile', async () => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Proje Listesini Dışa Aktar',
      defaultPath: 'masterproadmin-projeler.json',
      filters: [{ name: 'JSON Dosyası', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    writeFileSync(result.filePath, store.exportJson(), 'utf8');
    return { canceled: false, filePath: result.filePath };
  });

  handle('projects:importFromFile', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Proje Listesini İçe Aktar',
      properties: ['openFile'],
      filters: [{ name: 'JSON Dosyası', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePaths[0]) {
      return { canceled: true };
    }
    const raw = readFileSync(result.filePaths[0], 'utf8');
    const summary = store.importJson(raw);
    void uptimeMonitor.checkAll();
    return { canceled: false, summary };
  });

  handle('projects:inspectDomain', (_event, url: string) => inspectProjectDomain(url));

  handle('tabs:getState', () => viewManager.getSnapshot());

  handle('tabs:open', (_event, projectId: string) => {
    const project = store.get(projectId);
    if (!project) {
      throw new Error('Proje bulunamadı.');
    }
    return viewManager.openTab(project);
  });

  handle('tabs:activate', (_event, projectId: string) => viewManager.activateTab(projectId));

  handle('tabs:close', (_event, projectId: string) => viewManager.closeTab(projectId));

  handle('tabs:suspend', (_event, projectId: string) => viewManager.suspendTab(projectId));

  handle('tabs:setSplit', (_event, projectId: string | null) =>
    viewManager.setSplitTab(projectId),
  );

  handle('tabs:navigate', (_event, projectId: string, action: NavAction) => {
    viewManager.navigate(projectId, action);
  });

  handle('tabs:captureScreenshot', async (_event, projectId: string) => {
    const ok = await viewManager.captureTabScreenshot(projectId);
    return { ok };
  });

  handle('view:setBounds', (_event, bounds: ViewBounds) => {
    viewManager.setBounds(bounds);
  });

  handle('view:setOverlayHidden', (_event, hidden: boolean) => {
    viewManager.setOverlayHidden(Boolean(hidden));
  });

  handle('shell:openExternal', async (_event, url: string) => {
    const safeUrl = normalizeAdminUrl(url);
    await shell.openExternal(safeUrl);
  });

  // Settings & PIN
  handle('settings:get', () => settingsStore.getPublic());

  handle('settings:update', (_event, patch: SettingsPatch) => {
    const next = settingsStore.update(patch);
    lockController.onSettingsChanged();
    return next;
  });

  handle('settings:setPin', (_event, newPin: string, currentPin?: string) => {
    const next = settingsStore.setPin(newPin, currentPin);
    lockController.onSettingsChanged();
    return next;
  });

  handle('settings:removePin', (_event, currentPin: string) => {
    const next = settingsStore.removePin(currentPin);
    lockController.onSettingsChanged();
    return next;
  });

  // Lock
  handle('lock:getState', () => lockController.getState());
  handle('lock:lock', () => lockController.lock());
  handle('lock:unlock', (_event, pin: string) => lockController.unlock(pin));

  // Uptime
  handle('uptime:getAll', () => uptimeMonitor.getAll());
  handle('uptime:checkAll', () => uptimeMonitor.checkAll());

  // Credentials (encrypted via safeStorage)
  handle('credentials:get', (_event, projectId: string) => credentialStore.get(projectId));
  handle('credentials:save', (_event, projectId: string, creds: ProjectCredentials) =>
    credentialStore.save(projectId, creds),
  );
  handle('credentials:remove', (_event, projectId: string) => {
    credentialStore.remove(projectId);
  });
  handle('credentials:listSummaries', () => credentialStore.listSummaries());
  handle('credentials:fillNow', async (_event, projectId: string, submit?: boolean) => {
    const creds = credentialStore.get(projectId);
    if (!creds) return false;
    return viewManager.fillCredentials(projectId, creds, submit);
  });

  // Notifications (Telegram / Webhook)
  handle('notifications:sendTest', async () => {
    const notif = settingsStore.getPublic().notifications;
    return sendAlertNotification(
      notif,
      '✅ MasterProAdmin Test Bildirimi',
      'Telegram / Webhook bağlantı testiniz başarıyla çalıştı. Çökme ve yenileme uyarıları artık bu kanala iletilecek.',
    );
  });

  // AI Report Generator (BYOK Gemini API)
  handle(
    'ai:generateReport',
    async (
      _event,
      payload: { project: Project; uptime?: UptimeResult; tone?: AiTone },
    ) => {
      const ai = settingsStore.getPublic().ai;
      return generateGeminiClientReport(
        ai?.geminiApiKey,
        payload.project,
        payload.uptime,
        payload.tone ?? ai?.aiTone ?? 'formal',
      );
    },
  );
}
