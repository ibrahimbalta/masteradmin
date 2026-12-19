import { useEffect, useState } from 'react';

interface ProjectAvatarProps {
  faviconUrl?: string | null;
  icon: string;
  color: string;
  size?: 'sm' | 'md';
}

export function ProjectAvatar({ faviconUrl, icon, color, size = 'md' }: ProjectAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [faviconUrl]);

  const showImg = Boolean(faviconUrl) && !imgFailed;
  const cls = size === 'sm' ? 'tab-badge' : 'project-icon-inner';

  if (showImg && faviconUrl) {
    return (
      <span className={`${cls} avatar-img-wrap`}>
        <img
          src={faviconUrl}
          alt=""
          className="avatar-img"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className={cls} style={{ background: color }}>
      {icon}
    </span>
  );
}
