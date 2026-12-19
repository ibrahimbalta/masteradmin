import { useState, type FormEvent } from 'react';
import { Download, FolderInput, FolderOutput, Palette, RefreshCw, Shield, X } from 'lucide-react';
import type { AppSettings, ImportSummary, SettingsPatch, ThemeId, UpdateStatus } from '../../shared/types';

const THEMES: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: 'midnight', label: 'Gece Mavisi', bg: '#0b1120', accent: '#3b82f6' },
  { id: 'obsidian', label: 'Karbon Siyah', bg: '#09090b', accent: '#8b5cf6' },
  { id: 'emerald', label: 'Zümrüt', bg: '#051512', accent: '#10b981' },
  { id: 'ocean', label: 'Okyanus', bg: '#071521', accent: '#06b6d4' },
  { id: 'light', label: 'Aydınlık', bg: '#f1f5f9', accent: '#2563eb' },
];

interface SettingsModalProps {
  settings: AppSettings;
  updateStatus: UpdateStatus;
  onClose: () => void;
  onUpdateSettings: (patch: SettingsPatch) => Promise<void>;
  onSetPin: (newPin: string, currentPin?: string) => Promise<void>;
  onRemovePin: (currentPin: string) => Promise<void>;
  onExportJson: () => Promise<{ canceled: boolean; filePath?: string }>;
  onImportJson: () => Promise<{ canceled: boolean; summary?: ImportSummary }>;
  onCheckUpdate: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
}

function cleanIpcError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'İşlem başarısız oldu.';
  return msg.replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, '');
}

export function SettingsModal({
  settings,
  updateStatus,
  onClose,
  onUpdateSettings,
  onSetPin,
  onRemovePin,
  onExportJson,
  onImportJson,
  onCheckUpdate,
  onDownloadUpdate,
  onInstallUpdate,
}: SettingsModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    if (newPin !== confirmPin) {
      setPinMsg({ type: 'err', text: 'Yeni PIN alanları eşleşmiyor.' });
      return;
    }
    setBusy(true);
    try {
      await onSetPin(newPin, settings.hasPin ? currentPin : undefined);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinMsg({
        type: 'ok',
        text: settings.hasPin ? 'PIN güncellendi.' : 'PIN oluşturuldu. Artık Ctrl+L ile kilitleyebilirsiniz.',
      });
    } catch (err) {
      setPinMsg({ type: 'err', text: cleanIpcError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRemovePin = async () => {
    setPinMsg(null);
    if (!currentPin) {
      setPinMsg({ type: 'err', text: 'PIN kaldırmak için mevcut PIN kodunu girin.' });
      return;
    }
    setBusy(true);
    try {
      await onRemovePin(currentPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinMsg({ type: 'ok', text: 'Uygulama kilidi kaldırıldı.' });
    } catch (err) {
      setPinMsg({ type: 'err', text: cleanIpcError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    setBackupMsg(null);
    try {
      const res = await onExportJson();
      if (!res.canceled) {
        setBackupMsg({ type: 'ok', text: `Proje listesi dışa aktarıldı.` });
      }
    } catch (err) {
      setBackupMsg({ type: 'err', text: cleanIpcError(err) });
    }
  };

  const handleImport = async () => {
    setBackupMsg(null);
    try {
      const res = await onImportJson();
      if (!res.canceled && res.summary) {
        setBackupMsg({
          type: 'ok',
          text: `${res.summary.added} proje eklendi (${res.summary.skipped} zaten kayıtlı/atlandı).`,
        });
      }
    } catch (err) {
      setBackupMsg({ type: 'err', text: cleanIpcError(err) });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Ayarlar</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <section className="settings-section" style={{ borderTop: 'none', paddingTop: 0 }}>
          <div className="settings-section-title">
            <Palette size={15} />
            <span>Tema & Görünüm</span>
          </div>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`theme-card ${settings.theme === t.id ? 'active' : ''}`}
                onClick={() => void onUpdateSettings({ theme: t.id })}
              >
                <span className="theme-preview" style={{ background: t.bg }}>
                  <span className="theme-preview-dot" style={{ background: t.accent }} />
                </span>
                <span className="theme-label">{t.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">
            <Shield size={15} />
            <span>Uygulama Kilidi (Ctrl+L)</span>
          </div>

          <form className="pin-form" onSubmit={handlePinSubmit}>
            {settings.hasPin && (
              <div className="form-field">
                <label htmlFor="current-pin">Mevcut PIN</label>
                <input
                  id="current-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  className="form-input"
                  placeholder="Mevcut PIN"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            )}

            <div className="form-row">
              <div className="form-field">
                <label htmlFor="new-pin">{settings.hasPin ? 'Yeni PIN' : 'PIN Belirle (4-8 rakam)'}</label>
                <input
                  id="new-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  className="form-input"
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <div className="form-field">
                <label htmlFor="confirm-pin">PIN Tekrar</label>
                <input
                  id="confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  className="form-input"
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            </div>

            {pinMsg && (
              <div className={pinMsg.type === 'err' ? 'form-error' : 'form-success'}>
                {pinMsg.text}
              </div>
            )}

            <div className="pin-actions">
              <button type="submit" className="btn-primary" disabled={busy || newPin.length < 4}>
                {settings.hasPin ? 'PIN Güncelle' : 'PIN Oluştur'}
              </button>
              {settings.hasPin && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busy}
                  onClick={() => void handleRemovePin()}
                >
                  PIN Kaldır
                </button>
              )}
            </div>
          </form>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={settings.lockOnStartup}
              disabled={!settings.hasPin}
              onChange={(e) => void onUpdateSettings({ lockOnStartup: e.target.checked })}
            />
            <span>Uygulama açılışında kilitli başlat</span>
          </label>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">Yedekleme & Paylaşım (JSON)</div>
          <p className="settings-hint">
            Proje listeni, gruplarını, notlarını ve ek linklerini JSON olarak dışa aktar veya başka bilgisayardan içe aktar (oturum çerezleri ve şifreler dahil edilmez).
          </p>
          {backupMsg && (
            <div className={backupMsg.type === 'err' ? 'form-error' : 'form-success'}>
              {backupMsg.text}
            </div>
          )}
          <div className="pin-actions">
            <button type="button" className="btn-secondary" onClick={() => void handleExport()}>
              <FolderOutput size={14} />
              Dışa Aktar (JSON)
            </button>
            <button type="button" className="btn-secondary" onClick={() => void handleImport()}>
              <FolderInput size={14} />
              İçe Aktar (JSON)
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">Sistem Tepsisi</div>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={settings.closeToTray}
              onChange={(e) => void onUpdateSettings({ closeToTray: e.target.checked })}
            />
            <span>Pencereyi kapatınca arka planda sistem tepsisine küçült</span>
          </label>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">Otomatik Güncelleme (GitHub Releases)</div>
          <p className="settings-hint">
            {updateStatus.message || 'Yeni sürümler GitHub Releases üzerinden kontrol edilir.'}
          </p>
          <div className="pin-actions">
            {updateStatus.state === 'available' ? (
              <button type="button" className="btn-primary" onClick={() => void onDownloadUpdate()}>
                <Download size={14} />
                v{updateStatus.version} İndir
              </button>
            ) : updateStatus.state === 'downloaded' ? (
              <button type="button" className="btn-primary" onClick={() => void onInstallUpdate()}>
                Yeniden Başlat ve Güncelle
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                disabled={updateStatus.state === 'checking' || updateStatus.state === 'downloading'}
                onClick={() => void onCheckUpdate()}
              >
                <RefreshCw size={14} className={updateStatus.state === 'checking' ? 'spin' : ''} />
                Güncellemeleri Kontrol Et
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
