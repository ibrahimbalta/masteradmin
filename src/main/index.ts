import { app, BrowserWindow } from 'electron';
import { join } from 'node:path';
import { ElectronViewHost } from './electronViewHost';
import { registerIpcHandlers } from './ipc';
import { ProjectStore } from './store';
import { ViewManager } from './viewManager';

let mainWindow: BrowserWindow | null = null;
let viewManager: ViewManager | null = null;

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'MasterAdmin',
    backgroundColor: '#0b1120',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const store = new ProjectStore(join(app.getPath('userData'), 'projects.json'));
  const host = new ElectronViewHost(mainWindow);

  viewManager = new ViewManager(host, (snapshot) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('tabs:updated', snapshot);
    }
  });

  registerIpcHandlers(store, viewManager);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    viewManager?.destroyAll();
    viewManager = null;
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
