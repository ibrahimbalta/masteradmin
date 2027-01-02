import { useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { PLATFORM_TEMPLATES, type PlatformTemplate } from '../../shared/platformTemplates';
import {
  computeProjectEffortSummaries,
  formatDuration,
  groupPresenceByProject,
} from '../../shared/teamAnalytics';
import {
  getDashboardStats,
  getProjectRenewalAlerts,
  PROJECT_STATUS_META,
} from '../../shared/tracking';
import type {
  Project,
  ProjectStatus,
  TeamActivityAction,
  TeamActivityLog,
  TeamMemberRecord,
  TeamPresenceItem,
  UptimeResult,
} from '../../shared/types';
import { buildWhatsAppUrl } from '../../shared/whatsapp';
import { useI18n } from '../i18n';
import { ProjectAvatar } from './ProjectAvatar';

type DashboardSubTab = 'projects' | 'tasks' | 'renewals' | 'team';
type ViewMode = 'grid' | 'table';
type SmartFilter = 'all' | 'down' | 'renewals' | 'tasks';
type SortMode = 'default' | 'name' | 'renewal' | 'tasks' | 'latency';

interface DashboardProps {
  projects: Project[];
  uptimeById: Record<string, UptimeResult>;
  cloudEmail?: string | null;
  teamMembers?: TeamMemberRecord[];
  teamPresence?: TeamPresenceItem[];
  teamActivityLogs?: TeamActivityLog[];
  revokedNotice?: string | null;
  onOpenProject: (projectId: string) => void;
  onOpenTracking: (project: Project, initialTab?: 'tasks' | 'info' | 'logs' | 'notes') => void;
  onOpenReport?: (project: Project) => void;
  onAddProject: () => void;
  onAddFromTemplate?: (template: PlatformTemplate) => void;
  onCheckUptime: () => void;
  onToggleTask?: (project: Project, taskId: string) => void;
  onQuickAddTask?: (project: Project, text: string) => void;
  onOpenCloud?: () => void;
  onRefreshTeam?: () => void;
  onInviteTeamMember?: (input: {
    email: string;
    displayName: string;
    role: 'member' | 'manager';
    allowedProjectIds: string[];
  }) => Promise<void>;
  onToggleTeamMemberStatus?: (memberId: string, status: 'active' | 'revoked') => Promise<void>;
  onRemoveTeamMember?: (memberId: string) => Promise<void>;
  onUpdateTeamMemberProjects?: (memberId: string, allowedProjectIds: string[]) => Promise<void>;
}

function getHostname(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function calcDaysUntil(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatActivityDate(raw?: string): string {
  if (!raw) return 'Kayıt';
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    }
  }
  return raw;
}

function KpiSparkline({ variant }: { variant: 'blue' | 'green' | 'amber' | 'rose' | 'purple' }) {
  const paths: Record<typeof variant, { stroke: string; fill: string }> = {
    blue: {
      stroke: 'M0 24 C18 22, 28 14, 46 16 C64 18, 76 8, 96 10 C110 11, 118 4, 128 3',
      fill: 'M0 24 C18 22, 28 14, 46 16 C64 18, 76 8, 96 10 C110 11, 118 4, 128 3 L128 32 L0 32 Z',
    },
    green: {
      stroke: 'M0 26 C20 20, 34 18, 52 13 C70 8, 86 12, 104 6 C114 3, 121 4, 128 2',
      fill: 'M0 26 C20 20, 34 18, 52 13 C70 8, 86 12, 104 6 C114 3, 121 4, 128 2 L128 32 L0 32 Z',
    },
    amber: {
      stroke: 'M0 20 C22 18, 36 24, 56 17 C76 10, 92 18, 110 13 C118 11, 123 14, 128 12',
      fill: 'M0 20 C22 18, 36 24, 56 17 C76 10, 92 18, 110 13 C118 11, 123 14, 128 12 L128 32 L0 32 Z',
    },
    rose: {
      stroke: 'M0 16 C18 18, 34 12, 54 18 C74 24, 92 11, 112 15 C120 17, 124 9, 128 8',
      fill: 'M0 16 C18 18, 34 12, 54 18 C74 24, 92 11, 112 15 C120 17, 124 9, 128 8 L128 32 L0 32 Z',
    },
    purple: {
      stroke: 'M0 22 C22 20, 38 14, 58 15 C78 16, 94 9, 112 10 C120 10, 124 7, 128 6',
      fill: 'M0 22 C22 20, 38 14, 58 15 C78 16, 94 9, 112 10 C120 10, 124 7, 128 6 L128 32 L0 32 Z',
    },
  };

  return (
    <svg
      className={`kpi-sparkline ${variant}`}
      viewBox="0 0 128 32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="kpi-sparkline-fill" d={paths[variant].fill} />
      <path className="kpi-sparkline-line" d={paths[variant].stroke} fill="none" />
    </svg>
  );
}

export function Dashboard({
  projects,
  uptimeById,
  cloudEmail,
  teamMembers = [],
  teamPresence = [],
  teamActivityLogs = [],
  revokedNotice,
  onOpenProject,
  onOpenTracking,
  onOpenReport,
  onAddProject,
  onAddFromTemplate,
  onCheckUptime,
  onToggleTask,
  onQuickAddTask,
  onOpenCloud,
  onRefreshTeam,
  onInviteTeamMember,
  onToggleTeamMemberStatus,
  onRemoveTeamMember,
  onUpdateTeamMemberProjects,
}: DashboardProps) {
  const { t } = useI18n();
  const [subTab, setSubTab] = useState<DashboardSubTab>('projects');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [smartFilter, setSmartFilter] = useState<SmartFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  // Team invite & project assignment picker state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'member' | 'manager'>('member');
  const [inviteFeedback, setInviteFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberDraftProjectIds, setMemberDraftProjectIds] = useState<string[]>([]);
  const [savingMemberProjects, setSavingMemberProjects] = useState(false);

  const openMemberInvite = (member: TeamMemberRecord) => {
    const namePart = member.displayName ? `Merhaba ${member.displayName},` : 'Merhaba,';
    const text = [
      namePart,
      '',
      'Seni MasterProAdmin ajans çalışma alanımıza ekledim.',
      'Başlamak için:',
      '1. Uygulamayı indir: https://masteradmin-app.netlify.app/#download',
      `2. Bulut bölümünden *${member.memberEmail}* e-postasıyla kayıt ol / giriş yap.`,
      '3. Buluttan İndir butonuna bastığında sana atanan projeler otomatik gelecektir.',
    ].join('\n');
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors on mobile webview
    }
    setInviteFeedback({
      ok: true,
      msg: `${member.displayName || member.memberEmail} için davet metni kopyalandı ve WhatsApp açılıyor.`,
    });
    void window.masterAdmin.shell.openExternal(buildWhatsAppUrl(undefined, text));
  };

  const openMemberProjectPicker = (member: TeamMemberRecord) => {
    if (editingMemberId === member.id) {
      setEditingMemberId(null);
      return;
    }
    setEditingMemberId(member.id);
    setMemberDraftProjectIds(
      member.allowedProjectIds.length > 0
        ? member.allowedProjectIds
        : projects.map((p) => p.id),
    );
  };

  const toggleDraftProject = (projectId: string) => {
    setMemberDraftProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId],
    );
  };

  const saveMemberProjects = async (memberId: string) => {
    if (!onUpdateTeamMemberProjects) return;
    setSavingMemberProjects(true);
    try {
      await onUpdateTeamMemberProjects(memberId, memberDraftProjectIds);
      setEditingMemberId(null);
      setInviteFeedback({ ok: true, msg: 'Üyenin proje yetkileri güncellendi.' });
    } catch (err) {
      setInviteFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Proje yetkileri kaydedilemedi.',
      });
    } finally {
      setSavingMemberProjects(false);
    }
  };

  const presenceByProject = useMemo(
    () => groupPresenceByProject(teamPresence, cloudEmail ?? undefined),
    [teamPresence, cloudEmail],
  );

  const effortSummaries = useMemo(
    () => computeProjectEffortSummaries(projects, teamActivityLogs),
    [projects, teamActivityLogs],
  );

  const totalMonthEffortSeconds = useMemo(
    () => effortSummaries.reduce((acc, s) => acc + s.totalSeconds, 0),
    [effortSummaries],
  );

  const actionLabel = (action: TeamActivityAction): string => {
    if (action === 'open') return 'Paneli açtı';
    if (action === 'close') return 'Oturumu kapattı';
    if (action === 'task_done') return 'Görev tamamladı';
    if (action === 'screenshot') return 'Ekran görüntüsü aldı';
    return 'Erişim iptal edildi';
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onInviteTeamMember) return;
    setInviting(true);
    setInviteFeedback(null);
    try {
      await onInviteTeamMember({
        email: inviteEmail,
        displayName: inviteName,
        role: inviteRole,
        allowedProjectIds: projects.map((p) => p.id),
      });
      setInviteEmail('');
      setInviteName('');
      setInviteFeedback({ ok: true, msg: 'Ekip üyesi eklendi ve yetkilendirildi.' });
    } catch (err) {
      setInviteFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Ekip üyesi eklenemedi.',
      });
    } finally {
      setInviting(false);
    }
  };

  // Tasks Center state
  const [quickTaskProjectId, setQuickTaskProjectId] = useState<string>('');
  const [quickTaskText, setQuickTaskText] = useState('');
  const [showCompletedTasks, setShowCompletedTasks] = useState(false);

  const formatDaysLeftLocal = (daysLeft: number): string => {
    if (daysLeft < 0) return t.daysOverdue(Math.abs(daysLeft));
    if (daysLeft === 0) return t.daysToday;
    return t.daysLeft(daysLeft);
  };

  const stats = useMemo(() => getDashboardStats(projects, uptimeById), [projects, uptimeById]);

  const derivedMetrics = useMemo(() => {
    const activeCount = projects.filter((p) => (p.status ?? 'active') === 'active').length;
    const checkedCount = stats.upCount + stats.downCount;
    const uptimePct =
      checkedCount > 0
        ? Math.round((stats.upCount / checkedCount) * 100)
        : projects.length > 0
          ? 100
          : 0;
    const projectsWithOpenTasks = projects.filter((p) =>
      (p.tasks ?? []).some((tk) => !tk.done),
    ).length;
    const projectsWithRenewals = projects.filter(
      (p) => getProjectRenewalAlerts(p, 30).length > 0,
    ).length;
    const urgentRenewals = stats.upcomingRenewals.filter(
      (a) => a.severity === 'expired' || a.severity === 'urgent',
    ).length;

    return {
      activeCount,
      uptimePct,
      projectsWithOpenTasks,
      projectsWithRenewals,
      urgentRenewals,
    };
  }, [projects, stats]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of projects) {
      const cat = p.category || 'Genel';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    if (!map.has('Sosyal Medya')) {
      map.set('Sosyal Medya', 0);
    }
    return Array.from(map.entries());
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (selectedCategory !== 'ALL' && (p.category || 'Genel') !== selectedCategory) return false;
      if (selectedStatus !== 'ALL' && p.status !== selectedStatus) return false;
      if (smartFilter === 'down' && uptimeById[p.id]?.status !== 'down') return false;
      if (smartFilter === 'renewals' && getProjectRenewalAlerts(p, 30).length === 0) return false;
      if (smartFilter === 'tasks' && !(p.tasks ?? []).some((tk) => !tk.done)) return false;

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

    if (sortMode === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortMode === 'name') {
        return a.name.localeCompare(b.name, 'tr');
      }
      if (sortMode === 'tasks') {
        const aTasks = (a.tasks ?? []).filter((tk) => !tk.done).length;
        const bTasks = (b.tasks ?? []).filter((tk) => !tk.done).length;
        return bTasks - aTasks;
      }
      if (sortMode === 'latency') {
        const aMs = uptimeById[a.id]?.latencyMs ?? Number.MAX_SAFE_INTEGER;
        const bMs = uptimeById[b.id]?.latencyMs ?? Number.MAX_SAFE_INTEGER;
        return aMs - bMs;
      }
      if (sortMode === 'renewal') {
        const aAlert = getProjectRenewalAlerts(a, 3650)[0]?.daysLeft ?? Number.MAX_SAFE_INTEGER;
        const bAlert = getProjectRenewalAlerts(b, 3650)[0]?.daysLeft ?? Number.MAX_SAFE_INTEGER;
        return aAlert - bAlert;
      }
      return 0;
    });
  }, [projects, selectedCategory, selectedStatus, smartFilter, sortMode, query, uptimeById]);

  // Global Tasks Center items
  const allTasks = useMemo(() => {
    const items: { project: Project; taskId: string; text: string; done: boolean }[] = [];
    for (const p of projects) {
      for (const tk of p.tasks ?? []) {
        if (!showCompletedTasks && tk.done) continue;
        items.push({ project: p, taskId: tk.id, text: tk.text, done: tk.done });
      }
    }
    return items.sort((a, b) => Number(a.done) - Number(b.done));
  }, [projects, showCompletedTasks]);

  // Global Renewals Calendar (all recorded dates across all projects)
  const allRenewals = useMemo(() => {
    const items: {
      project: Project;
      kind: 'Domain' | 'Hosting' | 'SSL' | 'Ödeme';
      date: string;
      daysLeft: number;
      severity: 'expired' | 'urgent' | 'soon' | 'safe';
      feeNote?: string;
    }[] = [];

    for (const p of projects) {
      const r = p.renewals;
      if (!r) continue;
      const pairs: [('Domain' | 'Hosting' | 'SSL' | 'Ödeme'), string | undefined][] = [
        ['Domain', r.domainExpiry],
        ['Hosting', r.hostingExpiry],
        ['SSL', r.sslExpiry],
        ['Ödeme', r.paymentDue],
      ];
      for (const [kind, date] of pairs) {
        if (!date) continue;
        const days = calcDaysUntil(date);
        if (days === null) continue;
        const severity =
          days < 0 ? 'expired' : days <= 7 ? 'urgent' : days <= 30 ? 'soon' : 'safe';
        items.push({ project: p, kind, date, daysLeft: days, severity, feeNote: r.feeNote });
      }
    }
    return items.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [projects]);

  const agencyRevenue = useMemo(() => {
    let totalMrr = 0;
    let overdueCount = 0;
    let dueSoonTotal = 0;
    for (const p of projects) {
      const fee = Number(p.renewals?.monthlyFee || 0);
      if (fee > 0) totalMrr += fee;
      if (p.renewals?.paymentDue) {
        const d = calcDaysUntil(p.renewals.paymentDue);
        if (d !== null && d < 0) overdueCount++;
        if (d !== null && d <= 30 && fee > 0) dueSoonTotal += fee;
      }
    }
    return { totalMrr, overdueCount, dueSoonTotal };
  }, [projects]);

  const telemetryOverview = useMemo(() => {
    const latencies: { name: string; ms: number; status: 'up' | 'down' }[] = [];
    let pendingCount = 0;
    for (const p of projects) {
      const u = uptimeById[p.id];
      if (!u || u.status === 'unknown' || u.status === 'checking') {
        pendingCount++;
      } else if (u.status === 'up' && typeof u.latencyMs === 'number') {
        latencies.push({ name: p.name, ms: u.latencyMs, status: 'up' });
      } else if (u.status === 'down') {
        latencies.push({ name: p.name, ms: 0, status: 'down' });
      }
    }
    const upLatencies = latencies.filter((l) => l.status === 'up' && l.ms > 0);
    const avgLatencyMs =
      upLatencies.length > 0
        ? Math.round(upLatencies.reduce((acc, item) => acc + item.ms, 0) / upLatencies.length)
        : 0;

    // Build real activity feed from project logs + live uptime events
    const feed: {
      id: string;
      project: Project;
      title: string;
      meta: string;
      tone: 'up' | 'down' | 'warn' | 'info';
    }[] = [];

    for (const p of projects) {
      const u = uptimeById[p.id];
      if (u?.status === 'down') {
        feed.push({
          id: `down-${p.id}`,
          project: p,
          title: `${p.name} erişilemiyor`,
          meta: 'Canlı Uptime',
          tone: 'down',
        });
      }
      if (p.logs && p.logs.length > 0) {
        const latest = p.logs[0];
        feed.push({
          id: `log-${p.id}-${latest.id}`,
          project: p,
          title: `${p.name}: ${latest.text}`,
          meta: formatActivityDate(latest.date),
          tone: 'info',
        });
      }
    }
    for (const r of allRenewals.slice(0, 3)) {
      if (r.daysLeft <= 30) {
        feed.push({
          id: `ren-${r.project.id}-${r.kind}`,
          project: r.project,
          title: `${r.project.name} · ${r.kind} (${formatDaysLeftLocal(r.daysLeft)})`,
          meta: r.date,
          tone: r.daysLeft <= 7 ? 'down' : 'warn',
        });
      }
    }
    if (feed.length === 0) {
      for (const p of projects.slice(0, 4)) {
        const u = uptimeById[p.id];
        feed.push({
          id: `proj-${p.id}`,
          project: p,
          title: `${p.name} izole oturum hazır`,
          meta: u?.status === 'up' && u.latencyMs ? `${u.latencyMs}ms · Çevrimiçi` : p.category,
          tone: u?.status === 'up' ? 'up' : 'info',
        });
      }
    }

    return {
      avgLatencyMs,
      pendingCount,
      latencyBars: upLatencies.slice(0, 7),
      activityFeed: feed.slice(0, 5),
    };
  }, [projects, uptimeById, allRenewals]);

  const openWhatsappPaymentReminder = (project: Project, kind: string, date: string) => {
    const feePart = project.renewals?.monthlyFee
      ? ` (₺${project.renewals.monthlyFee.toLocaleString('tr-TR')})`
      : project.renewals?.feeNote
        ? ` (${project.renewals.feeNote})`
        : '';
    const clientGreeting = project.client?.name ? `Merhaba ${project.client.name},` : 'Merhaba,';
    const text = [
      clientGreeting,
      '',
      `*${project.name}* projenizin *${kind}* tarihi (${date})${feePart} yaklaşmıştır.`,
      'Hizmetlerinizin kesintisiz devam etmesi için onayınızı veya ödeme bilginizi paylaşmanızı rica ederiz.',
      '',
      'İyi çalışmalar dileriz.',
    ].join('\n');
    void window.masterAdmin.shell.openExternal(buildWhatsAppUrl(project.client?.phone, text));
  };

  const isChecking = Object.values(uptimeById).some((u) => u.status === 'checking');
  const firstAlertProject = stats.upcomingRenewals[0]
    ? projects.find((p) => p.id === stats.upcomingRenewals[0].projectId)
    : undefined;

  const effectiveQuickProjectId = quickTaskProjectId || projects[0]?.id || '';

  const handleQuickTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickTaskText.trim();
    if (!trimmed || !effectiveQuickProjectId || !onQuickAddTask) return;
    const target = projects.find((p) => p.id === effectiveQuickProjectId);
    if (!target) return;
    onQuickAddTask(target, trimmed);
    setQuickTaskText('');
  };

  const severityLabel = (sev: 'expired' | 'urgent' | 'soon' | 'safe') => {
    if (sev === 'expired') return t.renewalExpired;
    if (sev === 'urgent') return t.renewalUrgent;
    if (sev === 'soon') return t.renewalSoon;
    return t.renewalSafe;
  };

  return (
    <div className="dashboard">
      <div className="dashboard-inner">
        {revokedNotice && (
          <div className="revoked-banner" role="alert">
            <ShieldOff size={16} />
            <span>{revokedNotice}</span>
          </div>
        )}

        {/* Hero Header */}
        <header className="dashboard-header">
          <div className="dashboard-title-block">
            <div className="dashboard-eyebrow">
              <Sparkles size={12} />
              <span>{t.liveCommandCenter}</span>
            </div>
            <h1>
              {t.dashboardTitleLead}{' '}
              <span className="dashboard-title-accent">{t.dashboardTitleAccent}</span>
            </h1>
            <p>{t.dashboardSubtitle}</p>
          </div>

          <div className="dashboard-header-actions">
            <div
              className={`dash-health-pill ${stats.downCount > 0 ? 'warn' : 'ok'}`}
              title="Canlı sistem erişilebilirlik özeti"
            >
              <span className="dash-health-dot" />
              <span>
                {stats.downCount > 0
                  ? `${stats.downCount} Site Erişilemiyor`
                  : 'Sistem Çalışıyor'}
              </span>
              {telemetryOverview.avgLatencyMs > 0 && (
                <span className="dash-health-ms">· {telemetryOverview.avgLatencyMs}ms</span>
              )}
            </div>
            <button type="button" className="btn-secondary btn-elevated" onClick={onCheckUptime}>
              <Activity size={14} className={isChecking ? 'spin' : ''} />
              <span>{isChecking ? t.checkingStatus : t.checkStatus}</span>
            </button>
            <button type="button" className="btn-primary btn-cta" onClick={onAddProject}>
              <Plus size={15} />
              <span>{t.addNewProject}</span>
            </button>
          </div>
        </header>

        {/* Quick Platform Launchpad Strip */}
        {onAddFromTemplate && (
          <section className="quick-launch-strip" aria-label="Hızlı Platform Şablonları">
            <div className="quick-launch-label">
              <Zap size={13} />
              <span>Hızlı Ekle:</span>
            </div>
            <div className="quick-launch-pills">
              {PLATFORM_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="quick-launch-pill"
                  onClick={() => onAddFromTemplate(tpl)}
                >
                  <span className="quick-launch-dot" style={{ background: tpl.color }} />
                  <span>+ {tpl.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* KPI Cards */}
        <section className="kpi-grid" aria-label={t.dashboard}>
          <button
            type="button"
            className="kpi-card kpi-blue kpi-clickable"
            onClick={() => {
              setSubTab('projects');
              setSmartFilter('all');
            }}
          >
            <div className="kpi-card-head">
              <div className="kpi-icon blue">
                <FolderKanban size={19} />
              </div>
              <span className="kpi-trend blue">
                {derivedMetrics.activeCount} {t.activeCount}
              </span>
            </div>
            <div className="kpi-body">
              <div className="kpi-value">{stats.totalProjects}</div>
              <div className="kpi-label">{t.totalProjects}</div>
            </div>
            <KpiSparkline variant="blue" />
          </button>

          <button
            type="button"
            className="kpi-card kpi-green kpi-clickable"
            onClick={() => {
              setSubTab('projects');
              setSmartFilter(stats.downCount > 0 ? 'down' : 'all');
            }}
          >
            <div className="kpi-card-head">
              <div className="kpi-icon green">
                <Globe size={19} />
              </div>
              <span className={`kpi-trend ${stats.downCount > 0 ? 'rose' : 'green'}`}>
                %{derivedMetrics.uptimePct}
              </span>
            </div>
            <div className="kpi-body">
              <div className="kpi-value">
                {stats.upCount}
                {stats.downCount > 0 && (
                  <span className="kpi-down">
                    {' '}
                    / {stats.downCount} {t.downCount}
                  </span>
                )}
              </div>
              <div className="kpi-label">{t.onlineSites}</div>
            </div>
            <KpiSparkline variant="green" />
          </button>

          <button
            type="button"
            className="kpi-card kpi-amber kpi-clickable"
            onClick={() => setSubTab('tasks')}
          >
            <div className="kpi-card-head">
              <div className="kpi-icon amber">
                <CheckSquare size={19} />
              </div>
              <span className={`kpi-trend ${stats.openTasksCount > 0 ? 'amber' : 'green'}`}>
                {stats.openTasksCount > 0
                  ? `${derivedMetrics.projectsWithOpenTasks} ${t.projectCount}`
                  : t.allDone}
              </span>
            </div>
            <div className="kpi-body">
              <div className="kpi-value">{stats.openTasksCount}</div>
              <div className="kpi-label">{t.pendingTasks}</div>
            </div>
            <KpiSparkline variant="amber" />
          </button>

          <button
            type="button"
            className={`kpi-card kpi-clickable ${
              stats.upcomingRenewalsCount > 0 ? 'kpi-rose' : 'kpi-purple'
            }`}
            onClick={() => setSubTab('renewals')}
          >
            <div className="kpi-card-head">
              <div className={`kpi-icon ${stats.upcomingRenewalsCount > 0 ? 'red' : 'purple'}`}>
                <CalendarClock size={19} />
              </div>
              <span
                className={`kpi-trend ${
                  derivedMetrics.urgentRenewals > 0
                    ? 'rose'
                    : stats.upcomingRenewalsCount > 0
                      ? 'amber'
                      : 'purple'
                }`}
              >
                {derivedMetrics.urgentRenewals > 0
                  ? `${derivedMetrics.urgentRenewals} ${t.urgentCount}`
                  : stats.upcomingRenewalsCount > 0
                    ? t.approaching
                    : t.upToDate}
              </span>
            </div>
            <div className="kpi-body">
              <div className="kpi-value">{stats.upcomingRenewalsCount}</div>
              <div className="kpi-label">{t.upcomingRenewals}</div>
            </div>
            <KpiSparkline variant={stats.upcomingRenewalsCount > 0 ? 'rose' : 'purple'} />
          </button>
        </section>

        {/* Sub-View Navigation Strip */}
        <nav className="dash-subtabs" aria-label="Pano Görünümleri">
          <button
            type="button"
            className={`dash-subtab ${subTab === 'projects' ? 'active' : ''}`}
            onClick={() => setSubTab('projects')}
          >
            <FolderKanban size={15} />
            <span>{t.tabProjects}</span>
            <span className="subtab-count">{projects.length}</span>
          </button>

          <button
            type="button"
            className={`dash-subtab ${subTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setSubTab('tasks')}
          >
            <CheckSquare size={15} />
            <span>{t.tabTasksCenter}</span>
            {stats.openTasksCount > 0 && (
              <span className="subtab-count amber">{stats.openTasksCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`dash-subtab ${subTab === 'renewals' ? 'active' : ''}`}
            onClick={() => setSubTab('renewals')}
          >
            <CalendarClock size={15} />
            <span>{t.tabRenewalsCenter}</span>
            {stats.upcomingRenewalsCount > 0 && (
              <span className="subtab-count rose">{stats.upcomingRenewalsCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`dash-subtab ${subTab === 'team' ? 'active' : ''}`}
            onClick={() => {
              setSubTab('team');
              onRefreshTeam?.();
            }}
          >
            <Users size={15} />
            <span>Ekip &amp; Efor</span>
            {(teamPresence.length > 0 || teamMembers.length > 0) && (
              <span className="subtab-count green">
                {teamPresence.length > 0 ? `${teamPresence.length} canlı` : teamMembers.length}
              </span>
            )}
          </button>
        </nav>

        {/* ==================== SUBTAB 1: PROJECTS ==================== */}
        {subTab === 'projects' && (
          <>
            {/* Upcoming Renewals Alert Strip */}
            {stats.upcomingRenewals.length > 0 && (
              <section className="renewals-strip" aria-label={t.renewalBannerTitle}>
                <div className="renewals-strip-main">
                  <div className="renewals-alert-icon">
                    <AlertTriangle size={18} />
                  </div>
                  <div className="renewals-strip-content">
                    <div className="renewals-strip-title">
                      <span>{t.renewalBannerTitle}</span>
                      <span className="renewals-count-badge">{stats.upcomingRenewals.length}</span>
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
                            <strong className="renewal-chip-name">{alert.projectName}</strong>
                            <span className="renewal-chip-detail">
                              {alert.kind}: {alert.date} ({formatDaysLeftLocal(alert.daysLeft)})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {firstAlertProject && (
                  <button
                    type="button"
                    className="renewals-cta-btn"
                    onClick={() => setSubTab('renewals')}
                  >
                    <span>{t.viewDetails}</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </section>
            )}

            {/* Unified Clean Filter Toolbar (Single Surface, Zero Duplicate Pills) */}
            <section className="dash-filter-card" aria-label={t.projects}>
              <div className="dash-filter-top">
                <div className="search-box dash-search-box">
                  <Search size={14} className="search-icon" />
                  <input
                    type="text"
                    className="search-input dash-search-input"
                    placeholder={t.searchProjectsPlaceholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      title={t.clearSearch}
                      onClick={() => setQuery('')}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div className="dash-filter-right">
                  <select
                    className="status-filter-select"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as ProjectStatus | 'ALL')}
                    aria-label="Proje Durumu"
                  >
                    <option value="ALL">{t.allStatuses}</option>
                    {(Object.keys(PROJECT_STATUS_META) as ProjectStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {t.statusLabels[st]}
                      </option>
                    ))}
                  </select>

                  <div className="sort-select-wrap">
                    <ArrowUpDown size={13} className="sort-icon" />
                    <select
                      className="status-filter-select sort-select"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      aria-label="Sıralama"
                    >
                      <option value="default">{t.sortDefault}</option>
                      <option value="name">{t.sortName}</option>
                      <option value="renewal">{t.sortRenewal}</option>
                      <option value="tasks">{t.sortTasks}</option>
                      <option value="latency">{t.sortLatency}</option>
                    </select>
                  </div>

                  <div className="view-toggle" role="group" aria-label="Görünüm Modu">
                    <button
                      type="button"
                      className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                      title={t.viewGrid}
                      onClick={() => setViewMode('grid')}
                    >
                      <LayoutGrid size={15} />
                    </button>
                    <button
                      type="button"
                      className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                      title={t.viewTable}
                      onClick={() => setViewMode('table')}
                    >
                      <List size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="dash-filter-bottom">
                <div className="filter-pills">
                  <button
                    type="button"
                    className={`category-pill ${
                      selectedCategory === 'ALL' && smartFilter === 'all' ? 'active' : ''
                    }`}
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSmartFilter('all');
                    }}
                  >
                    <span>{t.all}</span>
                    <span className="pill-count">{projects.length}</span>
                  </button>
                  {categoryCounts.map(([cat, count]) => (
                    <button
                      key={cat}
                      type="button"
                      className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setSmartFilter('all');
                      }}
                    >
                      <span>{cat}</span>
                      <span className="pill-count">{count}</span>
                    </button>
                  ))}
                </div>

                <div className="dash-filter-divider" aria-hidden="true" />

                <div className="smart-pills compact">
                  <button
                    type="button"
                    className={`smart-pill ${smartFilter === 'down' ? 'active' : ''}`}
                    onClick={() => setSmartFilter(smartFilter === 'down' ? 'all' : 'down')}
                  >
                    <span>{t.smartDown}</span>
                    {stats.downCount > 0 && (
                      <span className="smart-badge rose">{stats.downCount}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`smart-pill ${smartFilter === 'renewals' ? 'active' : ''}`}
                    onClick={() => setSmartFilter(smartFilter === 'renewals' ? 'all' : 'renewals')}
                  >
                    <span>{t.smartRenewals}</span>
                    {derivedMetrics.projectsWithRenewals > 0 && (
                      <span className="smart-badge amber">
                        {derivedMetrics.projectsWithRenewals}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`smart-pill ${smartFilter === 'tasks' ? 'active' : ''}`}
                    onClick={() => setSmartFilter(smartFilter === 'tasks' ? 'all' : 'tasks')}
                  >
                    <span>{t.smartOpenTasks}</span>
                    {derivedMetrics.projectsWithOpenTasks > 0 && (
                      <span className="smart-badge blue">
                        {derivedMetrics.projectsWithOpenTasks}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* 2-Column Command Center Workspace: Main Projects + Right Telemetry Rail */}
            <div className="dash-command-layout">
              <div className="dash-command-main">
                {/* Projects Empty / Grid / Table */}
                {filtered.length === 0 ? (
              <div className="dashboard-empty">
                {projects.length === 0 ? (
                  <>
                    <div className="dashboard-empty-icon">
                      <FolderKanban size={26} />
                    </div>
                    <h3>{t.noProjectsTitle}</h3>
                    <p>{t.noProjectsDesc}</p>
                    <button type="button" className="btn-primary btn-cta" onClick={onAddProject}>
                      <Plus size={14} />
                      {t.addFirstProject}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="dashboard-empty-icon">
                      <Search size={24} />
                    </div>
                    <h3>{t.noResultsTitle}</h3>
                    <p>{t.noResultsDesc}</p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setQuery('');
                        setSelectedCategory('ALL');
                        setSelectedStatus('ALL');
                        setSmartFilter('all');
                      }}
                    >
                      {t.resetFilters}
                    </button>
                  </>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              <section className="dash-grid" aria-label={t.projects}>
                {filtered.map((project) => {
                  const statusKey: ProjectStatus = project.status ?? 'active';
                  const statusMeta = PROJECT_STATUS_META[statusKey];
                  const uptime = uptimeById[project.id];
                  const allProjTasks = project.tasks ?? [];
                  const doneTasks = allProjTasks.filter((tk) => tk.done);
                  const openTasks = allProjTasks.filter((tk) => !tk.done);
                  const taskPct =
                    allProjTasks.length > 0
                      ? Math.round((doneTasks.length / allProjTasks.length) * 100)
                      : 0;
                  const alerts = getProjectRenewalAlerts(project, 30);
                  const lastLog = project.logs?.[0];
                  const host = getHostname(project.url);

                  return (
                    <article
                      key={project.id}
                      className={`dash-card dash-card-pro ${uptime?.status === 'down' ? 'is-down' : ''}`}
                      style={
                        { '--card-accent': project.color || 'var(--accent)' } as React.CSSProperties
                      }
                    >
                      <div className="dash-card-accent-bar" />
                      <div className="dash-card-glow" aria-hidden="true" />

                      <div className="dash-card-top">
                        <div className="dash-card-title-row">
                          <div className="dash-card-avatar">
                            <ProjectAvatar
                              faviconUrl={project.faviconUrl}
                              icon={project.icon}
                              color={project.color}
                            />
                          </div>
                          <div className="dash-card-heading">
                            <div className="dash-card-name" title={project.name}>
                              {project.name}
                            </div>
                            <div className="dash-card-sub">
                              <span className="dash-cat-tag">{project.category}</span>
                              {host && (
                                <span className="dash-card-host" title={project.url}>
                                  {host}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="dash-card-badges-right">
                          {presenceByProject[project.id]?.length > 0 && (
                            <span
                              className="presence-live-badge"
                              title={`Şu an açık: ${presenceByProject[project.id]
                                .map((pr) => pr.memberName || pr.memberEmail)
                                .join(', ')}`}
                            >
                              <span className="presence-live-dot" />
                              <span>
                                {presenceByProject[project.id][0].memberName ||
                                  presenceByProject[project.id][0].memberEmail.split('@')[0]}{' '}
                                açık
                              </span>
                            </span>
                          )}
                          {project.proxyUrl && (
                            <span className="proxy-badge" title={`İzole Proxy: ${project.proxyUrl}`}>
                              <Shield size={10} />
                              <span>Proxy</span>
                            </span>
                          )}
                          <span
                            className="status-badge"
                            style={{ color: statusMeta.color, background: statusMeta.bg }}
                          >
                            <span
                              className="status-badge-dot"
                              style={{ background: statusMeta.color }}
                            />
                            {t.statusLabels[statusKey]}
                          </span>
                        </div>
                      </div>

                      {/* Telemetry 3-column metrics strip */}
                      <div className="dash-card-telemetry">
                        <div className="telemetry-cell">
                          <span className="telemetry-lbl">Canlı Durum</span>
                          {uptime?.status === 'up' ? (
                            <span className="telemetry-val up">
                              <span className="live-dot up" />
                              {uptime.latencyMs ?? 0}ms
                            </span>
                          ) : uptime?.status === 'down' ? (
                            <span className="telemetry-val down">
                              <span className="live-dot down" />
                              {t.unreachable}
                            </span>
                          ) : uptime?.status === 'checking' ? (
                            <span className="telemetry-val checking">
                              <Activity size={11} className="spin" />
                              {t.checking}
                            </span>
                          ) : (
                            <span className="telemetry-val muted">Bekliyor</span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="telemetry-cell clickable"
                          onClick={() => onOpenTracking(project, 'tasks')}
                        >
                          <span className="telemetry-lbl">Görevler</span>
                          {allProjTasks.length > 0 ? (
                            <div className="telemetry-task-wrap">
                              <span className={`telemetry-val ${openTasks.length > 0 ? 'amber' : 'up'}`}>
                                {doneTasks.length}/{allProjTasks.length}
                              </span>
                              <span className="telemetry-bar">
                                <span
                                  className="telemetry-bar-fill"
                                  style={{ width: `${taskPct}%` }}
                                />
                              </span>
                            </div>
                          ) : (
                            <span className="telemetry-val muted">Yok</span>
                          )}
                        </button>

                        <button
                          type="button"
                          className="telemetry-cell clickable"
                          onClick={() => onOpenTracking(project, 'info')}
                        >
                          <span className="telemetry-lbl">SSL &amp; Yenileme</span>
                          {alerts[0] ? (
                            <span className={`telemetry-val ${alerts[0].severity}`}>
                              {formatDaysLeftLocal(alerts[0].daysLeft)}
                            </span>
                          ) : project.renewals?.sslExpiry ||
                            project.renewals?.domainExpiry ||
                            project.renewals?.hostingExpiry ? (
                            <span className="telemetry-val up">Geçerli SSL</span>
                          ) : (
                            <span className="telemetry-val muted">Tarih yok</span>
                          )}
                        </button>
                      </div>

                      {/* Uptime Health Bar */}
                      <div className="dash-card-uptime-bar" aria-hidden="true">
                        <div className="dash-uptime-track">
                          <div
                            className={`dash-uptime-fill ${
                              uptime?.status === 'down'
                                ? 'down'
                                : uptime?.status === 'up'
                                  ? 'up'
                                  : 'idle'
                            }`}
                            style={{
                              width:
                                uptime?.status === 'up'
                                  ? '100%'
                                  : uptime?.status === 'down'
                                    ? '18%'
                                    : '45%',
                            }}
                          />
                        </div>
                        <span
                          className={`dash-uptime-pct ${
                            uptime?.status === 'down'
                              ? 'down'
                              : uptime?.status === 'up'
                                ? 'up'
                                : ''
                          }`}
                        >
                          {uptime?.status === 'up'
                            ? '%100'
                            : uptime?.status === 'down'
                              ? '%0'
                              : '—'}
                        </span>
                      </div>

                      {(project.client?.name || lastLog) && (
                        <div className="dash-card-context">
                          {project.client?.name && (
                            <span className="context-client">
                              <User size={11} />
                              <span>{project.client.name}</span>
                            </span>
                          )}
                          {lastLog && (
                            <span className="context-log" title={lastLog.text}>
                              <Clock size={11} />
                              <span>{lastLog.text}</span>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="dash-card-actions dash-card-actions-pro">
                        <button
                          type="button"
                          className="btn-primary btn-card-primary"
                          onClick={() => onOpenProject(project.id)}
                        >
                          <ExternalLink size={13} />
                          <span>{t.openAdminPanel}</span>
                        </button>
                        {onOpenReport && (
                          <button
                            type="button"
                            className="btn-secondary btn-card-icon"
                            title="Tek Tıkla Müşteri Raporu (WhatsApp / PDF)"
                            onClick={() => onOpenReport(project)}
                          >
                            <FileText size={13} />
                            <span>Rapor</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-secondary btn-card-icon"
                          title={t.trackAndDetail}
                          onClick={() => onOpenTracking(project, 'tasks')}
                        >
                          <ClipboardList size={13} />
                          <span>Takip</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              /* High-Density Table View */
              <section className="dash-table-wrap" aria-label={t.viewTable}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>{t.colProject}</th>
                      <th>{t.colClient}</th>
                      <th>{t.colStatus}</th>
                      <th>{t.colUptime}</th>
                      <th>{t.colTasks}</th>
                      <th>{t.colRenewal}</th>
                      <th style={{ textAlign: 'right' }}>{t.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((project) => {
                      const statusKey: ProjectStatus = project.status ?? 'active';
                      const statusMeta = PROJECT_STATUS_META[statusKey];
                      const uptime = uptimeById[project.id];
                      const openTasks = (project.tasks ?? []).filter((tk) => !tk.done);
                      const alerts = getProjectRenewalAlerts(project, 30);

                      return (
                        <tr key={project.id}>
                          <td>
                            <div className="dt-proj-cell">
                              <ProjectAvatar
                                faviconUrl={project.faviconUrl}
                                icon={project.icon}
                                color={project.color}
                                size="sm"
                              />
                              <div className="dt-proj-text">
                                <span className="dt-proj-name">{project.name}</span>
                                <span className="dt-proj-sub">
                                  {project.category} · {getHostname(project.url)}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="dt-muted">{project.client?.name || '—'}</td>
                          <td>
                            <span
                              className="status-badge"
                              style={{ color: statusMeta.color, background: statusMeta.bg }}
                            >
                              <span
                                className="status-badge-dot"
                                style={{ background: statusMeta.color }}
                              />
                              {t.statusLabels[statusKey]}
                            </span>
                          </td>
                          <td>
                            {uptime?.status === 'up' ? (
                              <span className="meta-pill up">
                                <span className="live-dot up" />
                                {uptime.latencyMs ?? 0}ms
                              </span>
                            ) : uptime?.status === 'down' ? (
                              <span className="meta-pill down">
                                <span className="live-dot down" />
                                {t.unreachable}
                              </span>
                            ) : (
                              <span className="dt-muted">—</span>
                            )}
                          </td>
                          <td>
                            {openTasks.length > 0 ? (
                              <button
                                type="button"
                                className="meta-pill tasks clickable"
                                onClick={() => onOpenTracking(project, 'tasks')}
                              >
                                {openTasks.length}
                              </button>
                            ) : (
                              <span className="dt-muted">0</span>
                            )}
                          </td>
                          <td>
                            {alerts[0] ? (
                              <button
                                type="button"
                                className={`meta-pill ${alerts[0].severity} clickable`}
                                onClick={() => onOpenTracking(project, 'info')}
                              >
                                {alerts[0].kind}: {formatDaysLeftLocal(alerts[0].daysLeft)}
                              </button>
                            ) : (
                              <span className="dt-muted">—</span>
                            )}
                          </td>
                          <td>
                            <div className="dt-actions">
                              <button
                                type="button"
                                className="btn-primary btn-xs"
                                onClick={() => onOpenProject(project.id)}
                              >
                                <ExternalLink size={12} />
                                <span>{t.openAdminPanel}</span>
                              </button>
                              <button
                                type="button"
                                className="btn-secondary btn-xs"
                                onClick={() => onOpenTracking(project, 'tasks')}
                                title={t.trackAndDetail}
                              >
                                <ClipboardList size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}
              </div>

              {/* Right Telemetry Rail (System Health Donut + Live Activity + Agency Quick Card + Performance + Renewals) */}
              <aside className="dash-telemetry-rail" aria-label="Sistem Telemetrisi">
                {/* System Health Donut */}
                <section className="rail-card">
                  <div className="rail-card-head">
                    <div className="rail-card-title">
                      <Activity size={14} />
                      <span>Sistem Durumu</span>
                    </div>
                    <button
                      type="button"
                      className="insight-link-btn"
                      onClick={onCheckUptime}
                    >
                      Tara
                    </button>
                  </div>

                  <div className="donut-wrap">
                    <div className="donut-ring">
                      <svg viewBox="0 0 100 100" aria-hidden="true">
                        <circle className="donut-track" cx="50" cy="50" r="40" />
                        <circle
                          className={`donut-fill ${stats.downCount > 0 ? 'warn' : 'ok'}`}
                          cx="50"
                          cy="50"
                          r="40"
                          strokeDasharray={`${Math.round((derivedMetrics.uptimePct / 100) * 251.2)} 251.2`}
                        />
                      </svg>
                      <div className="donut-center">
                        <strong>%{derivedMetrics.uptimePct}</strong>
                        <span>Erişilebilirlik</span>
                      </div>
                    </div>

                    <div className="donut-legend">
                      <div className="donut-legend-row">
                        <span className="dl-dot ok" />
                        <span className="dl-lbl">Çalışıyor</span>
                        <strong>{stats.upCount}</strong>
                      </div>
                      <div className="donut-legend-row">
                        <span className="dl-dot idle" />
                        <span className="dl-lbl">Bekliyor</span>
                        <strong>{telemetryOverview.pendingCount}</strong>
                      </div>
                      <div className="donut-legend-row">
                        <span className="dl-dot down" />
                        <span className="dl-lbl">Hata</span>
                        <strong>{stats.downCount}</strong>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Live Activity Feed */}
                <section className="rail-card">
                  <div className="rail-card-head">
                    <div className="rail-card-title">
                      <Clock size={14} />
                      <span>Son Aktiviteler</span>
                    </div>
                    <span className="rail-count">{telemetryOverview.activityFeed.length}</span>
                  </div>

                  {telemetryOverview.activityFeed.length > 0 ? (
                    <div className="rail-activity-list">
                      {telemetryOverview.activityFeed.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="rail-activity-item"
                          onClick={() => onOpenTracking(item.project, 'logs')}
                        >
                          <span className={`rail-act-dot ${item.tone}`} />
                          <div className="rail-act-body">
                            <span className="rail-act-title">{item.title}</span>
                            <span className="rail-act-meta">{item.meta}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="insight-empty">Henüz aktivite kaydı yok.</div>
                  )}
                </section>

                {/* Agency MRR & 1-Click Report Executive Card */}
                <section className="rail-card rail-card-accent">
                  <div className="rail-card-head">
                    <div className="rail-card-title">
                      <Wallet size={14} />
                      <span>Ajans Özeti</span>
                    </div>
                    <span className="rail-pro-tag">v3.5</span>
                  </div>
                  <div className="rail-mrr-val">
                    {agencyRevenue.totalMrr > 0
                      ? `₺${agencyRevenue.totalMrr.toLocaleString('tr-TR')} / ay`
                      : `${projects.length} Aktif Panel`}
                  </div>
                  <p className="rail-mrr-sub">
                    {agencyRevenue.overdueCount > 0
                      ? `${agencyRevenue.overdueCount} müşterinin ödemesi gecikti — tek tıkla WhatsApp hatırlat.`
                      : 'Tek tıkla AI müşteri raporu oluşturun veya tahsilat takvimini yönetin.'}
                  </p>
                  <div className="rail-mrr-actions">
                    <button
                      type="button"
                      className="btn-primary btn-xs"
                      onClick={() => setSubTab('renewals')}
                    >
                      <CalendarClock size={12} />
                      <span>Tahsilat &amp; Takvim</span>
                    </button>
                    {onOpenReport && projects[0] && (
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => onOpenReport(projects[0])}
                      >
                        <FileText size={12} />
                        <span>AI Rapor</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Performance & Latency Overview (continues down in right column) */}
                {projects.length > 0 && (
                  <section className="rail-card">
                    <div className="insight-head">
                      <div>
                        <h3>Performans &amp; Yanıt Süresi</h3>
                        <p>
                          {telemetryOverview.avgLatencyMs > 0
                            ? `Ort. ${telemetryOverview.avgLatencyMs}ms (${stats.upCount} çevrimiçi)`
                            : 'Durum Kontrolü ile ölçün'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="insight-link-btn"
                        onClick={onCheckUptime}
                      >
                        <Activity size={12} className={isChecking ? 'spin' : ''} />
                        <span>Yenile</span>
                      </button>
                    </div>

                    {telemetryOverview.latencyBars.length > 0 ? (
                      <div className="latency-bars">
                        {telemetryOverview.latencyBars.map((bar) => {
                          const maxMs = Math.max(
                            ...telemetryOverview.latencyBars.map((b) => b.ms),
                            300,
                          );
                          const pct = Math.max(14, Math.min(100, Math.round((bar.ms / maxMs) * 100)));
                          const tone = bar.ms > 800 ? 'warn' : 'ok';
                          return (
                            <div key={bar.name} className="latency-bar-row">
                              <span className="latency-bar-name" title={bar.name}>
                                {bar.name}
                              </span>
                              <div className="latency-bar-track">
                                <div
                                  className={`latency-bar-fill ${tone}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="latency-bar-ms">{bar.ms}ms</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="insight-empty">
                        Henüz canlı yanıt ölçümü yok. Üstteki <strong>Durum Kontrolü</strong> ile tüm
                        siteleri anında tarayabilirsiniz.
                      </div>
                    )}
                  </section>
                )}

                {/* Upcoming Renewals (continues down in right column) */}
                {projects.length > 0 && (
                  <section className="rail-card">
                    <div className="insight-head">
                      <div>
                        <h3>Yaklaşan Yenilemeler</h3>
                        <p>Domain, hosting, SSL ve ödeme</p>
                      </div>
                      <button
                        type="button"
                        className="insight-link-btn"
                        onClick={() => setSubTab('renewals')}
                      >
                        <span>Tümü</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>

                    {allRenewals.length > 0 ? (
                      <div className="insight-renewals-list">
                        {allRenewals.slice(0, 4).map((item) => (
                          <button
                            key={`${item.project.id}-${item.kind}-${item.date}`}
                            type="button"
                            className="insight-renewal-row"
                            onClick={() => onOpenTracking(item.project, 'info')}
                          >
                            <div className="insight-renewal-left">
                              <strong>{item.project.name}</strong>
                              <span>
                                {item.kind} · {item.date}
                              </span>
                            </div>
                            <span
                              className={`insight-days-pill ${
                                item.severity === 'safe' ? 'ok' : item.severity
                              }`}
                            >
                              {formatDaysLeftLocal(item.daysLeft)}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="insight-empty">
                        Kayıtlı yenileme tarihi bulunmuyor.
                      </div>
                    )}
                  </section>
                )}

                {/* Team Members & Assigned Projects Card (fills right rail cleanly) */}
                <section className="rail-card">
                  <div className="rail-card-head">
                    <div className="rail-card-title">
                      <Users size={14} />
                      <span>Çalışan Ekip &amp; Projeler</span>
                    </div>
                    <button
                      type="button"
                      className="insight-link-btn"
                      onClick={() => {
                        setSubTab('team');
                        onRefreshTeam?.();
                      }}
                    >
                      <span>Yönet</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  {teamMembers.length > 0 ? (
                    <div className="rail-team-list">
                      {teamMembers.map((m) => {
                        const liveSessions = teamPresence.filter(
                          (pr) =>
                            pr.memberEmail.trim().toLowerCase() ===
                            m.memberEmail.trim().toLowerCase(),
                        );
                        const assignedProjects =
                          m.allowedProjectIds.length > 0
                            ? projects.filter((p) => m.allowedProjectIds.includes(p.id))
                            : projects;
                        const assignedNames = assignedProjects.map((p) => p.name);
                        const previewText =
                          liveSessions.length > 0
                            ? `Şu an açık: ${liveSessions.map((s) => s.projectName).join(', ')}`
                            : assignedNames.length === 0
                              ? 'Atanan proje yok'
                              : assignedNames.length <= 3
                                ? assignedNames.join(', ')
                                : `${assignedNames.slice(0, 2).join(', ')} +${assignedNames.length - 2} proje`;

                        return (
                          <button
                            key={m.id}
                            type="button"
                            className={`rail-team-row ${m.status === 'revoked' ? 'is-revoked' : ''}`}
                            onClick={() => {
                              setSubTab('team');
                              onRefreshTeam?.();
                            }}
                          >
                            <span
                              className={`rail-act-dot ${
                                m.status === 'revoked'
                                  ? 'down'
                                  : liveSessions.length > 0
                                    ? 'up'
                                    : 'info'
                              }`}
                            />
                            <div className="rail-team-body">
                              <div className="rail-team-top">
                                <strong>{m.displayName || m.memberEmail.split('@')[0]}</strong>
                                <span
                                  className={`rail-team-badge ${
                                    m.status === 'revoked'
                                      ? 'revoked'
                                      : liveSessions.length > 0
                                        ? 'live'
                                        : 'ok'
                                  }`}
                                >
                                  {m.status === 'revoked'
                                    ? 'Kapalı'
                                    : liveSessions.length > 0
                                      ? 'Canlı'
                                      : `${assignedProjects.length} proje`}
                                </span>
                              </div>
                              <span
                                className={`rail-team-projects ${
                                  liveSessions.length > 0 ? 'live' : ''
                                }`}
                                title={assignedNames.join(', ')}
                              >
                                {previewText}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="insight-empty">
                      Henüz ekip üyesi eklenmemiş. <strong>Yönet</strong> üzerinden çalışan ekleyip
                      proje atayabilirsiniz.
                    </div>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}

        {/* ==================== SUBTAB 2: GLOBAL TASKS CENTER ==================== */}
        {subTab === 'tasks' && (
          <section className="center-panel" aria-label={t.tabTasksCenter}>
            {onQuickAddTask && projects.length > 0 && (
              <form className="quick-task-bar" onSubmit={handleQuickTaskSubmit}>
                <select
                  className="status-filter-select quick-task-select"
                  value={effectiveQuickProjectId}
                  onChange={(e) => setQuickTaskProjectId(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  className="search-input dash-search-input quick-task-input"
                  placeholder={t.quickAddTaskPlaceholder}
                  value={quickTaskText}
                  onChange={(e) => setQuickTaskText(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn-primary btn-cta"
                  disabled={!quickTaskText.trim()}
                >
                  <Plus size={14} />
                  <span>{t.add}</span>
                </button>
              </form>
            )}

            <div className="center-toolbar">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={showCompletedTasks}
                  onChange={(e) => setShowCompletedTasks(e.target.checked)}
                />
                <span>{t.showCompleted}</span>
              </label>
            </div>

            {allTasks.length === 0 ? (
              <div className="dashboard-empty">
                <div className="dashboard-empty-icon">
                  <CheckCircle2 size={26} />
                </div>
                <h3>{t.noOpenTasksTitle}</h3>
                <p>{t.noOpenTasksDesc}</p>
              </div>
            ) : (
              <div className="global-task-list">
                {allTasks.map(({ project, taskId, text, done }) => (
                  <div
                    key={`${project.id}-${taskId}`}
                    className={`global-task-row ${done ? 'done' : ''}`}
                  >
                    <button
                      type="button"
                      className={`gt-check ${done ? 'checked' : ''}`}
                      onClick={() => onToggleTask?.(project, taskId)}
                      title={t.save}
                    >
                      <CheckCircle2 size={16} />
                    </button>
                    <div className="gt-body">
                      <span className="gt-text">{text}</span>
                      <div className="gt-meta">
                        <ProjectAvatar
                          faviconUrl={project.faviconUrl}
                          icon={project.icon}
                          color={project.color}
                          size="sm"
                        />
                        <span>{project.name}</span>
                        {project.client?.name && <span>· {project.client.name}</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary btn-xs"
                      onClick={() => onOpenTracking(project, 'tasks')}
                    >
                      {t.trackAndDetail}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ==================== SUBTAB 3: RENEWALS CALENDAR ==================== */}
        {subTab === 'renewals' && (
          <section className="center-panel" aria-label={t.tabRenewalsCenter}>
            {/* Agency Revenue & Collections Summary Bar */}
            <div className="mrr-summary-strip">
              <div className="mrr-stat">
                <span className="mrr-lbl">
                  <Wallet size={13} /> Aylık Düzenli Gelir (MRR)
                </span>
                <strong className="mrr-val">₺{agencyRevenue.totalMrr.toLocaleString('tr-TR')}</strong>
              </div>
              <div className="mrr-stat">
                <span className="mrr-lbl">30 Gün İçinde Tahsilat</span>
                <strong className="mrr-val accent">
                  ₺{agencyRevenue.dueSoonTotal.toLocaleString('tr-TR')}
                </strong>
              </div>
              <div className="mrr-stat">
                <span className="mrr-lbl">Geciken Ödeme</span>
                <strong className={`mrr-val ${agencyRevenue.overdueCount > 0 ? 'danger' : ''}`}>
                  {agencyRevenue.overdueCount} müşteri
                </strong>
              </div>
            </div>

            {allRenewals.length === 0 ? (
              <div className="dashboard-empty">
                <div className="dashboard-empty-icon">
                  <CalendarClock size={26} />
                </div>
                <h3>{t.noRenewalsTitle}</h3>
                <p>{t.noRenewalsDesc}</p>
              </div>
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>{t.colProject}</th>
                      <th>{t.colRenewal}</th>
                      <th>{t.colStatus}</th>
                      <th>{t.colClient}</th>
                      <th style={{ textAlign: 'right' }}>{t.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allRenewals.map((item) => (
                      <tr key={`${item.project.id}-${item.kind}-${item.date}`}>
                        <td>
                          <div className="dt-proj-cell">
                            <ProjectAvatar
                              faviconUrl={item.project.faviconUrl}
                              icon={item.project.icon}
                              color={item.project.color}
                              size="sm"
                            />
                            <div className="dt-proj-text">
                              <span className="dt-proj-name">{item.project.name}</span>
                              <span className="dt-proj-sub">{getHostname(item.project.url)}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="dt-proj-text">
                            <span className="dt-proj-name">
                              {item.kind} · {item.date}
                            </span>
                            {item.feeNote && <span className="dt-proj-sub">{item.feeNote}</span>}
                          </div>
                        </td>
                        <td>
                          <span className={`meta-pill ${item.severity === 'safe' ? 'up' : item.severity}`}>
                            {severityLabel(item.severity)} · {formatDaysLeftLocal(item.daysLeft)}
                          </span>
                        </td>
                        <td className="dt-muted">{item.project.client?.name || '—'}</td>
                        <td>
                          <div className="dt-actions">
                            <button
                              type="button"
                              className="btn-secondary btn-xs"
                              style={{ color: '#10b981', borderColor: 'rgba(16,185,129,0.35)' }}
                              title="Müşteriye WhatsApp yenileme/ödeme hatırlatması gönder"
                              onClick={() => openWhatsappPaymentReminder(item.project, item.kind, item.date)}
                            >
                              <MessageCircle size={12} />
                              <span>WhatsApp Hatırlat</span>
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-xs"
                              onClick={() => onOpenTracking(item.project, 'info')}
                            >
                              {t.editInfo}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ==================== SUBTAB 4: TEAM, PRESENCE, KILL SWITCH & EFFORT ==================== */}
        {subTab === 'team' && (
          <section className="center-panel team-suite" aria-label="Ekip ve Efor Merkezi">
            <div className="team-suite-head">
              <div>
                <h2 className="team-suite-title">Ajans Ekip Komuta &amp; Efor Merkezi</h2>
                <p className="team-suite-sub">
                  Canlı panel çakışma önleme, uzaktan erişim iptali (Kill Switch), ekip aktivite kaydı
                  ve müşteri bazlı otomatik saatlik kârlılık takibi.
                </p>
              </div>
              <div className="team-suite-head-actions">
                {cloudEmail ? (
                  <button type="button" className="btn-secondary btn-xs" onClick={onRefreshTeam}>
                    <RefreshCw size={13} />
                    <span>Canlı Yenile</span>
                  </button>
                ) : (
                  onOpenCloud && (
                    <button type="button" className="btn-primary btn-xs" onClick={onOpenCloud}>
                      <Users size={13} />
                      <span>Bulut Ekibini Bağla</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {/* 1. Live Presence Strip ("Who is currently inside which panel?") */}
            <div className="team-panel-card">
              <div className="team-card-head">
                <div className="team-card-title">
                  <span className="presence-live-dot" />
                  <span>Şu An Kim Hangi Panelde? (Çakışma Önleme)</span>
                </div>
                <span className="rail-count">{teamPresence.length} aktif oturum</span>
              </div>
              {teamPresence.length > 0 ? (
                <div className="presence-chips">
                  {teamPresence.map((pr) => (
                    <div
                      key={`${pr.memberEmail}-${pr.projectId}`}
                      className="presence-chip-card"
                    >
                      <span className="presence-live-dot" />
                      <strong>{pr.memberName || pr.memberEmail.split('@')[0]}</strong>
                      <span className="presence-arrow">→</span>
                      <span className="presence-proj">{pr.projectName}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="insight-empty">
                  Şu an başka bir ekip üyesinin açık oturumu görünmüyor. Ekip üyeleri bir paneli
                  açtığında hem burada hem de ilgili proje kartının üzerinde canlı görünür.
                </div>
              )}
            </div>

            <div className="team-two-col">
              {/* 2. Team Members & 1-Click Remote Kill Switch */}
              <div className="team-panel-card">
                <div className="team-card-head">
                  <div className="team-card-title">
                    <Shield size={14} />
                    <span>Ekip Üyeleri &amp; Uzaktan Erişim İptali (Kill Switch)</span>
                  </div>
                  <span className="rail-count">{teamMembers.length} üye</span>
                </div>

                <form className="team-invite-form" onSubmit={(e) => void handleInviteSubmit(e)}>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="calisan@ajans.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Ad Soyad"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                  />
                  <select
                    className="status-filter-select"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'member' | 'manager')}
                  >
                    <option value="member">Çalışan</option>
                    <option value="manager">Yönetici</option>
                  </select>
                  <button type="submit" className="btn-primary btn-xs" disabled={inviting || !cloudEmail}>
                    <UserPlus size={13} />
                    <span>{inviting ? 'Ekleniyor...' : 'Ekle'}</span>
                  </button>
                </form>

                {inviteFeedback && (
                  <div className={`team-feedback ${inviteFeedback.ok ? 'ok' : 'err'}`}>
                    {inviteFeedback.msg}
                  </div>
                )}

                {!cloudEmail && (
                  <div className="insight-empty">
                    Ekip üyesi eklemek ve uzaktan erişim iptali kullanmak için sol alttaki{' '}
                    <strong>Bulut</strong> butonundan hesabınıza giriş yapın.
                  </div>
                )}

                {teamMembers.length > 0 && (
                  <div className="team-members-list">
                    {teamMembers.map((m) => {
                      const assignedCount =
                        m.allowedProjectIds.length > 0
                          ? m.allowedProjectIds.length
                          : projects.length;
                      const isEditing = editingMemberId === m.id;
                      return (
                        <div
                          key={m.id}
                          className={`team-member-wrap ${m.status === 'revoked' ? 'is-revoked' : ''}`}
                        >
                          <div className="team-member-row">
                            <div className="tm-info">
                              <strong>{m.displayName || m.memberEmail}</strong>
                              <span>
                                {m.memberEmail} · {m.role === 'manager' ? 'Yönetici' : 'Çalışan'} ·{' '}
                                {assignedCount}/{projects.length} proje
                              </span>
                            </div>
                            <div className="tm-actions">
                              <span className={`tm-status ${m.status}`}>
                                {m.status === 'active' ? 'Aktif' : 'İptal Edildi'}
                              </span>
                              <button
                                type="button"
                                className="btn-secondary btn-xs"
                                style={{ color: '#10b981', borderColor: 'rgba(16,185,129,0.35)' }}
                                title="WhatsApp davet mesajı gönder ve panoya kopyala"
                                onClick={() => openMemberInvite(m)}
                              >
                                <MessageCircle size={12} />
                                <span>Davet</span>
                              </button>
                              {onUpdateTeamMemberProjects && (
                                <button
                                  type="button"
                                  className={`btn-xs ${isEditing ? 'btn-primary' : 'btn-secondary'}`}
                                  onClick={() => openMemberProjectPicker(m)}
                                >
                                  <FolderKanban size={12} />
                                  <span>Projeler ({assignedCount})</span>
                                </button>
                              )}
                              {onToggleTeamMemberStatus && (
                                <button
                                  type="button"
                                  className={`btn-xs ${
                                    m.status === 'active' ? 'btn-danger-soft' : 'btn-secondary'
                                  }`}
                                  onClick={() =>
                                    void onToggleTeamMemberStatus(
                                      m.id,
                                      m.status === 'active' ? 'revoked' : 'active',
                                    )
                                  }
                                >
                                  <ShieldOff size={12} />
                                  <span>
                                    {m.status === 'active' ? 'Erişimi Kapat' : 'Yeniden Aç'}
                                  </span>
                                </button>
                              )}
                              {onRemoveTeamMember && (
                                <button
                                  type="button"
                                  className="btn-secondary btn-xs"
                                  title="Üyeyi Sil"
                                  onClick={() => void onRemoveTeamMember(m.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          {isEditing && (
                            <div className="tm-project-picker">
                              <div className="tm-picker-head">
                                <span>
                                  {m.displayName || m.memberEmail} ({memberDraftProjectIds.length}/
                                  {projects.length} seçili)
                                </span>
                                <div className="tm-picker-quick">
                                  <button
                                    type="button"
                                    className="insight-link-btn"
                                    onClick={() =>
                                      setMemberDraftProjectIds(projects.map((p) => p.id))
                                    }
                                  >
                                    Tümü
                                  </button>
                                  <button
                                    type="button"
                                    className="insight-link-btn"
                                    onClick={() => setMemberDraftProjectIds([])}
                                  >
                                    Temizle
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-primary btn-xs"
                                    disabled={savingMemberProjects}
                                    onClick={() => void saveMemberProjects(m.id)}
                                  >
                                    <CheckCircle2 size={12} />
                                    <span>
                                      {savingMemberProjects
                                        ? 'Kaydediliyor...'
                                        : `Kaydet (${memberDraftProjectIds.length})`}
                                    </span>
                                  </button>
                                </div>
                              </div>
                              <div className="tm-picker-grid">
                                {projects.map((proj) => {
                                  const checked = memberDraftProjectIds.includes(proj.id);
                                  return (
                                    <label
                                      key={proj.id}
                                      className={`tm-picker-item ${checked ? 'checked' : ''}`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleDraftProject(proj.id)}
                                      />
                                      <span className="tm-picker-name">{proj.name}</span>
                                      <span className="tm-picker-cat">{proj.category}</span>
                                    </label>
                                  );
                                })}
                              </div>
                              <div className="tm-picker-foot">
                                <button
                                  type="button"
                                  className="btn-secondary btn-xs"
                                  onClick={() => setEditingMemberId(null)}
                                >
                                  Vazgeç
                                </button>
                                <button
                                  type="button"
                                  className="btn-primary btn-xs"
                                  disabled={savingMemberProjects}
                                  onClick={() => void saveMemberProjects(m.id)}
                                >
                                  <CheckCircle2 size={12} />
                                  <span>
                                    {savingMemberProjects
                                      ? 'Kaydediliyor...'
                                      : `Kaydet (${memberDraftProjectIds.length} proje)`}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Live Audit Log */}
              <div className="team-panel-card">
                <div className="team-card-head">
                  <div className="team-card-title">
                    <Clock size={14} />
                    <span>Canlı Ekip Aktivite &amp; Denetim Kaydı</span>
                  </div>
                  <span className="rail-count">{teamActivityLogs.length} olay</span>
                </div>

                {teamActivityLogs.length > 0 ? (
                  <div className="team-audit-list">
                    {teamActivityLogs.slice(0, 18).map((log) => (
                      <div key={log.id} className="team-audit-row">
                        <span
                          className={`rail-act-dot ${
                            log.action === 'revoke'
                              ? 'down'
                              : log.action === 'task_done'
                                ? 'up'
                                : log.action === 'close'
                                  ? 'warn'
                                  : 'info'
                          }`}
                        />
                        <div className="team-audit-body">
                          <div className="team-audit-line">
                            <strong>{log.memberName || log.memberEmail}</strong> ·{' '}
                            <span className="team-audit-proj">{log.projectName}</span> ·{' '}
                            <span>{actionLabel(log.action)}</span>
                            {log.durationSeconds > 0 && (
                              <span className="team-dur-pill">
                                {formatDuration(log.durationSeconds)}
                              </span>
                            )}
                          </div>
                          <span className="rail-act-meta">{formatActivityDate(log.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="insight-empty">
                    Henüz oturum kaydı yok. Bir müşteri panelini açıp kapattığınızda otomatik olarak
                    süre ve aktivite burada görünür.
                  </div>
                )}
              </div>
            </div>

            {/* 4. Automatic Client Effort & Profitability Table */}
            <div className="team-panel-card">
              <div className="team-card-head">
                <div className="team-card-title">
                  <Wallet size={14} />
                  <span>Otomatik Müşteri Efor &amp; Kârlılık Analizi (Bu Ay)</span>
                </div>
                <span className="rail-count">
                  Toplam Efor: {formatDuration(totalMonthEffortSeconds)}
                </span>
              </div>

              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Proje</th>
                      <th>Oturum</th>
                      <th>Bu Ay Efor</th>
                      <th>Aylık Ücret (MRR)</th>
                      <th style={{ textAlign: 'right' }}>Efektif Saatlik Kazanç</th>
                    </tr>
                  </thead>
                  <tbody>
                    {effortSummaries.map((row) => (
                      <tr key={row.projectId}>
                        <td className="dt-proj-name">{row.projectName}</td>
                        <td className="dt-muted">{row.sessionCount}</td>
                        <td>
                          <strong>{row.totalSeconds > 0 ? formatDuration(row.totalSeconds) : '—'}</strong>
                        </td>
                        <td>
                          {row.monthlyFee > 0
                            ? `₺${row.monthlyFee.toLocaleString('tr-TR')}`
                            : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {row.effectiveHourlyRate !== null ? (
                            <span className={`profit-pill ${row.profitability}`}>
                              ₺{row.effectiveHourlyRate.toLocaleString('tr-TR')} / saat
                            </span>
                          ) : (
                            <span className="dt-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
