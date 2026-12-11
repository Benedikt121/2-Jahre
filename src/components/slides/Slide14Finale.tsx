import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BadgeCheck, ChevronLeft, Film, Pause, Play, X } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import { useLiveTimer } from '../../hooks/useLiveTimer';

interface Slide14FinaleProps {
  onPrev: () => void;
}

type FinalePhase = 'card' | 'video' | 'summary';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Slide 14: Finale – Spotify-„Top Artist“-Nachricht, Vollbild-Video & ruhiger Abschluss-Screen
 * mit weiterlaufendem Live-Timer („… und viele weitere Jahre“), großem Foto und Highlight-Menü.
 */
export function Slide14Finale({ onPrev }: Slide14FinaleProps) {
  const cfg = STORY_CONFIG.finale;
  const timer = useLiveTimer(1000);

  const [phase, setPhase] = useState<FinalePhase>('card');
  const [videoMissing, setVideoMissing] = useState<boolean>(false);
  const [videoPaused, setVideoPaused] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Beim Verlassen der Slide sicherstellen, dass Hintergrundmusik nicht pausiert bleibt
  useEffect(() => {
    return () => {
      audioManager.resumeTrack(300);
    };
  }, []);

  const startVideoMessage = () => {
    audioManager.pauseTrack(350);
    setVideoMissing(false);
    setVideoPaused(false);
    setPhase('video');
  };

  const returnFromVideoToCard = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    audioManager.resumeTrack(500);
    setPhase('card');
  };

  const finishVideoToSummary = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    audioManager.resumeTrack(600);
    setPhase('summary');
  };

  const toggleVideoPlayPause = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setVideoPaused(false);
    } else {
      vid.pause();
      setVideoPaused(true);
    }
  };

  return (
    <section className="relative z-10 flex h-full w-full flex-col overflow-hidden text-white">
      <AnimatePresence mode="wait">
        {/* TEIL 1: AUTHENTISCHE SPOTIFY-WRAPPED „TOP ARTIST“-KARTE */}
        {phase === 'card' && (
          <motion.div
            key="finale-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / (rect.width || 1);
              if (relX < 0.35) onPrev();
            }}
            className="flex h-full w-full flex-col items-center justify-center px-6 pb-safe pt-2"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[338px] overflow-hidden rounded-[26px] bg-[#121212] p-6 text-center shadow-[0_28px_70px_rgba(0,0,0,0.72)] ring-1 ring-white/12"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full opacity-45 blur-3xl"
                style={{
                  background:
                    'radial-gradient(circle, #1ed760 0%, #7c3aed 58%, transparent 100%)',
                }}
              />

              <p className="relative text-[11px] font-bold uppercase tracking-[0.18em] text-[#1ed760]">
                {cfg.cardEyebrow}
              </p>

              {/* Profilbild + Verifiziert-Badge */}
              <div className="relative mx-auto mt-6 h-28 w-28">
                <div className="h-full w-full overflow-hidden rounded-full bg-zinc-800 shadow-[0_12px_32px_rgba(0,0,0,0.65)] ring-2 ring-[#1ed760]/70">
                  <img
                    src={`/assets/${cfg.avatar}`}
                    alt={cfg.artistName}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span
                  aria-label="Verifizierter Künstler"
                  className="absolute bottom-0.5 right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#121212] shadow-md"
                >
                  <BadgeCheck className="h-6 w-6 fill-[#3d91f4] text-[#121212]" />
                </span>
              </div>

              <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-white/90">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1ed760]" />
                <span>{cfg.cardBadge}</span>
              </div>

              <h1 className="relative mt-4 font-display text-[1.55rem] leading-[1.12] font-extrabold tracking-tight text-white">
                {cfg.cardHeadline}
              </h1>

              <p className="relative mx-auto mt-2.5 max-w-[250px] text-[13px] leading-snug text-white/65">
                {cfg.cardSubline}
              </p>

              <button
                type="button"
                onClick={startVideoMessage}
                className="relative mt-7 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#1ed760] px-6 text-sm font-extrabold tracking-tight text-zinc-950 shadow-[0_10px_28px_rgba(30,215,96,0.38)] transition active:scale-[0.97]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{cfg.playButtonLabel}</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* TEIL 2: VOLLBILD-VIDEO (playsInline, Originalton) + PLATZHALTER-FALLBACK */}
        {phase === 'video' && (
          <motion.div
            key="finale-video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
          >
            {/* Zurück zur Top-Artist-Karte oben links */}
            <button
              type="button"
              onClick={returnFromVideoToCard}
              aria-label="Zurück zur Nachrichtenkarte"
              className="absolute left-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white/90 backdrop-blur-md transition active:scale-90"
              style={{ top: 'calc(max(1rem, var(--safe-top)) + 24px)' }}
            >
              <ChevronLeft className="h-5 w-5 -translate-x-[1px]" />
            </button>

            {/* Schließen / Weiter zum Abschluss oben rechts */}
            <button
              type="button"
              onClick={finishVideoToSummary}
              aria-label="Video schließen"
              className="absolute right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white/90 backdrop-blur-md transition active:scale-90"
              style={{ top: 'calc(max(1rem, var(--safe-top)) + 24px)' }}
            >
              <X className="h-4.5 w-4.5" />
            </button>

            {!videoMissing ? (
              <div
                onClick={toggleVideoPlayPause}
                className="relative flex h-full w-full cursor-pointer items-center justify-center"
              >
                <video
                  ref={videoRef}
                  src={`/assets/${cfg.video}`}
                  playsInline
                  autoPlay
                  onEnded={finishVideoToSummary}
                  onError={() => setVideoMissing(true)}
                  className="h-full w-full object-cover"
                />

                <AnimatePresence>
                  {videoPaused && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      className="pointer-events-none absolute flex h-16 w-16 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md"
                    >
                      <Play className="h-7 w-7 translate-x-[1px] fill-current" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div
                  className="pointer-events-none absolute left-4 flex items-center gap-2.5 rounded-full bg-black/45 py-1.5 pl-1.5 pr-3.5 backdrop-blur-md"
                  style={{ bottom: 'max(1.25rem, var(--safe-bottom))' }}
                >
                  <img
                    src={`/assets/${cfg.avatar}`}
                    alt={cfg.artistName}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                  <span className="text-xs font-bold text-white">
                    {cfg.artistName}
                  </span>
                  <Pause
                    className={`h-3 w-3 text-white/65 ${videoPaused ? 'opacity-100' : 'opacity-0'}`}
                  />
                </div>
              </div>
            ) : (
              <div className="flex max-w-[320px] flex-col items-center px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-white/80 ring-1 ring-white/15">
                  <Film className="h-7 w-7" />
                </div>
                <h2 className="mt-5 font-display text-xl font-extrabold tracking-tight text-white">
                  Deine persönliche Videonachricht
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-white/55">
                  Lege dein Video einfach unter{' '}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-white/85">
                    public/assets/{cfg.video}
                  </code>{' '}
                  ab – es wird hier automatisch im Vollbild mit Ton abgespielt.
                </p>
                <button
                  type="button"
                  onClick={finishVideoToSummary}
                  className="mt-7 inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-xs font-bold text-zinc-950 shadow-lg transition active:scale-95"
                >
                  Weiter zum Abschluss
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* TEIL 3: RUHIGER ABSCHLUSS-SCREEN (Live-Timer + „… und viele weitere Jahre“ + großes Foto; links tippen = zurück zum Video) */}
        {phase === 'summary' && (
          <motion.div
            key="finale-summary"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative flex h-full w-full flex-col items-center justify-center gap-6 px-5 pb-safe pt-4 text-center"
          >
            {/* Unsichtbare linke Tap-Zone → zurück zum Video */}
            <button
              type="button"
              onClick={startVideoMessage}
              aria-label="Zurück zum Video"
              className="absolute inset-y-0 left-0 z-20 w-[38%] cursor-pointer bg-transparent focus:outline-none"
            />

            {/* OBEN: Live-Timer + „… und viele weitere Jahre“ */}
            <header className="pointer-events-none relative z-10 shrink-0">
              <p className="tabular-nums font-numbers text-[1.8rem] leading-none font-extrabold tracking-tight text-white sm:text-[2rem]">
                {timer.totalSeconds.toLocaleString('de-DE')}{' '}
                <span className="font-sans text-xs font-semibold text-white/55">
                  Sek.
                </span>
              </p>
              <p className="mt-2 font-display text-base font-bold tracking-tight text-white/85">
                {cfg.closingLine}
              </p>
            </header>

            {/* MITTE: Großes gemeinsames Abschluss-Foto */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.65, ease: EASE }}
              className="gyro-tilt relative z-10 aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-[24px] bg-zinc-900 shadow-[0_24px_64px_rgba(0,0,0,0.68)] ring-1 ring-white/20"
              style={{
                maxHeight: '64dvh',
                width: 'auto',
              }}
            >
              <img
                src={`/assets/${cfg.closingPhoto}`}
                alt="Bene & Tati"
                draggable={false}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
