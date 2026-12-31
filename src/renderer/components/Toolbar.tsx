import { useState } from 'react';
import { modKey } from '../utils/platform';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Columns2,
  ExternalLink,
  Home,
  KeyRound,
  RotateCw,
  Square,
  StickyNote,
  X,
} from 'lucide-react';
import type { CredentialSummary, NavAction, Project, TabState } from '../../shared/types';

interface ToolbarProps {
  tab: TabState;
  project?: Project;
  credentialSummary?: CredentialSummary;
  allTabs: TabState[];
  splitTab: TabState | null;
  projectsById: Map<string, Project>;
  onNavigate: (projectId: string, action: NavAction) => void;
  onOpenExternal: (url: string) => void;
  onOpenNotes: (project: Project) => void;
  onOpenCredentials: (project: Project) => void;
  onCaptureScreenshot?: (projectId: string) => Promise<boolean>;
  onSetSplit: (projectId: string | null) => void;
}

export function Toolbar({
  tab,
  project,
  credentialSummary,
  allTabs,
  splitTab,
  projectsById,
  onNavigate,
  onOpenExternal,
  onOpenNotes,
  onOpenCredentials,
  onCaptureScreenshot,
  onSetSplit,
}: ToolbarProps) {
  const [captured, setCaptured] = useState(false);

  const handleCapture = async () => {
    if (!onCaptureScreenshot) return;
    const ok = await onCaptureScreenshot(tab.projectId);
    if (ok) {
      setCaptured(true);
      setTimeout(() => setCaptured(false), 2000);
    }
  };
  const splitCandidates = allTabs.filter((t) => t.projectId !== tab.projectId);
  const splitProject = splitTab ? projectsById.get(splitTab.projectId) : undefined;
  const openTasks = (project?.tasks ?? []).filter((t) => !t.done).length;
  const hasNotesOrLinks = Boolean(
    openTasks > 0 || project?.notes?.trim() || project?.extraLinks?.length || project?.logs?.length,
  );

  return (
    <div className="toolbar">
      <button
        type="button"
        className="icon-btn"
        disabled={!tab.canGoBack}
        title="Geri"
        onClick={() => onNavigate(tab.projectId, 'back')}
      >
        <ArrowLeft size={15} />
      </button>

      <button
        type="button"
        className="icon-btn"
        disabled={!tab.canGoForward}
        title="İleri"
        onClick={() => onNavigate(tab.projectId, 'forward')}
      >
        <ArrowRight size={15} />
      </button>

      {tab.isLoading ? (
        <button
          type="button"
          className="icon-btn"
          title="Durdur"
          onClick={() => onNavigate(tab.projectId, 'stop')}
        >
          <Square size={13} />
        </button>
      ) : (
        <button
          type="button"
          className="icon-btn"
          title={`Yenile (${modKey('R')})`}
          onClick={() => onNavigate(tab.projectId, 'reload')}
        >
          <RotateCw size={14} />
        </button>
      )}

      <button
        type="button"
        className="icon-btn"
        title="Kayıtlı Admin URL'sine dön"
        onClick={() => onNavigate(tab.projectId, 'home')}
      >
        <Home size={15} />
      </button>

      <div className="url-bar" title={tab.url}>
        {tab.url}
      </div>

      {project && (
        <button
          type="button"
          className={`toolbar-chip ${credentialSummary?.hasCredentials ? 'success' : ''}`}
          title={
            credentialSummary?.hasCredentials
              ? `Kayıtlı giriş: ${credentialSummary.username} (düzenle / doldur)`
              : 'Otomatik giriş için kullanıcı adı ve şifre kaydet'
          }
          onClick={() => onOpenCredentials(project)}
        >
          <KeyRound size={13} />
          <span>{credentialSummary?.hasCredentials ? 'Şifre Kayıtlı' : 'Şifre Kaydet'}</span>
        </button>
      )}

      {project && (
        <button
          type="button"
          className={`toolbar-chip ${hasNotesOrLinks ? 'accent' : ''}`}
          title="Görevler, Yenileme Tarihleri, İşlem Geçmişi ve Notlar"
          onClick={() => onOpenNotes(project)}
        >
          <StickyNote size={13} />
          <span>Takip{openTasks > 0 ? ` (${openTasks})` : ''}</span>
        </button>
      )}

      {onCaptureScreenshot && (
        <button
          type="button"
          className={`toolbar-chip ${captured ? 'success' : ''}`}
          title={`Ekran görüntüsünü panoya kopyala (${modKey('Shift+S')}) — WhatsApp'a Ctrl+V ile yapıştır`}
          onClick={() => void handleCapture()}
        >
          {captured ? <Check size={13} /> : <Camera size={13} />}
          <span>{captured ? 'Kopyalandı!' : 'Ekran Görüntüsü'}</span>
        </button>
      )}

      {splitTab ? (
        <div className="split-control">
          <Columns2 size={13} />
          <span className="split-control-name">{splitProject?.name ?? splitTab.title}</span>
          <button
            type="button"
            className="icon-btn"
            title="Sağ ekranı yenile"
            onClick={() => onNavigate(splitTab.projectId, 'reload')}
          >
            <RotateCw size={12} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Bölünmüş ekranı kapat"
            onClick={() => onSetSplit(null)}
          >
            <X size={13} />
          </button>
        </div>
      ) : (
        splitCandidates.length > 0 && (
          <div className="split-picker" title="İkinci bir açık sekmeyi sağda yan yana aç">
            <Columns2 size={13} />
            <select
              className="split-select"
              value=""
              onChange={(e) => {
                if (e.target.value) onSetSplit(e.target.value);
              }}
            >
              <option value="">Yan Yana Aç...</option>
              {splitCandidates.map((cand) => {
                const p = projectsById.get(cand.projectId);
                return (
                  <option key={cand.projectId} value={cand.projectId}>
                    {p?.name ?? cand.title}
                  </option>
                );
              })}
            </select>
          </div>
        )
      )}

      <button
        type="button"
        className="icon-btn"
        title="Harici tarayıcıda aç"
        onClick={() => onOpenExternal(tab.url)}
      >
        <ExternalLink size={15} />
      </button>
    </div>
  );
}
