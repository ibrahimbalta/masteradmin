import { Loader2, PanelLeft, X } from 'lucide-react';
import type { Project, TabState } from '../../shared/types';

interface TabBarProps {
  tabs: TabState[];
  activeProjectId: string | null;
  projectsById: Map<string, Project>;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectTab: (projectId: string) => void;
  onCloseTab: (projectId: string) => void;
}

export function TabBar({
  tabs,
  activeProjectId,
  projectsById,
  sidebarOpen,
  onToggleSidebar,
  onSelectTab,
  onCloseTab,
}: TabBarProps) {
  return (
    <header className="tabbar">
      <button
        type="button"
        className="tabbar-toggle"
        onClick={onToggleSidebar}
        title={sidebarOpen ? 'Sol menüyü gizle' : 'Sol menüyü göster'}
      >
        <PanelLeft size={16} />
      </button>

      <div className="tabbar-tabs">
        {tabs.length === 0 ? (
          <span className="tabbar-empty">Açık sekme yok — soldan bir proje seçin</span>
        ) : (
          tabs.map((tab) => {
            const project = projectsById.get(tab.projectId);
            const isActive = tab.projectId === activeProjectId;
            return (
              <div
                key={tab.projectId}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                className={`tab-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTab(tab.projectId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectTab(tab.projectId);
                }}
              >
                <span
                  className="tab-badge"
                  style={{ background: project?.color ?? '#3b82f6' }}
                >
                  {tab.isLoading ? (
                    <Loader2 size={11} className="spin" />
                  ) : (
                    project?.icon ?? 'P'
                  )}
                </span>
                <span className="tab-title">{project?.name ?? tab.title}</span>
                <button
                  type="button"
                  className="tab-close"
                  title="Sekmeyi kapat (oturum saklanır)"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.projectId);
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </header>
  );
}
