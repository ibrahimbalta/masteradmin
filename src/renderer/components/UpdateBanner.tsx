import { Download, RotateCw, X } from 'lucide-react';
import type { UpdateStatus } from '../../shared/types';

interface UpdateBannerProps {
  status: UpdateStatus;
  onDownload: () => void;
  onInstall: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({ status, onDownload, onInstall, onDismiss }: UpdateBannerProps) {
  if (
    status.state !== 'available' &&
    status.state !== 'downloading' &&
    status.state !== 'downloaded'
  ) {
    return null;
  }

  return (
    <div className="update-banner">
      <span>{status.message}</span>
      <div className="update-banner-actions">
        {status.state === 'available' && (
          <button type="button" className="btn-primary btn-sm" onClick={onDownload}>
            <Download size={13} />
            İndir
          </button>
        )}
        {status.state === 'downloaded' && (
          <button type="button" className="btn-primary btn-sm" onClick={onInstall}>
            <RotateCw size={13} />
            Yeniden Başlat ve Güncelle
          </button>
        )}
        {status.state !== 'downloading' && (
          <button type="button" className="icon-btn" onClick={onDismiss} title="Gizle">
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
