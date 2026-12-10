import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { TrainFront } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';

export type CommuteStep = 'rides' | 'cost' | 'distance' | 'summary';

interface Slide08CommuteProps {
  initialStep?: CommuteStep;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const NUMBER_FMT = new Intl.NumberFormat('de-DE');

function formatUnit(value: number, unit: string): string {
  return `${NUMBER_FMT.format(value)} ${unit}`;
}

/**
 * Slide 8: Pendeln (Stuttgart Hbf ↔ Berlin Hbf) im klaren DB/ICE-Look.
 * - Oben dauerhaft sichtbar: Minimalistische Zuglinie mit hin- und herflitzendem Lichtpunkt + ~41 Fahrten
 * - Darunter schrittweise:
 *   1. rides: Fahrten-Reveal (zählt mit flitzendem Lichtpunkt auf ~41 hoch)
 *   2. cost: Schätz-Slider für Ticketkosten → puristische Auflösung (~1.860 € + Abweichung)
 *   3. distance: Schätz-Slider für Kilometer → puristische Auflösung (~26.200 km + Abweichung)
 *   4. summary: Klare Gesamtübersicht aller 3 Pendel-Zahlen
 */
export function Slide08Commute({
  initialStep = 'rides',
  onNext,
  onPrev,
}: Slide08CommuteProps) {
  const { label, cityA, cityB, rides, costQuiz, distanceQuiz } =
    STORY_CONFIG.commute;

  const [step, setStep] = useState<CommuteStep>(initialStep);
  const ridesCountRef = useRef<HTMLSpanElement | null>(null);

  const [costGuess, setCostGuess] = useState<number>(costQuiz.initial);
  const [costRevealed, setCostRevealed] = useState<boolean>(
    initialStep === 'summary'
  );

  const [distanceGuess, setDistanceGuess] = useState<number>(
    distanceQuiz.initial
  );
  const [distanceRevealed, setDistanceRevealed] = useState<boolean>(
    initialStep === 'summary'
  );

  // Fahrten-Count-Up direkt per DOM-Ref (0 React Re-Renders)
  useEffect(() => {
    if (step !== 'rides') {
      if (ridesCountRef.current) {
        ridesCountRef.current.textContent = String(rides);
      }
      return;
    }

    const durationMs = 2300;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(rides * eased);
      if (ridesCountRef.current) {
        ridesCountRef.current.textContent = String(val);
      }
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [step, rides]);

  const handleBackgroundTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);

    if (relX < 0.28) {
      if (step === 'summary') {
        setStep('cost');
      } else if (step === 'cost') {
        setStep('distance');
      } else if (step === 'distance') {
        setStep('rides');
      } else {
        onPrev();
      }
      return;
    }

    // Rechts-Tap: in Quiz-Phasen erst nach Auflösung weitergehen
    if (step === 'rides') {
      setStep('distance');
    } else if (step === 'distance' && distanceRevealed) {
      setStep('cost');
    } else if (step === 'cost' && costRevealed) {
      setStep('summary');
    } else if (step === 'summary') {
      onNext();
    }
  };

  const costDiff = Math.abs(costGuess - costQuiz.actual);
  const costProgress =
    ((costGuess - costQuiz.min) / (costQuiz.max - costQuiz.min)) * 100;

  const distanceDiff = Math.abs(distanceGuess - distanceQuiz.actual);
  const distanceProgress =
    ((distanceGuess - distanceQuiz.min) /
      (distanceQuiz.max - distanceQuiz.min)) *
    100;

  const isRidesHero = step === 'rides';

  return (
    <motion.section
      onClick={handleBackgroundTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-6 pb-safe pt-6 text-left"
    >
      {/* OBERER DAUERHAFTER ANKER: DB/ICE-Strecke Stuttgart Hbf ↔ Berlin Hbf */}
      <div className="shrink-0 pt-1">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff4d5a]">
          <TrainFront className="h-4 w-4" />
          <span>{label}</span>
        </div>

        {/* Minimalistische Zuglinie mit hin- und herflitzendem Lichtpunkt */}
        <div className="mt-5">
          <div className="flex items-baseline justify-between text-xs font-semibold tracking-wide text-white/85">
            <span>{cityA}</span>
            <span>{cityB}</span>
          </div>

          <div className="relative mt-2.5 flex h-5 items-center">
            {/* Schiene */}
            <div className="h-[2px] w-full rounded-full bg-white/20" />

            {/* Start- & Zielpunkt */}
            <span className="absolute left-0 h-2.5 w-2.5 rounded-full border-2 border-[#ec0016] bg-white" />
            <span className="absolute right-0 h-2.5 w-2.5 rounded-full border-2 border-[#ec0016] bg-white" />

            {/* Sanfter, langsamer ICE-Lichtpunkt – gleitet ruhig und dauerhaft über die Strecke */}
            <div className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2">
              <motion.div
                initial={{ x: '0%' }}
                animate={{ x: ['0%', '100%'] }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }}
                className="w-full"
              >
                <span className="block h-2 w-2 -translate-x-1/2 rounded-full bg-[#ec0016] shadow-[0_0_8px_2px_rgba(236,0,22,0.55)]" />
              </motion.div>
            </div>
          </div>

          {/* Kompakter Fahrten-Wert direkt unter der Strecke (sobald wir in den Quiz-Phasen sind) */}
          {!isRidesHero && step !== 'summary' && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="mt-2.5 text-xs font-medium text-white/60"
            >
              <span className="font-numbers text-sm font-bold text-white">
                ~{rides}
              </span>{' '}
              Fahrten zwischen uns
            </motion.p>
          )}
        </div>
      </div>

      {/* HAUPTBEREICH: 4 Schritte (Fahrten → Kosten-Quiz → Kilometer-Quiz → Übersicht) */}
      <div className="flex min-h-0 flex-1 flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* SCHRITT 1: Fahrten-Reveal */}
          {step === 'rides' && (
            <motion.div
              key="step-rides"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.42, ease: EASE }}
              className="py-4"
            >
              <div className="flex items-baseline gap-2">
                <span className="font-numbers text-[3.4rem] leading-none font-black tracking-[-0.04em] text-white/55 sm:text-[4.2rem]">
                  ~
                </span>
                <span
                  ref={ridesCountRef}
                  className="font-numbers text-[4.6rem] leading-none font-black tracking-[-0.04em] text-white sm:text-[5.5rem]"
                >
                  0
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white/90 sm:text-3xl">
                Fahrten
              </p>
              <p className="mt-1.5 text-sm font-normal text-white/60">
                hin und zurück durch Deutschland
              </p>
            </motion.div>
          )}

          {/* SCHRITT 2: Kosten-Quiz */}
          {step === 'cost' && (
            <motion.div
              key="step-cost"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.42, ease: EASE }}
              className="space-y-6 py-2"
            >
              <h2 className="font-display text-xl leading-snug font-extrabold tracking-tight text-white sm:text-2xl">
                {costQuiz.question}
              </h2>

              {!costRevealed ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-5"
                >
                  <p className="font-numbers text-[2.75rem] leading-none font-black tracking-[-0.03em] text-white sm:text-[3.4rem]">
                    {formatUnit(costGuess, costQuiz.unit)}
                  </p>

                  <div>
                    <input
                      type="range"
                      min={costQuiz.min}
                      max={costQuiz.max}
                      step={costQuiz.step}
                      value={costGuess}
                      onChange={(e) => setCostGuess(Number(e.target.value))}
                      aria-label="Geschätzte Ticketkosten in Euro"
                      className="ice-slider"
                      style={{
                        background: `linear-gradient(to right, #ec0016 0%, #ec0016 ${costProgress}%, rgba(255,255,255,0.22) ${costProgress}%, rgba(255,255,255,0.22) 100%)`,
                      }}
                    />
                    <div className="mt-2 flex justify-between font-mono text-[11px] text-white/45">
                      <span>{formatUnit(costQuiz.min, costQuiz.unit)}</span>
                      <span>{formatUnit(costQuiz.max, costQuiz.unit)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCostRevealed(true)}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-bold text-zinc-950 transition active:scale-95"
                  >
                    Auflösen
                  </button>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: EASE }}
                  className="space-y-4"
                >
                  <p className="font-numbers text-[3.1rem] leading-none font-black tracking-[-0.04em] text-white sm:text-[3.9rem]">
                    ~{formatUnit(costQuiz.actual, costQuiz.unit)}
                  </p>

                  <div className="space-y-1 border-t border-white/15 pt-3.5 text-sm">
                    <p className="text-white/70">
                      Deine Schätzung:{' '}
                      <span className="tabular-nums font-semibold text-white">
                        {formatUnit(costGuess, costQuiz.unit)}
                      </span>
                    </p>
                    <p className="text-white/55">
                      Abweichung:{' '}
                      <span className="tabular-nums font-semibold text-[#ff6b76]">
                        {formatUnit(costDiff, costQuiz.unit)}
                      </span>
                    </p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* SCHRITT 3: Kilometer-Quiz */}
          {step === 'distance' && (
            <motion.div
              key="step-distance"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.42, ease: EASE }}
              className="space-y-6 py-2"
            >
              <h2 className="font-display text-xl leading-snug font-extrabold tracking-tight text-white sm:text-2xl">
                {distanceQuiz.question}
              </h2>

              {!distanceRevealed ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-5"
                >
                  <p className="font-numbers text-[2.6rem] leading-none font-black tracking-[-0.03em] text-white sm:text-[3.2rem]">
                    {formatUnit(distanceGuess, distanceQuiz.unit)}
                  </p>

                  <div>
                    <input
                      type="range"
                      min={distanceQuiz.min}
                      max={distanceQuiz.max}
                      step={distanceQuiz.step}
                      value={distanceGuess}
                      onChange={(e) => setDistanceGuess(Number(e.target.value))}
                      aria-label="Geschätzte Kilometer"
                      className="ice-slider"
                      style={{
                        background: `linear-gradient(to right, #ec0016 0%, #ec0016 ${distanceProgress}%, rgba(255,255,255,0.22) ${distanceProgress}%, rgba(255,255,255,0.22) 100%)`,
                      }}
                    />
                    <div className="mt-2 flex justify-between font-mono text-[11px] text-white/45">
                      <span>
                        {formatUnit(distanceQuiz.min, distanceQuiz.unit)}
                      </span>
                      <span>
                        {formatUnit(distanceQuiz.max, distanceQuiz.unit)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDistanceRevealed(true)}
                    className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-bold text-zinc-950 transition active:scale-95"
                  >
                    Auflösen
                  </button>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: EASE }}
                  className="space-y-4"
                >
                  <p className="font-numbers text-[2.85rem] leading-none font-black tracking-[-0.04em] text-white sm:text-[3.6rem]">
                    ~{formatUnit(distanceQuiz.actual, distanceQuiz.unit)}
                  </p>

                  <div className="space-y-1 border-t border-white/15 pt-3.5 text-sm">
                    <p className="text-white/70">
                      Deine Schätzung:{' '}
                      <span className="tabular-nums font-semibold text-white">
                        {formatUnit(distanceGuess, distanceQuiz.unit)}
                      </span>
                    </p>
                    <p className="text-white/55">
                      Abweichung:{' '}
                      <span className="tabular-nums font-semibold text-[#ff6b76]">
                        {formatUnit(distanceDiff, distanceQuiz.unit)}
                      </span>
                    </p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* SCHRITT 4: Kompakte Abschluss-Übersicht aller 3 Pendel-Zahlen */}
          {step === 'summary' && (
            <motion.div
              key="step-summary"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="space-y-6 py-2"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">
                  Fahrten
                </p>
                <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black tracking-[-0.03em] text-white sm:text-[2.6rem]">
                  ~{rides}
                </p>
              </div>

              <div className="border-t border-white/15 pt-5">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">
                  Strecke
                </p>
                <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black tracking-[-0.03em] text-white sm:text-[2.6rem]">
                  ~{formatUnit(distanceQuiz.actual, distanceQuiz.unit)}
                </p>
              </div>

              <div className="border-t border-white/15 pt-5">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">
                  Ticketkosten
                </p>
                <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black tracking-[-0.03em] text-white sm:text-[2.6rem]">
                  ~{formatUnit(costQuiz.actual, costQuiz.unit)}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Ausgewogener unterer Abstand */}
      <div className="h-4 shrink-0" aria-hidden="true" />
    </motion.section>
  );
}
