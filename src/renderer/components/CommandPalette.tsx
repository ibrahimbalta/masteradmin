import { useEffect, useMemo, useState } from 'react';
import { Activity, Lock, Plus, Search, Settings } from 'lucide-react';
import type { Project } from '../../shared/types';
import { modKey } from '../utils/platform';
import { ProjectAvatar } from './ProjectAvatar';

interface CommandPaletteProps {
  projects: Project[];
  hasPin: boolean;
  onClose: () => void;
  onOpenProject: (projectId: string) => void;
  onAddProject: () => void;
  onCheckUptime: () => void;
  onLock: () => void;
  onOpenSettings: () => void;
}

interface PaletteItem {
  id: string;
  label: string;
  sub: string;
  kind: 'project' | 'action';
  project?: Project;
  run: () => void;
}

export function CommandPalette({
  projects,
  hasPin,
  onClose,
  onOpenProject,
  onAddProject,
  onCheckUptime,
  onLock,
  onOpenSettings,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    const projectItems: PaletteItem[] = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.url.toLowerCase().includes(q),
      )
      .map((p) => ({
        id: `proj-${p.id}`,
        label: p.name,
        sub: `${p.category} • ${p.url}`,
        kind: 'project',
        project: p,
        run: () => {
          onOpenProject(p.id);
          onClose();
        },
      }));

    const actions: PaletteItem[] = (
      [
        {
          id: 'act-add',
          label: 'Yeni Proje Ekle',
          sub: 'Yeni admin panel linki kaydet',
          kind: 'action',
          run: () => {
            onClose();
            onAddProject();
          },
        },
        {
          id: 'act-uptime',
          label: 'Tüm Site Durumlarını Kontrol Et',
          sub: 'Canlı uptime ve gecikme kontrolü',
          kind: 'action',
          run: () => {
            onCheckUptime();
            onClose();
          },
        },
        {
          id: 'act-lock',
          label: hasPin ? `Uygulamayı Kilitle (${modKey('L')})` : 'PIN Kilidi Oluştur',
          sub: hasPin ? 'Ekranı PIN ile kilitle' : 'Ayarlardan PIN belirle',
          kind: 'action',
          run: () => {
            onClose();
            onLock();
          },
        },
        {
          id: 'act-settings',
          label: 'Ayarlar & Yedekleme',
          sub: 'PIN, Sistem Tepsisi, JSON Dışa/İçe Aktar, Güncelleme',
          kind: 'action',
          run: () => {
            onClose();
            onOpenSettings();
          },
        },
      ] satisfies PaletteItem[]
    ).filter((a) => !q || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q));

    return [...projectItems, ...actions];
  }, [projects, query, hasPin, onClose, onOpenProject, onAddProject, onCheckUptime, onLock, onOpenSettings]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].run();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items, selectedIndex, onClose]);

  const renderActionIcon = (id: string) => {
    if (id === 'act-add') return <Plus size={14} />;
    if (id === 'act-uptime') return <Activity size={14} />;
    if (id === 'act-lock') return <Lock size={14} />;
    return <Settings size={14} />;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="palette-card" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Search size={16} className="palette-search-icon" />
          <input
            type="text"
            className="palette-input"
            placeholder="Proje ara veya komut çalıştır... (Esc ile kapat)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <kbd className="kbd-hint">{modKey('K')}</kbd>
        </div>

        <div className="palette-list">
          {items.length === 0 ? (
            <div className="palette-empty">Sonuç bulunamadı.</div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`palette-item ${idx === selectedIndex ? 'selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={item.run}
              >
                {item.kind === 'project' && item.project ? (
                  <ProjectAvatar
                    faviconUrl={item.project.faviconUrl}
                    icon={item.project.icon}
                    color={item.project.color}
                    size="sm"
                  />
                ) : (
                  <span className="palette-action-icon">{renderActionIcon(item.id)}</span>
                )}
                <div className="palette-item-text">
                  <div className="palette-item-label">{item.label}</div>
                  <div className="palette-item-sub">{item.sub}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
