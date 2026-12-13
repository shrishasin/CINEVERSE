import React, { useEffect, useRef, useState } from 'react';
import { Film, User } from 'lucide-react';
import { getTmdbImageUrl, TmdbBackdropSize, TmdbPosterSize, TmdbProfileSize } from '@/utils/tmdbImage';

interface SmartImageProps {
  path: string | null | undefined;
  size?: TmdbPosterSize | TmdbBackdropSize | TmdbProfileSize;
  alt: string;
  className?: string;
  fallbackType?: 'poster' | 'backdrop' | 'profile';
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export const SmartImage: React.FC<SmartImageProps> = ({
  path,
  size = 'w500',
  alt,
  className = '',
  fallbackType = 'poster',
  fallbackTitle,
  loading = 'lazy',
}) => {
  const src = getTmdbImageUrl(path, size);
  const imgRef = useRef<HTMLImageElement>(null);
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setErrored(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (!src || errored) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#171A24] via-[#11131A] to-[#08090D] p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(245,196,81,0.14),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(56,189,248,0.12),transparent_50%)]" />
        <div className="relative z-10 flex flex-col items-center gap-1.5">
          {fallbackType === 'profile' ? (
            <User className="h-6 w-6 text-[#F5C451]/70" />
          ) : (
            <Film className="h-6 w-6 text-[#F5C451]/70" />
          )}
          {fallbackTitle && (
            <span className="line-clamp-2 font-display text-[11px] font-bold tracking-wide text-white/85">
              {fallbackTitle}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      key={src}
      src={src}
      alt={alt}
      loading={loading}
      onLoad={() => setLoaded(true)}
      onError={() => setErrored(true)}
      className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    />
  );
};
