import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Howl } from 'howler';
import { ArrowRight } from 'lucide-react';
import { STORY_CONFIG, type VinylTrackConfig } from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import {
  TurntableScene3D,
  areTurntableModelsLoaded,
  preloadTurntableModels,
} from '../ui/TurntableScene3D';

interface Slide12TurntableProps {
  initialSkipIntro?: boolean;
  gyroSourceRef?: React.RefObject<HTMLElement | null>;
  onPaletteChange?: (colors: readonly [string, string, string] | null) => void;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Authentisches konzentrisches Vinyl-Rillen-Muster für die kleinen Sleeves unten */
const VINYL_GROOVES_BG =
  'repeating-radial-gradient(circle at center, #111113 0px, #111113 1.5px, #1d1d22 2.2px, #111113 3px)';

/**
 * Slide 12: Interaktiver 3D-Plattenspieler (Three.js) mit 6 Vinyls.
 * - Hintergrundmusik fadet beim Eintritt aus; Audio wird komplett von den Schallplatten gesteuert
 * - Platten werden per einfachem Tippen aufgelegt (kein Ziehen, kein Rahmen-Jump)
 * - 3D-Tonarm schwenkt auf die Rille -> kurzes Vinyl-Knistern -> Song startet
 * - Hintergrund-Shader & Studio-Licht passen sich den echten Cover-Farben an
 */
export function Slide12Turntable({
  initialSkipIntro = false,
  gyroSourceRef,
  onPaletteChange,
  onNext,
  onPrev,
}: Slide12TurntableProps) {
  const { introLine1, introLine2, title, subtitle } = STORY_CONFIG.turntable;
  const tracks: readonly VinylTrackConfig[] = STORY_CONFIG.turntable.tracks;

  const [showIntro, setShowIntro] = useState<boolean>(() => !initialSkipIntro);
  const [modelsReady, setModelsReady] = useState<boolean>(() =>
    areTurntableModelsLoaded()
  );
  const [activeTrack, setActiveTrack] = useState<VinylTrackConfig | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasPlayedAny, setHasPlayedAny] = useState<boolean>(false);

  const howlRef = useRef<Howl | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const onPaletteChangeRef = useRef(onPaletteChange);
  onPaletteChangeRef.current = onPaletteChange;

  const stopCurrentVinyl = () => {
    if (startTimerRef.current !== null) {
      window.clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (howlRef.current) {
      howlRef.current.stop();
      howlRef.current.unload();
      howlRef.current = null;
    }
  };

  // Modelle schon während der Übergangsslide vorladen; Weiterklicken erst nach vollständigem Laden erlauben
  useEffect(() => {
    let active = true;
    void preloadTurntableModels().then(() => {
      if (active) setModelsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sauber aufräumen beim Verlassen der Slide + bei App-Wechsel (iOS visibilitychange) pausieren
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && howlRef.current?.playing()) {
        howlRef.current.pause();
        setIsPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stopCurrentVinyl();
      audioManager.resumeTrack(300);
      onPaletteChangeRef.current?.(null);
    };
  }, []);

  const putVinylOnPlatter = (track: VinylTrackConfig) => {
    if (activeTrack?.id === track.id && howlRef.current) {
      togglePlatterPlayPause();
      return;
    }

    stopCurrentVinyl();
    audioManager.pauseTrack(300);
    setActiveTrack(track);
    setHasPlayedAny(true);
    setIsPlaying(true);
    onPaletteChangeRef.current?.(track.palette);

    audioManager.playSfx('vinylCrackle', 1.0);

    const howl = new Howl({
      src: [track.audio],
      volume: 0.78,
      html5: false,
      onend: () => {
        setIsPlaying(false);
        audioManager.resumeTrack(600);
      },
      onloaderror: (_id, err) => {
        console.warn(`[Turntable] Audio fehlt (${track.audio}):`, err);
      },
    });
    howlRef.current = howl;

    startTimerRef.current = window.setTimeout(() => {
      startTimerRef.current = null;
      if (howlRef.current === howl) {
        howl.play();
      }
    }, 650);
  };

  const togglePlatterPlayPause = () => {
    if (!activeTrack) return;
    if (isPlaying) {
      if (startTimerRef.current !== null) {
        window.clearTimeout(startTimerRef.current);
        startTimerRef.current = null;
      }
      howlRef.current?.pause();
      setIsPlaying(false);
      audioManager.resumeTrack(550);
    } else {
      audioManager.pauseTrack(280);
      audioManager.playSfx('vinylCrackle', 0.85);
      howlRef.current?.play();
      setIsPlaying(true);
    }
  };

  const handleBackgroundTap = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.35) {
      onPrev();
    } else if (hasPlayedAny && relX >= 0.65) {
      onNext();
    }
  };

  const previewTrack = tracks[0];

  // PHASE 1: Übergangsslide (Titel-Beat + 6er-Vinyl-Stapel mit ausfahrender Platte, wartet auf Tippen)
  if (showIntro) {
    return (
      <section className="relative z-10 flex h-full w-full flex-col items-center justify-center overflow-hidden px-7 pb-safe text-center text-white">
        {/* Unsichtbare Story-Tap-Zonen: Links = zurück zu Packs, Rechts/Mitte = zum Plattenspieler */}
        <button
          type="button"
          aria-label="Zurück zu den Booster-Packs"
          onClick={onPrev}
          className="absolute inset-y-0 left-0 z-30 w-[30%] cursor-pointer bg-transparent focus:outline-none"
        />
        <button
          type="button"
          aria-label="Plattenspieler öffnen"
          disabled={!modelsReady}
          onClick={() => {
            if (modelsReady) setShowIntro(false);
          }}
          className={`absolute inset-y-0 right-0 z-30 w-[70%] bg-transparent focus:outline-none ${
            modelsReady ? 'cursor-pointer' : 'cursor-wait'
          }`}
        />

        <div className="pointer-events-none relative z-10 flex max-w-[330px] flex-col items-center">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE }}
            className="text-base font-medium tracking-tight text-white/75"
          >
            {introLine1}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.8, ease: EASE }}
            className="mt-3.5 font-display text-[1.95rem] leading-[1.08] font-extrabold tracking-tight text-white sm:text-[2.2rem]"
          >
            {introLine2}
          </motion.h1>

          {/* 6er-Vinyl-Stapel: Alle 5 weiteren Cover leicht versetzt hinter dem vordersten + ausfahrende Vinyl */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 1.05, duration: 0.85, ease: EASE }}
            className="relative mt-11 mr-10 h-[142px] w-[142px]"
          >
            {/* Hintere 5 Cover im Stapel (fliegen per layoutId direkt in die untere Auswahlleiste!) */}
            {tracks.slice(1).map((track, idx) => {
              const depth = idx + 1; // 1..5
              const offsetX = -depth * 6.5;
              const offsetY = depth * 3.5;
              const rot = (depth % 2 === 1 ? -1 : 1) * (2 + depth * 0.9);
              const scale = 1 - depth * 0.032;

              return (
                <motion.div
                  key={track.id}
                  layoutId={`vinyl-sleeve-${track.id}`}
                  initial={{ opacity: 0, x: 0, y: 0, rotate: 0, scale: 0.9 }}
                  animate={{
                    opacity: Math.max(0.55, 1 - depth * 0.09),
                    x: offsetX,
                    y: offsetY,
                    rotate: rot,
                    scale,
                  }}
                  transition={{
                    delay: 1.15 + depth * 0.08,
                    duration: 0.8,
                    ease: EASE,
                  }}
                  style={{ zIndex: 10 - depth }}
                  className="absolute inset-0 overflow-hidden rounded-[8px] bg-zinc-900 shadow-[0_14px_30px_rgba(0,0,0,0.62)] ring-1 ring-white/15"
                >
                  <img
                    src={`/assets/${track.cover}`}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-black/20"
                  />
                </motion.div>
              );
            })}

            {/* Herausrutschende schwarze Vinyl-Schallplatte hinter dem vordersten Cover */}
            <motion.div
              initial={{ x: 0, opacity: 0.25 }}
              animate={{ x: 66, opacity: 1 }}
              transition={{ delay: 1.45, duration: 1.35, ease: EASE }}
              style={{ zIndex: 11 }}
              className="absolute left-[4px] top-[4px] h-[134px] w-[134px]"
            >
              <div
                className="vinyl-spinning relative h-full w-full rounded-full shadow-[0_14px_34px_rgba(0,0,0,0.75)] ring-1 ring-white/10"
                style={{ background: VINYL_GROOVES_BG }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full opacity-45"
                  style={{
                    background:
                      'conic-gradient(from 35deg, transparent 0deg, rgba(255,255,255,0.28) 28deg, transparent 60deg, transparent 180deg, rgba(255,255,255,0.22) 210deg, transparent 245deg)',
                  }}
                />
                <span
                  className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ring-1 ring-black/60"
                  style={{
                    backgroundColor: previewTrack?.palette[2] ?? '#f59e0b',
                  }}
                >
                  <span className="h-2 w-2 rounded-full bg-zinc-950" />
                </span>
              </div>
            </motion.div>

            {/* Vorderstes Vinyl-Cover (fliegt ebenfalls per layoutId direkt in die Leiste!) */}
            {previewTrack && (
              <motion.div
                layoutId={`vinyl-sleeve-${previewTrack.id}`}
                transition={{ duration: 0.95, ease: EASE }}
                style={{ zIndex: 12 }}
                className="relative h-full w-full overflow-hidden rounded-[8px] bg-zinc-900 shadow-[0_18px_40px_rgba(0,0,0,0.72)] ring-1 ring-white/20"
              >
                <img
                  src={`/assets/${previewTrack.cover}`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-white/12"
                />
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <section
      onClick={handleBackgroundTap}
      className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden px-5 pb-safe pt-2 text-left text-white"
    >
      {/* HEADER: Titel links, (ab 1. Platte) Weiter rechts – Zurück über linken Hintergrund-Tap */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.75, ease: EASE }}
        className="flex items-start justify-between gap-3 pt-1"
      >
        <div className="min-w-0">
          <h1 className="font-display text-[1.4rem] leading-tight font-extrabold tracking-tight text-white sm:text-2xl">
            {title}
          </h1>
          <p className="mt-1 text-xs font-normal text-white/55">
            {subtitle}
          </p>
        </div>

        {hasPlayedAny && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32, ease: EASE }}
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-zinc-950 shadow-md transition active:scale-95"
          >
            <span>Weiter</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.button>
        )}
      </motion.header>

      {/* MITTE: ECHTER 3D-PLATTENSPIELER (taucht sanft oben auf) + SONG-INFO & ERINNERUNGSSATZ */}
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.42, duration: 0.95, ease: EASE }}
        className="flex min-h-0 flex-1 flex-col items-center justify-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative h-[320px] w-full max-w-[390px] sm:h-[350px]"
        >
          <TurntableScene3D
            coverSrc={activeTrack?.cover ?? null}
            isPlaying={isPlaying}
            accentHex={activeTrack?.palette[2] ?? '#f59e0b'}
            gyroSourceRef={gyroSourceRef}
            onTogglePlay={togglePlatterPlayPause}
          />
        </div>

        {/* Song-Info & persönlicher Erinnerungssatz */}
        <div className="mt-1 min-h-[76px] w-full max-w-[340px] px-1 text-center">
          <AnimatePresence mode="wait">
            {activeTrack ? (
              <motion.div
                key={activeTrack.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <p className="font-display text-base font-extrabold tracking-tight text-white">
                  {activeTrack.title}{' '}
                  <span className="font-sans text-xs font-medium text-white/55">
                    – {activeTrack.artist}
                  </span>
                </p>
                <p className="mt-1.5 text-[13px] leading-snug font-normal text-white/80">
                  {activeTrack.note}
                </p>
              </motion.div>
            ) : (
              <motion.p
                key="empty-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pt-3 text-xs font-medium text-white/50"
              >
                Tippe auf eine Platte, um sie aufzulegen
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* UNTEN: BEGRENZTE PLATTEN-GALERIE VON RAND ZU RAND (Cover landen per layoutId smooth aus dem Stapel) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="-mx-5 shrink-0 pb-1"
      >
        <div
          className="flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {tracks.map((track, idx) => {
            const isSelected = activeTrack?.id === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => putVinylOnPlatter(track)}
                aria-label={`${track.title} von ${track.artist} auflegen`}
                className="group relative flex w-[92px] shrink-0 snap-start cursor-pointer select-none flex-col items-start text-left focus:outline-none"
              >
                {/* Cover-Sleeve + rechts herausschauende schwarze Vinyl-Scheibe */}
                <div className="relative h-[82px] w-[82px]">
                  <motion.span
                    aria-hidden="true"
                    initial={{ opacity: 0, x: 0 }}
                    animate={{
                      opacity: 1,
                      x: isSelected ? 22 : 13,
                    }}
                    transition={{
                      delay: 0.72 + idx * 0.07,
                      duration: 0.65,
                      ease: EASE,
                    }}
                    className="absolute top-[3px] h-[76px] w-[76px] rounded-full shadow-lg"
                    style={{ background: VINYL_GROOVES_BG }}
                  >
                    <span
                      className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/70"
                      style={{ backgroundColor: track.palette[2] }}
                    />
                  </motion.span>

                  <motion.div
                    layoutId={`vinyl-sleeve-${track.id}`}
                    transition={{
                      duration: 0.95,
                      ease: EASE,
                    }}
                    className={`relative z-10 h-full w-full overflow-hidden rounded-[6px] bg-zinc-900 shadow-[0_8px_20px_rgba(0,0,0,0.65)] ${
                      isSelected
                        ? 'ring-2 ring-white'
                        : 'ring-1 ring-white/15 group-active:scale-95'
                    }`}
                  >
                    <img
                      src={`/assets/${track.cover}`}
                      alt={track.title}
                      loading="eager"
                      decoding="sync"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </motion.div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.68 + idx * 0.07, duration: 0.55, ease: EASE }}
                  className="w-full"
                >
                  <p
                    className={`mt-2 w-full truncate text-[11.5px] font-bold leading-tight ${
                      isSelected ? 'text-white' : 'text-white/80'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="w-full truncate text-[10px] text-white/45">
                    {track.artist}
                  </p>
                </motion.div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
