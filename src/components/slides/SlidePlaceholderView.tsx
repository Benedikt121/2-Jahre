import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Music2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STORY_CONFIG, type SlideMeta } from '../../config/storyConfig';
import { MediaPlaceholder } from '../ui/MediaPlaceholder';

interface SlidePlaceholderViewProps {
  slide: SlideMeta;
  totalSlides: number;
  isPaused: boolean;
  isMuted: boolean;
  gyroStatus: string;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onUnlockSensors: () => void;
}

/**
 * Minimales Slide-Grundgerüst für Phase 1.
 * Wird in den folgenden Phasen durch die einzelnen Slide-Komponenten (Slide01Intro … Slide14Finale) ersetzt.
 */
export function SlidePlaceholderView({
  slide,
  totalSlides,
  isPaused,
  isMuted,
  gyroStatus,
  onPrev,
  onNext,
  onTogglePause,
  onToggleMute,
  onUnlockSensors,
}: SlidePlaceholderViewProps) {
  const trackInfo = slide.audioTrack
    ? STORY_CONFIG.audioTracks[slide.audioTrack]
    : null;

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-5 pb-safe pt-3">
      {/* Kopfzeile mit Kapitel & Audio-Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
            {slide.chapter}
          </p>
          <p className="tabular-nums text-xs text-white/45">
            Slide {slide.id} / {totalSlides} ·{' '}
            {slide.interactive ? 'Interaktiv' : 'Auto-Flow'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? 'Fortsetzen' : 'Pausieren'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 backdrop-blur-md transition active:scale-95"
          >
            {isPaused ? (
              <Play className="h-4 w-4" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Ton aktivieren' : 'Stummschalten'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 backdrop-blur-md transition active:scale-95"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Zentrale Slide-Bühne mit Gyro-Tilt-Demo */}
      <AnimatePresence mode="wait">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.98 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 text-center"
        >
          <div className="space-y-1.5">
            <span className="inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/75 backdrop-blur-md">
              Phase 1 · Grundgerüst
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {slide.title}
            </h1>
            <p className="text-sm text-white/70">{slide.subtitle}</p>
          </div>

          {/* Gyroskop- / Maus-Neigungstest + Asset-Platzhalter */}
          <div className="gyro-tilt relative w-full overflow-hidden rounded-3xl border border-white/15 bg-black/30 p-3 shadow-2xl backdrop-blur-xl">
            <div className="holo-glare absolute inset-0 z-10 rounded-3xl" />
            <MediaPlaceholder
              assetPath={slide.sampleAssetPath ?? `images/slide-${slide.id}.webp`}
              kind={
                slide.sampleAssetPath?.endsWith('.mp4')
                  ? 'video'
                  : slide.sampleAssetPath?.endsWith('.svg')
                    ? 'layer'
                    : 'image'
              }
              alt={slide.title}
            />
          </div>

          {/* Audio- & Sensor-Status */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/65">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
              <Music2 className="h-3.5 w-3.5" />
              {trackInfo
                ? `${trackInfo.title} – ${trackInfo.artist}`
                : 'Kein Kapitel-Track (Stumm / Originalton)'}
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1">
              Sensor: {gyroStatus}
            </span>
          </div>

          {slide.id === 1 && (
            <button
              type="button"
              onClick={onUnlockSensors}
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg transition active:scale-95"
            >
              Audio & Gyroskop entsperren →
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation unten (Touch + Desktop-Tastatur) */}
      <div className="mx-auto flex w-full max-w-sm items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={slide.id <= 1}
          className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md transition disabled:opacity-30 active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" />
          Zurück
        </button>

        <span className="text-[11px] text-white/45">
          ← / → · Space
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={slide.id >= totalSlides}
          className="flex items-center gap-1 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition disabled:opacity-30 active:scale-95"
        >
          Weiter
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
