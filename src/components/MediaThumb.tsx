import { useState } from 'react';
import { Film, Clapperboard } from 'lucide-react';
import { getEditorialGradient } from '../utils/format';

interface MediaThumbProps {
  src?: string | null;
  alt: string;
  aspect: '16:9' | '3:4';
  fallbackTitle: string;
  fallbackSubtitle?: string;
  rank?: number;
  className?: string;
  children?: React.ReactNode;
}

export function MediaThumb({
  src,
  alt,
  aspect,
  fallbackTitle,
  fallbackSubtitle,
  rank,
  className = '',
  children,
}: MediaThumbProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const aspectClass = aspect === '16:9' ? 'aspect-video' : 'aspect-[3/4]';
  const gradient = getEditorialGradient(fallbackTitle);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${aspectClass} ${className}`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(src!)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-4">
          <div className="flex items-center justify-between text-[#98A2B3]/80">
            {aspect === '16:9' ? (
              <Film className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Clapperboard className="h-4 w-4" aria-hidden="true" />
            )}
            {typeof rank === 'number' && (
              <span className="font-mono text-xs tabular-nums text-[#F5F3EF]/60">
                {String(rank).padStart(2, '0')}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 font-display text-sm font-semibold leading-snug text-[#F5F3EF]/90">
              {fallbackTitle}
            </p>
            {fallbackSubtitle && (
              <p className="mt-1 truncate text-xs text-[#98A2B3]">{fallbackSubtitle}</p>
            )}
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D11]/85 via-[#0B0D11]/20 to-transparent" />
      {children}
    </div>
  );
}
