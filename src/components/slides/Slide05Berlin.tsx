import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'motion/react';
import { MapPin, Volume2, VolumeX } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';

interface Slide05BerlinProps {
  onNext: () => void;
  onPrev: () => void;
}

type PolaroidItem = (typeof STORY_CONFIG.berlin.polaroids)[number];

const EASE = [0.22, 1, 0.36, 1] as const;
const CARD_ROTATIONS = [-2.4, 1.9, -1.3, 2.2, -1.8, 1.4, -0.9] as const;

/** Ruhige Einflug-Offsets (unten → oben) für das sanfte Ablegen der Polaroids */
const TOSS_ENTRIES = [
  { x: 24, y: -28, rotateOffset: 5.5 }, // depth 0 (oberste Karte, landet zuletzt)
  { x: -22, y: -26, rotateOffset: -5 }, // depth 1
  { x: 18, y: -22, rotateOffset: 4 }, // depth 2
  { x: -16, y: -20, rotateOffset: -3.5 }, // depth 3 (unterste sichtbare Karte, landet zuerst)
] as const;

/** Feine matte Karton-/Papierkörnung als leichtgewichtige SVG-Data-URI (0 externe Assets) */
const PAPER_GRAIN_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23p)' opacity='0.55'/%3E%3C/svg%3E")`;

interface PolaroidCardProps {
  item: PolaroidItem;
  index: number;
  total: number;
  depth: number;
  baseRotation: number;
  exitDirection: number;
  isInitialEntrance: boolean;
  videoSoundOn: boolean;
  onToggleVideoSound: () => void;
  onSwipeOut: (direction: number) => void;
}

function PolaroidCard({
  item,
  index,
  total,
  depth,
  baseRotation,
  exitDirection,
  isInitialEntrance,
  videoSoundOn,
  onToggleVideoSound,
  onSwipeOut,
}: PolaroidCardProps) {
  const isTop = depth === 0;
  const x = useMotionValue(0);
  const dragRotate = useTransform(x, [-220, 220], [-14, 14]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const draggedRef = useRef(false);

  // Video nur abspielen, wenn dieses Polaroid ganz oben liegt
  useEffect(() => {
    if (item.kind !== 'video') return;
    const vid = videoRef.current;
    if (!vid) return;

    if (isTop) {
      vid.play().catch(() => {
        // Autoplay-Fallback falls iOS noch kurz blockiert
      });
    } else {
      vid.pause();
    }
  }, [isTop, item.kind]);

  // Mute-Zustand direkt am Video-Element synchronisieren
  useEffect(() => {
    if (item.kind !== 'video' || !videoRef.current) return;
    videoRef.current.muted = !videoSoundOn;
  }, [videoSoundOn, item.kind]);

  const handleDragStart = () => {
    draggedRef.current = true;
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipedFar = Math.abs(info.offset.x) > 72;
    const swipedFast = Math.abs(info.velocity.x) > 420;
    if (swipedFar || swipedFast) {
      const dir = info.offset.x >= 0 ? 1 : -1;
      onSwipeOut(dir);
    }
    window.setTimeout(() => {
      draggedRef.current = false;
    }, 60);
  };

  const handleCardClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (!isTop || draggedRef.current) return;
    onSwipeOut(1);
  };

  const scale = 1 - depth * 0.045;
  const yOffset = depth * 9;
  const zIndex = total - depth;
  const toss = TOSS_ENTRIES[Math.min(depth, TOSS_ENTRIES.length - 1)]!;
  // Von unten nach oben ruhig ablegen (erst nachdem das Ticket gelandet ist)
  const entranceDelay = isInitialEntrance ? 0.58 + (3 - Math.min(depth, 3)) * 0.13 : 0;

  return (
    <motion.div
      layout
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? dragRotate : baseRotation,
        zIndex,
      }}
      initial={
        isInitialEntrance
          ? {
              x: toss.x,
              y: toss.y,
              scale: 1.05,
              rotate: baseRotation + toss.rotateOffset,
              opacity: 0,
            }
          : {
              scale: 0.9,
              y: 26,
              opacity: 0,
            }
      }
      animate={{
        x: 0,
        scale,
        y: yOffset,
        opacity: depth > 3 ? 0 : 1 - depth * 0.12,
        rotate: baseRotation,
      }}
      exit={{
        x: exitDirection * 320,
        rotate: exitDirection * 18,
        opacity: 0,
        transition: { duration: 0.28, ease: 'easeIn' },
      }}
      transition={{
        type: 'spring',
        stiffness: isInitialEntrance ? 135 : 260,
        damping: isInitialEntrance ? 24 : 24,
        mass: isInitialEntrance ? 1.05 : 1,
        delay: entranceDelay,
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleCardClick}
      className={`absolute inset-0 select-none ${
        isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
      }`}
    >
      {/* Authentischer warm-weißer Polaroid-Rahmen */}
      <div className="flex h-full w-full flex-col rounded-[6px] bg-[#f7f4ed] p-2.5 pb-4 shadow-[0_18px_42px_rgba(0,0,0,0.55),0_2px_6px_rgba(0,0,0,0.28)] ring-1 ring-black/10">
        {/* Foto- / Video-Fläche */}
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[2px] bg-zinc-900">
          {item.kind === 'video' ? (
            <>
              <video
                ref={videoRef}
                src={`/assets/${item.src}`}
                playsInline
                loop
                muted={!videoSoundOn}
                preload="metadata"
                className="h-full w-full object-cover"
              />
              {/* Dezenter Ton-Button unten rechts im Video-Polaroid */}
              {isTop && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVideoSound();
                  }}
                  aria-label={
                    videoSoundOn ? 'Videoton stummschalten' : 'Videoton einschalten'
                  }
                  className="absolute bottom-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition active:scale-90"
                >
                  {videoSoundOn ? (
                    <Volume2 className="h-4 w-4 text-[#fbbf24]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-white/85" />
                  )}
                </button>
              )}
            </>
          ) : (
            <img
              src={`/assets/${item.src}`}
              alt={`Berlin Polaroid ${index + 1}`}
              draggable={false}
              className="h-full w-full object-cover"
            />
          )}

          {/* Feiner innerer Rahmen-Schatten wie bei echtem Sofortbild-Papier */}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.12)]" />
        </div>

        {/* Breiterer unterer Polaroid-Rand (optional für Caption, sonst ganz clean + winziger Zähler) */}
        <div className="flex h-8 shrink-0 items-end justify-between px-0.5 pt-2">
          <span className="truncate text-xs font-medium text-zinc-600">
            {item.caption}
          </span>
          <span className="tabular-nums font-mono text-[10px] font-medium tracking-wider text-zinc-400">
            {index + 1} / {total}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Slide 5: Erstes Treffen in echt (Berlin · 25.–27.10.24).
 * - Kompaktes Ski-Aggu-Ticket im Apple-Wallet-Pass-Look oben
 * - Großer wisch- & antippbarer Polaroid-Stapel (6 Fotos + 1 Konzert-Video an Position 4)
 * - Leichtes Gyroskop-Neigen (.gyro-tilt) auf dem Stapel
 * - Weiter/Zurück über äußere Tap-Zonen (ohne extra Buttons)
 */
export function Slide05Berlin({ onNext, onPrev }: Slide05BerlinProps) {
  const { title, locationTag, ticket, polaroids } = STORY_CONFIG.berlin;

  // Zyklische Reihenfolge der Indizes [0, 1, 2, 3, 4, 5, 6]
  const [order, setOrder] = useState<number[]>(() =>
    polaroids.map((_, idx) => idx)
  );
  const [exitDirection, setExitDirection] = useState<number>(1);
  const [videoSoundOn, setVideoSoundOn] = useState<boolean>(false);
  const [ticketTorn, setTicketTorn] = useState<boolean>(false);
  const [isInitialEntrance, setIsInitialEntrance] = useState<boolean>(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsInitialEntrance(false);
    }, 1550);
    return () => window.clearTimeout(timer);
  }, []);

  const handleTearTicket = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (ticketTorn) return;
    setTicketTorn(true);
    audioManager.playSfx('ticketRip', 0.65);
  };

  const topIndex = order[0] ?? 0;
  const topItem = polaroids[topIndex]!;

  // Hintergrundmusik beim Verlassen der Slide oder Wegwischen des Videos immer sauber hochdimmen
  useEffect(() => {
    if (topItem.kind !== 'video' && videoSoundOn) {
      setVideoSoundOn(false);
      audioManager.unduck(450);
    }
  }, [topItem.kind, videoSoundOn]);

  useEffect(() => {
    return () => {
      audioManager.unduck(450);
    };
  }, []);

  const handleToggleVideoSound = () => {
    setVideoSoundOn((prev) => {
      const next = !prev;
      if (next) {
        audioManager.duck(0.1, 350);
      } else {
        audioManager.unduck(450);
      }
      return next;
    });
  };

  const handleSwipeOut = (dir: number) => {
    setExitDirection(dir);
    setOrder((prev) => {
      if (prev.length <= 1) return prev;
      const [first, ...rest] = prev;
      return [...rest, first!];
    });
  };

  const handleBackgroundTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.28) {
      onPrev();
    } else {
      onNext();
    }
  };

  return (
    <motion.section
      onClick={handleBackgroundTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-5 pb-safe pt-6 text-left"
    >
      {/* Header oben links: Titel + Location-Tag */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.04, ease: EASE }}
        className="shrink-0 pt-1"
      >
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white/95 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium tracking-wide text-white/70">
          <MapPin className="h-3.5 w-3.5 text-[#fbbf24]" />
          <span>{locationTag}</span>
        </p>
      </motion.header>

      {/* 1:1 Nachbau des echten Ski-Aggu „Die letzte Tour“ Hardtickets – -5° schräg, leicht gebraucht aus der Hosentasche */}
      <motion.div
        initial={{ opacity: 0, y: -56, x: -24, rotate: -14, scale: 1.08 }}
        animate={{
          opacity: 1,
          y: 0,
          x: 0,
          rotate: -5,
          scale: 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 185,
          damping: 19,
          mass: 0.9,
          delay: 0.14,
        }}
        onClick={handleTearTicket}
        role="button"
        aria-label={
          ticketTorn
            ? 'Ticket-Abriss abgerissen'
            : 'Auf das Ticket tippen, um den Abriss komplett abzureißen'
        }
        className={`relative mx-auto mt-4 mb-1 flex w-full max-w-[336px] shrink-0 items-stretch drop-shadow-[0_18px_30px_rgba(0,0,0,0.58)] ${
          ticketTorn ? 'cursor-default' : 'cursor-pointer'
        }`}
      >
        {/* Hauptticket mit fester Breite (wächst nach dem Abreißen nicht!) */}
        <div
          className="relative w-[calc(100%-38px)] shrink-0 overflow-hidden rounded-l-[7px] rounded-r-[1px] text-[#1c2230] ring-1 ring-black/30"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 58% 78%, rgba(252,248,238,0.96) 0%, rgba(232,232,234,0.88) 42%, transparent 72%), radial-gradient(ellipse 45% 42% at 32% 88%, rgba(244,241,233,0.92) 0%, transparent 68%), radial-gradient(ellipse 50% 40% at 82% 72%, rgba(239,239,240,0.9) 0%, transparent 70%), linear-gradient(175deg, #d5d7dc 0%, #b1bccd 42%, #7a8eb0 78%, #677ba0 100%)',
          }}
        >
          {/* Matte Karton-Papierkörnung */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-45 mix-blend-multiply"
            style={{ backgroundImage: PAPER_GRAIN_BG, backgroundSize: '140px 140px' }}
          />

          {/* Leichte Hosentaschen-Knitterfalte (schräg durch die Mitte) + zweite zarte Falte */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(103deg, transparent 43.5%, rgba(28,34,48,0.13) 45.2%, rgba(255,253,245,0.42) 46%, rgba(28,34,48,0.06) 47.4%, transparent 50%), linear-gradient(76deg, transparent 74%, rgba(28,34,48,0.08) 75.5%, rgba(255,252,244,0.28) 76.2%, transparent 78%)',
            }}
          />

          {/* Abgenutzte Kanten & leicht angestoßene Ecken (subtile warme Papier-Vignette) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'radial-gradient(circle at 0% 0%, rgba(120,104,84,0.24) 0%, transparent 18%), radial-gradient(circle at 0% 100%, rgba(120,104,84,0.26) 0%, transparent 20%), radial-gradient(circle at 100% 100%, rgba(92,82,70,0.16) 0%, transparent 16%)',
              boxShadow:
                'inset 0 0 12px rgba(45,38,30,0.22), inset 0 1px 0 rgba(255,252,242,0.55)',
            }}
          />

          {/* Charakteristischer dunkelblauer Kopfbalken ganz oben */}
          <div className="h-2.5 w-full bg-[#303a59]" />

          <div className="relative flex items-stretch">
            {/* Linke Seite: Offizielle Event-Infos */}
            <div className="flex w-[49%] shrink-0 flex-col justify-between px-3 py-2 text-left leading-tight">
              <div>
                <p className="text-[7px] font-medium text-[#1c2230]/75">
                  Landstreicher Booking präsentiert
                </p>
                <p className="mt-0.5 text-[11px] font-extrabold uppercase tracking-tight text-[#1c2230]">
                  {ticket.artist}
                </p>
                <p className="text-[8px] font-semibold text-[#1c2230]/80">
                  {ticket.tour}
                </p>
              </div>

              <div className="mt-1.5">
                <p className="truncate text-[10px] font-bold text-[#1c2230]">
                  {ticket.venue}
                </p>
                <p className="text-[7px] text-[#1c2230]/70">
                  Falkplatz 1 · 10437 {ticket.city}
                </p>
                <p className="mt-1 text-[9px] font-bold text-[#1c2230]">
                  Sa, 26. Okt. 24 · 20:00
                </p>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[7.5px] font-semibold text-[#1c2230]/75">
                <span>Stehplatz</span>
                <span>Einlass: 18:30</span>
              </div>
            </div>

            {/* Mitte: Ikonisches rotes SKI AGGU + cremefarbenes DIE LETZTE TOUR auf Wolken */}
            <div className="relative flex flex-1 flex-col items-center justify-center px-1 py-2 text-center">
              <div
                className="font-display flex flex-col items-center leading-[0.86] font-extrabold uppercase tracking-[-0.03em]"
                style={{
                  color: '#d9483b',
                  textShadow:
                    '-1px -1px 0 #1f2430, 1px -1px 0 #1f2430, -1px 1px 0 #1f2430, 1.5px 1.5px 0 #1f2430',
                }}
              >
                <span className="text-[17px]">SKI</span>
                <span className="text-[17px]">AGGU</span>
              </div>

              <div
                className="font-display mt-0.5 flex flex-col items-center leading-[0.88] font-extrabold uppercase tracking-[-0.02em]"
                style={{
                  color: '#f5f2e6',
                  textShadow:
                    '-1px -1px 0 #1f2430, 1px -1px 0 #1f2430, -1px 1px 0 #1f2430, 1.5px 1.5px 0 #1f2430',
                }}
              >
                <span className="text-[12px]">DIE</span>
                <span className="text-[12px]">LETZTE</span>
                <span className="text-[12px]">TOUR</span>
              </div>

              {/* Kleiner runder Landstreicher-Stempel unten rechts */}
              <div className="mt-1 flex items-center gap-1 self-end pr-1">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1c2230] font-serif text-[9px] font-bold text-white">
                  L
                </span>
              </div>
            </div>

            {/* Feine Perforations-Risskante rechts am Hauptticket */}
            <div className="w-0 shrink-0 border-r-[1.5px] border-dashed border-[#1c2230]/40" />
          </div>
        </div>

        {/* Fester 38px-Slot für den rechten Abriss-Stub (bleibt als Platzhalter bestehen, damit das Ticket nicht wächst) */}
        <div className="relative w-[38px] shrink-0">
          <AnimatePresence>
            {!ticketTorn && (
              <motion.div
                key="ticket-stub"
                initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                exit={{
                  x: 84,
                  y: 66,
                  rotate: 36,
                  opacity: 0,
                  transition: { duration: 0.5, ease: [0.32, 0, 0.67, 0] },
                }}
                style={{ transformOrigin: 'bottom left' }}
                className="relative flex h-full w-full flex-col text-[#1c2230]"
              >
                {/* Stub-Körper: sonst bündig angefügt, oben links ein kleines Stück abgetrennt (clipPath-Ecke) */}
                <div
                  className="relative flex h-full w-full flex-col overflow-hidden rounded-r-[7px] border-l border-dashed border-[#1c2230]/45 bg-[#e6e7eb] ring-1 ring-black/25"
                  style={{
                    clipPath: 'polygon(13px 0, 100% 0, 100% 100%, 0 100%, 0 16px)',
                  }}
                >
                  {/* Gleiche matte Papierkörnung + dezente Kanten-Abnutzung auf dem Abriss */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 opacity-45 mix-blend-multiply"
                    style={{ backgroundImage: PAPER_GRAIN_BG, backgroundSize: '140px 140px' }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      boxShadow:
                        'inset -2px 0 8px rgba(45,38,30,0.22), inset 0 -2px 6px rgba(45,38,30,0.16)',
                    }}
                  />
                  <div className="h-2.5 w-full bg-[#303a59]" />
                  <div className="flex flex-1 flex-col items-center justify-between px-1 py-2">
                    <span
                      className="font-mono text-[6.5px] font-semibold tracking-wider text-[#1c2230]/65"
                      style={{ writingMode: 'vertical-rl' }}
                    >
                      LANDSTREICHER
                    </span>
                    <span className="tabular-nums font-mono text-[7.5px] font-bold text-[#1c2230]">
                      2610
                    </span>
                  </div>
                </div>

                {/* Umgeklappte kleine Eselsohr-Ecke oben links am Abriss */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 z-20 block h-[16px] w-[13px] drop-shadow-[1px_2px_2px_rgba(0,0,0,0.35)]"
                  style={{
                    background:
                      'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 65%, #94a3b8 100%)',
                    clipPath: 'polygon(100% 0, 0 100%, 100% 100%)',
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Großer, wisch- & antippbarer Polaroid-Stapel mit leichtem Gyroskop-Neigen */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center py-4">
        <div
          className="gyro-tilt relative aspect-[4/5] w-full max-w-[272px] sm:max-w-[300px]"
          onClick={(e) => e.stopPropagation()}
        >
          <AnimatePresence initial={true} mode="popLayout">
            {order
              .slice(0, 4)
              .reverse()
              .map((polaroidIdx) => {
                const depth = order.indexOf(polaroidIdx);
                const item = polaroids[polaroidIdx]!;
                return (
                  <PolaroidCard
                    key={item.id}
                    item={item}
                    index={polaroidIdx}
                    total={polaroids.length}
                    depth={depth}
                    baseRotation={CARD_ROTATIONS[polaroidIdx % CARD_ROTATIONS.length]!}
                    exitDirection={exitDirection}
                    isInitialEntrance={isInitialEntrance}
                    videoSoundOn={videoSoundOn}
                    onToggleVideoSound={handleToggleVideoSound}
                    onSwipeOut={handleSwipeOut}
                  />
                );
              })}
          </AnimatePresence>
        </div>

        {/* Dezente Punkte-Anzeige unter dem Stapel */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 1.05, ease: EASE }}
          className="mt-5 flex items-center gap-1.5"
          aria-label={`Polaroid ${topIndex + 1} von ${polaroids.length}`}
        >
          {polaroids.map((p, idx) => (
            <span
              key={p.id}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === topIndex
                  ? 'w-4 bg-[#fbbf24]'
                  : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </motion.div>
      </div>
    </motion.section>
  );
}
