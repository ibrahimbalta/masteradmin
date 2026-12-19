import { app, BrowserWindow } from 'electron';
import { join } from 'node:path';
import type { LockState, UpdateStatus } from '../shared/types';
import { ElectronViewHost } from './electronViewHost';
import { registerIpcHandlers, type LockController } from './ipc';
import { SettingsStore } from './settingsStore';
import { ProjectStore } from './store';
import { resolveIconPath, TrayController } from './tray';
import { UpdaterController } from './updater';
import { ViewManager } from './viewManager';

let mainWindow: BrowserWindow | null = null;
let viewManager: ViewManager | null = null;
let trayController: TrayController | null = null;
let isQuitting = false;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createMainWindow(): void {
  const userData = app.getPath('userData');
  const store = new ProjectStore(join(userData, 'projects.json'));
  const settingsStore = new SettingsStore(join(userData, 'settings.json'));

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'MasterAdmin',
    icon: resolveIconPath(),
    backgroundColor: '#0b1120',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  let locked = settingsStore.getPublic().lockOnStartup;

  const emitLockState = () => {
    const state: LockState = { locked, hasPin: settingsStore.hasPin() };
    viewManager?.setLocked(locked);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('lock:changed', state);
    }
    trayController?.refreshMenu();
    return state;
  };

  const lockController: LockController = {
    getState: () => ({ locked, hasPin: settingsStore.hasPin() }),
    lock: () => {
      if (settingsStore.hasPin()) {
        locked = true;
      }
      return emitLockState();
    },
    unlock: (pin: string) => {
      if (!settingsStore.hasPin()) {
        locked = false;
        return { ok: true, state: emitLockState() };
      }
      if (settingsStore.verifyPin(pin)) {
        locked = false;
        return { ok: true, state: emitLockState() };
      }
      return { ok: false, state: { locked, hasPin: true } };
    },
    onSettingsChanged: () => {
      if (!settingsStore.hasPin()) {
        locked = false;
      }
      emitLockState();
    },
  };

  const host = new ElectronViewHost(mainWindow, () => {
    if (settingsStore.hasPin()) {
      lockController.lock();
    }
  });

  viewManager = new ViewManager(host, (snapshot) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tabs:updated', snapshot);
    }
  });
  viewManager.setLocked(locked);

  const updater = new UpdaterController((status: UpdateStatus) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updater:status', status);
    }
  });

  registerIpcHandlers(store, viewManager, settingsStore, lockController, updater);

  // Ctrl+L inside shell UI
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.control || input.meta) && !input.alt && input.key.toLowerCase() === 'l') {
      if (settingsStore.hasPin()) {
        event.preventDefault();
        lockController.lock();
      }
    }
  });

  trayController = new TrayController(mainWindow, {
    onShow: () => {
      viewManager?.setLocked(locked);
    },
    onLock: () => lockController.lock(),
    onCheckUpdate: () => {
      void updater.check(false);
    },
    onQuit: () => {
      isQuitting = true;
      app.quit();
    },
    hasPin: () => settingsStore.hasPin(),
  });
  trayController.init();

  mainWindow.on('close', (event) => {
    if (!isQuitting && settingsStore.getPublic().closeToTray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    viewManager?.destroyAll();
    viewManager = null;
    trayController?.destroy();
    trayController = null;
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, '../../dist/index.html'));
  }

  // Silent update check 5s after startup
  setTimeout(() => {
    void updater.check(true);
  }, 5000);
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.whenReady().then(() => {
  if (!gotLock) return;
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else {
      mainWindow?.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
