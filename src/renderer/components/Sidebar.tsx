import { useMemo, useState } from 'react';
import { modKey } from '../utils/platform';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Lock,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  StickyNote,
  Sun,
  Trash2,
} from 'lucide-react';
import type { PlanTier } from '../../shared/plans';
import type { Project, ThemeId, UptimeResult } from '../../shared/types';
import { useI18n } from '../i18n';
import { ProjectAvatar } from './ProjectAvatar';

interface SidebarProps {
  projects: Project[];
  openProjectIds: Set<string>;
  activeProjectId: string | null;
  hasPin: boolean;
  theme: ThemeId;
  cloudPlan?: PlanTier | null;
  cloudEmail?: string | null;
  uptimeById: Record<string, UptimeResult>;
  onOpenProject: (projectId: string) => void;
  onAddClick: () => void;
  onEditClick: (project: Project) => void;
  onDeleteClick: (project: Project) => void;
  onTogglePin: (projectId: string) => void;
  onNotesClick: (project: Project) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onReorder: (orderedIds: string[], movedId?: string, newCategory?: string) => void;
  onCheckUptime: () => void;
  onToggleTheme: () => void;
  onCloudClick: () => void;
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
  theme,
  cloudPlan,
  cloudEmail,
  uptimeById,
  onOpenProject,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onTogglePin,
  onNotesClick,
  onRenameCategory,
  onReorder,
  onCheckUptime,
  onToggleTheme,
  onCloudClick,
  onLockClick,
  onSettingsClick,
}: SidebarProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.url.toLowerCase().includes(q) ||
            p.notes.toLowerCase().includes(q),
        )
      : projects;
  }, [projects, query]);

  const pinnedProjects = useMemo(() => filtered.filter((p) => p.pinned), [filtered]);

  const grouped = useMemo(() => {
    const map = new Map<string, Project[]>();
    for (const p of filtered) {
      const cat = p.category || 'Genel';
      const list = map.get(cat) ?? [];
      list.push(p);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const isCheckingAny = useMemo(
    () => Object.values(uptimeById).some((u) => u.status === 'checking'),
    [uptimeById],
  );

  const toggleCategory = (cat: string) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const commitRename = () => {
    if (editingCat && editingCatValue.trim() && editingCatValue.trim() !== editingCat) {
      onRenameCategory(editingCat, editingCatValue.trim());
    }
    setEditingCat(null);
    setEditingCatValue('');
  };

  const handleDropOnProject = (targetProject: Project) => {
    if (!draggedId || draggedId === targetProject.id) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = projects.map((p) => p.id).filter((id) => id !== draggedId);
    const targetIdx = ids.indexOf(targetProject.id);
    ids.splice(targetIdx >= 0 ? targetIdx : ids.length, 0, draggedId);
    onReorder(ids, draggedId, targetProject.category);
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDropOnCategory = (category: string) => {
    if (!draggedId) return;
    const ids = projects.map((p) => p.id);
    onReorder(ids, draggedId, category);
    setDraggedId(null);
    setDragOverId(null);
  };

  const renderProjectRow = (project: Project, keyPrefix: string) => {
    const isOpen = openProjectIds.has(project.id);
    const isActive = project.id === activeProjectId;
    const uptime = uptimeById[project.id];
    const openTaskCount = (project.tasks ?? []).filter((t) => !t.done).length;
    const hasTracking = Boolean(
      openTaskCount > 0 ||
        project.notes?.trim() ||
        project.extraLinks?.length ||
        project.logs?.length,
    );

    let uptimeTitle = 'Durum bilinmiyor';
    if (uptime?.status === 'up') {
      uptimeTitle = `Çevrimiçi (${uptime.statusCode ?? 'OK'} • ${uptime.latencyMs ?? 0} ms)`;
    } else if (uptime?.status === 'down') {
      uptimeTitle = uptime.statusCode
        ? `Hata (HTTP ${uptime.statusCode})`
        : 'Erişilemiyor / Zaman aşımı';
    } else if (uptime?.status === 'checking') {
      uptimeTitle = 'Kontrol ediliyor...';
    }

    return (
      <div
        key={`${keyPrefix}-${project.id}`}
        draggable
        onDragStart={() => setDraggedId(project.id)}
        onDragOver={(e) => {
          e.preventDefault();
          if (dragOverId !== project.id) setDragOverId(project.id);
        }}
        onDragLeave={() => {
          if (dragOverId === project.id) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          handleDropOnProject(project);
        }}
        onDragEnd={() => {
          setDraggedId(null);
          setDragOverId(null);
        }}
        className={`project-item ${isActive ? 'active' : ''} ${dragOverId === project.id ? 'drag-over' : ''}`}
        onClick={() => onOpenProject(project.id)}
      >
        <div className="project-icon">
          <ProjectAvatar
            faviconUrl={project.faviconUrl}
            icon={project.icon}
            color={project.color}
          />
          <span
            className={`project-status-dot ${
              uptime?.status === 'down'
                ? 'down'
                : uptime?.status === 'up'
                  ? 'up'
                  : isOpen
                    ? 'open'
                    : ''
            }`}
            title={`${isOpen ? 'Sekme açık' : 'Kapalı'} • ${uptimeTitle}`}
          />
        </div>

        <div className="project-meta">
          <div className="project-name-row">
            <span className="project-name">{project.name}</span>
            {openTaskCount > 0 && (
              <span className="task-count-pill" title={`${openTaskCount} açık görev`}>
                {openTaskCount}
              </span>
            )}
            {uptime?.status === 'up' && typeof uptime.latencyMs === 'number' && (
              <span className="latency-pill" title={uptimeTitle}>
                {uptime.latencyMs}ms
              </span>
            )}
          </div>
          <div className="project-host">{getHostname(project.url)}</div>
        </div>

        <div className="project-actions">
          <button
            type="button"
            className={`icon-btn ${project.pinned ? 'pinned' : ''}`}
            title={project.pinned ? 'Sabitlemeyi kaldır' : 'Üste sabitle'}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(project.id);
            }}
          >
            <Star size={12} fill={project.pinned ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className={`icon-btn ${hasTracking ? 'has-note' : ''}`}
            title="Proje Takibi (Görevler, Yenileme, Müşteri, Notlar)"
            onClick={(e) => {
              e.stopPropagation();
              onNotesClick(project);
            }}
          >
            <StickyNote size={12} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Düzenle"
            onClick={(e) => {
              e.stopPropagation();
              onEditClick(project);
            }}
          >
            <Pencil size={12} />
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
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-row">
          <div className="brand-title">
            <span className="brand-logo" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                <defs>
                  <linearGradient id="ma-logo-grad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <rect width="28" height="28" rx="8" fill="url(#ma-logo-grad)" />
                <path
                  d="M7.5 20V8.5L14 15.2L20.5 8.5V20"
                  stroke="#ffffff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="brand-text">MasterProAdmin</span>
          </div>
          <div className="brand-actions">
            <button
              type="button"
              className="icon-btn"
              title="Tüm sitelerin canlı durumunu kontrol et"
              onClick={onCheckUptime}
            >
              <Activity size={14} className={isCheckingAny ? 'spin' : ''} />
            </button>
            <button type="button" className="btn-primary btn-sm" onClick={onAddClick}>
              <Plus size={14} />
              {t.add}
            </button>
          </div>
        </div>

        <div className="search-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder={t.sidebarSearchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="sidebar-list">
        {pinnedProjects.length > 0 && (
          <div className="category-group">
            <div className="category-header-row">
              <button
                type="button"
                className="category-header"
                onClick={() => toggleCategory('__pinned__')}
              >
                {collapsed.__pinned__ ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                <Star size={11} fill="currentColor" style={{ color: '#f59e0b' }} />
                <span>
                  {t.pinnedSection} ({pinnedProjects.length})
                </span>
              </button>
            </div>
            {!collapsed.__pinned__ && pinnedProjects.map((p) => renderProjectRow(p, 'pin'))}
          </div>
        )}

        {grouped.length === 0 ? (
          <div style={{ padding: '16px 8px', color: 'var(--text-muted)', textAlign: 'center' }}>
            {projects.length === 0 ? t.noProjectsSidebar : t.noMatchesSidebar}
          </div>
        ) : (
          grouped.map(([category, items]) => {
            const isCollapsed = Boolean(collapsed[category]);
            const isRenaming = editingCat === category;
            return (
              <div
                key={category}
                className="category-group"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnCategory(category);
                }}
              >
                <div className="category-header-row">
                  {isRenaming ? (
                    <div className="category-rename-box">
                      <input
                        className="category-rename-input"
                        value={editingCatValue}
                        onChange={(e) => setEditingCatValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setEditingCat(null);
                        }}
                        autoFocus
                      />
                      <button type="button" className="icon-btn" onClick={commitRename} title="Kaydet">
                        <Check size={12} />
                      </button>
                    </div>
                  ) : (
                    <>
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
                      <button
                        type="button"
                        className="icon-btn category-edit-btn"
                        title="Grubu yeniden adlandır"
                        onClick={() => {
                          setEditingCat(category);
                          setEditingCatValue(category);
                        }}
                      >
                        <Pencil size={11} />
                      </button>
                    </>
                  )}
                </div>

                {!isCollapsed && items.map((p) => renderProjectRow(p, 'cat'))}
              </div>
            );
          })
        )}
      </div>

      <div className="sidebar-cloud-bar">
        <button
          type="button"
          className={`sidebar-cloud-btn ${cloudEmail ? 'connected' : ''}`}
          onClick={onCloudClick}
        >
          <Cloud size={14} />
          <span className="sidebar-cloud-label">
            {cloudEmail ? cloudEmail : 'Bulut Giriş / Sync'}
          </span>
          {cloudPlan && <span className={`cloud-mini-pill ${cloudPlan}`}>{cloudPlan}</span>}
        </button>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-footer-btn"
          onClick={onLockClick}
          title={hasPin ? `${t.lock} (${modKey('L')})` : t.setupPin}
        >
          <Lock size={14} />
          <span>{hasPin ? t.lock : t.setupPin}</span>
        </button>
        <button
          type="button"
          className="sidebar-footer-btn"
          onClick={onSettingsClick}
          title={t.settings}
        >
          <Settings size={14} />
          <span>{t.settings}</span>
        </button>
        <button
          type="button"
          className="sidebar-theme-btn"
          onClick={onToggleTheme}
          title={theme === 'light' ? t.switchToDark : t.switchToLight}
        >
          {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
        </button>
      </div>
    </aside>
  );
}
