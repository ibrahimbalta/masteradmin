import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Trash2, X } from 'lucide-react';
import type { Project, ProjectCredentials } from '../../shared/types';

interface CredentialModalProps {
  project: Project;
  employeeMode?: boolean;
  onClose: () => void;
  onSave: (projectId: string, creds: ProjectCredentials) => Promise<void>;
  onRemove: (projectId: string) => Promise<void>;
  onFillNow: (projectId: string, submit: boolean) => Promise<boolean>;
}

export function CredentialModal({
  project,
  employeeMode = false,
  onClose,
  onSave,
  onRemove,
  onFillNow,
}: CredentialModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [autoLogin, setAutoLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void window.masterAdmin.credentials.get(project.id).then((existing) => {
      if (!active) return;
      if (existing) {
        setUsername(existing.username);
        setPassword(existing.password);
        setAutoLogin(existing.autoLogin);
        setHasExisting(true);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [project.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave(project.id, { username, password, autoLogin });
      onClose();
      // Try filling immediately on the open login page
      setTimeout(() => {
        void onFillNow(project.id, autoLogin);
      }, 150);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kaydedilemedi.';
      setError(msg.replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, ''));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    try {
      await onRemove(project.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={16} />
            {project.name} — Giriş Bilgileri
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p className="settings-hint">
          Bilgiler Windows şifrelemesiyle (DPAPI) yalnızca bu bilgisayarda saklanır ve JSON
          yedeklerine dahil edilmez.
        </p>

        {employeeMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-success">
              <strong>Çalışan Modu (Şifre Gizli) Aktif:</strong> Şifreler gizlenir, ancak kayıtlı
              hesapla tek tıkla otomatik giriş yapabilirsiniz.
            </div>
            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Kapat
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  await onFillNow(project.id, true);
                  onClose();
                }}
              >
                <KeyRound size={14} />
                Şifreyi Görmeden Otomatik Giriş Yap
              </button>
            </div>
          </div>
        ) : loading ? (
          <div style={{ padding: 12, color: 'var(--text-muted)' }}>Yükleniyor...</div>
        ) : (
          <>
            <div className="form-field">
              <label htmlFor="cred-user">Kullanıcı Adı / E-posta</label>
              <input
                id="cred-user"
                className="form-input"
                placeholder="admin@site.com"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="cred-pass">Şifre</label>
              <div className="password-field">
                <input
                  id="cred-pass"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="icon-btn password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  title={showPassword ? 'Gizle' : 'Göster'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <label className="toggle-row">
              <input
                type="checkbox"
                checked={autoLogin}
                onChange={(e) => setAutoLogin(e.target.checked)}
              />
              <span>Login ekranı açıldığında otomatik doldur ve giriş yap</span>
            </label>

            {error && <div className="form-error">{error}</div>}

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <div>
                {hasExisting && (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={saving}
                    onClick={() => void handleRemove()}
                    style={{ color: '#f87171' }}
                  >
                    <Trash2 size={13} />
                    Şifreyi Sil
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn-secondary" onClick={onClose}>
                  İptal
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Kaydediliyor...' : 'Kaydet ve Doldur'}
                </button>
              </div>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
