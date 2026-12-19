import { app } from 'electron';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { autoUpdater } from 'electron-updater';
import type { UpdateStatus } from '../shared/types';

function isGitHubPublishConfigured(): boolean {
  if (!app.isPackaged) return false;
  const ymlPath = join(process.resourcesPath, 'app-update.yml');
  if (!existsSync(ymlPath)) return false;
  try {
    const content = readFileSync(ymlPath, 'utf8');
    return !content.includes('GITHUB_KULLANICI_ADIN');
  } catch {
    return false;
  }
}

export class UpdaterController {
  private status: UpdateStatus = { state: 'idle' };

  constructor(private readonly onStatusChange: (status: UpdateStatus) => void) {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('checking-for-update', () => {
      this.setStatus({ state: 'checking', message: 'Güncellemeler kontrol ediliyor...' });
    });

    autoUpdater.on('update-available', (info) => {
      this.setStatus({
        state: 'available',
        version: info.version,
        message: `Yeni sürüm mevcut: v${info.version}`,
      });
    });

    autoUpdater.on('update-not-available', () => {
      this.setStatus({
        state: 'not-available',
        version: app.getVersion(),
        message: `Güncel sürümü kullanıyorsunuz (v${app.getVersion()}).`,
      });
    });

    autoUpdater.on('download-progress', (progress) => {
      this.setStatus({
        state: 'downloading',
        version: this.status.version,
        percent: Math.round(progress.percent),
        message: `İndiriliyor... %${Math.round(progress.percent)}`,
      });
    });

    autoUpdater.on('update-downloaded', (info) => {
      this.setStatus({
        state: 'downloaded',
        version: info.version,
        percent: 100,
        message: `v${info.version} indirildi. Kurmak için yeniden başlatın.`,
      });
    });

    autoUpdater.on('error', (err) => {
      this.setStatus({
        state: 'error',
        message: err?.message ? `Güncelleme kontrol edilemedi: ${err.message}` : 'Güncelleme kontrol edilemedi.',
      });
    });
  }

  getStatus(): UpdateStatus {
    return { ...this.status };
  }

  async check(silent = false): Promise<UpdateStatus> {
    if (!isGitHubPublishConfigured()) {
      const next: UpdateStatus = {
        state: 'not-configured',
        message: app.isPackaged
          ? 'GitHub Releases henüz ayarlanmadı (package.json → build.publish.owner).'
          : 'Otomatik güncelleme yalnızca kurulu (.exe) sürümde çalışır.',
      };
      if (!silent) {
        this.setStatus(next);
      }
      return next;
    }

    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
        this.setStatus({ state: 'error', message: `Güncelleme kontrol edilemedi: ${msg}` });
      }
    }
    return this.getStatus();
  }

  async download(): Promise<void> {
    if (!isGitHubPublishConfigured()) return;
    await autoUpdater.downloadUpdate();
  }

  install(): void {
    autoUpdater.quitAndInstall(false, true);
  }

  private setStatus(next: UpdateStatus): void {
    this.status = next;
    this.onStatusChange({ ...this.status });
  }
}
