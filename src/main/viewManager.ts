import type { NavAction, Project, TabsSnapshot, TabState, ViewBounds } from '../shared/types';

export interface ManagedView {
  loadURL(url: string): void;
  setBounds(bounds: ViewBounds): void;
  setVisible(visible: boolean): void;
  goBack(): void;
  goForward(): void;
  reload(): void;
  stop(): void;
  canGoBack(): boolean;
  canGoForward(): boolean;
  getURL(): string;
  getTitle(): string;
  on(
    event:
      | 'did-start-loading'
      | 'did-stop-loading'
      | 'did-navigate'
      | 'did-navigate-in-page'
      | 'page-title-updated'
      | 'did-fail-load',
    listener: (...args: unknown[]) => void,
  ): void;
  destroy(): void;
}

export interface ViewHost {
  createView(partition: string): ManagedView;
  attachView(view: ManagedView): void;
  detachView(view: ManagedView): void;
}

interface TabEntry {
  project: Project;
  view: ManagedView;
  state: TabState;
}

function clampBounds(bounds: ViewBounds): ViewBounds {
  return {
    x: Math.max(0, Math.round(bounds.x)),
    y: Math.max(0, Math.round(bounds.y)),
    width: Math.max(0, Math.round(bounds.width)),
    height: Math.max(0, Math.round(bounds.height)),
  };
}

export class ViewManager {
  private readonly entries = new Map<string, TabEntry>();
  private readonly order: string[] = [];
  private activeProjectId: string | null = null;
  private bounds: ViewBounds = { x: 240, y: 84, width: 800, height: 600 };
  private overlayHidden = false;
  private locked = false;

  constructor(
    private readonly host: ViewHost,
    private readonly onChange: (snapshot: TabsSnapshot) => void,
  ) {}

  getSnapshot(): TabsSnapshot {
    return {
      activeProjectId: this.activeProjectId,
      tabs: this.order
        .map((id) => this.entries.get(id)?.state)
        .filter((s): s is TabState => Boolean(s))
        .map((s) => ({ ...s })),
    };
  }

  openTab(project: Project): TabsSnapshot {
    const existing = this.entries.get(project.id);
    if (existing) {
      existing.project = project;
      return this.activateTab(project.id);
    }

    const partition = `persist:project-${project.id}`;
    const view = this.host.createView(partition);
    this.host.attachView(view);

    const entry: TabEntry = {
      project,
      view,
      state: {
        projectId: project.id,
        url: project.url,
        title: project.name,
        isLoading: true,
        canGoBack: false,
        canGoForward: false,
        loadError: null,
      },
    };

    this.bindViewEvents(entry);
    this.entries.set(project.id, entry);
    this.order.push(project.id);
    this.activeProjectId = project.id;

    this.syncVisibilityAndBounds();
    view.loadURL(project.url);
    this.emit();
    return this.getSnapshot();
  }

  activateTab(projectId: string): TabsSnapshot {
    if (!this.entries.has(projectId)) {
      return this.getSnapshot();
    }
    this.activeProjectId = projectId;
    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  closeTab(projectId: string): TabsSnapshot {
    const entry = this.entries.get(projectId);
    if (!entry) {
      return this.getSnapshot();
    }

    const idx = this.order.indexOf(projectId);
    this.order.splice(idx, 1);
    this.entries.delete(projectId);
    this.host.detachView(entry.view);
    entry.view.destroy();

    if (this.activeProjectId === projectId) {
      const nextId = this.order[idx] ?? this.order[idx - 1] ?? null;
      this.activeProjectId = nextId;
    }

    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  updateProjectMeta(project: Project): void {
    const entry = this.entries.get(project.id);
    if (entry) {
      entry.project = project;
      this.emit();
    }
  }

  navigate(projectId: string, action: NavAction): void {
    const entry = this.entries.get(projectId);
    if (!entry) return;

    switch (action) {
      case 'back':
        if (entry.view.canGoBack()) entry.view.goBack();
        break;
      case 'forward':
        if (entry.view.canGoForward()) entry.view.goForward();
        break;
      case 'reload':
        entry.state.loadError = null;
        entry.view.reload();
        this.emit();
        break;
      case 'stop':
        entry.view.stop();
        break;
      case 'home':
        entry.state.loadError = null;
        entry.view.loadURL(entry.project.url);
        this.emit();
        break;
    }
  }

  setBounds(bounds: ViewBounds): void {
    this.bounds = clampBounds(bounds);
    this.syncVisibilityAndBounds();
  }

  setOverlayHidden(hidden: boolean): void {
    this.overlayHidden = hidden;
    this.syncVisibilityAndBounds();
  }

  setLocked(locked: boolean): void {
    this.locked = locked;
    this.syncVisibilityAndBounds();
  }

  destroyAll(): void {
    for (const id of [...this.order]) {
      this.closeTab(id);
    }
  }

  private bindViewEvents(entry: TabEntry): void {
    const syncNav = () => {
      entry.state.url = entry.view.getURL() || entry.state.url;
      entry.state.canGoBack = entry.view.canGoBack();
      entry.state.canGoForward = entry.view.canGoForward();
      const title = entry.view.getTitle();
      if (title) entry.state.title = title;
      this.emit();
    };

    entry.view.on('did-start-loading', () => {
      entry.state.isLoading = true;
      entry.state.loadError = null;
      this.emit();
    });

    entry.view.on('did-stop-loading', () => {
      entry.state.isLoading = false;
      syncNav();
    });

    entry.view.on('did-navigate', syncNav);
    entry.view.on('did-navigate-in-page', syncNav);
    entry.view.on('page-title-updated', syncNav);

    entry.view.on('did-fail-load', (_event, errorCode, errorDescription, _validatedURL, isMainFrame) => {
      if (errorCode === -3 || isMainFrame === false) {
        return;
      }
      entry.state.isLoading = false;
      entry.state.loadError =
        typeof errorDescription === 'string' && errorDescription ? errorDescription : 'Sayfa yüklenemedi.';
      this.emit();
    });
  }

  private syncVisibilityAndBounds(): void {
    for (const [id, entry] of this.entries) {
      const shouldShow =
        !this.locked &&
        !this.overlayHidden &&
        id === this.activeProjectId &&
        this.bounds.width > 0 &&
        this.bounds.height > 0;
      if (shouldShow) {
        entry.view.setBounds(this.bounds);
      }
      entry.view.setVisible(shouldShow);
    }
  }

  private emit(): void {
    this.onChange(this.getSnapshot());
  }
}
