import { BrowserWindow, session, WebContentsView } from 'electron';
import type { ViewBounds } from '../shared/types';
import type { ManagedView, ViewHost } from './viewManager';

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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

  on(
    event:
      | 'did-start-loading'
      | 'did-stop-loading'
      | 'did-navigate'
      | 'did-navigate-in-page'
      | 'page-title-updated'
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

export class ElectronViewHost implements ViewHost {
  constructor(
    private readonly mainWindow: BrowserWindow,
    private readonly onLockShortcut?: () => void,
  ) {}

  createView(partition: string): ManagedView {
    const ses = session.fromPartition(partition);
    const nativeView = new WebContentsView({
      webPreferences: {
        session: ses,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    nativeView.webContents.on('before-input-event', (event, input) => {
      if (input.type === 'keyDown' && (input.control || input.meta) && !input.alt && input.key.toLowerCase() === 'l') {
        event.preventDefault();
        this.onLockShortcut?.();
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
