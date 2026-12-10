import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Howl } from 'howler';
import { ArrowRight } from 'lucide-react';
import { STORY_CONFIG, type VinylTrackConfig } from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import { TurntableScene3D } from '../ui/TurntableScene3D';

interface Slide12TurntableProps {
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
  gyroSourceRef,
  onPaletteChange,
  onNext,
  onPrev,
}: Slide12TurntableProps) {
  const { title, subtitle } = STORY_CONFIG.turntable;
  const tracks: readonly VinylTrackConfig[] = STORY_CONFIG.turntable.tracks;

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

  return (
    <section
      onClick={handleBackgroundTap}
      className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden px-5 pb-safe pt-2 text-left text-white"
    >
      {/* HEADER: Titel links, (ab 1. Platte) Weiter rechts – Zurück über linken Hintergrund-Tap */}
      <header className="flex items-start justify-between gap-3 pt-1">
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
      </header>

      {/* MITTE: ECHTER 3D-PLATTENSPIELER (Three.js) + SONG-INFO & ERINNERUNGSSATZ */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative h-[270px] w-full max-w-[390px] sm:h-[310px]"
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
      </div>

      {/* UNTEN: BEGRENZTE PLATTEN-GALERIE VON RAND ZU RAND (reines Tippen) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="-mx-5 shrink-0 pb-1"
      >
        <div
          className="flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {tracks.map((track) => {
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
                  {/* Herausschauende Vinyl (ohne doppeltes <img> für sofortiges iOS-Rendering) */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-[3px] h-[76px] w-[76px] rounded-full shadow-lg transition-transform duration-300 ${
                      isSelected ? 'translate-x-[22px]' : 'translate-x-[13px]'
                    }`}
                    style={{ background: VINYL_GROOVES_BG }}
                  >
                    <span
                      className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/70"
                      style={{ backgroundColor: track.palette[2] }}
                    />
                  </span>

                  <div
                    className={`relative z-10 h-full w-full overflow-hidden rounded-[6px] bg-zinc-900 shadow-[0_8px_20px_rgba(0,0,0,0.65)] transition-all duration-200 ${
                      isSelected
                        ? 'ring-2 ring-white'
                        : 'ring-1 ring-white/15 group-active:scale-95'
                    }`}
                    style={{ transform: 'translateZ(0)' }}
                  >
                    <img
                      src={`/assets/${track.cover}`}
                      alt={track.title}
                      loading="eager"
                      decoding="sync"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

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
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
