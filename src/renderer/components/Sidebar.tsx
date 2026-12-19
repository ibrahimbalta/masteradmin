import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Pencil, Plus, Search, Settings, Trash2 } from 'lucide-react';
import type { Project } from '../../shared/types';

interface SidebarProps {
  projects: Project[];
  openProjectIds: Set<string>;
  activeProjectId: string | null;
  hasPin: boolean;
  onOpenProject: (projectId: string) => void;
  onAddClick: () => void;
  onEditClick: (project: Project) => void;
  onDeleteClick: (project: Project) => void;
  onLockClick: () => void;
  onSettingsClick: () => void;
}

function getHostname(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function Sidebar({
  projects,
  openProjectIds,
  activeProjectId,
  hasPin,
  onOpenProject,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onLockClick,
  onSettingsClick,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.url.toLowerCase().includes(q),
        )
      : projects;

    const map = new Map<string, Project[]>();
    for (const p of filtered) {
      const cat = p.category || 'Genel';
      const list = map.get(cat) ?? [];
      list.push(p);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [projects, query]);

  const toggleCategory = (cat: string) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-row">
          <div className="brand-title">
            <span className="brand-dot" />
            MasterAdmin
          </div>
          <button type="button" className="btn-primary" onClick={onAddClick}>
            <Plus size={14} />
            Proje Ekle
          </button>
        </div>

        <div className="search-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Proje veya URL ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="sidebar-list">
        {grouped.length === 0 ? (
          <div style={{ padding: '16px 8px', color: 'var(--text-muted)', textAlign: 'center' }}>
            {projects.length === 0
              ? 'Henüz proje eklenmedi.'
              : 'Aramayla eşleşen proje yok.'}
          </div>
        ) : (
          grouped.map(([category, items]) => {
            const isCollapsed = Boolean(collapsed[category]);
            return (
              <div key={category} className="category-group">
                <button
                  type="button"
                  className="category-header"
                  onClick={() => toggleCategory(category)}
                >
                  {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  <span>
                    {category} ({items.length})
                  </span>
                </button>

                {!isCollapsed &&
                  items.map((project) => {
                    const isOpen = openProjectIds.has(project.id);
                    const isActive = project.id === activeProjectId;
                    return (
                      <div
                        key={project.id}
                        className={`project-item ${isActive ? 'active' : ''}`}
                        onClick={() => onOpenProject(project.id)}
                      >
                        <div className="project-icon" style={{ background: project.color }}>
                          <span>{project.icon}</span>
                          <span
                            className={`project-status-dot ${isOpen ? 'open' : ''}`}
                            title={isOpen ? 'Sekme açık' : 'Kapalı'}
                          />
                        </div>

                        <div className="project-meta">
                          <div className="project-name">{project.name}</div>
                          <div className="project-host">{getHostname(project.url)}</div>
                        </div>

                        <div className="project-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Düzenle"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditClick(project);
                            }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Sil"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteClick(project);
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            );
          })
        )}
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-footer-btn"
          onClick={onLockClick}
          title={hasPin ? 'Uygulamayı kilitle (Ctrl+L)' : 'PIN kilidi oluştur'}
        >
          <Lock size={14} />
          <span>{hasPin ? 'Kilitle' : 'PIN Kur'}</span>
        </button>
        <button
          type="button"
          className="sidebar-footer-btn"
          onClick={onSettingsClick}
          title="Ayarlar"
        >
          <Settings size={14} />
          <span>Ayarlar</span>
        </button>
      </div>
    </aside>
  );
}
