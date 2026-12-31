import type { NavAction, Project, ProjectCredentials, TabsSnapshot, TabState, ViewBounds } from '../shared/types';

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
  executeJavaScript?(code: string): Promise<unknown>;
  captureToClipboard?(): Promise<boolean>;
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
  createView(partition: string, proxyUrl?: string): ManagedView;
  applyProxy?(partition: string, proxyUrl?: string): void;
  attachView(view: ManagedView): void;
  detachView(view: ManagedView): void;
}

interface TabEntry {
  project: Project;
  view: ManagedView | null;
  state: TabState;
  lastAutoLoginUrl?: string;
  lastAutoLoginAt?: number;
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
    private readonly getCredentials?: (projectId: string) => ProjectCredentials | null,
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
      const proxyChanged = (entry.project.proxyUrl || '') !== (project.proxyUrl || '');
      entry.project = project;
      if (proxyChanged) {
        this.host.applyProxy?.(`persist:project-${project.id}`, project.proxyUrl);
      }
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

  async captureTabScreenshot(projectId: string): Promise<boolean> {
    const entry = this.entries.get(projectId);
    if (!entry || !entry.view || !entry.view.captureToClipboard) return false;
    return entry.view.captureToClipboard();
  }

  async fillCredentials(projectId: string, creds: ProjectCredentials, forceSubmit?: boolean): Promise<boolean> {
    const entry = this.entries.get(projectId);
    if (!entry || !entry.view || !entry.view.executeJavaScript) return false;

    const shouldSubmit = typeof forceSubmit === 'boolean' ? forceSubmit : creds.autoLogin;
    const payload = JSON.stringify({
      username: creds.username,
      password: creds.password,
      submit: shouldSubmit,
    });

    const script = `(() => {
      const data = ${payload};
      const isVisible = (el) => {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
      };
      const pwInputs = Array.from(document.querySelectorAll('input[type="password"]')).filter(isVisible);
      const pwInput = pwInputs[0];
      if (!pwInput) return false;

      const form = pwInput.closest('form');
      const scope = form || document;
      const candidates = Array.from(
        scope.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input:not([type])')
      ).filter((el) => isVisible(el) && !el.disabled && !el.readOnly);

      let userInput = candidates.find((el) => {
        const hint = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.autocomplete || '')).toLowerCase();
        return /user|mail|login|kullan|ad|hesap|phone|tel/.test(hint);
      });
      if (!userInput && candidates.length > 0) {
        const allInputs = Array.from(scope.querySelectorAll('input')).filter(isVisible);
        const pwIdx = allInputs.indexOf(pwInput);
        for (let i = pwIdx - 1; i >= 0; i--) {
          if (candidates.includes(allInputs[i])) {
            userInput = allInputs[i];
            break;
          }
        }
        if (!userInput) userInput = candidates[0];
      }

      const setNativeValue = (el, val) => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (setter) setter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };

      if (userInput) setNativeValue(userInput, data.username);
      setNativeValue(pwInput, data.password);

      if (data.submit) {
        const btn =
          (form && form.querySelector('button[type="submit"], input[type="submit"], button:not([type])')) ||
          Array.from(document.querySelectorAll('button, input[type="submit"]')).find((el) => {
            if (!isVisible(el)) return false;
            const txt = (el.textContent || el.value || '').toLowerCase();
            return /giriş|login|sign in|oturum|submit/.test(txt);
          });
        if (btn) {
          setTimeout(() => btn.click(), 120);
        } else if (form) {
          setTimeout(() => form.requestSubmit ? form.requestSubmit() : form.submit(), 120);
        }
      }
      return true;
    })()`;

    try {
      const result = await entry.view.executeJavaScript(script);
      return Boolean(result);
    } catch {
      return false;
    }
  }

  destroyAll(): void {
    for (const id of [...this.order]) {
      this.closeTab(id);
    }
  }

  private mountView(entry: TabEntry, urlToLoad: string): void {
    const partition = `persist:project-${entry.project.id}`;
    const view = this.host.createView(partition, entry.project.proxyUrl);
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

      const creds = this.getCredentials?.(entry.project.id);
      if (creds) {
        const currentUrl = entry.state.url;
        const now = Date.now();
        const recentlySubmittedSameUrl =
          entry.lastAutoLoginUrl === currentUrl &&
          entry.lastAutoLoginAt !== undefined &&
          now - entry.lastAutoLoginAt < 12000;
        const allowSubmit = creds.autoLogin && !recentlySubmittedSameUrl;

        setTimeout(() => {
          if (entry.view !== view) return;
          void this.fillCredentials(entry.project.id, creds, allowSubmit).then((filled) => {
            if (filled && allowSubmit) {
              entry.lastAutoLoginUrl = currentUrl;
              entry.lastAutoLoginAt = Date.now();
            }
          });
        }, 250);
      }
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
