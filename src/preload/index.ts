import { contextBridge, ipcRenderer } from 'electron';
import type { MasterAdminApi, NavAction, ProjectInput, TabsSnapshot, ViewBounds } from '../shared/types';

const api: MasterAdminApi = {
  projects: {
    list: () => ipcRenderer.invoke('projects:list'),
    create: (input: ProjectInput) => ipcRenderer.invoke('projects:create', input),
    update: (id: string, input: ProjectInput) => ipcRenderer.invoke('projects:update', id, input),
    remove: (id: string) => ipcRenderer.invoke('projects:remove', id),
  },
  tabs: {
    getState: () => ipcRenderer.invoke('tabs:getState'),
    open: (projectId: string) => ipcRenderer.invoke('tabs:open', projectId),
    activate: (projectId: string) => ipcRenderer.invoke('tabs:activate', projectId),
    close: (projectId: string) => ipcRenderer.invoke('tabs:close', projectId),
    navigate: (projectId: string, action: NavAction) =>
      ipcRenderer.invoke('tabs:navigate', projectId, action),
    onUpdated: (listener: (snapshot: TabsSnapshot) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, snapshot: TabsSnapshot) => {
        listener(snapshot);
      };
      ipcRenderer.on('tabs:updated', handler);
      return () => {
        ipcRenderer.removeListener('tabs:updated', handler);
      };
    },
  },
  view: {
    setBounds: (bounds: ViewBounds) => ipcRenderer.invoke('view:setBounds', bounds),
    setOverlayHidden: (hidden: boolean) => ipcRenderer.invoke('view:setOverlayHidden', hidden),
  },
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  },
};

contextBridge.exposeInMainWorld('masterAdmin', api);
