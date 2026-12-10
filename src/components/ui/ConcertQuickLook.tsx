import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'motion/react';
import { Pause, Play, X } from 'lucide-react';
import type { ConcertNoteItem } from '../../config/storyConfig';

interface ConcertQuickLookProps {
  concert: ConcertNoteItem;
  year: string;
  onClose: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

function formatClipTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * iOS Fotos / Quick-Look Erinnerungs-Player für Slide 9:
 * - Elastisches Nach-unten-Wischen (Swipe-Down) schließt das Overlay weich zurück in die Notiz
 * - Hauchdünne, ziehbare Scrub-Zeitleiste + Laufzeit & Play/Pause-Feedback
 * - Dezenter warmer Ambient-Backlight-Schimmer hinter dem Video (besonders edel bei Querformat)
 * - Multi-Clip-Unterstützung für Splash! (6 Segmente oben, Links/Rechts-Tippen & Auto-Advance)
 */
export function ConcertQuickLook({
  concert,
  year,
  onClose,
}: ConcertQuickLookProps) {
  const mediaList = concert.media ?? [];
  const [mediaIdx, setMediaIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const draggedRef = useRef(false);

  const dragY = useMotionValue(0);
  const backdropOpacity = useTransform(dragY, [0, 240], [1, 0.18]);
  const mediaScale = useTransform(dragY, [0, 240], [1, 0.86]);

  const currentMedia = mediaList[mediaIdx] ?? null;
  const isVideo = currentMedia?.kind === 'video';

  // Video beim Öffnen oder Clip-Wechsel sauber mit Originalton starten
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setIsPaused(false);
    if (!isVideo) return;
    const vid = videoRef.current;
    if (!vid) return;

    vid.currentTime = 0;
    vid.muted = false;
    vid.play().catch(() => {
      vid.muted = true;
      vid.play().catch(() => {});
    });
  }, [concert.id, mediaIdx, isVideo]);

  const togglePlayPause = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPaused(false);
    } else {
      vid.pause();
      setIsPaused(true);
    }
  };

  const handleDragStart = () => {
    draggedRef.current = true;
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      onClose();
    }
    window.setTimeout(() => {
      draggedRef.current = false;
    }, 60);
  };

  const handleStageTap = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (draggedRef.current) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);

    if (mediaList.length > 1) {
      if (relX < 0.3) {
        setMediaIdx((prev) => (prev > 0 ? prev - 1 : mediaList.length - 1));
        return;
      }
      if (relX > 0.7) {
        setMediaIdx((prev) => (prev + 1) % mediaList.length);
        return;
      }
    }

    if (isVideo) {
      togglePlayPause();
    }
  };

  const handleScrub = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!currentMedia) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="fixed inset-0 z-50 flex flex-col text-white"
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
      }}
    >
      {/* Hintergrund dimmt beim Nach-unten-Wischen elastisch mit aus */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: backdropOpacity }}
        className="pointer-events-none absolute inset-0 bg-black"
      />

      {/* Dezenter warmer Ambient-Backlight-Schimmer hinter dem Video */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: backdropOpacity }}
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              'radial-gradient(ellipse 80% 45% at 50% 50%, rgba(229,184,42,0.14) 0%, rgba(180,83,9,0.06) 42%, transparent 74%)',
          }}
        />
      </motion.div>

      {/* Oberer iOS-Fotos-Header */}
      <motion.div
        style={{ opacity: backdropOpacity }}
        className="relative z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pb-4 pt-safe"
      >
        {/* Kleiner iOS-Grabber als subtiler Swipe-Down-Hinweis */}
        <div className="mb-2.5 flex justify-center pt-1">
          <span
            aria-hidden="true"
            className="h-1 w-9 rounded-full bg-white/30"
          />
        </div>

        {/* Multi-Clip-Segmente (Splash! 6 Clips) */}
        {mediaList.length > 1 && (
          <div className="mb-3 flex items-center gap-1.5">
            {mediaList.map((clip, idx) => (
              <button
                key={clip.src}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx(idx);
                }}
                aria-label={`Clip ${idx + 1} von ${mediaList.length}`}
                className={`h-[3px] flex-1 rounded-full transition-colors ${
                  idx === mediaIdx ? 'bg-[#e5b82a]' : 'bg-white/25'
                }`}
              />
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[16px] font-semibold tracking-[-0.01em] text-white">
              {concert.text}
            </p>
            <p className="text-[12px] font-normal text-white/55">
              {mediaList.length > 1
                ? `${year} · Clip ${mediaIdx + 1} von ${mediaList.length}`
                : year}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1c1c1e]/90 text-white/90 ring-1 ring-white/12 transition active:scale-90"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
      </motion.div>

      {/* Ziehbare Medien-Bühne (Swipe nach unten zum Schließen) */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.06, bottom: 0.72 }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleStageTap}
        style={{ y: dragY, scale: mediaScale }}
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
        className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 py-2"
      >
        {isVideo ? (
          <div className="relative flex max-h-full max-w-full items-center justify-center">
            <video
              ref={videoRef}
              key={currentMedia.src}
              src={`/assets/${currentMedia.src}`}
              playsInline
              autoPlay
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration || 0);
              }}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
              }}
              onPlay={() => setIsPaused(false)}
              onPause={() => setIsPaused(true)}
              onEnded={() => {
                if (mediaList.length > 1) {
                  setMediaIdx((prev) => (prev + 1) % mediaList.length);
                } else {
                  setIsPaused(true);
                }
              }}
              className="max-h-[72dvh] max-w-full rounded-[14px] object-contain shadow-[0_24px_70px_rgba(0,0,0,0.88)] ring-1 ring-white/10"
            />

            {/* Zentriertes Play-Symbol wenn pausiert */}
            <AnimatePresence>
              {isPaused && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/20 backdrop-blur-md"
                >
                  <Play className="h-6 w-6 translate-x-[1.5px] fill-current" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <img
            src={`/assets/${currentMedia.src}`}
            alt={concert.text}
            draggable={false}
            className="max-h-[76dvh] max-w-full rounded-[14px] object-contain shadow-[0_24px_70px_rgba(0,0,0,0.88)] ring-1 ring-white/10"
          />
        )}
      </motion.div>

      {/* Untere iOS-Fotos-Scrub-Zeitleiste (nur bei Videos) */}
      <motion.div
        style={{ opacity: backdropOpacity }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="relative z-20 px-5 pb-safe pt-3"
      >
        {isVideo ? (
          <div className="mx-auto flex max-w-md items-center gap-3 pb-1">
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPaused ? 'Abspielen' : 'Pausieren'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition active:scale-90"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
              ) : (
                <Pause className="h-3.5 w-3.5 fill-current" />
              )}
            </button>

            <span className="tabular-nums w-9 shrink-0 font-mono text-[11px] text-white/65">
              {formatClipTime(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.05}
              value={Math.min(currentTime, duration || 1)}
              onChange={handleScrub}
              aria-label="Videoposition"
              className="ios-scrub-slider flex-1"
              style={{
                background: `linear-gradient(to right, #ffffff 0%, #ffffff ${progressPercent}%, rgba(255,255,255,0.24) ${progressPercent}%, rgba(255,255,255,0.24) 100%)`,
              }}
            />

            <span className="tabular-nums w-9 shrink-0 text-right font-mono text-[11px] text-white/55">
              {formatClipTime(duration)}
            </span>
          </div>
        ) : (
          <div className="h-4" />
        )}
      </motion.div>
    </motion.div>
  );
}
