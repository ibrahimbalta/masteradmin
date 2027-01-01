import { useState, type FormEvent } from 'react';
import { Shield, Sparkles, X } from 'lucide-react';
import { PLATFORM_TEMPLATES, type PlatformTemplate } from '../../shared/platformTemplates';
import type { Project, ProjectInput } from '../../shared/types';

const PALETTE = [
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#06b6d4',
  '#6366f1',
];

const PRESET_CATEGORIES = [
  'Müşteri Projeleri',
  'Kendi Projelerim',
  'Sosyal Medya',
  'Test / Staging',
  'Genel',
];

interface ProjectModalProps {
  initial?: Project | null;
  template?: PlatformTemplate | null;
  categories: string[];
  onClose: () => void;
  onSubmit: (input: ProjectInput) => Promise<void>;
}

export function ProjectModal({ initial, template, categories, onClose, onSubmit }: ProjectModalProps) {
  const [name, setName] = useState(initial?.name ?? template?.defaultName ?? '');
  const [url, setUrl] = useState(initial?.url ?? template?.url ?? '');
  const [category, setCategory] = useState(
    initial?.category ?? template?.category ?? 'Müşteri Projeleri',
  );
  const [icon, setIcon] = useState(initial?.icon ?? template?.icon ?? '');
  const [color, setColor] = useState(initial?.color ?? template?.color ?? PALETTE[0]);
  const [proxyUrl, setProxyUrl] = useState(initial?.proxyUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const allCategories = Array.from(new Set([...PRESET_CATEGORIES, ...categories]));

  const applyTemplate = (tpl: PlatformTemplate) => {
    setName(tpl.defaultName);
    setUrl(tpl.url);
    setCategory(tpl.category);
    setIcon(tpl.icon);
    setColor(tpl.color);
    const nameInput = document.getElementById('project-name') as HTMLInputElement | null;
    if (nameInput) {
      nameInput.focus();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ name, url, category, icon, color, proxyUrl: proxyUrl.trim() });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kayıt sırasında hata oluştu.';
      setError(msg.replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card project-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-label={initial ? 'Projeyi Düzenle' : 'Yeni Proje Ekle'}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <div className="modal-header-text">
            <h3>{initial ? 'Projeyi Düzenle' : 'Yeni Proje / Hesap Ekle'}</h3>
            <span className="modal-header-sub">
              {initial
                ? 'Panel bağlantısını, kategoriyi veya izole proxy ayarını güncelleyin.'
                : 'Her proje kendi izole Chromium oturumunda çalışır.'}
            </span>
          </div>
          <button type="button" className="icon-btn" aria-label="Kapat" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-scroll-body">
          {!initial && (
            <div className="template-picker-box">
              <div className="template-picker-label">
                <Sparkles size={13} />
                <span>Hızlı Platform Şablonu</span>
              </div>
              <div className="template-picker-grid">
                {PLATFORM_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="template-chip"
                    onClick={() => applyTemplate(tpl)}
                  >
                    <span className="template-chip-dot" style={{ background: tpl.color }} />
                    <span>{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="project-name">Proje / Hesap Adı</label>
              <input
                id="project-name"
                className="form-input"
                placeholder="ör. E-Ticaret veya Instagram — @marka"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="project-url">Admin / Panel Linki (URL)</label>
              <input
                id="project-url"
                className="form-input"
                placeholder="https://site.com/admin"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="project-category">Grup / Kategori</label>
            <input
              id="project-category"
              className="form-input"
              list="category-options"
              placeholder="ör. Müşteri Projeleri, Sosyal Medya..."
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <datalist id="category-options">
              {allCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            <div className="category-pills">
              {PRESET_CATEGORIES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`category-pill ${category === preset ? 'active' : ''}`}
                  onClick={() => setCategory(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="project-icon">İkon (Emoji / Harf)</label>
              <input
                id="project-icon"
                className="form-input"
                maxLength={4}
                placeholder="Boşsa site logosu/harf"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>Renk</label>
              <div className="color-palette single-row">
                {PALETTE.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    className={`color-swatch ${color === swatch ? 'selected' : ''}`}
                    style={{ background: swatch }}
                    onClick={() => setColor(swatch)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="project-proxy" className="label-with-badge">
              <span>Proje Bazlı Proxy (İsteğe Bağlı)</span>
              <span className="mini-pro-tag">
                <Shield size={11} /> İzole IP
              </span>
            </label>
            <input
              id="project-proxy"
              className="form-input"
              placeholder="http://kullanici:sifre@ip:port veya socks5://ip:port"
              value={proxyUrl}
              onChange={(e) => setProxyUrl(e.target.value)}
            />
            <span className="field-hint">
              Çoklu sosyal medya veya reklam hesapları için yalnızca bu oturuma özel proxy atar. Boş bırakılırsa doğrudan bağlantı kullanılır.
            </span>
          </div>

          {error && <div className="form-error">{error}</div>}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            İptal
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Kaydediliyor...' : initial ? 'Güncelle' : 'Ekle ve Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
