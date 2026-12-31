import { useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  History,
  Link2,
  Plus,
  RefreshCw,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { PROJECT_STATUS_META } from '../../shared/tracking';
import type {
  Project,
  ProjectClient,
  ProjectExtraLink,
  ProjectInput,
  ProjectLogEntry,
  ProjectRenewal,
  ProjectStatus,
  ProjectTask,
} from '../../shared/types';

type TrackingTab = 'tasks' | 'info' | 'logs' | 'notes';

interface ProjectTrackingModalProps {
  project: Project;
  initialTab?: TrackingTab;
  onClose: () => void;
  onSave: (id: string, input: ProjectInput) => Promise<void>;
  onOpenExternal: (url: string) => void;
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ProjectTrackingModal({
  project,
  initialTab = 'tasks',
  onClose,
  onSave,
  onOpenExternal,
}: ProjectTrackingModalProps) {
  const [activeTab, setActiveTab] = useState<TrackingTab>(initialTab);

  // Tasks
  const [tasks, setTasks] = useState<ProjectTask[]>(project.tasks ?? []);
  const [newTaskText, setNewTaskText] = useState('');

  const sanitizeDateValue = (raw?: string): string => {
    if (!raw) return '';
    const trimmed = raw.trim();
    const match = /^(\d+)-(\d{2})-(\d{2})$/.exec(trimmed);
    if (!match) return '';
    let [, year, month, day] = match;
    if (year.length > 4) {
      year = year.slice(-4);
    }
    const yNum = Number(year);
    if (yNum < 2000 || yNum > 2099) {
      return '';
    }
    return `${year.padStart(4, '0')}-${month}-${day}`;
  };

  // Status, Client & Renewals
  const [status, setStatus] = useState<ProjectStatus>(project.status ?? 'active');
  const [client, setClient] = useState<ProjectClient>(project.client ?? {});
  const [renewals, setRenewals] = useState<ProjectRenewal>(() => ({
    ...(project.renewals ?? {}),
    domainExpiry: sanitizeDateValue(project.renewals?.domainExpiry),
    hostingExpiry: sanitizeDateValue(project.renewals?.hostingExpiry),
    sslExpiry: sanitizeDateValue(project.renewals?.sslExpiry),
    paymentDue: sanitizeDateValue(project.renewals?.paymentDue),
  }));
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [inspectMsg, setInspectMsg] = useState<string | null>(null);

  const handleAutoInspect = async () => {
    setInspecting(true);
    setInspectMsg(null);
    try {
      const info = await window.masterAdmin.projects.inspectDomain(project.url);
      if (info.domainExpiry || info.sslExpiry) {
        setRenewals((r) => ({
          ...r,
          domainExpiry: info.domainExpiry || r.domainExpiry,
          sslExpiry: info.sslExpiry || r.sslExpiry,
        }));
        const found: string[] = [];
        if (info.domainExpiry) found.push(`Domain: ${info.domainExpiry}`);
        if (info.sslExpiry) found.push(`SSL: ${info.sslExpiry}`);
        setInspectMsg(`Otomatik bulundu: ${found.join(' · ')}`);
      } else {
        setInspectMsg('Bu alan adı için otomatik bitiş tarihi okunamadı (elle girebilirsiniz).');
      }
    } catch {
      setInspectMsg('Tarama sırasında bağlantı hatası oluştu.');
    } finally {
      setInspecting(false);
    }
  };

  // Logs
  const [logs, setLogs] = useState<ProjectLogEntry[]>(project.logs ?? []);
  const [newLogText, setNewLogText] = useState('');

  // Notes & Extra Links
  const [notes, setNotes] = useState(project.notes ?? '');
  const [extraLinks, setExtraLinks] = useState<ProjectExtraLink[]>(project.extraLinks ?? []);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openTaskCount = tasks.filter((t) => !t.done).length;

  const handleAddTask = () => {
    const text = newTaskText.trim();
    if (!text) return;
    setTasks((prev) => [{ id: uid(), text, done: false, createdAt: new Date().toISOString() }, ...prev]);
    setNewTaskText('');
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleRemoveTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddLog = () => {
    const text = newLogText.trim();
    if (!text) return;
    setLogs((prev) => [{ id: uid(), date: new Date().toISOString(), text }, ...prev]);
    setNewLogText('');
  };

  const handleRemoveLog = (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const handleAddLink = () => {
    const label = linkLabel.trim();
    const url = linkUrl.trim();
    if (!label || !url) return;
    setExtraLinks((prev) => [...prev, { id: uid(), label, url }]);
    setLinkLabel('');
    setLinkUrl('');
  };

  const handleCopy = (field: string, value?: string) => {
    if (!value) return;
    void navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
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
        status,
        client,
        renewals,
        tasks,
        logs,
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
        className="modal-card tracking-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h3>{project.name} — Proje Takibi</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="tracking-tabs">
          <button
            type="button"
            className={`tracking-tab ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <CheckSquare size={14} />
            <span>Görevler ({openTaskCount})</span>
          </button>
          <button
            type="button"
            className={`tracking-tab ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <CalendarClock size={14} />
            <span>Yenileme & Müşteri</span>
          </button>
          <button
            type="button"
            className={`tracking-tab ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            <History size={14} />
            <span>İşlem Geçmişi ({logs.length})</span>
          </button>
          <button
            type="button"
            className={`tracking-tab ${activeTab === 'notes' ? 'active' : ''}`}
            onClick={() => setActiveTab('notes')}
          >
            <StickyNote size={14} />
            <span>Notlar & Linkler</span>
          </button>
        </div>

        <div className="tracking-body">
          {activeTab === 'tasks' && (
            <div className="tracking-pane">
              <div className="inline-add-row">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Yeni görev ekle (ör. Ana sayfa bannerını güncelle)..."
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTask();
                    }
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!newTaskText.trim()}
                  onClick={handleAddTask}
                >
                  <Plus size={14} />
                  Ekle
                </button>
              </div>

              {tasks.length === 0 ? (
                <div className="tracking-empty">Bu proje için henüz görev eklenmedi.</div>
              ) : (
                <div className="task-list">
                  {tasks.map((task) => (
                    <div key={task.id} className={`task-row ${task.done ? 'done' : ''}`}>
                      <label className="task-check">
                        <input
                          type="checkbox"
                          checked={task.done}
                          onChange={() => handleToggleTask(task.id)}
                        />
                        <span>{task.text}</span>
                      </label>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => handleRemoveTask(task.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'info' && (
            <div className="tracking-pane">
              <div className="form-field">
                <label>Proje Durumu</label>
                <div className="category-pills">
                  {(Object.keys(PROJECT_STATUS_META) as ProjectStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`category-pill ${status === st ? 'active' : ''}`}
                      onClick={() => setStatus(st)}
                    >
                      {PROJECT_STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <div className="label-with-badge">
                  <label>Yenileme &amp; SSL Tarihleri</label>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={inspecting}
                    onClick={() => void handleAutoInspect()}
                  >
                    <RefreshCw size={12} className={inspecting ? 'spin' : ''} />
                    <span>{inspecting ? 'Taranıyor...' : 'SSL & Domain Otomatik Tara'}</span>
                  </button>
                </div>
                {inspectMsg && <div className="field-hint" style={{ color: 'var(--accent)', fontWeight: 600 }}>{inspectMsg}</div>}
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="ren-domain">Domain Bitiş Tarihi</label>
                  <input
                    id="ren-domain"
                    type="date"
                    min="2000-01-01"
                    max="2099-12-31"
                    className="form-input"
                    value={renewals.domainExpiry ?? ''}
                    onChange={(e) =>
                      setRenewals((r) => ({ ...r, domainExpiry: sanitizeDateValue(e.target.value) || e.target.value.slice(0, 10) }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ren-ssl">SSL Bitiş Tarihi</label>
                  <input
                    id="ren-ssl"
                    type="date"
                    min="2000-01-01"
                    max="2099-12-31"
                    className="form-input"
                    value={renewals.sslExpiry ?? ''}
                    onChange={(e) =>
                      setRenewals((r) => ({ ...r, sslExpiry: sanitizeDateValue(e.target.value) || e.target.value.slice(0, 10) }))
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="ren-hosting">Hosting Bitiş Tarihi</label>
                  <input
                    id="ren-hosting"
                    type="date"
                    min="2000-01-01"
                    max="2099-12-31"
                    className="form-input"
                    value={renewals.hostingExpiry ?? ''}
                    onChange={(e) =>
                      setRenewals((r) => ({ ...r, hostingExpiry: sanitizeDateValue(e.target.value) || e.target.value.slice(0, 10) }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ren-pay">Bakım / Ödeme Tarihi</label>
                  <input
                    id="ren-pay"
                    type="date"
                    min="2000-01-01"
                    max="2099-12-31"
                    className="form-input"
                    value={renewals.paymentDue ?? ''}
                    onChange={(e) =>
                      setRenewals((r) => ({ ...r, paymentDue: sanitizeDateValue(e.target.value) || e.target.value.slice(0, 10) }))
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="ren-mrr">Aylık / Dönemlik Ücret (₺)</label>
                  <input
                    id="ren-mrr"
                    type="number"
                    min="0"
                    step="50"
                    className="form-input"
                    placeholder="ör. 4500"
                    value={renewals.monthlyFee ?? ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      setRenewals((r) => ({
                        ...r,
                        monthlyFee: val === '' ? undefined : Math.max(0, Number(val)),
                      }));
                    }}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="ren-fee">Ücret / Paket Notu</label>
                  <input
                    id="ren-fee"
                    type="text"
                    className="form-input"
                    placeholder="ör. Aylık SEO + Bakım"
                    value={renewals.feeNote ?? ''}
                    onChange={(e) => setRenewals((r) => ({ ...r, feeNote: e.target.value }))}
                  />
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">Müşteri İletişim Bilgileri</div>
                <div className="form-field">
                  <label htmlFor="cli-name">Müşteri / Firma Adı</label>
                  <input
                    id="cli-name"
                    type="text"
                    className="form-input"
                    placeholder="ör. Ahmet Yılmaz / ABC İnşaat"
                    value={client.name ?? ''}
                    onChange={(e) => setClient((c) => ({ ...c, name: e.target.value }))}
                  />
                </div>
                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="cli-phone">Telefon / WhatsApp</label>
                    <div className="copy-input-row">
                      <input
                        id="cli-phone"
                        type="text"
                        className="form-input"
                        placeholder="05XX XXX XX XX"
                        value={client.phone ?? ''}
                        onChange={(e) => setClient((c) => ({ ...c, phone: e.target.value }))}
                      />
                      {client.phone && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Kopyala"
                          onClick={() => handleCopy('phone', client.phone)}
                        >
                          {copiedField === 'phone' ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="form-field">
                    <label htmlFor="cli-mail">E-posta</label>
                    <div className="copy-input-row">
                      <input
                        id="cli-mail"
                        type="email"
                        className="form-input"
                        placeholder="musteri@firma.com"
                        value={client.email ?? ''}
                        onChange={(e) => setClient((c) => ({ ...c, email: e.target.value }))}
                      />
                      {client.email && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Kopyala"
                          onClick={() => handleCopy('email', client.email)}
                        >
                          {copiedField === 'email' ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="tracking-pane">
              <div className="inline-add-row">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Yapılan işlemi kaydet (ör. SSL yenilendi, fiyatlar güncellendi)..."
                  value={newLogText}
                  onChange={(e) => setNewLogText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLog();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!newLogText.trim()}
                  onClick={handleAddLog}
                >
                  <Plus size={14} />
                  Kaydet
                </button>
              </div>

              {logs.length === 0 ? (
                <div className="tracking-empty">Henüz işlem kaydı eklenmedi.</div>
              ) : (
                <div className="log-list">
                  {logs.map((entry) => (
                    <div key={entry.id} className="log-row">
                      <span className="log-date">
                        {new Date(entry.date).toLocaleDateString('tr-TR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="log-text">{entry.text}</span>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => handleRemoveLog(entry.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="tracking-pane">
              <div className="form-field">
                <label htmlFor="project-notes">Proje Notları</label>
                <textarea
                  id="project-notes"
                  className="form-input notes-textarea"
                  rows={4}
                  placeholder="ör. Güncellemeden sonra Cloudflare cache temizle..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="settings-section">
                <div className="settings-section-title">
                  <Link2 size={14} />
                  <span>Ek Kısayol Linkleri</span>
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
                          onClick={() => setExtraLinks((prev) => prev.filter((l) => l.id !== link.id))}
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
            </div>
          )}
        </div>

        {error && <div className="form-error">{error}</div>}

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            İptal
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
