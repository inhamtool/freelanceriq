import { useState } from 'react';

interface ProfileAvatarProps {
  name: string;
  imageUrl?: string | null;
  className?: string;
}

export function ProfileAvatar({ name, imageUrl, className }: ProfileAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const url = imageUrl?.trim().replace(/^\/\//, 'https://');
  const showPhoto = url && /^https?:\/\//i.test(url) && failedUrl !== url;

  return (
    <div className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border text-xl font-extrabold ${className ?? ''}`}>
      {showPhoto ? (
        <img
          src={url}
          alt={`Profile photo of ${name}`}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <span aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
