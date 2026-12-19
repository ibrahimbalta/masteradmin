import { AlertTriangle, ExternalLink, RotateCw } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  url: string;
  onRetry: () => void;
  onOpenExternal: () => void;
}

export function ErrorBanner({ message, url, onRetry, onOpenExternal }: ErrorBannerProps) {
  return (
    <div className="error-panel">
      <AlertTriangle size={28} color="#f87171" />
      <h3>Admin sayfası yüklenemedi</h3>
      <p>{message}</p>
      <p style={{ fontSize: 12 }}>{url}</p>
      <div className="error-actions">
        <button type="button" className="btn-primary" onClick={onRetry}>
          <RotateCw size={14} />
          Tekrar Dene
        </button>
        <button type="button" className="btn-secondary" onClick={onOpenExternal}>
          <ExternalLink size={14} />
          Tarayıcıda Aç
        </button>
      </div>
    </div>
  );
}
