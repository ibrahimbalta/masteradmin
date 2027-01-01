import { BrowserWindow, clipboard, session, WebContentsView } from 'electron';
import type { ShortcutAction, ViewBounds } from '../shared/types';
import type { ManagedView, ViewHost } from './viewManager';

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function matchShortcut(input: Electron.Input): { lock?: boolean; action?: ShortcutAction } | null {
  if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) {
    return null;
  }
  const key = input.key.toLowerCase();
  if (key === 'l') return { lock: true };
  if (key === 'k') return { action: { type: 'command-palette' } };
  if (key === 'w') return { action: { type: 'close-tab' } };
  if (key === 'r') return { action: { type: 'reload-tab' } };
  if (key === 's' && input.shift) return { action: { type: 'capture-tab' } };
  if (/^[1-9]$/.test(key)) {
    return { action: { type: 'select-tab-index', index: Number(key) - 1 } };
  }
  return null;
}

class ElectronManagedView implements ManagedView {
  constructor(public readonly nativeView: WebContentsView) {}

  loadURL(url: string): void {
    void this.nativeView.webContents.loadURL(url).catch(() => {
      // Handled via did-fail-load listener
    });
  }

  setBounds(bounds: ViewBounds): void {
    this.nativeView.setBounds(bounds);
  }

  setVisible(visible: boolean): void {
    this.nativeView.setVisible(visible);
  }

  goBack(): void {
    this.nativeView.webContents.navigationHistory.goBack();
  }

  goForward(): void {
    this.nativeView.webContents.navigationHistory.goForward();
  }

  reload(): void {
    this.nativeView.webContents.reload();
  }

  stop(): void {
    this.nativeView.webContents.stop();
  }

  canGoBack(): boolean {
    return this.nativeView.webContents.navigationHistory.canGoBack();
  }

  canGoForward(): boolean {
    return this.nativeView.webContents.navigationHistory.canGoForward();
  }

  getURL(): string {
    return this.nativeView.webContents.getURL();
  }

  getTitle(): string {
    return this.nativeView.webContents.getTitle();
  }

  executeJavaScript(code: string): Promise<unknown> {
    return this.nativeView.webContents.executeJavaScript(code, true);
  }

  async captureToClipboard(): Promise<boolean> {
    if (this.nativeView.webContents.isDestroyed()) return false;
    try {
      const img = await this.nativeView.webContents.capturePage();
      if (img.isEmpty()) return false;
      clipboard.writeImage(img);
      return true;
    } catch {
      return false;
    }
  }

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
  ): void {
    this.nativeView.webContents.on(event as never, listener as never);
  }

  destroy(): void {
    if (!this.nativeView.webContents.isDestroyed()) {
      this.nativeView.webContents.close();
    }
  }
}

interface ParsedProxy {
  rules: string;
  username?: string;
  password?: string;
}

function parseProxyUrl(raw?: string): ParsedProxy | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (!['http:', 'https:', 'socks4:', 'socks5:'].includes(parsed.protocol)) return null;
    const hostPort = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
    const rules = `${parsed.protocol}//${hostPort}`;
    return {
      rules,
      username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    };
  } catch {
    return null;
  }
}

export class ElectronViewHost implements ViewHost {
  private readonly proxyAuthByPartition = new Map<string, { username: string; password: string }>();

  constructor(
    private readonly mainWindow: BrowserWindow,
    private readonly onLockShortcut?: () => void,
    private readonly onAppShortcut?: (action: ShortcutAction) => void,
  ) {}

  applyProxy(partition: string, proxyUrl?: string): void {
    const ses = session.fromPartition(partition);
    const parsed = parseProxyUrl(proxyUrl);
    if (!parsed) {
      this.proxyAuthByPartition.delete(partition);
      void ses.setProxy({ mode: 'direct' });
      return;
    }
    if (parsed.username) {
      this.proxyAuthByPartition.set(partition, {
        username: parsed.username,
        password: parsed.password ?? '',
      });
    } else {
      this.proxyAuthByPartition.delete(partition);
    }
    void ses.setProxy({ proxyRules: parsed.rules });
  }

  createView(partition: string, proxyUrl?: string): ManagedView {
    const ses = session.fromPartition(partition);
    const cleanUa = ses
      .getUserAgent()
      .replace(/\s*Electron\/[^\s]+/gi, '')
      .replace(/\s*master(?:pro)?admin\/[^\s]+/gi, '');
    ses.setUserAgent(cleanUa);
    this.applyProxy(partition, proxyUrl);

    const nativeView = new WebContentsView({
      webPreferences: {
        session: ses,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    nativeView.webContents.on('login', (event, _request, authInfo, callback) => {
      if (!authInfo.isProxy) return;
      const creds = this.proxyAuthByPartition.get(partition);
      if (creds) {
        event.preventDefault();
        callback(creds.username, creds.password);
      }
    });

    nativeView.webContents.on('before-input-event', (event, input) => {
      const matched = matchShortcut(input);
      if (!matched) return;
      if (matched.lock) {
        event.preventDefault();
        this.onLockShortcut?.();
      } else if (matched.action) {
        event.preventDefault();
        this.onAppShortcut?.(matched.action);
      }
    });

    // Allow OAuth/SSO popups inside a child window sharing the same isolated session
    nativeView.webContents.setWindowOpenHandler(({ url }) => {
      if (!isSafeHttpUrl(url)) {
        return { action: 'deny' };
      }
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 960,
          height: 720,
          autoHideMenuBar: true,
          webPreferences: {
            session: ses,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
          },
        },
      };
    });

    return new ElectronManagedView(nativeView);
  }

  attachView(view: ManagedView): void {
    if (view instanceof ElectronManagedView && !this.mainWindow.isDestroyed()) {
      this.mainWindow.contentView.addChildView(view.nativeView);
    }
  }

  detachView(view: ManagedView): void {
    if (view instanceof ElectronManagedView && !this.mainWindow.isDestroyed()) {
      this.mainWindow.contentView.removeChildView(view.nativeView);
    }
  }
}
