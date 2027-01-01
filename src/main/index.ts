import { app, BrowserWindow, safeStorage } from 'electron';
import { join } from 'node:path';
import type { LockState, ShortcutAction } from '../shared/types';
import { CredentialStore, type SecretCipher } from './credentialStore';
import { ElectronViewHost, matchShortcut } from './electronViewHost';
import { registerIpcHandlers, type LockController } from './ipc';
import { setupApplicationMenu } from './menu';
import { sendAlertNotification } from './notifier';
import { SettingsStore } from './settingsStore';
import { ProjectStore } from './store';
import { resolveIconPath, TrayController } from './tray';
import { UptimeMonitor } from './uptimeMonitor';
import { ViewManager } from './viewManager';
import { getProjectRenewalAlerts } from '../shared/tracking';

let mainWindow: BrowserWindow | null = null;
let viewManager: ViewManager | null = null;
let trayController: TrayController | null = null;
let uptimeMonitor: UptimeMonitor | null = null;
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
  const cipher: SecretCipher = {
    isAvailable: () => safeStorage.isEncryptionAvailable(),
    encrypt: (plain) => safeStorage.encryptString(plain).toString('base64'),
    decrypt: (encoded) => safeStorage.decryptString(Buffer.from(encoded, 'base64')),
  };
  const settingsStore = new SettingsStore(join(userData, 'settings.json'), cipher);
  const credentialStore = new CredentialStore(join(userData, 'credentials.json'), cipher);

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: 'MasterProAdmin',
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

  const dispatchAppShortcut = (action: ShortcutAction) => {
    if (locked) return;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('shortcuts:action', action);
    }
  };

  const host = new ElectronViewHost(
    mainWindow,
    () => {
      if (settingsStore.hasPin()) {
        lockController.lock();
      }
    },
    dispatchAppShortcut,
  );

  viewManager = new ViewManager(
    host,
    (snapshot) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('tabs:updated', snapshot);
      }
    },
    (projectId, faviconUrl) => {
      store.setFavicon(projectId, faviconUrl);
    },
    (projectId) => credentialStore.get(projectId),
  );
  viewManager.setLocked(locked);

  uptimeMonitor = new UptimeMonitor(
    () => store.list(),
    (results) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('uptime:updated', results);
      }
    },
    undefined,
    8000,
    (project, prev, next) => {
      const notif = settingsStore.getPublic().notifications;
      if (!notif?.notifyOnDown) return;
      if (!notif.telegramBotToken && !notif.webhookUrl) return;
      if (next.status === 'down') {
        void sendAlertNotification(
          notif,
          `🔴 Site Erişilemiyor: ${project.name}`,
          `URL: ${project.url}${project.client?.name ? `\nMüşteri: ${project.client.name}` : ''}\nDurum: ${next.statusCode ? `HTTP ${next.statusCode}` : 'Bağlantı zaman aşımı'}`,
        );
      } else if (prev === 'down' && next.status === 'up') {
        void sendAlertNotification(
          notif,
          `🟢 Site Tekrar Çevrimiçi: ${project.name}`,
          `URL: ${project.url}\nYanıt süresi: ${next.latencyMs ?? 0}ms`,
        );
      }
    },
  );

  registerIpcHandlers(
    mainWindow,
    store,
    viewManager,
    settingsStore,
    lockController,
    uptimeMonitor,
    credentialStore,
  );

  mainWindow.webContents.on('before-input-event', (event, input) => {
    const matched = matchShortcut(input);
    if (!matched) return;
    if (matched.lock) {
      if (settingsStore.hasPin()) {
        event.preventDefault();
        lockController.lock();
      }
    } else if (matched.action) {
      event.preventDefault();
      dispatchAppShortcut(matched.action);
    }
  });

  trayController = new TrayController(mainWindow, {
    onShow: () => {
      viewManager?.setLocked(locked);
    },
    onLock: () => lockController.lock(),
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
    uptimeMonitor?.stop();
    uptimeMonitor = null;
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

  // Start uptime checks & renewal notification digest after startup
  setTimeout(() => {
    uptimeMonitor?.start();
    const notif = settingsStore.getPublic().notifications;
    const days = notif?.notifyOnRenewalDays ?? 0;
    if (days > 0 && (notif?.telegramBotToken || notif?.webhookUrl)) {
      const urgent = store
        .list()
        .flatMap((p) =>
          getProjectRenewalAlerts(p, days).map(
            (a) =>
              `• ${p.name} — ${a.kind} (${a.daysLeft < 0 ? `${Math.abs(a.daysLeft)} gün geçti` : a.daysLeft === 0 ? 'BUGÜN' : `${a.daysLeft} gün kaldı`})`,
          ),
        );
      if (urgent.length > 0) {
        void sendAlertNotification(
          notif,
          `⚠️ Yaklaşan Yenilemeler (${urgent.length})`,
          urgent.slice(0, 12).join('\n'),
        );
      }
    }
  }, 1500);
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.whenReady().then(() => {
  if (!gotLock) return;
  setupApplicationMenu();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
