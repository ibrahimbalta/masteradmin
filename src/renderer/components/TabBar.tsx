import { Loader2, Moon, PanelLeft, Search, X } from 'lucide-react';
import type { Project, TabState } from '../../shared/types';
import { ProjectAvatar } from './ProjectAvatar';

interface TabBarProps {
  tabs: TabState[];
  activeProjectId: string | null;
  splitProjectId: string | null;
  projectsById: Map<string, Project>;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectTab: (projectId: string) => void;
  onCloseTab: (projectId: string) => void;
  onSuspendTab: (projectId: string) => void;
  onOpenPalette: () => void;
}

export function TabBar({
  tabs,
  activeProjectId,
  splitProjectId,
  projectsById,
  sidebarOpen,
  onToggleSidebar,
  onSelectTab,
  onCloseTab,
  onSuspendTab,
  onOpenPalette,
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
          <span className="tabbar-empty">Açık sekme yok — soldan proje seçin veya Ctrl+K ile arayın</span>
        ) : (
          tabs.map((tab, index) => {
            const project = projectsById.get(tab.projectId);
            const isActive = tab.projectId === activeProjectId;
            const isSplit = tab.projectId === splitProjectId;
            return (
              <div
                key={tab.projectId}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                className={`tab-item ${isActive ? 'active' : ''} ${isSplit ? 'split' : ''} ${tab.suspended ? 'suspended' : ''}`}
                onClick={() => onSelectTab(tab.projectId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectTab(tab.projectId);
                }}
                title={`${project?.name ?? tab.title}${index < 9 ? ` (Ctrl+${index + 1})` : ''}${tab.suspended ? ' — Uyutuldu (tıkla uyandır)' : ''}`}
              >
                {tab.isLoading ? (
                  <span className="tab-badge" style={{ background: project?.color ?? '#3b82f6' }}>
                    <Loader2 size={11} className="spin" />
                  </span>
                ) : tab.suspended ? (
                  <span className="tab-badge suspended-badge" title="Uyutuldu">
                    <Moon size={11} />
                  </span>
                ) : (
                  <ProjectAvatar
                    faviconUrl={tab.faviconUrl ?? project?.faviconUrl}
                    icon={project?.icon ?? 'P'}
                    color={project?.color ?? '#3b82f6'}
                    size="sm"
                  />
                )}

                <span className="tab-title">{project?.name ?? tab.title}</span>

                {isSplit && <span className="split-pill">Sağ</span>}

                {!tab.suspended && (
                  <button
                    type="button"
                    className="tab-close tab-suspend"
                    title="Sekmeyi uyut (RAM boşalt, oturum korunur)"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSuspendTab(tab.projectId);
                    }}
                  >
                    <Moon size={11} />
                  </button>
                )}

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

      <button
        type="button"
        className="palette-trigger"
        onClick={onOpenPalette}
        title="Hızlı Arama & Komutlar (Ctrl+K)"
      >
        <Search size={13} />
        <span>Hızlı Ara</span>
        <kbd className="kbd-hint">Ctrl+K</kbd>
      </button>
    </header>
  );
}
