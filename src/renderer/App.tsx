import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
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
  UpdateStatus,
  UptimeResult,
} from '../shared/types';
import { CommandPalette } from './components/CommandPalette';
import { CredentialModal } from './components/CredentialModal';
import { ErrorBanner } from './components/ErrorBanner';
import { LockScreen } from './components/LockScreen';
import { ProjectAvatar } from './components/ProjectAvatar';
import { ProjectModal } from './components/ProjectModal';
import { ProjectNotesModal } from './components/ProjectNotesModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { UpdateBanner } from './components/UpdateBanner';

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
  });
  const [lockState, setLockState] = useState<LockState>({ locked: false, hasPin: false });
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ state: 'idle' });
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [uptimeById, setUptimeById] = useState<Record<string, UptimeResult>>({});
  const [credSummaries, setCredSummaries] = useState<Record<string, CredentialSummary>>({});

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [notesProject, setNotesProject] = useState<Project | null>(null);
  const [credProject, setCredProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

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
      window.masterAdmin.updater.getStatus(),
      window.masterAdmin.uptime.getAll(),
      window.masterAdmin.credentials.listSummaries(),
    ]).then(([projList, tabState, appSettings, initialLock, initialUpdate, initialUptime, creds]) => {
      if (!active) return;
      setProjects(projList);
      setSnapshot(tabState);
      setSettings(appSettings);
      setLockState(initialLock);
      setUpdateStatus(initialUpdate);
      setUptimeById(initialUptime);
      setCredSummaries(creds);
    });

    const unsubTabs = window.masterAdmin.tabs.onUpdated((next) => {
      setSnapshot(next);
      // Sync newly captured favicons into project list state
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

    const unsubUpdater = window.masterAdmin.updater.onStatus((next) => {
      setUpdateStatus(next);
      if (next.state === 'available' || next.state === 'downloaded') {
        setUpdateDismissed(false);
      }
    });

    const unsubUptime = window.masterAdmin.uptime.onUpdated((results) => {
      setUptimeById(results);
    });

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
        case 'select-tab-index': {
          const target = current.tabs[action.index];
          if (target) {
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
      unsubUpdater();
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
  }, [syncBounds, sidebarOpen, Boolean(activeTab), updateStatus.state, updateDismissed]);

  const shouldHideNativeView =
    lockState.locked ||
    modalOpen ||
    settingsOpen ||
    paletteOpen ||
    Boolean(notesProject) ||
    Boolean(credProject) ||
    Boolean(deleteTarget) ||
    Boolean(activeTab?.loadError);

  useEffect(() => {
    void window.masterAdmin.view.setOverlayHidden(shouldHideNativeView);
  }, [shouldHideNativeView]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || 'midnight';
  }, [settings.theme]);

  const handleOpenProject = async (projectId: string) => {
    const next = await window.masterAdmin.tabs.open(projectId);
    setSnapshot(next);
    requestAnimationFrame(syncBounds);
  };

  const handleActivateTab = async (projectId: string) => {
    const next = await window.masterAdmin.tabs.activate(projectId);
    setSnapshot(next);
  };

  const handleCloseTab = async (projectId: string) => {
    const next = await window.masterAdmin.tabs.close(projectId);
    setSnapshot(next);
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
    } else {
      const created = await window.masterAdmin.projects.create(input);
      setProjects((prev) => [...prev, created]);
      const next = await window.masterAdmin.tabs.open(created.id);
      setSnapshot(next);
      requestAnimationFrame(syncBounds);
    }
  };

  const handleSaveNotes = async (id: string, input: ProjectInput) => {
    const updated = await window.masterAdmin.projects.update(id, input);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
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

  const handleImportJson = async () => {
    const res = await window.masterAdmin.projects.importFromFile();
    if (!res.canceled && res.summary) {
      setProjects(res.summary.projects);
    }
    return res;
  };

  return (
    <div className="app-shell">
      {!updateDismissed && (
        <UpdateBanner
          status={updateStatus}
          onDownload={() => void window.masterAdmin.updater.download()}
          onInstall={() => void window.masterAdmin.updater.install()}
          onDismiss={() => setUpdateDismissed(true)}
        />
      )}

      <TabBar
        tabs={snapshot.tabs}
        activeProjectId={snapshot.activeProjectId}
        splitProjectId={snapshot.splitProjectId}
        projectsById={projectsById}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onSelectTab={handleActivateTab}
        onCloseTab={handleCloseTab}
        onSuspendTab={handleSuspendTab}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <div className="app-body">
        {sidebarOpen && (
          <Sidebar
            projects={projects}
            openProjectIds={openProjectIds}
            activeProjectId={snapshot.activeProjectId}
            hasPin={settings.hasPin}
            uptimeById={uptimeById}
            onOpenProject={handleOpenProject}
            onAddClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            onEditClick={(project) => {
              setEditingProject(project);
              setModalOpen(true);
            }}
            onDeleteClick={(project) => setDeleteTarget(project)}
            onTogglePin={(id) => void handleTogglePin(id)}
            onNotesClick={(project) => setNotesProject(project)}
            onRenameCategory={(oldName, newName) => void handleRenameCategory(oldName, newName)}
            onReorder={(ids, movedId, newCat) => void handleReorder(ids, movedId, newCat)}
            onCheckUptime={() => void window.masterAdmin.uptime.checkAll()}
            onLockClick={handleLockClick}
            onSettingsClick={() => setSettingsOpen(true)}
          />
        )}

        <main className="workspace">
          {activeTab && (
            <Toolbar
              tab={activeTab}
              project={projectsById.get(activeTab.projectId)}
              credentialSummary={credSummaries[activeTab.projectId]}
              allTabs={snapshot.tabs}
              splitTab={splitTab}
              projectsById={projectsById}
              onNavigate={handleNavigate}
              onOpenExternal={(url) => void window.masterAdmin.shell.openExternal(url)}
              onOpenNotes={(project) => setNotesProject(project)}
              onOpenCredentials={(project) => setCredProject(project)}
              onSetSplit={(id) => void handleSetSplit(id)}
            />
          )}

          <div ref={viewportRef} className="viewport">
            {!activeTab ? (
              <div className="empty-state">
                <h2>Tüm Admin Panellerin Tek Pencerede</h2>
                <p>
                  Her proje kendi izole oturumuna sahiptir. Bir kez giriş yap, sekmeler arasında
                  anında geçiş yaparak güncellemelerini tamamla.
                </p>

                {projects.length === 0 ? (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setEditingProject(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus size={15} />
                    İlk Projeni Ekle
                  </button>
                ) : (
                  <div className="quick-grid">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="quick-card"
                        onClick={() => void handleOpenProject(p.id)}
                      >
                        <div className="project-icon">
                          <ProjectAvatar
                            faviconUrl={p.faviconUrl}
                            icon={p.icon}
                            color={p.color}
                          />
                        </div>
                        <span className="project-name">{p.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : activeTab.loadError ? (
              <ErrorBanner
                message={activeTab.loadError}
                url={activeTab.url}
                onRetry={() => handleNavigate(activeTab.projectId, 'reload')}
                onOpenExternal={() => void window.masterAdmin.shell.openExternal(activeTab.url)}
              />
            ) : activeTab.suspended ? (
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
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setEditingProject(null);
          }}
          onSubmit={handleSaveProject}
        />
      )}

      {notesProject && (
        <ProjectNotesModal
          project={notesProject}
          onClose={() => setNotesProject(null)}
          onSave={handleSaveNotes}
          onOpenExternal={(url) => void window.masterAdmin.shell.openExternal(url)}
        />
      )}

      {credProject && (
        <CredentialModal
          project={credProject}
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
          updateStatus={updateStatus}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={handleUpdateSettings}
          onSetPin={handleSetPin}
          onRemovePin={handleRemovePin}
          onExportJson={() => window.masterAdmin.projects.exportToFile()}
          onImportJson={handleImportJson}
          onCheckUpdate={async () => {
            await window.masterAdmin.updater.check();
          }}
          onDownloadUpdate={() => window.masterAdmin.updater.download()}
          onInstallUpdate={() => window.masterAdmin.updater.install()}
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

      {lockState.locked && <LockScreen onUnlock={handleUnlock} />}
    </div>
  );
}
