import { ipcMain, session, shell } from 'electron';
import type { NavAction, ProjectInput, ViewBounds } from '../shared/types';
import { normalizeAdminUrl, ProjectStore } from './store';
import { ViewManager } from './viewManager';

export function registerIpcHandlers(store: ProjectStore, viewManager: ViewManager): void {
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
}
