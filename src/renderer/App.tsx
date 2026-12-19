import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { NavAction, Project, ProjectInput, TabsSnapshot } from '../shared/types';
import { ErrorBanner } from './components/ErrorBanner';
import { ProjectModal } from './components/ProjectModal';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';

export function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [snapshot, setSnapshot] = useState<TabsSnapshot>({ tabs: [], activeProjectId: null });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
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
    void Promise.all([window.masterAdmin.projects.list(), window.masterAdmin.tabs.getState()]).then(
      ([projList, tabState]) => {
        if (!active) return;
        setProjects(projList);
        setSnapshot(tabState);
      },
    );

    const unsubscribe = window.masterAdmin.tabs.onUpdated((next) => {
      setSnapshot(next);
    });

    return () => {
      active = false;
      unsubscribe();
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
  }, [syncBounds, sidebarOpen, Boolean(activeTab)]);

  const shouldHideNativeView = modalOpen || Boolean(deleteTarget) || Boolean(activeTab?.loadError);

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

  return (
    <div className="app-shell">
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
    </div>
  );
}
