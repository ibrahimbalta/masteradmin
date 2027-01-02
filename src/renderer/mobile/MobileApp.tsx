import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Cloud,
  ExternalLink,
  FolderInput,
  FolderKanban,
  FolderOutput,
  LayoutDashboard,
  Lock,
  Moon,
  Palette,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { getDashboardStats, PROJECT_STATUS_META } from '../../shared/tracking';
import type {
  AiTone,
  AppSettings,
  LockState,
  Project,
  ProjectInput,
  SettingsPatch,
  TeamTelemetrySnapshot,
  ThemeId,
  UptimeResult,
} from '../../shared/types';
import { canAddProject } from '../../shared/plans';
import type { PlatformTemplate } from '../../shared/platformTemplates';
import { cloudClient } from '../cloud/config';
import type { CloudSession } from '../cloud/supabaseSync';
import { ClientReportModal } from '../components/ClientReportModal';
import { CloudAccountModal } from '../components/CloudAccountModal';
import { Dashboard } from '../components/Dashboard';
import { LockScreen } from '../components/LockScreen';
import { ProjectAvatar } from '../components/ProjectAvatar';
import { ProjectModal } from '../components/ProjectModal';
import { ProjectTrackingModal } from '../components/ProjectTrackingModal';
import { I18nProvider, TRANSLATIONS } from '../i18n';

type MobileTab = 'dashboard' | 'projects' | 'tasks' | 'settings';

const THEMES: { id: ThemeId; label: string; bg: string; accent: string }[] = [
  { id: 'light', label: 'Aydınlık', bg: '#f1f5f9', accent: '#2563eb' },
  { id: 'midnight', label: 'Gece Mavisi', bg: '#0b1120', accent: '#3b82f6' },
  { id: 'obsidian', label: 'Karbon', bg: '#09090b', accent: '#8b5cf6' },
  { id: 'emerald', label: 'Zümrüt', bg: '#051512', accent: '#10b981' },
  { id: 'ocean', label: 'Okyanus', bg: '#071521', accent: '#06b6d4' },
];

function getHost(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function MobileApp() {
  const [activeTab, setActiveTab] = useState<MobileTab>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [uptimeById, setUptimeById] = useState<Record<string, UptimeResult>>({});
  const [settings, setSettings] = useState<AppSettings>({
    hasPin: false,
    lockOnStartup: false,
    closeToTray: true,
    theme: 'light',
    language: 'tr',
  });
  const lang = settings.language === 'en' ? 'en' : 'tr';
  const t = TRANSLATIONS[lang];
  const [lockState, setLockState] = useState<LockState>({ locked: false, hasPin: false });

  const [projectQuery, setProjectQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [trackingState, setTrackingState] = useState<{
    project: Project;
    tab?: 'tasks' | 'info' | 'logs' | 'notes';
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [reportProject, setReportProject] = useState<Project | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<PlatformTemplate | null>(null);
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(() =>
    cloudClient.getStoredSession(),
  );
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [cloudLimitReached, setCloudLimitReached] = useState(false);
  const [teamTelemetry, setTeamTelemetry] = useState<TeamTelemetrySnapshot>({
    members: [],
    logs: [],
    presence: [],
    revokedForCurrentUser: false,
  });
  const [revokedNotice, setRevokedNotice] = useState<string | null>(null);

  const refreshTeamTelemetry = useCallback(async () => {
    if (!cloudSession) {
      setTeamTelemetry({ members: [], logs: [], presence: [], revokedForCurrentUser: false });
      setRevokedNotice(null);
      return;
    }
    try {
      const data = await cloudClient.fetchTeamTelemetry(cloudSession);
      setTeamTelemetry(data);
      if (data.revokedForCurrentUser) {
        setRevokedNotice(
          'Ajans yöneticiniz bu çalışma alanındaki erişiminizi kapattı.',
        );
      } else {
        setRevokedNotice(null);
      }
    } catch {
      // non-blocking
    }
  }, [cloudSession]);

  useEffect(() => {
    void refreshTeamTelemetry();
    if (!cloudSession) return;
    const timer = window.setInterval(() => {
      void refreshTeamTelemetry();
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [cloudSession, refreshTeamTelemetry]);

  // Settings PIN & Backup state
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Notifications state (Telegram / Webhook)
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [notifyOnDown, setNotifyOnDown] = useState(true);
  const [notifyRenewalDays, setNotifyRenewalDays] = useState(7);
  const [notifMsg, setNotifMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);

  // AI (BYOK Gemini API Key) state
  const [geminiKey, setGeminiKey] = useState('');
  const [aiTone, setAiTone] = useState<AiTone>('formal');
  const [aiMsg, setAiMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      window.masterAdmin.projects.list(),
      window.masterAdmin.settings.get(),
      window.masterAdmin.lock.getState(),
      window.masterAdmin.uptime.getAll(),
    ]).then(([projList, appSettings, initialLock, initialUptime]) => {
      if (!mounted) return;
      setProjects(projList);
      setSettings(appSettings);
      setTgToken(appSettings.notifications?.telegramBotToken ?? '');
      setTgChatId(appSettings.notifications?.telegramChatId ?? '');
      setWebhookUrl(appSettings.notifications?.webhookUrl ?? '');
      setNotifyOnDown(appSettings.notifications?.notifyOnDown ?? true);
      setNotifyRenewalDays(appSettings.notifications?.notifyOnRenewalDays ?? 7);
      setGeminiKey(appSettings.ai?.geminiApiKey ?? '');
      setAiTone(appSettings.ai?.aiTone ?? 'formal');
      setLockState(initialLock);
      setUptimeById(initialUptime);
      if (projList.length > 0) {
        void window.masterAdmin.uptime.checkAll();
      }
    });

    const unsubLock = window.masterAdmin.lock.onChanged((next) => setLockState(next));
    const unsubUptime = window.masterAdmin.uptime.onUpdated((res) => setUptimeById(res));

    return () => {
      mounted = false;
      unsubLock();
      unsubUptime();
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || 'light';
  }, [settings.theme]);

  const categories = useMemo(() => {
    const set = new Set<string>(['Müşteri Projeleri', 'Kendi Projelerim', 'Sosyal Medya', 'Genel']);
    for (const p of projects) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [projects]);

  const stats = useMemo(() => getDashboardStats(projects, uptimeById), [projects, uptimeById]);
  const isChecking = Object.values(uptimeById).some((u) => u.status === 'checking');

  const filteredProjects = useMemo(() => {
    const q = projectQuery.trim().toLowerCase();
    const list = q
      ? projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.url.toLowerCase().includes(q) ||
            (p.client?.name ?? '').toLowerCase().includes(q),
        )
      : projects;
    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [projects, projectQuery]);

  const allOpenTasks = useMemo(() => {
    const items: { project: Project; taskId: string; text: string }[] = [];
    for (const project of projects) {
      for (const task of project.tasks ?? []) {
        if (!task.done) {
          items.push({ project, taskId: task.id, text: task.text });
        }
      }
    }
    return items;
  }, [projects]);

  const handleOpenProject = async (projectId: string) => {
    await window.masterAdmin.tabs.open(projectId);
  };

  const handleSaveProject = async (input: ProjectInput) => {
    if (editingProject) {
      const updated = await window.masterAdmin.projects.update(editingProject.id, input);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (cloudSession) {
        void cloudClient.pushSingleProject(cloudSession, updated);
      }
    } else {
      const created = await window.masterAdmin.projects.create(input);
      setProjects((prev) => [...prev, created]);
      if (cloudSession) {
        void cloudClient.pushSingleProject(cloudSession, created);
      }
    }
  };

  const handleSaveTracking = async (id: string, input: ProjectInput) => {
    const updated = await window.masterAdmin.projects.update(id, input);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (cloudSession) {
      void cloudClient.pushSingleProject(cloudSession, updated);
    }
  };

  const handleTogglePin = async (projectId: string) => {
    const updated = await window.masterAdmin.projects.togglePin(projectId);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (cloudSession) {
      void cloudClient.pushSingleProject(cloudSession, updated);
    }
  };

  const handleToggleTaskDone = async (project: Project, taskId: string) => {
    const nextTasks = (project.tasks ?? []).map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t,
    );
    const updated = await window.masterAdmin.projects.update(project.id, {
      name: project.name,
      url: project.url,
      category: project.category,
      color: project.color,
      icon: project.icon,
      pinned: project.pinned,
      notes: project.notes,
      extraLinks: project.extraLinks,
      status: project.status,
      client: project.client,
      renewals: project.renewals,
      tasks: nextTasks,
      logs: project.logs,
    });
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (cloudSession) {
      void cloudClient.pushSingleProject(cloudSession, updated);
    }
  };

  const handleQuickAddTask = async (project: Project, text: string) => {
    const newTask = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      done: false,
      createdAt: new Date().toISOString(),
    };
    await handleSaveTracking(project.id, {
      name: project.name,
      url: project.url,
      category: project.category,
      color: project.color,
      icon: project.icon,
      pinned: project.pinned,
      notes: project.notes,
      extraLinks: project.extraLinks,
      status: project.status,
      client: project.client,
      renewals: project.renewals,
      tasks: [newTask, ...(project.tasks ?? [])],
      logs: project.logs,
    });
  };

  const handleOpenAddProject = () => {
    if (cloudSession && !canAddProject(cloudSession.plan, projects.length)) {
      setCloudLimitReached(true);
      setCloudModalOpen(true);
      return;
    }
    setEditingProject(null);
    setModalOpen(true);
  };

  const projectsRef = useRef(projects);
  projectsRef.current = projects;

  const handleMergePulledProjects = useCallback(async (remoteProjects: Project[]): Promise<number> => {
    const current = projectsRef.current;
    const byId = new Map(current.map((p) => [p.id, p]));
    const byUrl = new Map(current.map((p) => [p.url.trim().toLowerCase(), p]));
    let changed = 0;
    const updatedMap = new Map<string, Project>();
    const createdList: Project[] = [];

    for (const rp of remoteProjects) {
      if (!rp?.name || !rp?.url) continue;
      const existing = byId.get(rp.id) ?? byUrl.get(rp.url.trim().toLowerCase());
      if (existing) {
        const same =
          existing.name === rp.name &&
          existing.category === rp.category &&
          existing.status === rp.status &&
          existing.notes === rp.notes &&
          JSON.stringify(existing.tasks ?? []) === JSON.stringify(rp.tasks ?? []) &&
          JSON.stringify(existing.logs ?? []) === JSON.stringify(rp.logs ?? []) &&
          JSON.stringify(existing.renewals ?? {}) === JSON.stringify(rp.renewals ?? {}) &&
          JSON.stringify(existing.client ?? {}) === JSON.stringify(rp.client ?? {});
        if (same) continue;

        const updated = await window.masterAdmin.projects.update(existing.id, {
          name: rp.name,
          url: rp.url,
          category: rp.category,
          color: rp.color || existing.color,
          icon: rp.icon ?? existing.icon,
          pinned: existing.pinned,
          notes: rp.notes ?? '',
          extraLinks: rp.extraLinks ?? existing.extraLinks,
          status: rp.status ?? existing.status,
          client: rp.client ?? existing.client,
          renewals: rp.renewals ?? existing.renewals,
          tasks: rp.tasks ?? [],
          logs: rp.logs ?? [],
          proxyUrl: existing.proxyUrl,
        });
        updatedMap.set(updated.id, updated);
        changed++;
      } else {
        const created = await window.masterAdmin.projects.create({
          name: rp.name,
          url: rp.url,
          category: rp.category,
          color: rp.color,
          icon: rp.icon,
          pinned: rp.pinned,
          notes: rp.notes,
          extraLinks: rp.extraLinks,
          status: rp.status,
          client: rp.client,
          renewals: rp.renewals,
          tasks: rp.tasks,
          logs: rp.logs,
        });
        createdList.push(created);
        byUrl.set(created.url.trim().toLowerCase(), created);
        changed++;
      }
    }

    if (updatedMap.size > 0 || createdList.length > 0) {
      setProjects((prev) => [
        ...prev.map((p) => updatedMap.get(p.id) ?? p),
        ...createdList,
      ]);
    }
    return changed;
  }, []);

  // Automatic 30s two-way cloud pull on mobile
  useEffect(() => {
    if (!cloudSession) return;
    let active = true;
    const syncDown = async () => {
      try {
        const remote = await cloudClient.pullProjects(cloudSession);
        if (active && remote.length > 0) {
          await handleMergePulledProjects(remote);
        }
      } catch {
        // non-blocking background sync
      }
    };
    const initialTimer = window.setTimeout(() => void syncDown(), 2000);
    const interval = window.setInterval(() => void syncDown(), 30_000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [cloudSession, handleMergePulledProjects]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await window.masterAdmin.projects.remove(deleteTarget.id);
    setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleUpdateSettings = async (patch: SettingsPatch) => {
    const next = await window.masterAdmin.settings.update(patch);
    setSettings(next);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    if (!/^\d{4,12}$/.test(newPin)) {
      setPinMsg({ type: 'err', text: 'PIN 4-12 rakam olmalıdır.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg({ type: 'err', text: 'PIN kodları eşleşmiyor.' });
      return;
    }
    try {
      const next = await window.masterAdmin.settings.setPin(
        newPin,
        settings.hasPin ? currentPin : undefined,
      );
      setSettings(next);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinMsg({ type: 'ok', text: settings.hasPin ? 'PIN güncellendi.' : 'PIN oluşturuldu.' });
    } catch (err) {
      setPinMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    }
  };

  const handleRemovePin = async () => {
    setPinMsg(null);
    if (!currentPin) {
      setPinMsg({ type: 'err', text: 'Mevcut PIN kodunu girin.' });
      return;
    }
    try {
      const next = await window.masterAdmin.settings.removePin(currentPin);
      setSettings(next);
      setCurrentPin('');
      setPinMsg({ type: 'ok', text: 'PIN kilidi kaldırıldı.' });
    } catch (err) {
      setPinMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    }
  };

  const handleSaveNotifications = async () => {
    setNotifMsg(null);
    setNotifBusy(true);
    try {
      const next = await window.masterAdmin.settings.update({
        notifications: {
          telegramBotToken: tgToken.trim(),
          telegramChatId: tgChatId.trim(),
          webhookUrl: webhookUrl.trim(),
          notifyOnDown,
          notifyOnRenewalDays: notifyRenewalDays,
        },
      });
      setSettings(next);
      setNotifMsg({ type: 'ok', text: 'Bildirim ayarları kaydedildi.' });
    } catch (err) {
      setNotifMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    } finally {
      setNotifBusy(false);
    }
  };

  const handleTestNotification = async () => {
    setNotifMsg(null);
    setNotifBusy(true);
    try {
      await window.masterAdmin.settings.update({
        notifications: {
          telegramBotToken: tgToken.trim(),
          telegramChatId: tgChatId.trim(),
          webhookUrl: webhookUrl.trim(),
          notifyOnDown,
          notifyOnRenewalDays: notifyRenewalDays,
        },
      });
      const res = await window.masterAdmin.notifications.sendTest();
      setNotifMsg({ type: res.ok ? 'ok' : 'err', text: res.message });
    } catch (err) {
      setNotifMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    } finally {
      setNotifBusy(false);
    }
  };

  const handleSaveAi = async () => {
    setAiMsg(null);
    setAiBusy(true);
    try {
      const next = await window.masterAdmin.settings.update({
        ai: {
          geminiApiKey: geminiKey.trim(),
          aiTone,
        },
      });
      setSettings(next);
      setAiMsg({
        type: 'ok',
        text: geminiKey.trim()
          ? 'Gemini API Key kaydedildi. Rapor ekranında AI Özeti kullanabilirsiniz.'
          : 'API Key temizlendi.',
      });
    } catch (err) {
      setAiMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    } finally {
      setAiBusy(false);
    }
  };

  const handleExport = async () => {
    setBackupMsg(null);
    try {
      const res = await window.masterAdmin.projects.exportToFile();
      if (!res.canceled) setBackupMsg({ type: 'ok', text: 'Yedek dosyası indirildi.' });
    } catch (err) {
      setBackupMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    }
  };

  const handleImport = async () => {
    setBackupMsg(null);
    try {
      const res = await window.masterAdmin.projects.importFromFile();
      if (!res.canceled && res.summary) {
        setProjects(res.summary.projects);
        setBackupMsg({
          type: 'ok',
          text: `${res.summary.added} proje içe aktarıldı (${res.summary.skipped} atlandı).`,
        });
      }
    } catch (err) {
      setBackupMsg({ type: 'err', text: err instanceof Error ? err.message : 'Hata oluştu.' });
    }
  };

  return (
    <I18nProvider lang={lang}>
      <div className="mobile-shell">
      {/* Top App Bar */}
      <header className="mobile-topbar">
        <div className="mobile-brand">
          <span className="brand-logo" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <defs>
                <linearGradient id="ma-mob-grad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="8" fill="url(#ma-mob-grad)" />
              <path
                d="M7.5 20V8.5L14 15.2L20.5 8.5V20"
                stroke="#ffffff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <div className="mobile-brand-name">MasterProAdmin</div>
            <div className="mobile-brand-sub">{projects.length} proje • Mobil</div>
          </div>
        </div>

        <div className="mobile-topbar-actions">
          <button
            type="button"
            className="mobile-icon-btn mobile-add-btn"
            title="Yeni Proje / Hesap Ekle"
            onClick={handleOpenAddProject}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            className="mobile-icon-btn"
            title="Bulut & Hesap"
            onClick={() => {
              setCloudLimitReached(false);
              setCloudModalOpen(true);
            }}
          >
            <Cloud size={18} style={cloudSession ? { color: 'var(--accent)' } : undefined} />
          </button>
          <button
            type="button"
            className="mobile-icon-btn"
            title="Durumları kontrol et"
            onClick={() => void window.masterAdmin.uptime.checkAll()}
          >
            <Activity size={18} className={isChecking ? 'spin' : ''} />
          </button>
          {settings.hasPin && (
            <button
              type="button"
              className="mobile-icon-btn"
              title="Kilitle"
              onClick={() => void window.masterAdmin.lock.lock()}
            >
              <Lock size={17} />
            </button>
          )}
          <button
            type="button"
            className="mobile-icon-btn"
            title="Tema değiştir"
            onClick={() =>
              void handleUpdateSettings({
                theme: settings.theme === 'light' ? 'midnight' : 'light',
              })
            }
          >
            {settings.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mobile-content">
        {activeTab === 'dashboard' && (
          <Dashboard
            projects={projects}
            uptimeById={uptimeById}
            cloudEmail={cloudSession?.email ?? null}
            teamMembers={teamTelemetry.members}
            teamPresence={teamTelemetry.presence}
            teamActivityLogs={teamTelemetry.logs}
            revokedNotice={revokedNotice}
            onOpenProject={(id) => void handleOpenProject(id)}
            onOpenTracking={(project, tab) => setTrackingState({ project, tab })}
            onOpenReport={(project) => setReportProject(project)}
            onAddProject={() => {
              setEditingProject(null);
              setSelectedTemplate(null);
              setModalOpen(true);
            }}
            onAddFromTemplate={(tpl) => {
              setEditingProject(null);
              setSelectedTemplate(tpl);
              setModalOpen(true);
            }}
            onCheckUptime={() => void window.masterAdmin.uptime.checkAll()}
            onToggleTask={(project, taskId) => void handleToggleTaskDone(project, taskId)}
            onQuickAddTask={(project, text) => void handleQuickAddTask(project, text)}
            onOpenCloud={() => {
              setCloudLimitReached(false);
              setCloudModalOpen(true);
            }}
            onRefreshTeam={() => void refreshTeamTelemetry()}
            onInviteTeamMember={async (input) => {
              if (!cloudSession) throw new Error('Önce Bulut hesabınıza giriş yapın.');
              await cloudClient.inviteTeamMember(cloudSession, input);
              await refreshTeamTelemetry();
            }}
            onToggleTeamMemberStatus={async (memberId, status) => {
              if (!cloudSession) return;
              await cloudClient.setTeamMemberStatus(cloudSession, memberId, status);
              await refreshTeamTelemetry();
            }}
            onRemoveTeamMember={async (memberId) => {
              if (!cloudSession) return;
              await cloudClient.removeTeamMember(cloudSession, memberId);
              await refreshTeamTelemetry();
            }}
            onUpdateTeamMemberProjects={async (memberId, allowedProjectIds) => {
              if (!cloudSession) return;
              await cloudClient.updateTeamMemberProjects(
                cloudSession,
                memberId,
                allowedProjectIds,
              );
              setTeamTelemetry((prev) => ({
                ...prev,
                members: prev.members.map((m) =>
                  m.id === memberId ? { ...m, allowedProjectIds } : m,
                ),
              }));
              await refreshTeamTelemetry();
            }}
          />
        )}

        {activeTab === 'projects' && (
          <div className="mobile-page">
            <div className="mobile-page-head">
              <h2>Projelerim</h2>
              <span className="mobile-count-pill">{filteredProjects.length}</span>
            </div>

            <div className="search-box mobile-search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                className="search-input dash-search-input"
                placeholder="Proje, kategori veya URL ara..."
                value={projectQuery}
                onChange={(e) => setProjectQuery(e.target.value)}
              />
              {projectQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setProjectQuery('')}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {filteredProjects.length === 0 ? (
              <div className="dashboard-empty">
                <h3>Proje bulunamadı</h3>
                <p>Yeni proje eklemek için sağ alttaki + butonuna dokunun.</p>
              </div>
            ) : (
              <div className="mobile-project-list">
                {filteredProjects.map((project) => {
                  const uptime = uptimeById[project.id];
                  const statusMeta = PROJECT_STATUS_META[project.status ?? 'active'];
                  return (
                    <div key={project.id} className="mobile-project-card">
                      <div
                        className="mobile-project-main"
                        onClick={() => void handleOpenProject(project.id)}
                      >
                        <div className="dash-card-avatar">
                          <ProjectAvatar
                            faviconUrl={project.faviconUrl}
                            icon={project.icon}
                            color={project.color}
                          />
                        </div>
                        <div className="mobile-project-info">
                          <div className="mobile-project-title-row">
                            <span className="mobile-project-name">{project.name}</span>
                            <span
                              className="status-badge"
                              style={{ color: statusMeta.color, background: statusMeta.bg }}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <div className="mobile-project-sub">
                            <span>{project.category}</span>
                            <span>•</span>
                            <span>{getHost(project.url)}</span>
                          </div>
                          {uptime?.status === 'up' && (
                            <div className="mobile-uptime-line up">
                              <span className="live-dot up" />
                              Çevrimiçi • {uptime.latencyMs ?? 0}ms
                            </div>
                          )}
                          {uptime?.status === 'down' && (
                            <div className="mobile-uptime-line down">
                              <span className="live-dot down" />
                              Erişilemiyor
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mobile-project-bar">
                        <button
                          type="button"
                          className="mobile-mini-btn primary"
                          onClick={() => void handleOpenProject(project.id)}
                        >
                          <ExternalLink size={14} />
                          Aç
                        </button>
                        <button
                          type="button"
                          className="mobile-mini-btn"
                          onClick={() => setTrackingState({ project, tab: 'tasks' })}
                        >
                          <ClipboardList size={14} />
                          Takip
                        </button>
                        <button
                          type="button"
                          className={`mobile-mini-btn ${project.pinned ? 'pinned' : ''}`}
                          onClick={() => void handleTogglePin(project.id)}
                          title="Sabitle"
                        >
                          <Star size={14} fill={project.pinned ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className="mobile-mini-btn"
                          onClick={() => {
                            setEditingProject(project);
                            setModalOpen(true);
                          }}
                          title="Düzenle"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="mobile-mini-btn danger"
                          onClick={() => setDeleteTarget(project)}
                          title="Sil"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="mobile-page">
            <div className="mobile-page-head">
              <h2>Görevler & Yenilemeler</h2>
              <span className="mobile-count-pill">{allOpenTasks.length}</span>
            </div>

            {stats.upcomingRenewals.length > 0 && (
              <div className="mobile-section">
                <div className="mobile-section-title">
                  <AlertTriangle size={15} />
                  <span>Yaklaşan Yenilemeler</span>
                </div>
                <div className="mobile-task-list">
                  {stats.upcomingRenewals.map((alert) => {
                    const proj = projects.find((p) => p.id === alert.projectId);
                    return (
                      <button
                        key={`${alert.projectId}-${alert.kind}`}
                        type="button"
                        className={`mobile-renewal-row ${alert.severity}`}
                        onClick={() => proj && setTrackingState({ project: proj, tab: 'info' })}
                      >
                        <CalendarClock size={16} />
                        <div className="mobile-renewal-info">
                          <strong>{alert.projectName}</strong>
                          <span>
                            {alert.kind} • {alert.date} (
                            {alert.daysLeft < 0
                              ? `${Math.abs(alert.daysLeft)} gün geçti`
                              : `${alert.daysLeft} gün kaldı`}
                            )
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mobile-section">
              <div className="mobile-section-title">
                <CheckCircle2 size={15} />
                <span>Açık Görevler</span>
              </div>
              {allOpenTasks.length === 0 ? (
                <div className="dashboard-empty">
                  <h3>Harika, açık görev yok!</h3>
                  <p>Projelerin Takip & Detay bölümünden yeni görev ekleyebilirsiniz.</p>
                </div>
              ) : (
                <div className="mobile-task-list">
                  {allOpenTasks.map(({ project, taskId, text }) => (
                    <div key={`${project.id}-${taskId}`} className="mobile-task-card">
                      <button
                        type="button"
                        className="mobile-task-check"
                        onClick={() => void handleToggleTaskDone(project, taskId)}
                        title="Tamamlandı olarak işaretle"
                      >
                        <CheckCircle2 size={18} />
                      </button>
                      <div
                        className="mobile-task-body"
                        onClick={() => setTrackingState({ project, tab: 'tasks' })}
                      >
                        <div className="mobile-task-text">{text}</div>
                        <div className="mobile-task-proj">{project.name}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="mobile-page">
            <div className="mobile-page-head">
              <h2>Ayarlar & Yedekleme</h2>
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <Palette size={15} />
                <span>{t.languageLabel}</span>
              </div>
              <div className="lang-switch-row">
                <button
                  type="button"
                  className={`lang-pill ${lang === 'tr' ? 'active' : ''}`}
                  onClick={() => void handleUpdateSettings({ language: 'tr' })}
                >
                  🇹🇷 Türkçe
                </button>
                <button
                  type="button"
                  className={`lang-pill ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => void handleUpdateSettings({ language: 'en' })}
                >
                  🇬🇧 English
                </button>
              </div>
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <Palette size={15} />
                <span>{t.themeAndLook}</span>
              </div>
              <div className="theme-grid">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-card ${settings.theme === t.id ? 'active' : ''}`}
                    onClick={() => void handleUpdateSettings({ theme: t.id })}
                  >
                    <span className="theme-preview" style={{ background: t.bg }}>
                      <span className="theme-preview-dot" style={{ background: t.accent }} />
                    </span>
                    <span className="theme-label">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <Sparkles size={15} />
                <span>Yapay Zeka Rapor Yazıcı (Gemini API Key)</span>
              </div>
              <p className="mobile-settings-hint">
                Kendi ücretsiz Google AI Studio Gemini API anahtarınızı kaydedin; proje kartlarındaki{' '}
                <strong>Rapor</strong> ekranında tek tıkla profesyonel müşteri özeti oluşturun.
              </p>
              <div className="pin-form">
                <input
                  type="password"
                  className="form-input"
                  placeholder="Gemini API Key (AIzaSy...)"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                />
                <select
                  className="form-input"
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as AiTone)}
                >
                  <option value="formal">Varsayılan Ton: Resmi Türkçe</option>
                  <option value="friendly">Varsayılan Ton: Samimi WhatsApp</option>
                  <option value="short">Varsayılan Ton: Kısa Özet</option>
                  <option value="en">Varsayılan Ton: İngilizce (EN)</option>
                </select>
                {aiMsg && <div className={`settings-msg ${aiMsg.type}`}>{aiMsg.text}</div>}
                <div className="pin-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={aiBusy}
                    onClick={() => void handleSaveAi()}
                  >
                    API Key Kaydet
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      void window.masterAdmin.shell.openExternal('https://aistudio.google.com/apikey')
                    }
                  >
                    <ExternalLink size={13} />
                    Key Al
                  </button>
                </div>
              </div>
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <Bell size={15} />
                <span>Çökme &amp; Yenileme Alarmları (Telegram / Webhook)</span>
              </div>
              <p className="mobile-settings-hint">
                Site erişilemez olduğunda veya domain/hosting yenilemesi yaklaştığında Telegram ya da
                Webhook adresinize bildirim gönderir.
              </p>
              <div className="pin-form">
                <input
                  type="password"
                  className="form-input"
                  placeholder="Telegram Bot Token (123456:ABC...)"
                  value={tgToken}
                  onChange={(e) => setTgToken(e.target.value)}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Telegram Chat ID (ör. 987654321)"
                  value={tgChatId}
                  onChange={(e) => setTgChatId(e.target.value)}
                />
                <input
                  type="url"
                  className="form-input"
                  placeholder="Webhook URL (Discord / Slack / WhatsApp Bot / n8n)"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                />
                <label className="toggle-row" style={{ margin: '4px 0' }}>
                  <input
                    type="checkbox"
                    checked={notifyOnDown}
                    onChange={(e) => setNotifyOnDown(e.target.checked)}
                  />
                  <span>Site çöktüğünde / açıldığında bildir</span>
                </label>
                <select
                  className="form-input"
                  value={notifyRenewalDays}
                  onChange={(e) => setNotifyRenewalDays(Number(e.target.value))}
                >
                  <option value={0}>Yenileme uyarısı: Kapalı</option>
                  <option value={3}>Yenileme uyarısı: 3 gün kala</option>
                  <option value={7}>Yenileme uyarısı: 7 gün kala</option>
                  <option value={14}>Yenileme uyarısı: 14 gün kala</option>
                  <option value={30}>Yenileme uyarısı: 30 gün kala</option>
                </select>
                {notifMsg && <div className={`settings-msg ${notifMsg.type}`}>{notifMsg.text}</div>}
                <div className="pin-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={notifBusy}
                    onClick={() => void handleSaveNotifications()}
                  >
                    Ayarları Kaydet
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={notifBusy}
                    onClick={() => void handleTestNotification()}
                  >
                    <Send size={13} />
                    Test Gönder
                  </button>
                </div>
              </div>
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <FolderOutput size={15} />
                <span>Masaüstü ile Eşitle (JSON)</span>
              </div>
              <p className="mobile-settings-hint">
                Bilgisayarındaki MasterProAdmin'den JSON dışa aktarıp buradan tek dokunuşla içe
                aktarabilirsin.
              </p>
              <div className="backup-actions">
                <button type="button" className="btn-secondary" onClick={() => void handleExport()}>
                  <FolderOutput size={14} />
                  Dışa Aktar
                </button>
                <button type="button" className="btn-primary" onClick={() => void handleImport()}>
                  <FolderInput size={14} />
                  İçe Aktar
                </button>
              </div>
              {backupMsg && <div className={`settings-msg ${backupMsg.type}`}>{backupMsg.text}</div>}
            </div>

            <div className="mobile-settings-card">
              <div className="settings-section-title">
                <Shield size={15} />
                <span>PIN Kilidi</span>
              </div>
              <form className="pin-form" onSubmit={(e) => void handlePinSubmit(e)}>
                {settings.hasPin && (
                  <input
                    type="password"
                    inputMode="numeric"
                    className="form-input"
                    placeholder="Mevcut PIN"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  />
                )}
                <div className="form-row">
                  <input
                    type="password"
                    inputMode="numeric"
                    className="form-input"
                    placeholder="Yeni PIN (4-12)"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    className="form-input"
                    placeholder="PIN Tekrar"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  />
                </div>
                {pinMsg && <div className={`settings-msg ${pinMsg.type}`}>{pinMsg.text}</div>}
                <div className="pin-actions">
                  <button type="submit" className="btn-primary">
                    {settings.hasPin ? 'PIN Güncelle' : 'PIN Oluştur'}
                  </button>
                  {settings.hasPin && (
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => void handleRemovePin()}
                    >
                      PIN Kaldır
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="mobile-settings-card">
              <div className="about-row">
                <div>
                  <div className="about-title">MasterProAdmin Mobil v3.5.0</div>
                  <div className="about-author">
                    Geliştirici: <strong>İbrahim Balta</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-sm linkedin-btn"
                  onClick={() =>
                    void window.masterAdmin.shell.openExternal(
                      'https://www.linkedin.com/in/ibrahimbalta/',
                    )
                  }
                >
                  <ExternalLink size={13} />
                  LinkedIn
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Add Button (only on dedicated Projects list so it never overlaps Dashboard buttons) */}
      {activeTab === 'projects' && (
        <button
          type="button"
          className="mobile-fab"
          aria-label="Yeni Proje Ekle"
          onClick={handleOpenAddProject}
        >
          <Plus size={24} />
        </button>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Alt Menü">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <LayoutDashboard size={20} />
          <span>Pano</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          <FolderKanban size={20} />
          <span>Projeler</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          <span className="mobile-nav-icon-wrap">
            <ClipboardList size={20} />
            {allOpenTasks.length > 0 && (
              <span className="mobile-nav-badge">{allOpenTasks.length}</span>
            )}
          </span>
          <span>Görevler</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={20} />
          <span>Ayarlar</span>
        </button>
      </nav>

      {/* Modals */}
      {modalOpen && (
        <ProjectModal
          initial={editingProject}
          template={selectedTemplate}
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setEditingProject(null);
            setSelectedTemplate(null);
          }}
          onSubmit={handleSaveProject}
        />
      )}

      {reportProject && (
        <ClientReportModal
          project={reportProject}
          uptime={uptimeById[reportProject.id]}
          onClose={() => setReportProject(null)}
        />
      )}

      {trackingState && (
        <ProjectTrackingModal
          project={trackingState.project}
          initialTab={trackingState.tab}
          onClose={() => setTrackingState(null)}
          onSave={handleSaveTracking}
          onOpenExternal={(url) => void window.masterAdmin.shell.openExternal(url)}
        />
      )}

      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Projeyi Sil</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong>{deleteTarget.name}</strong> projesini silmek istediğine emin misin?
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                İptal
              </button>
              <button type="button" className="btn-danger" onClick={() => void handleConfirmDelete()}>
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {cloudModalOpen && (
        <CloudAccountModal
          session={cloudSession}
          projects={projects}
          limitReached={cloudLimitReached}
          onClose={() => {
            setCloudModalOpen(false);
            setCloudLimitReached(false);
          }}
          onSessionChange={setCloudSession}
          onMergePulledProjects={handleMergePulledProjects}
        />
      )}

      {lockState.locked && (
        <LockScreen
          onUnlock={async (pin) => {
            const res = await window.masterAdmin.lock.unlock(pin);
            setLockState(res.state);
            return res.ok;
          }}
        />
      )}
      </div>
    </I18nProvider>
  );
}
