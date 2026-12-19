import { BrowserWindow, dialog, ipcMain, session, shell } from 'electron';
import { readFileSync, writeFileSync } from 'node:fs';
import type {
  LockState,
  NavAction,
  ProjectCredentials,
  ProjectInput,
  SettingsPatch,
  ViewBounds,
} from '../shared/types';
import { CredentialStore } from './credentialStore';
import { SettingsStore } from './settingsStore';
import { normalizeAdminUrl, ProjectStore } from './store';
import { UpdaterController } from './updater';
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
  updater: UpdaterController,
  uptimeMonitor: UptimeMonitor,
  credentialStore: CredentialStore,
): void {
  ipcMain.handle('projects:list', () => store.list());

  ipcMain.handle('projects:create', (_event, input: ProjectInput) => {
    const created = store.create(input);
    void uptimeMonitor.checkOne(created);
    return created;
  });

  ipcMain.handle('projects:update', (_event, id: string, input: ProjectInput) => {
    const updated = store.update(id, input);
    viewManager.updateProjectMeta(updated);
    return updated;
  });

  ipcMain.handle('projects:remove', async (_event, id: string) => {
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

  ipcMain.handle('projects:togglePin', (_event, id: string) => store.togglePin(id));

  ipcMain.handle('projects:renameCategory', (_event, oldName: string, newName: string) =>
    store.renameCategory(oldName, newName),
  );

  ipcMain.handle(
    'projects:reorder',
    (_event, orderedIds: string[], movedId?: string, newCategory?: string) =>
      store.reorder(orderedIds, movedId, newCategory),
  );

  ipcMain.handle('projects:exportToFile', async () => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Proje Listesini Dışa Aktar',
      defaultPath: 'masteradmin-projeler.json',
      filters: [{ name: 'JSON Dosyası', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    writeFileSync(result.filePath, store.exportJson(), 'utf8');
    return { canceled: false, filePath: result.filePath };
  });

  ipcMain.handle('projects:importFromFile', async () => {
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

  ipcMain.handle('tabs:getState', () => viewManager.getSnapshot());

  ipcMain.handle('tabs:open', (_event, projectId: string) => {
    const project = store.get(projectId);
    if (!project) {
      throw new Error('Proje bulunamadı.');
    }
    return viewManager.openTab(project);
  });

  ipcMain.handle('tabs:activate', (_event, projectId: string) => viewManager.activateTab(projectId));

  ipcMain.handle('tabs:close', (_event, projectId: string) => viewManager.closeTab(projectId));

  ipcMain.handle('tabs:suspend', (_event, projectId: string) => viewManager.suspendTab(projectId));

  ipcMain.handle('tabs:setSplit', (_event, projectId: string | null) =>
    viewManager.setSplitTab(projectId),
  );

  ipcMain.handle('tabs:navigate', (_event, projectId: string, action: NavAction) => {
    viewManager.navigate(projectId, action);
  });

  ipcMain.handle('view:setBounds', (_event, bounds: ViewBounds) => {
    viewManager.setBounds(bounds);
  });

  ipcMain.handle('view:setOverlayHidden', (_event, hidden: boolean) => {
    viewManager.setOverlayHidden(Boolean(hidden));
  });

  ipcMain.handle('shell:openExternal', async (_event, url: string) => {
    const safeUrl = normalizeAdminUrl(url);
    await shell.openExternal(safeUrl);
  });

  // Settings & PIN
  ipcMain.handle('settings:get', () => settingsStore.getPublic());

  ipcMain.handle('settings:update', (_event, patch: SettingsPatch) => {
    const next = settingsStore.update(patch);
    lockController.onSettingsChanged();
    return next;
  });

  ipcMain.handle('settings:setPin', (_event, newPin: string, currentPin?: string) => {
    const next = settingsStore.setPin(newPin, currentPin);
    lockController.onSettingsChanged();
    return next;
  });

  ipcMain.handle('settings:removePin', (_event, currentPin: string) => {
    const next = settingsStore.removePin(currentPin);
    lockController.onSettingsChanged();
    return next;
  });

  // Lock
  ipcMain.handle('lock:getState', () => lockController.getState());
  ipcMain.handle('lock:lock', () => lockController.lock());
  ipcMain.handle('lock:unlock', (_event, pin: string) => lockController.unlock(pin));

  // Auto-updater
  ipcMain.handle('updater:getStatus', () => updater.getStatus());
  ipcMain.handle('updater:check', () => updater.check(false));
  ipcMain.handle('updater:download', () => updater.download());
  ipcMain.handle('updater:install', () => updater.install());

  // Uptime
  ipcMain.handle('uptime:getAll', () => uptimeMonitor.getAll());
  ipcMain.handle('uptime:checkAll', () => uptimeMonitor.checkAll());

  // Credentials (encrypted via safeStorage)
  ipcMain.handle('credentials:get', (_event, projectId: string) => credentialStore.get(projectId));
  ipcMain.handle('credentials:save', (_event, projectId: string, creds: ProjectCredentials) =>
    credentialStore.save(projectId, creds),
  );
  ipcMain.handle('credentials:remove', (_event, projectId: string) => {
    credentialStore.remove(projectId);
  });
  ipcMain.handle('credentials:listSummaries', () => credentialStore.listSummaries());
  ipcMain.handle('credentials:fillNow', async (_event, projectId: string, submit?: boolean) => {
    const creds = credentialStore.get(projectId);
    if (!creds) return false;
    return viewManager.fillCredentials(projectId, creds, submit);
  });
}
