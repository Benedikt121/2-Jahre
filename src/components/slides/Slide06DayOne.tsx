import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { HoloCard } from '../ui/HoloCard';

interface Slide06DayOneProps {
  /** Beim erneuten Besuchen von Slide 6 direkt im finalen Zustand starten */
  initialCompleted?: boolean;
  onIntroComplete?: () => void;
  onNext: () => void;
  onPrev: () => void;
}

type Stage = 'countdown' | 'dateMorph' | 'revealed';

const EASE = [0.22, 1, 0.36, 1] as const;
const COUNTDOWN_DURATION_MS = 3200;

const SEC_MINUTE = 60;
const SEC_HOUR = 3600;
const SEC_DAY = 86400;
const SEC_WEEK = 7 * SEC_DAY;
const SEC_MONTH = 30.4375 * SEC_DAY;
const SEC_YEAR = 365.25 * SEC_DAY;

function formatReverseDuration(seconds: number): { value: string; unit: string } {
  if (seconds <= 0.5) {
    return { value: '0', unit: 'Sekunden' };
  }
  if (seconds >= SEC_YEAR) {
    const n = Math.max(1, Math.round(seconds / SEC_YEAR));
    return { value: String(n), unit: n === 1 ? 'Jahr' : 'Jahre' };
  }
  if (seconds >= SEC_MONTH) {
    const n = Math.max(1, Math.floor(seconds / SEC_MONTH));
    return { value: String(n), unit: n === 1 ? 'Monat' : 'Monate' };
  }
  if (seconds >= SEC_WEEK) {
    const n = Math.max(1, Math.floor(seconds / SEC_WEEK));
    return { value: String(n), unit: n === 1 ? 'Woche' : 'Wochen' };
  }
  if (seconds >= SEC_DAY) {
    const n = Math.max(1, Math.floor(seconds / SEC_DAY));
    return { value: String(n), unit: n === 1 ? 'Tag' : 'Tage' };
  }
  if (seconds >= SEC_HOUR) {
    const n = Math.max(1, Math.floor(seconds / SEC_HOUR));
    return { value: String(n), unit: n === 1 ? 'Stunde' : 'Stunden' };
  }
  if (seconds >= SEC_MINUTE) {
    const n = Math.max(1, Math.floor(seconds / SEC_MINUTE));
    return { value: String(n), unit: n === 1 ? 'Minute' : 'Minuten' };
  }
  const n = Math.max(1, Math.floor(seconds));
  return { value: String(n), unit: n === 1 ? 'Sekunde' : 'Sekunden' };
}

/**
 * Slide 6: 13.12.2024 – Düsseldorf (Red Bull Soundclash).
 * - Dramatischer Rückwärts-Counter (~3,2 s) im neon-gelben Slide-1-Stil (2 Jahre → … → 0)
 * - Morpht bei 0 in weißes „13.12.24“ und gleitet nach oben in den Header
 * - Darunter der 1. große Gyroskop-Holo-Moment mit 3D-Flip auf die Soundclash-Rückseite
 */
export function Slide06DayOne({
  initialCompleted = false,
  onIntroComplete,
  onNext,
  onPrev,
}: Slide06DayOneProps) {
  const {
    title,
    dateLabel,
    subtitle,
    venue,
    lineupRed,
    lineupBlue,
    photo,
    arenaPhoto,
    personalNote,
  } = STORY_CONFIG.dayOne;

  const [stage, setStage] = useState<Stage>(() =>
    initialCompleted ? 'revealed' : 'countdown'
  );
  const [isFlipped, setIsFlipped] = useState(false);

  const numberRef = useRef<HTMLSpanElement | null>(null);
  const unitRef = useRef<HTMLSpanElement | null>(null);
  const onIntroCompleteRef = useRef(onIntroComplete);
  onIntroCompleteRef.current = onIntroComplete;

  // 60-fps Rückwärts-Counter direkt per DOM-Ref (keine 60-Hz React Re-Renders)
  useEffect(() => {
    if (stage !== 'countdown') return;

    const startEpoch = new Date(STORY_CONFIG.anniversaryStartIso).getTime();
    const totalSeconds = Math.max(
      2 * SEC_YEAR,
      Math.floor((Date.now() - startEpoch) / 1000)
    );

    const startTs = performance.now();
    let rafId = 0;
    let morphTimer = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTs) / COUNTDOWN_DURATION_MS);
      // Starke Ease-in-out-Kurve (langsam los → schnell durch die Mitte → dramatisch abbremsend auf 0)
      const eased =
        p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

      // Logarithmische Interpolation, damit jede Zeiteinheit (Jahre → … → Sekunden) sauber lesbar durchläuft
      const remaining = p >= 1 ? 0 : Math.pow(totalSeconds + 1, 1 - eased) - 1;
      const formatted = formatReverseDuration(remaining);

      if (numberRef.current && numberRef.current.textContent !== formatted.value) {
        numberRef.current.textContent = formatted.value;
      }
      if (unitRef.current && unitRef.current.textContent !== formatted.unit) {
        unitRef.current.textContent = formatted.unit;
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        morphTimer = window.setTimeout(() => {
          setStage('dateMorph');
        }, 280);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(morphTimer);
    };
  }, [stage]);

  // Nach dem Morph auf „13.12.24“ kurz stehen lassen, dann nach oben gleiten & Holo-Karte zeigen
  useEffect(() => {
    if (stage !== 'dateMorph') return;
    const revealTimer = window.setTimeout(() => {
      setStage('revealed');
      onIntroCompleteRef.current?.();
    }, 620);
    return () => window.clearTimeout(revealTimer);
  }, [stage]);

  const handleBackgroundTap = (event: React.MouseEvent<HTMLElement>) => {
    // Während der Intro-Animation: Tap überspringt direkt zum finalen Reveal
    if (stage !== 'revealed') {
      setStage('revealed');
      onIntroComplete?.();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.28) {
      onPrev();
    } else {
      onNext();
    }
  };

  const backContent = (
    <div className="relative h-full w-full text-left">
      {/* Vollflächiges Arena-Foto (PSD Bank Dome Düsseldorf – Red Bull Soundclash) */}
      <img
        src={`/assets/${arenaPhoto}`}
        alt="PSD Bank Dome Düsseldorf – Red Bull Soundclash"
        draggable={false}
        className="h-full w-full object-cover"
      />

      {/* Schlichter dunkler Verlauf von unten für klare Lesbarkeit – komplett ohne Glass-Effekte */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-black/10"
      />

      {/* Wenige, cleane Konzert-Details direkt am unteren Rand */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-4 pr-11">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-white/70">
          {venue}
        </p>
        <p className="mt-1 text-xs font-semibold tracking-tight text-white/95 sm:text-[13px]">
          {lineupRed}{' '}
          <span className="px-1 font-normal text-white/50">vs.</span>{' '}
          {lineupBlue}
        </p>
      </div>
    </div>
  );

  return (
    <motion.section
      onClick={handleBackgroundTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-5 pb-safe pt-6 text-left"
    >
      {/* PHASE 1 & 2: Zentrierter Rückwärts-Counter → Morph zu „13.12.24“ */}
      {stage !== 'revealed' ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {stage === 'countdown' ? (
            <motion.div
              key="reverse-counter"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="flex flex-col items-center"
            >
              <span
                ref={numberRef}
                className="font-numbers text-[5.25rem] leading-none font-black tracking-[-0.04em] text-[#E2FF66] drop-shadow-[0_10px_36px_rgba(226,255,102,0.22)] sm:text-[6.25rem]"
              >
                2
              </span>
              <span
                ref={unitRef}
                className="font-display mt-3 text-lg font-bold tracking-wide text-[#FF7AB6] sm:text-xl"
              >
                Jahre
              </span>
            </motion.div>
          ) : (
            <motion.div
              key="date-morph"
              layoutId="day-one-date"
              initial={{ opacity: 0.35, scale: 0.9, color: '#E2FF66' }}
              animate={{ opacity: 1, scale: 1, color: '#ffffff' }}
              transition={{ duration: 0.48, ease: EASE }}
              className="font-numbers text-[2.6rem] leading-none font-black tracking-[-0.03em] text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.45)] sm:text-[3.1rem]"
            >
              {dateLabel}
            </motion.div>
          )}
        </div>
      ) : (
        /* PHASE 3: Abschluss des Satzbogens oben links + breites Querformat-Foto als absoluter Fokus */
        <>
          <header className="shrink-0 pt-1">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE }}
              className="font-display text-2xl font-extrabold tracking-tight text-white/95 sm:text-3xl"
            >
              {title}
            </motion.h1>
            <div className="mt-1.5 flex items-baseline gap-2.5 text-xs font-medium tracking-wide text-white/60">
              <motion.span
                layoutId="day-one-date"
                transition={{ type: 'spring', stiffness: 170, damping: 24 }}
                className="font-numbers inline-block text-sm font-bold tracking-tight text-white/95"
              >
                {dateLabel}
              </motion.span>
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.2, ease: EASE }}
              >
                {subtitle}
              </motion.span>
            </div>
          </header>

          {/* Absoluter Fokus: Großes 16:9-Foto im Original-Querformat + feiner persönlicher Text darunter */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              type: 'spring',
              stiffness: 155,
              damping: 22,
              delay: 0.14,
            }}
            className="flex min-h-0 w-full flex-1 flex-col items-center justify-center"
          >
            <div className="w-full max-w-[420px]">
              <HoloCard
                variant="subtle"
                aspectClassName="aspect-[16/10]"
                imageSrc={photo}
                imageAlt="Düsseldorf 13.12.2024 – Red Bull Soundclash"
                backContent={backContent}
                isFlipped={isFlipped}
                onToggleFlip={() => setIsFlipped((prev) => !prev)}
              />

              {/* Persönlicher Satz in feiner Schrift direkt unter dem Bild */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.34, ease: EASE }}
                className="mt-5 px-1 text-center text-[13.5px] leading-relaxed font-light tracking-[0.01em] text-white/78 sm:text-sm"
              >
                {personalNote}
              </motion.p>
            </div>
          </motion.div>

          {/* Ausgewogener unterer Abstand */}
          <div className="h-6 shrink-0" aria-hidden="true" />
        </>
      )}
    </motion.section>
  );
}
