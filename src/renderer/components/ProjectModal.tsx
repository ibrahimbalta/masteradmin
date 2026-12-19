import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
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
  categories: string[];
  onClose: () => void;
  onSubmit: (input: ProjectInput) => Promise<void>;
}

export function ProjectModal({ initial, categories, onClose, onSubmit }: ProjectModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'Müşteri Projeleri');
  const [icon, setIcon] = useState(initial?.icon ?? '');
  const [color, setColor] = useState(initial?.color ?? PALETTE[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const allCategories = Array.from(new Set([...PRESET_CATEGORIES, ...categories]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ name, url, category, icon, color });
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
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h3>{initial ? 'Projeyi Düzenle' : 'Yeni Proje Ekle'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="form-field">
          <label htmlFor="project-name">Proje Adı</label>
          <input
            id="project-name"
            className="form-input"
            placeholder="ör. E-Ticaret Paneli"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="project-url">Admin Sayfa Linki (URL)</label>
          <input
            id="project-url"
            className="form-input"
            placeholder="https://site.com/admin"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="project-category">Grup / Kategori</label>
          <input
            id="project-category"
            className="form-input"
            list="category-options"
            placeholder="ör. Müşteri Projeleri, Kendi Projelerim..."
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
            <div className="color-palette">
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

        {error && <div className="form-error">{error}</div>}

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
