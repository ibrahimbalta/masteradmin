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
      | 'page-favicon-updated'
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
  view: ManagedView | null;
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
  private splitProjectId: string | null = null;
  private bounds: ViewBounds = { x: 240, y: 84, width: 800, height: 600 };
  private overlayHidden = false;
  private locked = false;

  constructor(
    private readonly host: ViewHost,
    private readonly onChange: (snapshot: TabsSnapshot) => void,
    private readonly onFavicon?: (projectId: string, faviconUrl: string) => void,
  ) {}

  getSnapshot(): TabsSnapshot {
    return {
      activeProjectId: this.activeProjectId,
      splitProjectId: this.splitProjectId,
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

    const entry: TabEntry = {
      project,
      view: null,
      state: {
        projectId: project.id,
        url: project.url,
        title: project.name,
        isLoading: true,
        canGoBack: false,
        canGoForward: false,
        loadError: null,
        suspended: false,
        faviconUrl: project.faviconUrl ?? null,
      },
    };

    this.entries.set(project.id, entry);
    this.order.push(project.id);
    this.activeProjectId = project.id;

    this.mountView(entry, project.url);
    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  activateTab(projectId: string): TabsSnapshot {
    const entry = this.entries.get(projectId);
    if (!entry) {
      return this.getSnapshot();
    }
    if (this.splitProjectId === projectId) {
      this.splitProjectId = null;
    }
    this.activeProjectId = projectId;
    if (entry.state.suspended || !entry.view) {
      this.mountView(entry, entry.state.url || entry.project.url);
    }
    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  suspendTab(projectId: string): TabsSnapshot {
    const entry = this.entries.get(projectId);
    if (!entry || entry.state.suspended) {
      return this.getSnapshot();
    }

    if (entry.view) {
      this.host.detachView(entry.view);
      entry.view.destroy();
      entry.view = null;
    }

    entry.state.suspended = true;
    entry.state.isLoading = false;
    entry.state.loadError = null;

    if (this.splitProjectId === projectId) {
      this.splitProjectId = null;
    }

    if (this.activeProjectId === projectId) {
      const other = this.order.find((id) => id !== projectId && !this.entries.get(id)?.state.suspended);
      if (other) {
        this.activeProjectId = other;
      }
    }

    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  setSplitTab(projectId: string | null): TabsSnapshot {
    if (!projectId) {
      this.splitProjectId = null;
      this.syncVisibilityAndBounds();
      this.emit();
      return this.getSnapshot();
    }

    const entry = this.entries.get(projectId);
    if (!entry || projectId === this.activeProjectId) {
      return this.getSnapshot();
    }

    if (entry.state.suspended || !entry.view) {
      this.mountView(entry, entry.state.url || entry.project.url);
    }

    this.splitProjectId = projectId;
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
    if (entry.view) {
      this.host.detachView(entry.view);
      entry.view.destroy();
      entry.view = null;
    }

    if (this.splitProjectId === projectId) {
      this.splitProjectId = null;
    }

    if (this.activeProjectId === projectId) {
      const nextId = this.order[idx] ?? this.order[idx - 1] ?? null;
      this.activeProjectId = nextId;
      if (this.splitProjectId === nextId) {
        this.splitProjectId = null;
      }
      if (nextId) {
        const nextEntry = this.entries.get(nextId);
        if (nextEntry && (nextEntry.state.suspended || !nextEntry.view)) {
          this.mountView(nextEntry, nextEntry.state.url || nextEntry.project.url);
        }
      }
    }

    this.syncVisibilityAndBounds();
    this.emit();
    return this.getSnapshot();
  }

  updateProjectMeta(project: Project): void {
    const entry = this.entries.get(project.id);
    if (entry) {
      entry.project = project;
      if (project.faviconUrl) {
        entry.state.faviconUrl = project.faviconUrl;
      }
      this.emit();
    }
  }

  navigate(projectId: string, action: NavAction): void {
    const entry = this.entries.get(projectId);
    if (!entry) return;

    if (entry.state.suspended || !entry.view) {
      this.mountView(entry, action === 'home' ? entry.project.url : entry.state.url || entry.project.url);
      this.syncVisibilityAndBounds();
      this.emit();
      return;
    }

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

  private mountView(entry: TabEntry, urlToLoad: string): void {
    const partition = `persist:project-${entry.project.id}`;
    const view = this.host.createView(partition);
    this.host.attachView(view);
    entry.view = view;
    entry.state.suspended = false;
    entry.state.isLoading = true;
    entry.state.loadError = null;
    this.bindViewEvents(entry, view);
    view.loadURL(urlToLoad);
  }

  private bindViewEvents(entry: TabEntry, view: ManagedView): void {
    const syncNav = () => {
      if (entry.view !== view) return;
      entry.state.url = view.getURL() || entry.state.url;
      entry.state.canGoBack = view.canGoBack();
      entry.state.canGoForward = view.canGoForward();
      const title = view.getTitle();
      if (title) entry.state.title = title;
      this.emit();
    };

    view.on('did-start-loading', () => {
      if (entry.view !== view) return;
      entry.state.isLoading = true;
      entry.state.loadError = null;
      this.emit();
    });

    view.on('did-stop-loading', () => {
      if (entry.view !== view) return;
      entry.state.isLoading = false;
      syncNav();
    });

    view.on('did-navigate', syncNav);
    view.on('did-navigate-in-page', syncNav);
    view.on('page-title-updated', syncNav);

    view.on('page-favicon-updated', (_event, favicons) => {
      if (entry.view !== view) return;
      if (Array.isArray(favicons) && typeof favicons[0] === 'string' && favicons[0]) {
        entry.state.faviconUrl = favicons[0];
        this.onFavicon?.(entry.project.id, favicons[0]);
        this.emit();
      }
    });

    view.on('did-fail-load', (_event, errorCode, errorDescription, _validatedURL, isMainFrame) => {
      if (entry.view !== view) return;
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
    const canShow = !this.locked && !this.overlayHidden && this.bounds.width > 0 && this.bounds.height > 0;
    const splitEntry =
      this.splitProjectId && this.splitProjectId !== this.activeProjectId
        ? this.entries.get(this.splitProjectId)
        : undefined;
    const isSplit = Boolean(canShow && splitEntry && splitEntry.view && !splitEntry.state.suspended);

    const gap = 4;
    const leftWidth = isSplit ? Math.floor((this.bounds.width - gap) / 2) : this.bounds.width;
    const rightX = this.bounds.x + leftWidth + gap;
    const rightWidth = this.bounds.width - leftWidth - gap;

    for (const [id, entry] of this.entries) {
      if (!entry.view) continue;

      if (canShow && id === this.activeProjectId && !entry.state.suspended) {
        entry.view.setBounds({
          x: this.bounds.x,
          y: this.bounds.y,
          width: leftWidth,
          height: this.bounds.height,
        });
        entry.view.setVisible(true);
      } else if (isSplit && id === this.splitProjectId) {
        entry.view.setBounds({
          x: rightX,
          y: this.bounds.y,
          width: rightWidth,
          height: this.bounds.height,
        });
        entry.view.setVisible(true);
      } else {
        entry.view.setVisible(false);
      }
    }
  }

  private emit(): void {
    this.onChange(this.getSnapshot());
  }
}
