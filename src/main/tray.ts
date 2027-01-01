import { app, BrowserWindow, Menu, nativeImage, Tray } from 'electron';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export interface TrayCallbacks {
  onShow: () => void;
  onLock: () => void;
  onQuit: () => void;
  hasPin: () => boolean;
}

export function resolveIconPath(): string {
  const candidates = [
    join(process.resourcesPath, 'app.asar', 'build', 'icon.png'),
    join(__dirname, '../../build/icon.png'),
    join(app.getAppPath(), 'build', 'icon.png'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return candidates[1];
}

export class TrayController {
  private tray: Tray | null = null;

  constructor(
    private readonly mainWindow: BrowserWindow,
    private readonly callbacks: TrayCallbacks,
  ) {}

  init(): void {
    const iconPath = resolveIconPath();
    const isMac = process.platform === 'darwin';
    const size = isMac ? 18 : 16;
    const img = nativeImage.createFromPath(iconPath).resize({ width: size, height: size });
    this.tray = new Tray(img);
    this.tray.setToolTip('MasterProAdmin');

    if (!isMac) {
      this.tray.on('click', () => this.showWindow());
      this.tray.on('double-click', () => this.showWindow());
    }
    this.refreshMenu();
  }

  refreshMenu(): void {
    if (!this.tray) return;
    const lockShortcut = process.platform === 'darwin' ? '⌘L' : 'Ctrl+L';
    const menu = Menu.buildFromTemplate([
      {
        label: "MasterProAdmin'i Aç",
        click: () => this.showWindow(),
      },
      {
        label: `Uygulamayı Kilitle (${lockShortcut})`,
        enabled: this.callbacks.hasPin(),
        click: () => {
          this.showWindow();
          this.callbacks.onLock();
        },
      },
      { type: 'separator' },
      {
        label: 'Çıkış',
        click: () => this.callbacks.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  destroy(): void {
    this.tray?.destroy();
    this.tray = null;
  }

  private showWindow(): void {
    if (this.mainWindow.isDestroyed()) return;
    if (this.mainWindow.isMinimized()) {
      this.mainWindow.restore();
    }
    this.mainWindow.show();
    this.mainWindow.focus();
    this.callbacks.onShow();
  }
}
