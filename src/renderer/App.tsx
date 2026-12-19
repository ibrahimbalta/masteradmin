import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  AppSettings,
  LockState,
  NavAction,
  Project,
  ProjectInput,
  SettingsPatch,
  TabsSnapshot,
  UpdateStatus,
} from '../shared/types';
import { ErrorBanner } from './components/ErrorBanner';
import { LockScreen } from './components/LockScreen';
import { ProjectModal } from './components/ProjectModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { UpdateBanner } from './components/UpdateBanner';

export function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [snapshot, setSnapshot] = useState<TabsSnapshot>({ tabs: [], activeProjectId: null });
  const [settings, setSettings] = useState<AppSettings>({
    hasPin: false,
    lockOnStartup: false,
    closeToTray: true,
  });
  const [lockState, setLockState] = useState<LockState>({ locked: false, hasPin: false });
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({ state: 'idle' });
  const [updateDismissed, setUpdateDismissed] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);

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
    const set = new Set<string>(['Genel']);
    for (const p of projects) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [projects]);

  const activeTab = useMemo(
    () => snapshot.tabs.find((t) => t.projectId === snapshot.activeProjectId) ?? null,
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
    ]).then(([projList, tabState, appSettings, initialLock, initialUpdate]) => {
      if (!active) return;
      setProjects(projList);
      setSnapshot(tabState);
      setSettings(appSettings);
      setLockState(initialLock);
      setUpdateStatus(initialUpdate);
    });

    const unsubTabs = window.masterAdmin.tabs.onUpdated((next) => setSnapshot(next));
    const unsubLock = window.masterAdmin.lock.onChanged((next) => setLockState(next));
    const unsubUpdater = window.masterAdmin.updater.onStatus((next) => {
      setUpdateStatus(next);
      if (next.state === 'available' || next.state === 'downloaded') {
        setUpdateDismissed(false);
      }
    });

    return () => {
      active = false;
      unsubTabs();
      unsubLock();
      unsubUpdater();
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
    Boolean(deleteTarget) ||
    Boolean(activeTab?.loadError);

  useEffect(() => {
    void window.masterAdmin.view.setOverlayHidden(shouldHideNativeView);
  }, [shouldHideNativeView]);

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

  const handleNavigate = (action: NavAction) => {
    if (!activeTab) return;
    void window.masterAdmin.tabs.navigate(activeTab.projectId, action);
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
        projectsById={projectsById}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onSelectTab={handleActivateTab}
        onCloseTab={handleCloseTab}
      />

      <div className="app-body">
        {sidebarOpen && (
          <Sidebar
            projects={projects}
            openProjectIds={openProjectIds}
            activeProjectId={snapshot.activeProjectId}
            hasPin={settings.hasPin}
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
            onLockClick={handleLockClick}
            onSettingsClick={() => setSettingsOpen(true)}
          />
        )}

        <main className="workspace">
          {activeTab && (
            <Toolbar
              tab={activeTab}
              onNavigate={handleNavigate}
              onOpenExternal={(url) => void window.masterAdmin.shell.openExternal(url)}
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
                        <span className="project-icon" style={{ background: p.color }}>
                          {p.icon}
                        </span>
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
                onRetry={() => handleNavigate('reload')}
                onOpenExternal={() => void window.masterAdmin.shell.openExternal(activeTab.url)}
              />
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

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          updateStatus={updateStatus}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={handleUpdateSettings}
          onSetPin={handleSetPin}
          onRemovePin={handleRemovePin}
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
