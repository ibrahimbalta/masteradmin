import { useState, type FormEvent } from 'react';
import { ExternalLink, FolderInput, FolderOutput, Globe, Palette, Shield, X } from 'lucide-react';
import type { AppSettings, ImportSummary, SettingsPatch, ThemeId } from '../../shared/types';
import { useI18n } from '../i18n';
import { modKey } from '../utils/platform';

const THEMES: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: 'midnight', label: 'Gece Mavisi', bg: '#0b1120', accent: '#3b82f6' },
  { id: 'obsidian', label: 'Karbon Siyah', bg: '#09090b', accent: '#8b5cf6' },
  { id: 'emerald', label: 'Zümrüt', bg: '#051512', accent: '#10b981' },
  { id: 'ocean', label: 'Okyanus', bg: '#071521', accent: '#06b6d4' },
  { id: 'light', label: 'Aydınlık', bg: '#f1f5f9', accent: '#2563eb' },
];

interface SettingsModalProps {
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (patch: SettingsPatch) => Promise<void>;
  onSetPin: (newPin: string, currentPin?: string) => Promise<void>;
  onRemovePin: (currentPin: string) => Promise<void>;
  onExportJson: () => Promise<{ canceled: boolean; filePath?: string }>;
  onImportJson: () => Promise<{ canceled: boolean; summary?: ImportSummary }>;
}

function cleanIpcError(err: unknown): string {
  const msg = err instanceof Error ? err.message : 'İşlem başarısız oldu.';
  return msg.replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, '');
}

export function SettingsModal({
  settings,
  onClose,
  onUpdateSettings,
  onSetPin,
  onRemovePin,
  onExportJson,
  onImportJson,
}: SettingsModalProps) {
  const { lang, t } = useI18n();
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
        text: settings.hasPin ? 'PIN güncellendi.' : `PIN oluşturuldu. Artık ${modKey('L')} ile kilitleyebilirsiniz.`,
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
        setBackupMsg({ type: 'ok', text: 'Proje listesi ve takip kayıtları dışa aktarıldı.' });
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
          <h3>{t.settings}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <section className="settings-section" style={{ borderTop: 'none', paddingTop: 0 }}>
          <div className="settings-section-title">
            <Globe size={15} />
            <span>{t.languageLabel}</span>
          </div>
          <div className="lang-switch-row">
            <button
              type="button"
              className={`lang-pill ${lang === 'tr' ? 'active' : ''}`}
              onClick={() => void onUpdateSettings({ language: 'tr' })}
            >
              🇹🇷 Türkçe
            </button>
            <button
              type="button"
              className={`lang-pill ${lang === 'en' ? 'active' : ''}`}
              onClick={() => void onUpdateSettings({ language: 'en' })}
            >
              🇬🇧 English
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">
            <Palette size={15} />
            <span>{t.themeAndLook}</span>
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
            <span>Uygulama Kilidi ({modKey('L')})</span>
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
            Proje listeni, gruplarını, görevlerini, yenileme tarihlerini ve işlem geçmişini JSON olarak yedekle (şifreler ve oturum çerezleri dahil edilmez).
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

        <section className="settings-section about-section">
          <div className="about-row">
            <div>
              <div className="about-title">MasterAdmin v3.0</div>
              <div className="about-author">Geliştirici: <strong>İbrahim Balta</strong></div>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm linkedin-btn"
              onClick={() =>
                void window.masterAdmin.shell.openExternal('https://www.linkedin.com/in/ibrahimbalta/')
              }
            >
              <span>LinkedIn</span>
              <ExternalLink size={12} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
