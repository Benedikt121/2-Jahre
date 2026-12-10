import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { useLiveTimer, type LiveTimerValues } from '../../hooks/useLiveTimer';
import { MediaPlaceholder } from '../ui/MediaPlaceholder';

interface Slide01IntroProps {
  onStart: () => void;
  /** Wenn true (z. B. beim Zurückkehren auf Slide 1), direkt im finalen Sekunden- + Bild-State starten */
  initialCompleted?: boolean;
}

interface UnitStep {
  key: 'years' | 'months' | 'weeks' | 'days' | 'hours' | 'minutes' | 'seconds';
  getValue: (t: LiveTimerValues) => number;
  getLabel: (n: number) => string;
  holdMs: number;
}

const UNIT_STEPS: readonly UnitStep[] = [
  {
    key: 'years',
    getValue: (t) => t.approxYears,
    getLabel: (n) => (n === 1 ? 'Jahr' : 'Jahre'),
    holdMs: 1150,
  },
  {
    key: 'months',
    getValue: (t) => t.approxMonths,
    getLabel: (n) => (n === 1 ? 'Monat' : 'Monate'),
    holdMs: 1150,
  },
  {
    key: 'weeks',
    getValue: (t) => t.totalWeeks,
    getLabel: (n) => (n === 1 ? 'Woche' : 'Wochen'),
    holdMs: 1150,
  },
  {
    key: 'days',
    getValue: (t) => t.totalDays,
    getLabel: (n) => (n === 1 ? 'Tag' : 'Tage'),
    holdMs: 1150,
  },
  {
    key: 'hours',
    getValue: (t) => t.totalHours,
    getLabel: (n) => (n === 1 ? 'Stunde' : 'Stunden'),
    holdMs: 1150,
  },
  {
    key: 'minutes',
    getValue: (t) => t.totalMinutes,
    getLabel: (n) => (n === 1 ? 'Minute' : 'Minuten'),
    holdMs: 1150,
  },
  {
    key: 'seconds',
    getValue: (t) => t.totalSeconds,
    getLabel: (n) => (n === 1 ? 'Sekunde' : 'Sekunden'),
    holdMs: 0, // Bleibt dauerhaft bei den laufenden Sekunden
  },
];

const NUMBER_FORMAT = new Intl.NumberFormat('de-DE');

const CHAPTER_1_PRELOAD = [
  '/assets/images/discord-bene.png',
  '/assets/images/discord-tati.png',
  '/assets/images/Badge_Bene.png',
  '/assets/images/badge_Tati.png',
] as const;

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

function getNumberSizeClass(charCount: number): string {
  if (charCount <= 2) return 'text-[clamp(5.2rem,14.5dvh,9rem)]';
  if (charCount <= 4) return 'text-[clamp(4.2rem,11.5dvh,7.2rem)]';
  if (charCount <= 6) return 'text-[clamp(3.3rem,9dvh,5.8rem)]';
  if (charCount <= 8) return 'text-[clamp(2.75rem,7.2dvh,4.6rem)]';
  return 'text-[clamp(2.35rem,6.1dvh,3.9rem)]';
}

/**
 * Slide 1: Start-Screen mit Live-Timer seit 13.12.2024 00:00.
 * - Gleitet smooth durch Jahre -> Monate -> Wochen -> Tage -> Stunden -> Minuten -> Sekunden
 * - Bleibt bei laufenden Sekunden stehen und blendet rechts das Cover-Bild ein
 * - Erst ab den Sekunden erscheint „Ton an & tippen zum Starten“ und entsperrt beim Tap Audio + Gyroskop
 */
export function Slide01Intro({
  onStart,
  initialCompleted = false,
}: Slide01IntroProps) {
  const timer = useLiveTimer(1000);
  const lastStepIndex = UNIT_STEPS.length - 1;
  const [stepIndex, setStepIndex] = useState(
    initialCompleted ? lastStepIndex : 0
  );
  const [displayValue, setDisplayValue] = useState<number>(() =>
    UNIT_STEPS[initialCompleted ? lastStepIndex : 0]!.getValue(timer)
  );
  const [isLeaving, setIsLeaving] = useState(false);

  const currentStep = UNIT_STEPS[stepIndex]!;
  const isAtSeconds = stepIndex === lastStepIndex;

  const timerRef = useRef<LiveTimerValues>(timer);
  timerRef.current = timer;

  const numberSpanRef = useRef<HTMLSpanElement | null>(null);
  const isCountingRef = useRef<boolean>(false);
  const morphRafRef = useRef<number>(0);
  const skipInitialCountRef = useRef<boolean>(initialCompleted);

  // Automatisch durch die Einheiten bis zu den Sekunden wechseln
  useEffect(() => {
    if (isAtSeconds) return;
    const hold = UNIT_STEPS[stepIndex]!.holdMs;
    const id = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(UNIT_STEPS.length - 1, prev + 1));
    }, hold);
    return () => window.clearTimeout(id);
  }, [stepIndex, isAtSeconds]);

  // 60-fps Count-in direkt über DOM textContent (0 React-Re-Renders während der Animation -> butterweich auf iOS)
  useEffect(() => {
    window.cancelAnimationFrame(morphRafRef.current);

    const step = UNIT_STEPS[stepIndex]!;
    const initialTarget = step.getValue(timerRef.current);
    setDisplayValue(initialTarget);

    if (skipInitialCountRef.current || initialTarget <= 5) {
      skipInitialCountRef.current = false;
      isCountingRef.current = false;
      if (numberSpanRef.current) {
        numberSpanRef.current.textContent = NUMBER_FORMAT.format(initialTarget);
      }
      return;
    }

    const startVal = Math.floor(initialTarget * 0.85);
    const durationMs = 420;
    const startTs = performance.now();
    isCountingRef.current = true;

    const animate = (now: number) => {
      const progress = Math.min(1, (now - startTs) / durationMs);
      const liveTarget = step.getValue(timerRef.current);
      const val =
        progress >= 1
          ? liveTarget
          : Math.round(startVal + (liveTarget - startVal) * easeOutCubic(progress));

      if (numberSpanRef.current) {
        numberSpanRef.current.textContent = NUMBER_FORMAT.format(val);
      }

      if (progress < 1) {
        morphRafRef.current = window.requestAnimationFrame(animate);
      } else {
        isCountingRef.current = false;
        setDisplayValue(liveTarget);
      }
    };

    morphRafRef.current = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(morphRafRef.current);
      isCountingRef.current = false;
    };
  }, [stepIndex]);

  // Sobald Sekunden erreicht & Count-in abgeschlossen: exakt jede Sekunde direkt aktualisieren
  useEffect(() => {
    if (!isAtSeconds || isCountingRef.current) return;
    setDisplayValue(timer.totalSeconds);
    if (numberSpanRef.current) {
      numberSpanRef.current.textContent = NUMBER_FORMAT.format(timer.totalSeconds);
    }
  }, [isAtSeconds, timer.totalSeconds]);

  // Cover-Bild sofort vorladen, damit es bei den Sekunden ohne Verzögerung einblendet
  useEffect(() => {
    const cover = new Image();
    cover.src = `/assets/${STORY_CONFIG.introCoverImage}`;
  }, []);

  // Kapitel-1-Assets im Hintergrund sanft vorladen, sobald Sekunden erreicht sind
  useEffect(() => {
    if (!isAtSeconds) return;
    for (const src of CHAPTER_1_PRELOAD) {
      const img = new Image();
      img.src = src;
    }
  }, [isAtSeconds]);

  const handleScreenTap = () => {
    if (!isAtSeconds || isLeaving) return;
    setIsLeaving(true);
    // Wichtig: onStart() synchron direkt im Tap-Handler auslösen (iOS Gyroskop + Audio Unlock!)
    onStart();
  };

  const formattedNumber = NUMBER_FORMAT.format(displayValue);
  const numberSizeClass = getNumberSizeClass(formattedNumber.length);

  return (
    <motion.section
      onClick={handleScreenTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: isLeaving ? 0 : 1, scale: isLeaving ? 1.03 : 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative z-10 flex h-full w-full flex-col justify-between px-6 pb-safe pt-safe text-left ${
        isAtSeconds ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* Gemeinsamer oberer Block: Titel + Zahl gleichmäßig nach unten versetzt */}
      <div className="flex min-h-0 flex-1 flex-col pt-10 sm:pt-12">
        {/* Überschrift oben links */}
        <header className="shrink-0">
          <h1 className="font-display text-xl font-extrabold tracking-tight text-white/90 sm:text-2xl">
            2 Jahre Wrapped
          </h1>
        </header>

        {/* Hauptbühne: Links feste Vertikal-Zone für Zahl + feste Horizontal-Zone fürs Label; rechts Cover-Bild */}
        <div className="flex min-h-0 flex-1 items-stretch justify-between gap-4 pt-5 pb-2">
          <div className="flex shrink-0 flex-col items-start justify-between py-1">
            {/* Persistente vertikale Zahl – vertical-lr verankert immer exakt am linken Rand */}
            <div className="flex min-h-0 flex-1 items-start justify-start">
              <div
                className="self-start"
                style={{ writingMode: 'vertical-lr', textOrientation: 'mixed' }}
              >
                <span
                  ref={numberSpanRef}
                  className={`font-numbers block whitespace-nowrap leading-none font-extrabold tracking-[-0.02em] text-[#E2FF66] drop-shadow-[0_10px_38px_rgba(0,0,0,0.6)] ${numberSizeClass}`}
                >
                  {formattedNumber}
                </span>
              </div>
            </div>

            {/* Feste, ruhige Position für das horizontale Einheiten-Label */}
            <div className="relative mt-4 h-9 min-w-[160px] shrink-0">
              <AnimatePresence mode="wait">
                <motion.span
                  key={currentStep.key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display absolute inset-0 flex items-center justify-start text-lg font-bold uppercase tracking-[0.16em] text-[#FF7AB6] drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)] sm:text-xl"
                >
                  {currentStep.getLabel(displayValue)}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Cover-Bild rechts (blendet langsam & sanft ein, sobald der Counter bei den Sekunden ankommt) */}
          <div className="flex flex-1 items-center justify-end">
            <AnimatePresence>
              {isAtSeconds && (
                <motion.div
                  initial={
                    initialCompleted
                      ? { opacity: 1, scale: 1, y: 0, rotate: 1.5 }
                      : { opacity: 0, scale: 0.94, y: 14, rotate: 2.2 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0, rotate: 1.5 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: initialCompleted ? 0.25 : 1.85,
                    delay: initialCompleted ? 0 : 0.3,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="w-full max-w-[215px] overflow-hidden rounded-2xl shadow-[0_22px_50px_rgba(0,0,0,0.65)] ring-1 ring-white/15 sm:max-w-[260px]"
                >
                  <MediaPlaceholder
                    assetPath={STORY_CONFIG.introCoverImage}
                    kind="image"
                    alt="Cover-Bild"
                    aspectClassName="aspect-[3/4]"
                    className="rounded-none object-[35%_center]"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Unterer Bereich: Schlichter Text-Hinweis erscheint erst bei den laufenden Sekunden */}
      <div className="flex h-12 shrink-0 items-end justify-start pb-2">
        <AnimatePresence>
          {isAtSeconds && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: [0.45, 0.9, 0.45], y: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                y: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
              }}
              className="text-xs font-medium tracking-wide text-white/75"
            >
              Ton an &amp; tippen zum Starten
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
