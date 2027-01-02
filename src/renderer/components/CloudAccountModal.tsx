import { useState, type FormEvent } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Crown,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react';
import { PLAN_LIMITS } from '../../shared/plans';
import type { Project } from '../../shared/types';
import { CHECKOUT_URLS, cloudClient } from '../cloud/config';
import type { CloudSession } from '../cloud/supabaseSync';
import { useI18n } from '../i18n';

interface CloudAccountModalProps {
  session: CloudSession | null;
  projects: Project[];
  limitReached?: boolean;
  onClose: () => void;
  onSessionChange: (next: CloudSession | null) => void;
  onMergePulledProjects: (remoteProjects: Project[]) => Promise<number>;
}

export function CloudAccountModal({
  session,
  projects,
  limitReached = false,
  onClose,
  onSessionChange,
  onMergePulledProjects,
}: CloudAccountModalProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const next = await cloudClient.signIn(email.trim(), password);
        onSessionChange(next);
        setMsg({
          type: 'ok',
          text: isEn ? 'Signed in successfully.' : 'Giriş başarılı.',
        });
      } else {
        const res = await cloudClient.signUp(email.trim(), password, fullName.trim());
        if (res.needsConfirmation) {
          setMsg({
            type: 'ok',
            text: isEn
              ? 'Account created! Please check your email to confirm, then sign in.'
              : 'Hesap oluşturuldu! E-postanızdaki doğrulama bağlantısına tıklayıp giriş yapabilirsiniz.',
          });
          setMode('signin');
        } else if (res.session) {
          onSessionChange(res.session);
          setMsg({
            type: 'ok',
            text: isEn ? 'Account created and signed in.' : 'Hesabınız oluşturuldu ve giriş yapıldı.',
          });
        }
      }
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : isEn ? 'Authentication error.' : 'Giriş hatası.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePush = async () => {
    if (!session) return;
    setMsg(null);
    setBusy(true);
    try {
      await cloudClient.pushProjects(session, projects);
      setMsg({
        type: 'ok',
        text: isEn
          ? `${projects.length} projects synced to cloud.`
          : `${projects.length} proje buluta yüklendi.`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : isEn ? 'Sync failed.' : 'Yükleme başarısız.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePull = async () => {
    if (!session) return;
    setMsg(null);
    setBusy(true);
    try {
      const remote = await cloudClient.pullProjects(session);
      const changed = await onMergePulledProjects(remote);
      setMsg({
        type: 'ok',
        text: isEn
          ? `Pulled ${remote.length} cloud projects (${changed} added/updated).`
          : `Buluttan ${remote.length} proje alındı (${changed} eklendi/güncellendi).`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : isEn ? 'Pull failed.' : 'İndirme başarısız.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshPlan = async () => {
    if (!session) return;
    setMsg(null);
    setBusy(true);
    try {
      const refreshed = await cloudClient.refreshProfile(session);
      onSessionChange(refreshed);
      setMsg({
        type: 'ok',
        text: isEn ? `Plan updated: ${refreshed.plan.toUpperCase()}` : `Plan güncellendi: ${refreshed.plan.toUpperCase()}`,
      });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Hata',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = () => {
    cloudClient.clearSession();
    onSessionChange(null);
    setMsg(null);
  };

  const planInfo = session ? PLAN_LIMITS[session.plan] : PLAN_LIMITS.starter;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card cloud-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="cloud-modal-title">
            <Cloud size={18} />
            <h3>{isEn ? 'MasterProAdmin Cloud & Plan' : 'MasterProAdmin Bulut & Hesap'}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {limitReached && (
          <div className="cloud-limit-banner">
            <Crown size={16} />
            <div>
              <strong>
                {isEn
                  ? 'Free plan limit reached (5 projects)'
                  : 'Ücretsiz plan sınırına ulaştınız (5 proje)'}
              </strong>
              <p>
                {isEn
                  ? 'Upgrade to Pro or grab the limited Founding Lifetime Deal for unlimited projects, per-project proxy, Telegram alerts, and cloud sync.'
                  : 'Sınırsız proje, proje bazlı proxy, Telegram çökme uyarıları ve bulut senkronizasyonu için hemen yükseltin.'}
              </p>
            </div>
          </div>
        )}

        {(limitReached || session?.plan === 'starter') && (
          <div className="cloud-upgrade-grid">
            <button
              type="button"
              className="cloud-upgrade-card featured"
              onClick={() => void window.masterAdmin.shell.openExternal(CHECKOUT_URLS.founding)}
            >
              <span className="cloud-upgrade-tag">
                {isEn ? 'FOUNDING DEAL · FIRST 50' : 'KURUCU PAKET · İLK 50 KİŞİ'}
              </span>
              <span className="cloud-upgrade-price">
                {isEn ? '$49 once' : '₺1.490 tek sefer'}
              </span>
              <span className="cloud-upgrade-sub">
                {isEn
                  ? 'Lifetime Pro access · Unlimited projects · No monthly fees'
                  : 'Ömür boyu sınırsız Pro erişimi · Aylık ödeme yok'}
              </span>
            </button>

            <button
              type="button"
              className="cloud-upgrade-card"
              onClick={() => void window.masterAdmin.shell.openExternal(CHECKOUT_URLS.pro)}
            >
              <span className="cloud-upgrade-tag" style={{ color: 'var(--accent)' }}>
                {isEn ? 'PRO MONTHLY' : 'PRO AYLIK'}
              </span>
              <span className="cloud-upgrade-price">
                {isEn ? '$9 / mo' : '₺199 / ay'}
              </span>
              <span className="cloud-upgrade-sub">
                {isEn
                  ? 'Unlimited projects, proxy, Telegram alerts & cloud sync'
                  : 'Sınırsız proje, proxy, Telegram alarmı ve bulut senkron'}
              </span>
            </button>
          </div>
        )}

        {!session ? (
          <div className="cloud-auth-wrap">
            <div className="cloud-mode-tabs">
              <button
                type="button"
                className={`cloud-mode-tab ${mode === 'signin' ? 'active' : ''}`}
                onClick={() => {
                  setMode('signin');
                  setMsg(null);
                }}
              >
                {isEn ? 'Sign In' : 'Giriş Yap'}
              </button>
              <button
                type="button"
                className={`cloud-mode-tab ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setMsg(null);
                }}
              >
                {isEn ? 'Create Account' : 'Hesap Oluştur'}
              </button>
            </div>

            <form className="cloud-form" onSubmit={(e) => void handleAuthSubmit(e)}>
              {mode === 'signup' && (
                <div className="form-field">
                  <label htmlFor="cloud-name">{isEn ? 'Full Name' : 'Ad Soyad'}</label>
                  <input
                    id="cloud-name"
                    type="text"
                    className="form-input"
                    placeholder={isEn ? 'Jane Doe' : 'İbrahim Balta'}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="cloud-email">{isEn ? 'Email' : 'E-posta'}</label>
                <input
                  id="cloud-email"
                  type="email"
                  required
                  className="form-input"
                  placeholder="adiniz@ajans.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="cloud-pass">{isEn ? 'Password' : 'Şifre'}</label>
                <input
                  id="cloud-pass"
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {msg && <div className={`settings-msg ${msg.type}`}>{msg.text}</div>}

              <button type="submit" className="btn-primary" disabled={busy}>
                {busy
                  ? isEn
                    ? 'Please wait...'
                    : 'İşleniyor...'
                  : mode === 'signin'
                    ? isEn
                      ? 'Sign In'
                      : 'Giriş Yap'
                    : isEn
                      ? 'Create Account'
                      : 'Kayıt Ol'}
              </button>
            </form>
          </div>
        ) : (
          <div className="cloud-signed-in">
            <div className="cloud-profile-card">
              <div>
                <div className="cloud-email">{session.email}</div>
                <div className="cloud-plan-line">
                  <span className={`cloud-plan-badge ${session.plan}`}>
                    {session.plan.toUpperCase()}
                  </span>
                  <span className="cloud-limit-text">
                    {planInfo.maxProjects === null
                      ? isEn
                        ? 'Unlimited projects'
                        : 'Sınırsız proje'
                      : isEn
                        ? `${projects.length} / ${planInfo.maxProjects} projects`
                        : `${projects.length} / ${planInfo.maxProjects} proje`}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                title={isEn ? 'Refresh plan' : 'Planı yenile'}
                disabled={busy}
                onClick={() => void handleRefreshPlan()}
              >
                <RefreshCw size={14} className={busy ? 'spin' : ''} />
              </button>
            </div>

            <div className="cloud-sync-actions">
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() => void handlePush()}
              >
                <CloudUpload size={15} />
                <span>{isEn ? 'Upload to Cloud' : 'Buluta Yükle'}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={() => void handlePull()}
              >
                <CloudDownload size={15} />
                <span>{isEn ? 'Pull from Cloud' : 'Buluttan İndir'}</span>
              </button>
            </div>

            {msg && <div className={`settings-msg ${msg.type}`}>{msg.text}</div>}

            <div className="cloud-footer-actions">
              {session.plan === 'starter' && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    void window.masterAdmin.shell.openExternal(
                      'https://masteradmin-app.netlify.app/#pricing',
                    )
                  }
                >
                  <Crown size={14} />
                  <span>{isEn ? 'Upgrade to Pro' : "Pro'ya Yükselt"}</span>
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={handleSignOut}>
                <LogOut size={14} />
                <span>{isEn ? 'Sign Out' : 'Çıkış Yap'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
