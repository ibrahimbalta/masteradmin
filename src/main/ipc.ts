import { ipcMain, session, shell } from 'electron';
import type { LockState, NavAction, ProjectInput, SettingsPatch, ViewBounds } from '../shared/types';
import { SettingsStore } from './settingsStore';
import { normalizeAdminUrl, ProjectStore } from './store';
import { UpdaterController } from './updater';
import { ViewManager } from './viewManager';

export interface LockController {
  getState: () => LockState;
  lock: () => LockState;
  unlock: (pin: string) => { ok: boolean; state: LockState };
  onSettingsChanged: () => void;
}

export function registerIpcHandlers(
  store: ProjectStore,
  viewManager: ViewManager,
  settingsStore: SettingsStore,
  lockController: LockController,
  updater: UpdaterController,
): void {
  ipcMain.handle('projects:list', () => store.list());

  ipcMain.handle('projects:create', (_event, input: ProjectInput) => store.create(input));

  ipcMain.handle('projects:update', (_event, id: string, input: ProjectInput) => {
    const updated = store.update(id, input);
    viewManager.updateProjectMeta(updated);
    return updated;
  });

  ipcMain.handle('projects:remove', async (_event, id: string) => {
    viewManager.closeTab(id);
    store.remove(id);
    try {
      const ses = session.fromPartition(`persist:project-${id}`);
      await ses.clearStorageData();
    } catch {
      // Ignore cleanup failures for unused partitions
    }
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
}
