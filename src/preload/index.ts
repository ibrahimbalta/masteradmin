import { contextBridge, ipcRenderer } from 'electron';
import type {
  LockState,
  MasterAdminApi,
  NavAction,
  ProjectCredentials,
  ProjectInput,
  SettingsPatch,
  ShortcutAction,
  TabsSnapshot,
  UpdateStatus,
  UptimeResult,
  ViewBounds,
} from '../shared/types';

const api: MasterAdminApi = {
  projects: {
    list: () => ipcRenderer.invoke('projects:list'),
    create: (input: ProjectInput) => ipcRenderer.invoke('projects:create', input),
    update: (id: string, input: ProjectInput) => ipcRenderer.invoke('projects:update', id, input),
    remove: (id: string) => ipcRenderer.invoke('projects:remove', id),
    togglePin: (id: string) => ipcRenderer.invoke('projects:togglePin', id),
    renameCategory: (oldName: string, newName: string) =>
      ipcRenderer.invoke('projects:renameCategory', oldName, newName),
    reorder: (orderedIds: string[], movedId?: string, newCategory?: string) =>
      ipcRenderer.invoke('projects:reorder', orderedIds, movedId, newCategory),
    exportToFile: () => ipcRenderer.invoke('projects:exportToFile'),
    importFromFile: () => ipcRenderer.invoke('projects:importFromFile'),
  },
  tabs: {
    getState: () => ipcRenderer.invoke('tabs:getState'),
    open: (projectId: string) => ipcRenderer.invoke('tabs:open', projectId),
    activate: (projectId: string) => ipcRenderer.invoke('tabs:activate', projectId),
    close: (projectId: string) => ipcRenderer.invoke('tabs:close', projectId),
    suspend: (projectId: string) => ipcRenderer.invoke('tabs:suspend', projectId),
    setSplit: (projectId: string | null) => ipcRenderer.invoke('tabs:setSplit', projectId),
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
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (patch: SettingsPatch) => ipcRenderer.invoke('settings:update', patch),
    setPin: (newPin: string, currentPin?: string) =>
      ipcRenderer.invoke('settings:setPin', newPin, currentPin),
    removePin: (currentPin: string) => ipcRenderer.invoke('settings:removePin', currentPin),
  },
  lock: {
    getState: () => ipcRenderer.invoke('lock:getState'),
    lock: () => ipcRenderer.invoke('lock:lock'),
    unlock: (pin: string) => ipcRenderer.invoke('lock:unlock', pin),
    onChanged: (listener: (state: LockState) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, state: LockState) => {
        listener(state);
      };
      ipcRenderer.on('lock:changed', handler);
      return () => {
        ipcRenderer.removeListener('lock:changed', handler);
      };
    },
  },
  updater: {
    getStatus: () => ipcRenderer.invoke('updater:getStatus'),
    check: () => ipcRenderer.invoke('updater:check'),
    download: () => ipcRenderer.invoke('updater:download'),
    install: () => ipcRenderer.invoke('updater:install'),
    onStatus: (listener: (status: UpdateStatus) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, status: UpdateStatus) => {
        listener(status);
      };
      ipcRenderer.on('updater:status', handler);
      return () => {
        ipcRenderer.removeListener('updater:status', handler);
      };
    },
  },
  uptime: {
    getAll: () => ipcRenderer.invoke('uptime:getAll'),
    checkAll: () => ipcRenderer.invoke('uptime:checkAll'),
    onUpdated: (listener: (results: Record<string, UptimeResult>) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, results: Record<string, UptimeResult>) => {
        listener(results);
      };
      ipcRenderer.on('uptime:updated', handler);
      return () => {
        ipcRenderer.removeListener('uptime:updated', handler);
      };
    },
  },
  shortcuts: {
    onAction: (listener: (action: ShortcutAction) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, action: ShortcutAction) => {
        listener(action);
      };
      ipcRenderer.on('shortcuts:action', handler);
      return () => {
        ipcRenderer.removeListener('shortcuts:action', handler);
      };
    },
  },
  credentials: {
    get: (projectId: string) => ipcRenderer.invoke('credentials:get', projectId),
    save: (projectId: string, creds: ProjectCredentials) =>
      ipcRenderer.invoke('credentials:save', projectId, creds),
    remove: (projectId: string) => ipcRenderer.invoke('credentials:remove', projectId),
    listSummaries: () => ipcRenderer.invoke('credentials:listSummaries'),
    fillNow: (projectId: string, submit?: boolean) =>
      ipcRenderer.invoke('credentials:fillNow', projectId, submit),
  },
};

contextBridge.exposeInMainWorld('masterAdmin', api);
