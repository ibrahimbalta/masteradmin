import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  CredentialSummary,
  LockState,
  NavAction,
  Project,
  ProjectCredentials,
  ProjectInput,
  SettingsPatch,
  TabsSnapshot,
  TeamActivityAction,
  TeamActivityLog,
  TeamTelemetrySnapshot,
  UptimeResult,
} from '../shared/types';
import { canAddProject } from '../shared/plans';
import type { PlatformTemplate } from '../shared/platformTemplates';
import { cloudClient } from './cloud/config';
import type { CloudSession } from './cloud/supabaseSync';
import { ClientReportModal } from './components/ClientReportModal';
import { CloudAccountModal } from './components/CloudAccountModal';
import { CommandPalette } from './components/CommandPalette';
import { CredentialModal } from './components/CredentialModal';
import { Dashboard } from './components/Dashboard';
import { ErrorBanner } from './components/ErrorBanner';
import { LockScreen } from './components/LockScreen';
import { ProjectModal } from './components/ProjectModal';
import { ProjectTrackingModal } from './components/ProjectTrackingModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { I18nProvider } from './i18n';

const LOCAL_EFFORT_KEY = 'masterproadmin_local_effort_v1';

function loadLocalActivityLogs(): TeamActivityLog[] {
  try {
    const raw = localStorage.getItem(LOCAL_EFFORT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TeamActivityLog[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [snapshot, setSnapshot] = useState<TabsSnapshot>({
    tabs: [],
    activeProjectId: null,
    splitProjectId: null,
  });
  const [settings, setSettings] = useState<AppSettings>({
    hasPin: false,
    lockOnStartup: false,
    closeToTray: true,
    theme: 'midnight',
    language: 'tr',
  });
  const [lockState, setLockState] = useState<LockState>({ locked: false, hasPin: false });
  const [uptimeById, setUptimeById] = useState<Record<string, UptimeResult>>({});
  const [credSummaries, setCredSummaries] = useState<Record<string, CredentialSummary>>({});

  const [showDashboard, setShowDashboard] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [trackingState, setTrackingState] = useState<{
    project: Project;
    tab?: 'tasks' | 'info' | 'logs' | 'notes';
  } | null>(null);
  const [credProject, setCredProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [reportProject, setReportProject] = useState<Project | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<PlatformTemplate | null>(null);
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(() =>
    cloudClient.getStoredSession(),
  );
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [cloudLimitReached, setCloudLimitReached] = useState(false);
  const [localActivityLogs, setLocalActivityLogs] = useState<TeamActivityLog[]>(() =>
    loadLocalActivityLogs(),
  );
  const [teamTelemetry, setTeamTelemetry] = useState<TeamTelemetrySnapshot>({
    members: [],
    logs: [],
    presence: [],
    revokedForCurrentUser: false,
  });
  const [revokedNotice, setRevokedNotice] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const sessionStartByProjectRef = useRef<Map<string, number>>(new Map());

  const isEmployeeMode = Boolean(settings.employeeMode?.enabled);
  const visibleProjects = useMemo(() => {
    if (!isEmployeeMode) return projects;
    const allowed = settings.employeeMode?.allowedProjectIds ?? [];
    if (allowed.length === 0) return projects;
    const allowedSet = new Set(allowed);
    return projects.filter((p) => allowedSet.has(p.id));
  }, [projects, isEmployeeMode, settings.employeeMode?.allowedProjectIds]);

  const projectsById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of projects) map.set(p.id, p);
    return map;
  }, [projects]);

  const openProjectIds = useMemo(
    () => new Set(snapshot.tabs.map((t) => t.projectId)),
    [snapshot.tabs],
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['Müşteri Projeleri', 'Kendi Projelerim', 'Sosyal Medya', 'Genel']);
    for (const p of projects) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [projects]);

  const activeTab = useMemo(
    () => snapshot.tabs.find((t) => t.projectId === snapshot.activeProjectId) ?? null,
    [snapshot],
  );

  const splitTab = useMemo(
    () =>
      snapshot.splitProjectId
        ? snapshot.tabs.find((t) => t.projectId === snapshot.splitProjectId) ?? null
        : null,
    [snapshot],
  );

  const isDashboardVisible = showDashboard || !activeTab;

  const syncBounds = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    void window.masterAdmin.view.setBounds({
      x: Math.round(rect.left),
      y: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    });
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      window.masterAdmin.projects.list(),
      window.masterAdmin.tabs.getState(),
      window.masterAdmin.settings.get(),
      window.masterAdmin.lock.getState(),
      window.masterAdmin.uptime.getAll(),
      window.masterAdmin.credentials.listSummaries(),
    ]).then(([projList, tabState, appSettings, initialLock, initialUptime, creds]) => {
      if (!active) return;
      setProjects(projList);
      setSnapshot(tabState);
      setSettings(appSettings);
      setLockState(initialLock);
      setUptimeById(initialUptime);
      setCredSummaries(creds);
      if (tabState.activeProjectId) {
        setShowDashboard(false);
      }
    });

    const unsubTabs = window.masterAdmin.tabs.onUpdated((next) => {
      setSnapshot(next);
      setProjects((prev) => {
        let changed = false;
        const updated = prev.map((p) => {
          const tab = next.tabs.find((t) => t.projectId === p.id);
          if (tab?.faviconUrl && tab.faviconUrl !== p.faviconUrl) {
            changed = true;
            return { ...p, faviconUrl: tab.faviconUrl };
          }
          return p;
        });
        return changed ? updated : prev;
      });
    });

    const unsubLock = window.masterAdmin.lock.onChanged((next) => setLockState(next));
    const unsubUptime = window.masterAdmin.uptime.onUpdated((results) => setUptimeById(results));

    const unsubShortcuts = window.masterAdmin.shortcuts.onAction((action) => {
      const current = snapshotRef.current;
      switch (action.type) {
        case 'command-palette':
          setPaletteOpen((v) => !v);
          break;
        case 'close-tab':
          if (current.activeProjectId) {
            void window.masterAdmin.tabs.close(current.activeProjectId);
          }
          break;
        case 'reload-tab':
          if (current.activeProjectId) {
            void window.masterAdmin.tabs.navigate(current.activeProjectId, 'reload');
          }
          break;
        case 'capture-tab':
          if (current.activeProjectId) {
            void window.masterAdmin.tabs.captureScreenshot(current.activeProjectId);
          }
          break;
        case 'select-tab-index': {
          const target = current.tabs[action.index];
          if (target) {
            setShowDashboard(false);
            void window.masterAdmin.tabs.activate(target.projectId);
          }
          break;
        }
      }
    });

    return () => {
      active = false;
      unsubTabs();
      unsubLock();
      unsubUptime();
      unsubShortcuts();
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    syncBounds();
    const observer = new ResizeObserver(() => syncBounds());
    observer.observe(el);
    window.addEventListener('resize', syncBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncBounds);
    };
  }, [syncBounds, sidebarOpen, isDashboardVisible]);

  const shouldHideNativeView =
    isDashboardVisible ||
    lockState.locked ||
    modalOpen ||
    settingsOpen ||
    paletteOpen ||
    Boolean(trackingState) ||
    Boolean(credProject) ||
    Boolean(deleteTarget) ||
    Boolean(reportProject) ||
    cloudModalOpen ||
    Boolean(activeTab?.loadError);

  useEffect(() => {
    void window.masterAdmin.view.setOverlayHidden(shouldHideNativeView);
  }, [shouldHideNativeView]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || 'midnight';
  }, [settings.theme]);

  const recordActivity = useCallback(
    (projectId: string, action: TeamActivityAction, durationSeconds = 0) => {
      const proj = projectsById.get(projectId);
      const projectName = proj?.name || projectId;
      const entry: TeamActivityLog = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        workspaceId: cloudSession?.workspaceId || 'local',
        memberEmail: cloudSession?.email || 'yerel@cihaz',
        memberName: cloudSession?.email ? cloudSession.email.split('@')[0] : 'Ben',
        projectId,
        projectName,
        action,
        durationSeconds: Math.max(0, Math.round(durationSeconds)),
        createdAt: new Date().toISOString(),
      };
      setLocalActivityLogs((prev) => {
        const next = [entry, ...prev].slice(0, 300);
        try {
          localStorage.setItem(LOCAL_EFFORT_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      if (cloudSession) {
        void cloudClient.recordTeamActivity(cloudSession, {
          projectId,
          projectName,
          action,
          durationSeconds,
        });
      }
    },
    [projectsById, cloudSession],
  );

  const refreshTeamTelemetry = useCallback(async () => {
    if (!cloudSession) return;
    try {
      const data = await cloudClient.fetchTeamTelemetry(cloudSession);
      setTeamTelemetry(data);
      if (data.revokedForCurrentUser) {
        setRevokedNotice(
          'Ajans yöneticiniz bu çalışma alanındaki erişiminizi kapattı. Açık oturumlarınız güvenlik nedeniyle sonlandırıldı.',
        );
        const openIds = snapshotRef.current.tabs.map((tb) => tb.projectId);
        for (const pid of openIds) {
          await window.masterAdmin.tabs.close(pid);
        }
        setShowDashboard(true);
      } else {
        setRevokedNotice(null);
      }
    } catch {
      // non-blocking
    }
  }, [cloudSession]);

  useEffect(() => {
    if (!cloudSession) return;
    void refreshTeamTelemetry();
    const timer = window.setInterval(() => {
      void refreshTeamTelemetry();
      for (const tab of snapshotRef.current.tabs) {
        if (!tab.suspended) {
          const p = projectsById.get(tab.projectId);
          void cloudClient.upsertPresence(cloudSession, {
            projectId: tab.projectId,
            projectName: p?.name || tab.projectId,
          });
        }
      }
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [cloudSession, refreshTeamTelemetry, projectsById]);

  const mergedActivityLogs = useMemo(() => {
    const cloudLogs = teamTelemetry.logs;
    if (cloudLogs.length === 0) return localActivityLogs;
    const seen = new Set(cloudLogs.map((l) => `${l.projectId}-${l.action}-${l.createdAt.slice(0, 16)}`));
    const extraLocal = localActivityLogs.filter(
      (l) => !seen.has(`${l.projectId}-${l.action}-${l.createdAt.slice(0, 16)}`),
    );
    return [...cloudLogs, ...extraLocal]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 200);
  }, [teamTelemetry.logs, localActivityLogs]);

  const handleOpenProject = async (projectId: string) => {
    if (revokedNotice) return;
    setShowDashboard(false);
    const next = await window.masterAdmin.tabs.open(projectId);
    setSnapshot(next);
    if (!sessionStartByProjectRef.current.has(projectId)) {
      sessionStartByProjectRef.current.set(projectId, Date.now());
      recordActivity(projectId, 'open', 0);
    }
    if (cloudSession) {
      const p = projectsById.get(projectId);
      void cloudClient.upsertPresence(cloudSession, {
        projectId,
        projectName: p?.name || projectId,
      });
    }
    requestAnimationFrame(syncBounds);
  };

  const handleActivateTab = async (projectId: string) => {
    setShowDashboard(false);
    const next = await window.masterAdmin.tabs.activate(projectId);
    setSnapshot(next);
    requestAnimationFrame(syncBounds);
  };

  const handleCloseTab = async (projectId: string) => {
    const startedAt = sessionStartByProjectRef.current.get(projectId);
    if (startedAt) {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      sessionStartByProjectRef.current.delete(projectId);
      recordActivity(projectId, 'close', durationSeconds);
    }
    if (cloudSession) {
      void cloudClient.clearPresence(cloudSession, projectId);
    }
    const next = await window.masterAdmin.tabs.close(projectId);
    setSnapshot(next);
    if (!next.activeProjectId) {
      setShowDashboard(true);
    }
  };

  const handleSuspendTab = async (projectId: string) => {
    const next = await window.masterAdmin.tabs.suspend(projectId);
    setSnapshot(next);
  };

  const handleSetSplit = async (projectId: string | null) => {
    const next = await window.masterAdmin.tabs.setSplit(projectId);
    setSnapshot(next);
    requestAnimationFrame(syncBounds);
  };

  const handleNavigate = (projectId: string, action: NavAction) => {
    void window.masterAdmin.tabs.navigate(projectId, action);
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
      setShowDashboard(false);
      const next = await window.masterAdmin.tabs.open(created.id);
      setSnapshot(next);
      requestAnimationFrame(syncBounds);
    }
  };

  const handleSaveTracking = async (id: string, input: ProjectInput) => {
    const updated = await window.masterAdmin.projects.update(id, input);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (cloudSession) {
      void cloudClient.pushSingleProject(cloudSession, updated);
    }
  };

  const handleToggleDashboardTask = async (project: Project, taskId: string) => {
    const targetTask = (project.tasks ?? []).find((tk) => tk.id === taskId);
    const nextTasks = (project.tasks ?? []).map((tk) =>
      tk.id === taskId ? { ...tk, done: !tk.done } : tk,
    );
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
      tasks: nextTasks,
      logs: project.logs,
    });
    if (targetTask && !targetTask.done) {
      recordActivity(project.id, 'task_done', 0);
    }
  };

  const handleQuickAddDashboardTask = async (project: Project, text: string) => {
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

  const handleTogglePin = async (projectId: string) => {
    const updated = await window.masterAdmin.projects.togglePin(projectId);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    const next = await window.masterAdmin.projects.renameCategory(oldName, newName);
    setProjects(next);
  };

  const handleReorder = async (orderedIds: string[], movedId?: string, newCategory?: string) => {
    const next = await window.masterAdmin.projects.reorder(orderedIds, movedId, newCategory);
    setProjects(next);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    await window.masterAdmin.projects.remove(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setDeleteTarget(null);
  };

  const handleLockClick = () => {
    if (settings.hasPin) {
      void window.masterAdmin.lock.lock();
    } else {
      setSettingsOpen(true);
    }
  };

  const handleUnlock = async (pin: string) => {
    const res = await window.masterAdmin.lock.unlock(pin);
    setLockState(res.state);
    if (res.ok) {
      requestAnimationFrame(syncBounds);
    }
    return res.ok;
  };

  const handleUpdateSettings = async (patch: SettingsPatch) => {
    const next = await window.masterAdmin.settings.update(patch);
    setSettings(next);
  };

  const handleSetPin = async (newPin: string, currentPin?: string) => {
    const next = await window.masterAdmin.settings.setPin(newPin, currentPin);
    setSettings(next);
  };

  const handleRemovePin = async (currentPin: string) => {
    const next = await window.masterAdmin.settings.removePin(currentPin);
    setSettings(next);
  };

  const handleSaveCredentials = async (projectId: string, creds: ProjectCredentials) => {
    const summary = await window.masterAdmin.credentials.save(projectId, creds);
    setCredSummaries((prev) => ({ ...prev, [projectId]: summary }));
  };

  const handleRemoveCredentials = async (projectId: string) => {
    await window.masterAdmin.credentials.remove(projectId);
    setCredSummaries((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });
  };

  const handleOpenAddProject = (template?: PlatformTemplate | null) => {
    if (cloudSession && !canAddProject(cloudSession.plan, projects.length)) {
      setCloudLimitReached(true);
      setCloudModalOpen(true);
      return;
    }
    setEditingProject(null);
    setSelectedTemplate(template ?? null);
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

  // Automatic 30s two-way cloud pull so manager & team member changes stay synced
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
    const initialTimer = window.setTimeout(() => void syncDown(), 2500);
    const interval = window.setInterval(() => void syncDown(), 30_000);
    return () => {
      active = false;
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [cloudSession, handleMergePulledProjects]);

  const handleImportJson = async () => {
    const res = await window.masterAdmin.projects.importFromFile();
    if (!res.canceled && res.summary) {
      setProjects(res.summary.projects);
    }
    return res;
  };

  return (
    <I18nProvider lang={settings.language ?? 'tr'}>
      <div className="app-shell">
      <TabBar
        tabs={snapshot.tabs}
        activeProjectId={snapshot.activeProjectId}
        splitProjectId={snapshot.splitProjectId}
        showDashboard={isDashboardVisible}
        projectsById={projectsById}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onShowDashboard={() => setShowDashboard(true)}
        onSelectTab={handleActivateTab}
        onCloseTab={handleCloseTab}
        onSuspendTab={handleSuspendTab}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <div className="app-body">
        {sidebarOpen && (
          <Sidebar
            projects={visibleProjects}
            openProjectIds={openProjectIds}
            activeProjectId={isDashboardVisible ? null : snapshot.activeProjectId}
            hasPin={settings.hasPin}
            theme={settings.theme}
            cloudPlan={cloudSession?.plan ?? null}
            cloudEmail={cloudSession?.email ?? null}
            uptimeById={uptimeById}
            onOpenProject={handleOpenProject}
            onAddClick={() => handleOpenAddProject(null)}
            onEditClick={(project) => {
              setEditingProject(project);
              setModalOpen(true);
            }}
            onDeleteClick={(project) => {
              if (!isEmployeeMode) setDeleteTarget(project);
            }}
            onTogglePin={(id) => void handleTogglePin(id)}
            onNotesClick={(project) => setTrackingState({ project, tab: 'tasks' })}
            onRenameCategory={(oldName, newName) => void handleRenameCategory(oldName, newName)}
            onReorder={(ids, movedId, newCat) => void handleReorder(ids, movedId, newCat)}
            onCheckUptime={() => void window.masterAdmin.uptime.checkAll()}
            onToggleTheme={() =>
              void handleUpdateSettings({
                theme: settings.theme === 'light' ? 'midnight' : 'light',
              })
            }
            onCloudClick={() => {
              setCloudLimitReached(false);
              setCloudModalOpen(true);
            }}
            onLockClick={handleLockClick}
            onSettingsClick={() => setSettingsOpen(true)}
          />
        )}

        <main className="workspace">
          {!isDashboardVisible && activeTab && (
            <Toolbar
              tab={activeTab}
              project={projectsById.get(activeTab.projectId)}
              credentialSummary={credSummaries[activeTab.projectId]}
              allTabs={snapshot.tabs}
              splitTab={splitTab}
              projectsById={projectsById}
              onNavigate={handleNavigate}
              onOpenExternal={(url) => void window.masterAdmin.shell.openExternal(url)}
              onOpenNotes={(project) => setTrackingState({ project, tab: 'tasks' })}
              onOpenCredentials={(project) => setCredProject(project)}
              onCaptureScreenshot={async (id) => {
                const res = await window.masterAdmin.tabs.captureScreenshot(id);
                if (res.ok) recordActivity(id, 'screenshot', 0);
                return res.ok;
              }}
              onSetSplit={(id) => void handleSetSplit(id)}
            />
          )}

          <div ref={viewportRef} className="viewport">
            {isDashboardVisible ? (
              <Dashboard
                projects={visibleProjects}
                uptimeById={uptimeById}
                cloudEmail={cloudSession?.email ?? null}
                teamMembers={teamTelemetry.members}
                teamPresence={teamTelemetry.presence}
                teamActivityLogs={mergedActivityLogs}
                revokedNotice={revokedNotice}
                onOpenProject={(id) => void handleOpenProject(id)}
                onOpenTracking={(project, tab) => setTrackingState({ project, tab })}
                onOpenReport={(project) => setReportProject(project)}
                onAddProject={() => handleOpenAddProject(null)}
                onAddFromTemplate={(tpl) => handleOpenAddProject(tpl)}
                onCheckUptime={() => void window.masterAdmin.uptime.checkAll()}
                onToggleTask={(project, taskId) => void handleToggleDashboardTask(project, taskId)}
                onQuickAddTask={(project, text) => void handleQuickAddDashboardTask(project, text)}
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
                  if (status === 'revoked') {
                    recordActivity(projects[0]?.id || 'workspace', 'revoke', 0);
                  }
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
            ) : activeTab?.loadError ? (
              <ErrorBanner
                message={activeTab.loadError}
                url={activeTab.url}
                onRetry={() => handleNavigate(activeTab.projectId, 'reload')}
                onOpenExternal={() => void window.masterAdmin.shell.openExternal(activeTab.url)}
              />
            ) : activeTab?.suspended ? (
              <div className="empty-state">
                <h2>Bu Sekme Uyutuldu</h2>
                <p>RAM tasarrufu için duraklatıldı. Oturumun ve çerezlerin saklanıyor.</p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void handleActivateTab(activeTab.projectId)}
                >
                  Sekmeyi Uyandır
                </button>
              </div>
            ) : null}
          </div>
        </main>
      </div>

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

      {credProject && (
        <CredentialModal
          project={credProject}
          employeeMode={isEmployeeMode}
          onClose={() => setCredProject(null)}
          onSave={handleSaveCredentials}
          onRemove={handleRemoveCredentials}
          onFillNow={(id, submit) => window.masterAdmin.credentials.fillNow(id, submit)}
        />
      )}

      {paletteOpen && (
        <CommandPalette
          projects={projects}
          hasPin={settings.hasPin}
          onClose={() => setPaletteOpen(false)}
          onOpenProject={(id) => void handleOpenProject(id)}
          onAddProject={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          onCheckUptime={() => void window.masterAdmin.uptime.checkAll()}
          onLock={handleLockClick}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          projects={projects}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={handleUpdateSettings}
          onSetPin={handleSetPin}
          onRemovePin={handleRemovePin}
          onExportJson={() => window.masterAdmin.projects.exportToFile()}
          onImportJson={handleImportJson}
        />
      )}

      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Projeyi Sil</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <strong>{deleteTarget.name}</strong> projesini ve bu projeye ait kayıtlı oturum
              çerezlerini silmek istediğine emin misin?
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

      {lockState.locked && <LockScreen onUnlock={handleUnlock} />}
      </div>
    </I18nProvider>
  );
}
