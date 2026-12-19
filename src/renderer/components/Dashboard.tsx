import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  ExternalLink,
  FolderKanban,
  Plus,
  Search,
  User,
} from 'lucide-react';
import {
  getDashboardStats,
  getProjectRenewalAlerts,
  PROJECT_STATUS_META,
} from '../../shared/tracking';
import type { Project, ProjectStatus, UptimeResult } from '../../shared/types';
import { ProjectAvatar } from './ProjectAvatar';

interface DashboardProps {
  projects: Project[];
  uptimeById: Record<string, UptimeResult>;
  onOpenProject: (projectId: string) => void;
  onOpenTracking: (project: Project, initialTab?: 'tasks' | 'info' | 'logs' | 'notes') => void;
  onAddProject: () => void;
  onCheckUptime: () => void;
}

function formatDaysLeft(daysLeft: number): string {
  if (daysLeft < 0) return `${Math.abs(daysLeft)} gün geçti`;
  if (daysLeft === 0) return 'Bugün!';
  return `${daysLeft} gün kaldı`;
}

export function Dashboard({
  projects,
  uptimeById,
  onOpenProject,
  onOpenTracking,
  onAddProject,
  onCheckUptime,
}: DashboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const stats = useMemo(() => getDashboardStats(projects, uptimeById), [projects, uptimeById]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) set.add(p.category || 'Genel');
    return Array.from(set);
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (selectedCategory !== 'ALL' && (p.category || 'Genel') !== selectedCategory) return false;
      if (selectedStatus !== 'ALL' && p.status !== selectedStatus) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !(p.client?.name ?? '').toLowerCase().includes(q) &&
        !p.url.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, selectedCategory, selectedStatus, query]);

  const isChecking = Object.values(uptimeById).some((u) => u.status === 'checking');

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Proje Takip Panosu</h1>
          <p>Tüm projelerinin canlı durumu, yaklaşan yenilemeler ve bekleyen görevler tek ekranda.</p>
        </div>
        <div className="dashboard-header-actions">
          <button type="button" className="btn-secondary" onClick={onCheckUptime}>
            <Activity size={14} className={isChecking ? 'spin' : ''} />
            Durumları Kontrol Et
          </button>
          <button type="button" className="btn-primary" onClick={onAddProject}>
            <Plus size={14} />
            Yeni Proje Ekle
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FolderKanban size={18} />
          </div>
          <div>
            <div className="kpi-value">{stats.totalProjects}</div>
            <div className="kpi-label">Toplam Proje</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <Activity size={18} />
          </div>
          <div>
            <div className="kpi-value">
              {stats.upCount}
              {stats.downCount > 0 && <span className="kpi-down"> / {stats.downCount} kapalı</span>}
            </div>
            <div className="kpi-label">Çevrimiçi Site</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon amber">
            <CheckSquare size={18} />
          </div>
          <div>
            <div className="kpi-value">{stats.openTasksCount}</div>
            <div className="kpi-label">Bekleyen Görev</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className={`kpi-icon ${stats.upcomingRenewalsCount > 0 ? 'red' : 'purple'}`}>
            <CalendarClock size={18} />
          </div>
          <div>
            <div className="kpi-value">{stats.upcomingRenewalsCount}</div>
            <div className="kpi-label">Yaklaşan Yenileme (30g)</div>
          </div>
        </div>
      </div>

      {/* Upcoming Renewals Alert Strip */}
      {stats.upcomingRenewals.length > 0 && (
        <div className="renewals-strip">
          <div className="renewals-strip-title">
            <AlertTriangle size={15} />
            <span>Yaklaşan Domain / Hosting / Ödeme Tarihleri</span>
          </div>
          <div className="renewals-list">
            {stats.upcomingRenewals.map((alert) => {
              const proj = projects.find((p) => p.id === alert.projectId);
              return (
                <button
                  key={`${alert.projectId}-${alert.kind}`}
                  type="button"
                  className={`renewal-chip ${alert.severity}`}
                  onClick={() => proj && onOpenTracking(proj, 'info')}
                >
                  <strong>{alert.projectName}</strong>
                  <span>
                    {alert.kind}: {alert.date} ({formatDaysLeft(alert.daysLeft)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="dashboard-filters">
        <div className="search-box" style={{ maxWidth: 260 }}>
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Proje, müşteri veya URL ara..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`category-pill ${selectedCategory === 'ALL' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('ALL')}
          >
            Tümü ({projects.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          className="status-filter-select"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as ProjectStatus | 'ALL')}
        >
          <option value="ALL">Tüm Durumlar</option>
          {(Object.keys(PROJECT_STATUS_META) as ProjectStatus[]).map((st) => (
            <option key={st} value={st}>
              {PROJECT_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {/* Project Cards Grid */}
      {filtered.length === 0 ? (
        <div className="dashboard-empty">
          {projects.length === 0 ? (
            <>
              <h3>Henüz hiç proje eklemedin</h3>
              <p>İlk projeni ekleyerek hem admin panelini tek tıkla aç hem de görev ve yenileme tarihlerini takip et.</p>
              <button type="button" className="btn-primary" onClick={onAddProject}>
                <Plus size={14} />
                İlk Projeni Ekle
              </button>
            </>
          ) : (
            <p>Seçili filtrelere uyan proje bulunamadı.</p>
          )}
        </div>
      ) : (
        <div className="dash-grid">
          {filtered.map((project) => {
            const statusMeta = PROJECT_STATUS_META[project.status ?? 'active'];
            const uptime = uptimeById[project.id];
            const openTasks = (project.tasks ?? []).filter((t) => !t.done);
            const alerts = getProjectRenewalAlerts(project, 30);
            const lastLog = project.logs?.[0];

            return (
              <div key={project.id} className="dash-card">
                <div className="dash-card-top">
                  <div className="dash-card-title-row">
                    <div className="project-icon">
                      <ProjectAvatar
                        faviconUrl={project.faviconUrl}
                        icon={project.icon}
                        color={project.color}
                      />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="dash-card-name">{project.name}</div>
                      <div className="dash-card-cat">{project.category}</div>
                    </div>
                  </div>
                  <span
                    className="status-badge"
                    style={{ color: statusMeta.color, background: statusMeta.bg }}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <div className="dash-card-meta">
                  {project.client?.name && (
                    <span className="meta-pill">
                      <User size={11} />
                      {project.client.name}
                    </span>
                  )}
                  {uptime?.status === 'up' && (
                    <span className="meta-pill up">Çevrimiçi • {uptime.latencyMs ?? 0}ms</span>
                  )}
                  {uptime?.status === 'down' && (
                    <span className="meta-pill down">Erişilemiyor</span>
                  )}
                  {openTasks.length > 0 && (
                    <span className="meta-pill tasks">{openTasks.length} açık görev</span>
                  )}
                  {alerts[0] && (
                    <span className={`meta-pill ${alerts[0].severity}`}>
                      {alerts[0].kind}: {formatDaysLeft(alerts[0].daysLeft)}
                    </span>
                  )}
                </div>

                {lastLog && (
                  <div className="dash-last-log" title={lastLog.text}>
                    Son işlem: <strong>{lastLog.date.slice(0, 10)}</strong> — {lastLog.text}
                  </div>
                )}

                <div className="dash-card-actions">
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => onOpenProject(project.id)}
                  >
                    <ExternalLink size={13} />
                    Admin Paneli Aç
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => onOpenTracking(project, 'tasks')}
                  >
                    <ClipboardList size={13} />
                    Takip & Detay
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
