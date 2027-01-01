import { useState, type FormEvent } from 'react';
import { Bell, ExternalLink, FolderInput, FolderOutput, Globe, Palette, Send, Shield, Sparkles, Users, X } from 'lucide-react';
import type { AiTone, AppSettings, ImportSummary, Project, SettingsPatch, ThemeId } from '../../shared/types';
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
  projects?: Project[];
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
  projects = [],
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

  // Notifications state
  const [tgToken, setTgToken] = useState(settings.notifications?.telegramBotToken ?? '');
  const [tgChatId, setTgChatId] = useState(settings.notifications?.telegramChatId ?? '');
  const [webhookUrl, setWebhookUrl] = useState(settings.notifications?.webhookUrl ?? '');
  const [notifyOnDown, setNotifyOnDown] = useState(settings.notifications?.notifyOnDown ?? true);
  const [notifyRenewalDays, setNotifyRenewalDays] = useState(
    settings.notifications?.notifyOnRenewalDays ?? 7,
  );
  const [notifMsg, setNotifMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);

  // AI (BYOK Gemini API Key) state
  const [geminiKey, setGeminiKey] = useState(settings.ai?.geminiApiKey ?? '');
  const [aiTone, setAiTone] = useState<AiTone>(settings.ai?.aiTone ?? 'formal');
  const [aiMsg, setAiMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  // Employee Mode PIN verification state
  const [empPin, setEmpPin] = useState('');
  const [empMsg, setEmpMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleUpdateEmployeeMode = async (next: { enabled: boolean; allowedProjectIds: string[] }) => {
    setEmpMsg(null);
    try {
      await onUpdateSettings({
        employeeMode: next,
        employeeModePin: empPin || undefined,
      });
      setEmpPin('');
      setEmpMsg({
        type: 'ok',
        text: next.enabled ? 'Çalışan modu aktif edildi.' : 'Çalışan modu kapatıldı.',
      });
    } catch (err) {
      setEmpMsg({ type: 'err', text: cleanIpcError(err) });
    }
  };

  const handleSaveAi = async () => {
    setAiMsg(null);
    setAiBusy(true);
    try {
      await onUpdateSettings({
        ai: {
          geminiApiKey: geminiKey.trim(),
          aiTone,
        },
      });
      setAiMsg({
        type: 'ok',
        text: geminiKey.trim()
          ? 'Gemini API Key kaydedildi. Artık Rapor ekranında AI Özeti kullanabilirsiniz.'
          : 'API Key temizlendi.',
      });
    } catch (err) {
      setAiMsg({ type: 'err', text: cleanIpcError(err) });
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveNotifications = async () => {
    setNotifMsg(null);
    setNotifBusy(true);
    try {
      await onUpdateSettings({
        notifications: {
          telegramBotToken: tgToken.trim(),
          telegramChatId: tgChatId.trim(),
          webhookUrl: webhookUrl.trim(),
          notifyOnDown,
          notifyOnRenewalDays: notifyRenewalDays,
        },
      });
      setNotifMsg({ type: 'ok', text: 'Bildirim ayarları kaydedildi.' });
    } catch (err) {
      setNotifMsg({ type: 'err', text: cleanIpcError(err) });
    } finally {
      setNotifBusy(false);
    }
  };

  const handleTestNotification = async () => {
    setNotifMsg(null);
    setNotifBusy(true);
    try {
      await onUpdateSettings({
        notifications: {
          telegramBotToken: tgToken.trim(),
          telegramChatId: tgChatId.trim(),
          webhookUrl: webhookUrl.trim(),
          notifyOnDown,
          notifyOnRenewalDays: notifyRenewalDays,
        },
      });
      const res = await window.masterAdmin.notifications.sendTest();
      setNotifMsg({ type: res.ok ? 'ok' : 'err', text: res.message });
    } catch (err) {
      setNotifMsg({ type: 'err', text: cleanIpcError(err) });
    } finally {
      setNotifBusy(false);
    }
  };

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
      <div
        className="modal-card settings-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t.settings}</h3>
          <button type="button" className="icon-btn" aria-label="Kapat" onClick={onClose}>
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
          <div className="settings-section-title">
            <Sparkles size={15} />
            <span>Yapay Zeka Rapor Yazıcı (Gemini API Key)</span>
          </div>
          <p className="settings-hint">
            Kendi ücretsiz Google AI Studio Gemini API anahtarınızı girerek proje kartlarındaki{' '}
            <strong>Rapor</strong> ekranında tek tıkla profesyonel müşteri özetleri oluşturabilirsiniz.
            Anahtarınız yalnızca cihazınızda saklanır.
          </p>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="gemini-key">Gemini API Key</label>
              <input
                id="gemini-key"
                type="password"
                className="form-input"
                placeholder="AIzaSy..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="ai-tone">Varsayılan Rapor Tonu</label>
              <select
                id="ai-tone"
                className="form-input"
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value as AiTone)}
              >
                <option value="formal">Resmi Türkçe (Kurumsal)</option>
                <option value="friendly">Samimi Türkçe (WhatsApp)</option>
                <option value="short">Kısa Özet (6-8 satır)</option>
                <option value="en">İngilizce (English)</option>
              </select>
            </div>
          </div>

          {aiMsg && (
            <div className={aiMsg.type === 'err' ? 'form-error' : 'form-success'}>{aiMsg.text}</div>
          )}

          <div className="pin-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={aiBusy}
              onClick={() => void handleSaveAi()}
            >
              API Key Kaydet
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                void window.masterAdmin.shell.openExternal('https://aistudio.google.com/apikey')
              }
            >
              <ExternalLink size={13} />
              Ücretsiz Key Al (Google AI)
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">
            <Bell size={15} />
            <span>Çökme & Yenileme Alarmları (Telegram / Webhook)</span>
          </div>
          <p className="settings-hint">
            Bir müşteri sitesi erişilemez olduğunda veya domain/hosting yenilemesi yaklaştığında Telegram ya da Discord/Slack/Make webhook adresinize anında bildirim gönderir.
          </p>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="tg-token">Telegram Bot Token</label>
              <input
                id="tg-token"
                type="password"
                className="form-input"
                placeholder="123456:ABC-DEF..."
                value={tgToken}
                onChange={(e) => setTgToken(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="tg-chat">Telegram Chat ID</label>
              <input
                id="tg-chat"
                type="text"
                className="form-input"
                placeholder="ör. 987654321"
                value={tgChatId}
                onChange={(e) => setTgChatId(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="webhook-url">Webhook URL (Discord / Slack / WhatsApp Bot / n8n)</label>
            <input
              id="webhook-url"
              type="url"
              className="form-input"
              placeholder="https://hooks.slack.com/... veya https://discord.com/api/webhooks/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
            />
          </div>

          <div className="form-row">
            <label className="toggle-row" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={notifyOnDown}
                onChange={(e) => setNotifyOnDown(e.target.checked)}
              />
              <span>Site çöktüğünde / açıldığında bildir</span>
            </label>
            <div className="form-field">
              <label htmlFor="renewal-days">Yenileme uyarısı</label>
              <select
                id="renewal-days"
                className="form-input"
                value={notifyRenewalDays}
                onChange={(e) => setNotifyRenewalDays(Number(e.target.value))}
              >
                <option value={0}>Kapalı</option>
                <option value={3}>3 gün kala</option>
                <option value={7}>7 gün kala</option>
                <option value={14}>14 gün kala</option>
                <option value={30}>30 gün kala</option>
              </select>
            </div>
          </div>

          {notifMsg && (
            <div className={notifMsg.type === 'err' ? 'form-error' : 'form-success'}>
              {notifMsg.text}
            </div>
          )}

          <div className="pin-actions">
            <button
              type="button"
              className="btn-primary"
              disabled={notifBusy}
              onClick={() => void handleSaveNotifications()}
            >
              Ayarları Kaydet
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={notifBusy}
              onClick={() => void handleTestNotification()}
            >
              <Send size={13} />
              Test Bildirimi Gönder
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-title">
            <Users size={15} />
            <span>Ekip / Çalışan Yetkilendirme Modu (Şifre Gizli)</span>
          </div>
          <p className="settings-hint">
            Aktif edildiğinde çalışanlar kayıtlı admin şifrelerini göremez veya projeleri silemez;
            yalnızca seçili projelerde tek tıkla otomatik giriş yapabilir.
          </p>
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={Boolean(settings.employeeMode?.enabled)}
              onChange={(e) =>
                void handleUpdateEmployeeMode({
                  enabled: e.target.checked,
                  allowedProjectIds: settings.employeeMode?.allowedProjectIds ?? [],
                })
              }
            />
            <span>Çalışan Modunu Aktif Et (Şifreler Gizli)</span>
          </label>
          {settings.employeeMode?.enabled && settings.hasPin && (
            <div className="form-field" style={{ marginTop: 8 }}>
              <label htmlFor="emp-pin">Yönetici PIN (Çalışan modunu kapatmak/değiştirmek için)</label>
              <input
                id="emp-pin"
                type="password"
                inputMode="numeric"
                maxLength={8}
                className="form-input"
                placeholder="Yönetici PIN girin..."
                value={empPin}
                onChange={(e) => setEmpPin(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}
          {empMsg && (
            <div className={empMsg.type === 'err' ? 'form-error' : 'form-success'}>{empMsg.text}</div>
          )}
          {projects.length > 0 && (
            <div className="employee-project-picker">
              <div className="field-hint" style={{ marginBottom: 6 }}>
                Çalışanın görebileceği projeler (hiçbiri seçilmezse tüm projeler şifre-gizli açılır):
              </div>
              <div className="category-pills">
                {projects.map((p) => {
                  const selected = (settings.employeeMode?.allowedProjectIds ?? []).includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`category-pill ${selected ? 'active' : ''}`}
                      onClick={() => {
                        const prev = settings.employeeMode?.allowedProjectIds ?? [];
                        const nextIds = selected
                          ? prev.filter((id) => id !== p.id)
                          : [...prev, p.id];
                        void handleUpdateEmployeeMode({
                          enabled: Boolean(settings.employeeMode?.enabled),
                          allowedProjectIds: nextIds,
                        });
                      }}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
              <div className="about-title">MasterProAdmin v3.5</div>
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
