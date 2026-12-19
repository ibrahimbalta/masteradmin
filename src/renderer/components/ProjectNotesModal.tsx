import { useState, type FormEvent } from 'react';
import { ExternalLink, Link2, Plus, StickyNote, Trash2, X } from 'lucide-react';
import type { Project, ProjectExtraLink, ProjectInput } from '../../shared/types';

interface ProjectNotesModalProps {
  project: Project;
  onClose: () => void;
  onSave: (id: string, input: ProjectInput) => Promise<void>;
  onOpenExternal: (url: string) => void;
}

export function ProjectNotesModal({
  project,
  onClose,
  onSave,
  onOpenExternal,
}: ProjectNotesModalProps) {
  const [notes, setNotes] = useState(project.notes ?? '');
  const [extraLinks, setExtraLinks] = useState<ProjectExtraLink[]>(project.extraLinks ?? []);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAddLink = () => {
    const label = linkLabel.trim();
    const url = linkUrl.trim();
    if (!label || !url) return;
    setExtraLinks((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label, url },
    ]);
    setLinkLabel('');
    setLinkUrl('');
  };

  const handleRemoveLink = (id: string) => {
    setExtraLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave(project.id, {
        name: project.name,
        url: project.url,
        category: project.category,
        color: project.color,
        icon: project.icon,
        pinned: project.pinned,
        notes,
        extraLinks,
      });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kaydedilemedi.';
      setError(msg.replace(/^Error invoking remote method '[^']+':\s*Error:\s*/i, ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card settings-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h3>{project.name} — Notlar & Ek Linkler</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="form-field">
          <label htmlFor="project-notes" className="inline-label">
            <StickyNote size={13} />
            Proje Notları
          </label>
          <textarea
            id="project-notes"
            className="form-input notes-textarea"
            rows={5}
            placeholder="ör. Güncellemeden sonra Cloudflare cache temizle, yedek al..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="settings-section">
          <div className="settings-section-title">
            <Link2 size={14} />
            <span>Ek Kısayol Linkleri (Canlı Site, Hosting, Veritabanı...)</span>
          </div>

          {extraLinks.length > 0 && (
            <div className="extra-links-list">
              {extraLinks.map((link) => (
                <div key={link.id} className="extra-link-row">
                  <button
                    type="button"
                    className="extra-link-open"
                    onClick={() => onOpenExternal(link.url)}
                    title={link.url}
                  >
                    <ExternalLink size={13} />
                    <span className="extra-link-label">{link.label}</span>
                    <span className="extra-link-url">{link.url}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Linki sil"
                    onClick={() => handleRemoveLink(link.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="extra-link-add">
            <input
              type="text"
              className="form-input"
              placeholder="Etiket (ör. Canlı Site)"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddLink();
                }
              }}
            />
            <button
              type="button"
              className="btn-secondary"
              disabled={!linkLabel.trim() || !linkUrl.trim()}
              onClick={handleAddLink}
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            İptal
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
