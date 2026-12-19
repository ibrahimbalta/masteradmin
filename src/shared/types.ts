export interface Project {
  id: string;
  name: string;
  url: string;
  category: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface ProjectInput {
  name: string;
  url: string;
  category?: string;
  color?: string;
  icon?: string;
}

export interface TabState {
  projectId: string;
  url: string;
  title: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  loadError: string | null;
}

export interface TabsSnapshot {
  tabs: TabState[];
  activeProjectId: string | null;
}

export interface ViewBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NavAction = 'back' | 'forward' | 'reload' | 'stop' | 'home';

export interface MasterAdminApi {
  projects: {
    list: () => Promise<Project[]>;
    create: (input: ProjectInput) => Promise<Project>;
    update: (id: string, input: ProjectInput) => Promise<Project>;
    remove: (id: string) => Promise<void>;
  };
  tabs: {
    getState: () => Promise<TabsSnapshot>;
    open: (projectId: string) => Promise<TabsSnapshot>;
    activate: (projectId: string) => Promise<TabsSnapshot>;
    close: (projectId: string) => Promise<TabsSnapshot>;
    navigate: (projectId: string, action: NavAction) => Promise<void>;
    onUpdated: (listener: (snapshot: TabsSnapshot) => void) => () => void;
  };
  view: {
    setBounds: (bounds: ViewBounds) => Promise<void>;
    setOverlayHidden: (hidden: boolean) => Promise<void>;
  };
  shell: {
    openExternal: (url: string) => Promise<void>;
  };
}

declare global {
  interface Window {
    masterAdmin: MasterAdminApi;
  }
}
