import { ArrowLeft, ArrowRight, ExternalLink, Home, RotateCw, Square } from 'lucide-react';
import type { NavAction, TabState } from '../../shared/types';

interface ToolbarProps {
  tab: TabState;
  onNavigate: (action: NavAction) => void;
  onOpenExternal: (url: string) => void;
}

export function Toolbar({ tab, onNavigate, onOpenExternal }: ToolbarProps) {
  return (
    <div className="toolbar">
      <button
        type="button"
        className="icon-btn"
        disabled={!tab.canGoBack}
        title="Geri"
        onClick={() => onNavigate('back')}
      >
        <ArrowLeft size={15} />
      </button>

      <button
        type="button"
        className="icon-btn"
        disabled={!tab.canGoForward}
        title="İleri"
        onClick={() => onNavigate('forward')}
      >
        <ArrowRight size={15} />
      </button>

      {tab.isLoading ? (
        <button
          type="button"
          className="icon-btn"
          title="Durdur"
          onClick={() => onNavigate('stop')}
        >
          <Square size={13} />
        </button>
      ) : (
        <button
          type="button"
          className="icon-btn"
          title="Yenile"
          onClick={() => onNavigate('reload')}
        >
          <RotateCw size={14} />
        </button>
      )}

      <button
        type="button"
        className="icon-btn"
        title="Kayıtlı Admin URL'sine dön"
        onClick={() => onNavigate('home')}
      >
        <Home size={15} />
      </button>

      <div className="url-bar" title={tab.url}>
        {tab.url}
      </div>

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
