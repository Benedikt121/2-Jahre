import { useState } from 'react';
import { Film, Image as ImageIcon, Layers } from 'lucide-react';

export type MediaKind = 'image' | 'video' | 'layer';

interface MediaPlaceholderProps {
  /** Relativer Asset-Pfad innerhalb von /assets/, z. B. "images/berlin-01.webp" */
  assetPath?: string;
  kind?: MediaKind;
  alt?: string;
  aspectClassName?: string;
  className?: string;
  /** Video-Optionen für iOS-konforme Wiedergabe (playsInline immer aktiv) */
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
}

/**
 * Fehlertolerante Medien-Komponente laut AGENTS.md:
 * Zeigt bei fehlendem Pfad oder Ladefehler (404) eine stilvolle Platzhalter-Box
 * mit dem erwarteten Dateinamen statt eines kaputten Bildes oder Crashs.
 */
export function MediaPlaceholder({
  assetPath,
  kind = 'image',
  alt = 'Asset-Platzhalter',
  aspectClassName = 'aspect-[4/3]',
  className = '',
  autoPlay = true,
  loop = true,
  muted = true,
}: MediaPlaceholderProps) {
  const [hasError, setHasError] = useState(false);

  const normalizedSrc = assetPath
    ? assetPath.startsWith('/')
      ? assetPath
      : `/assets/${assetPath}`
    : null;

  const showFallback = !normalizedSrc || hasError;

  if (!showFallback && kind === 'video') {
    return (
      <video
        src={normalizedSrc}
        playsInline
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        onError={() => setHasError(true)}
        className={`w-full rounded-2xl object-cover ${aspectClassName} ${className}`}
      />
    );
  }

  if (!showFallback && (kind === 'image' || kind === 'layer')) {
    return (
      <img
        src={normalizedSrc}
        alt={alt}
        draggable={false}
        onError={() => setHasError(true)}
        className={`w-full rounded-2xl object-cover ${aspectClassName} ${className}`}
      />
    );
  }

  const Icon =
    kind === 'video' ? Film : kind === 'layer' ? Layers : ImageIcon;

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-white/10 via-white/5 to-transparent p-4 text-center backdrop-blur-md ${aspectClassName} ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/75">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-wider text-white/50">
          {kind === 'video'
            ? 'Video-Platzhalter'
            : kind === 'layer'
              ? 'Ebenen-Platzhalter'
              : 'Bild-Platzhalter'}
        </p>
        <p className="max-w-[220px] break-all font-mono text-xs text-white/80">
          {assetPath || 'assets/placeholder'}
        </p>
      </div>
    </div>
  );
}
