import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Phone } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';

interface Slide07MessagesCallsProps {
  initialPhase?: 1 | 2 | 3 | 4;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const NUMBER_FMT = new Intl.NumberFormat('de-DE');

/**
 * Slide 7: Nachrichten & Anrufe (WhatsApp-/Telefon-App Weiß-Grün-Ästhetik).
 * - Phase 1: Einstiegs-Titel „Was haben wir seit dem erlebt?“ (wartet auf Tap)
 * - Phase 2: 19.343 Nachrichten mit gleichmäßig gepaceten Konzert-Locations + Tati/Bene-Balken
 * - Phase 3: Nachrichten kompakt oben, darunter Anrufe im Fokus (401 Anrufe, 952 Std. 38 Min.)
 * - Phase 4: Ruhige Overview-Zusammenfassung mit Nachrichten & Anrufen gleichwertig untereinander
 */
export function Slide07MessagesCalls({
  initialPhase = 1,
  onNext,
  onPrev,
}: Slide07MessagesCallsProps) {
  const { introTitle, messages, calls } = STORY_CONFIG.messagesCalls;
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(initialPhase);

  // Phase 2: Nachrichten-Counter (DOM-Ref ohne 60-Hz React Re-Renders)
  const msgCountRef = useRef<HTMLSpanElement | null>(null);
  const [milestoneIdx, setMilestoneIdx] = useState(
    initialPhase >= 3 ? messages.milestones.length - 1 : 0
  );
  const [msgDone, setMsgDone] = useState(initialPhase >= 3);

  // Phase 3: Anruf-Counter (DOM-Refs ohne 60-Hz React Re-Renders)
  const callsCountRef = useRef<HTMLSpanElement | null>(null);
  const hoursRef = useRef<HTMLSpanElement | null>(null);
  const minutesRef = useRef<HTMLSpanElement | null>(null);
  const [callsDone, setCallsDone] = useState(initialPhase === 4);

  // Phase 2 Count-Up (19.343 Nachrichten – gleichmäßiges Pacing über jede Konzert-Location)
  useEffect(() => {
    if (phase !== 2) return;

    setMilestoneIdx(0);
    setMsgDone(false);

    const stops = [
      ...messages.milestones.map((m) => m.min),
      messages.total,
    ];
    const segmentCount = stops.length - 1;
    const durationMs = 5600;
    const startTs = performance.now();
    let rafId = 0;
    let lastMilestone = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTs) / durationMs);
      const paced =
        p < 0.85 ? p : 0.85 + 0.15 * (1 - Math.pow(1 - (p - 0.85) / 0.15, 2));

      const exactSeg = paced * segmentCount;
      const segIdx = Math.min(segmentCount - 1, Math.floor(exactSeg));
      const localT = exactSeg - segIdx;
      const from = stops[segIdx]!;
      const to = stops[segIdx + 1]!;
      const val = p >= 1 ? messages.total : Math.round(from + (to - from) * localT);

      if (msgCountRef.current) {
        msgCountRef.current.textContent = NUMBER_FMT.format(val);
      }

      let nextIdx = 0;
      for (let i = messages.milestones.length - 1; i >= 0; i--) {
        if (val >= messages.milestones[i]!.min) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx !== lastMilestone) {
        lastMilestone = nextIdx;
        setMilestoneIdx(nextIdx);
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setMsgDone(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, messages.total, messages.milestones]);

  // Phase 3: Oben finale 19.343 + unten Anruf-Stats hochzählen
  useEffect(() => {
    if (phase !== 3) return;

    setMsgDone(true);
    setCallsDone(false);
    if (msgCountRef.current) {
      msgCountRef.current.textContent = NUMBER_FMT.format(messages.total);
    }

    const totalTargetMinutes = calls.totalHours * 60 + calls.totalMinutes;
    const durationMs = 2800;
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);

      const curCalls = Math.round(calls.totalCalls * eased);
      const curTotalMin = Math.round(totalTargetMinutes * eased);
      const curHours = Math.floor(curTotalMin / 60);
      const curMins = curTotalMin % 60;

      if (callsCountRef.current) {
        callsCountRef.current.textContent = String(curCalls);
      }
      if (hoursRef.current) {
        hoursRef.current.textContent = String(curHours);
      }
      if (minutesRef.current) {
        minutesRef.current.textContent = String(curMins).padStart(2, '0');
      }

      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setCallsDone(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, messages.total, calls.totalCalls, calls.totalHours, calls.totalMinutes]);

  // Phase 4 (Overview): Sicherstellen, dass alle finalen Werte gesetzt sind
  useEffect(() => {
    if (phase !== 4) return;
    setMsgDone(true);
    setCallsDone(true);
    if (msgCountRef.current) {
      msgCountRef.current.textContent = NUMBER_FMT.format(messages.total);
    }
    if (callsCountRef.current) {
      callsCountRef.current.textContent = String(calls.totalCalls);
    }
    if (hoursRef.current) {
      hoursRef.current.textContent = String(calls.totalHours);
    }
    if (minutesRef.current) {
      minutesRef.current.textContent = String(calls.totalMinutes).padStart(2, '0');
    }
  }, [phase, messages.total, calls.totalCalls, calls.totalHours, calls.totalMinutes]);

  const handleTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);

    if (relX < 0.28) {
      if (phase === 4) {
        setPhase(3);
      } else if (phase === 3) {
        setPhase(2);
      } else if (phase === 2) {
        setPhase(1);
      } else {
        onPrev();
      }
    } else {
      if (phase === 1) {
        setPhase(2);
      } else if (phase === 2) {
        setPhase(3);
      } else if (phase === 3) {
        setPhase(4);
      } else {
        onNext();
      }
    }
  };

  const tatiPercent = Math.round(
    (messages.tatiCount / (messages.tatiCount + messages.beneCount)) * 100
  );
  const benePercent = 100 - tatiPercent;
  const activeMilestone =
    messages.milestones[milestoneIdx]?.label ?? messages.milestones[0]!.label;

  const isCompactMessages = phase >= 3;
  const isOverview = phase === 4;

  return (
    <motion.section
      onClick={handleTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-center px-6 pb-safe pt-6 text-left"
    >
      <AnimatePresence mode="wait">
        {/* PHASE 1: Nur der Einstiegs-Titel – geht mit dem nächsten Klick weg */}
        {phase === 1 ? (
          <motion.div
            key="phase-intro"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.48, ease: EASE }}
            className="flex flex-1 flex-col justify-center"
          >
            <h1 className="font-display max-w-[14ch] text-[2.35rem] leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl">
              {introTitle}
            </h1>
          </motion.div>
        ) : (
          /* PHASE 2, 3 & 4: Sanft animierte Übergänge mit layout="position" (kein scaleY-Stretchen!) */
          <motion.div
            key="phase-stats"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.45, ease: EASE }}
            className={`flex flex-1 flex-col ${
              isOverview
                ? 'justify-center gap-7 py-4'
                : isCompactMessages
                  ? 'justify-between py-3'
                  : 'justify-between py-6'
            }`}
          >
            {/* OBERER BLOCK: Nachrichten */}
            <motion.div
              layout="position"
              transition={{ duration: 0.52, ease: EASE }}
              className={
                isCompactMessages
                  ? 'shrink-0'
                  : 'flex flex-1 flex-col justify-between'
              }
            >
              <div>
                <motion.div
                  layout="position"
                  transition={{ duration: 0.48, ease: EASE }}
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Nachrichten</span>
                </motion.div>

                <motion.div
                  layout="position"
                  transition={{ duration: 0.48, ease: EASE }}
                  className={
                    isCompactMessages
                      ? 'mt-2 flex items-baseline gap-2.5'
                      : 'mt-10'
                  }
                >
                  <span
                    ref={msgCountRef}
                    className={`font-numbers leading-none font-black tracking-[-0.04em] text-white transition-[font-size] duration-500 ${
                      isCompactMessages
                        ? 'text-[2.15rem] sm:text-[2.5rem]'
                        : 'text-[3.5rem] sm:text-[4.5rem]'
                    }`}
                  >
                    {isCompactMessages ? NUMBER_FMT.format(messages.total) : '0'}
                  </span>

                  {isCompactMessages && (
                    <span className="text-xs font-medium text-white/60">
                      WhatsApp & Discord
                    </span>
                  )}
                </motion.div>

                <AnimatePresence initial={false}>
                  {!isCompactMessages && (
                    <motion.div
                      key="msg-details"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: EASE }}
                    >
                      <p className="mt-2 text-sm font-medium text-white/60">
                        geschriebene Nachrichten seit dem 13.12.24
                      </p>

                      <div className="mt-7 min-h-[3.5rem]">
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={activeMilestone}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.3, ease: EASE }}
                            className="font-display text-lg leading-snug font-bold text-[#86efac] sm:text-xl"
                          >
                            {activeMilestone}
                          </motion.p>
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Tati vs. Bene Vergleichsbalken */}
              <motion.div
                layout="position"
                initial={{ opacity: 0, y: 12 }}
                animate={
                  msgDone || isCompactMessages
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 12 }
                }
                transition={{ duration: 0.48, ease: EASE }}
                className={isCompactMessages ? 'mt-3 space-y-1.5' : 'space-y-2.5'}
              >
                <div className="flex items-baseline justify-between text-xs font-medium">
                  <span className="text-white">
                    Tati{' '}
                    <span className="tabular-nums font-semibold text-[#4ade80]">
                      {NUMBER_FMT.format(messages.tatiCount)}
                    </span>
                  </span>
                  <span className="text-white/75">
                    Bene{' '}
                    <span className="tabular-nums font-semibold text-white/90">
                      {NUMBER_FMT.format(messages.beneCount)}
                    </span>
                  </span>
                </div>

                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <motion.div
                    initial={{ width: '50%' }}
                    animate={{
                      width: msgDone || isCompactMessages ? `${tatiPercent}%` : '50%',
                    }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="h-full bg-[#4ade80]"
                  />
                  <motion.div
                    initial={{ width: '50%' }}
                    animate={{
                      width: msgDone || isCompactMessages ? `${benePercent}%` : '50%',
                    }}
                    transition={{ duration: 0.7, ease: EASE }}
                    className="h-full bg-white/85"
                  />
                </div>

                {!isCompactMessages && (
                  <p className="text-[11px] text-white/50">
                    WhatsApp & Discord zusammen
                  </p>
                )}
              </motion.div>
            </motion.div>

            {/* UNTERER BLOCK (Phase 3 Fokus → Phase 4 kompakte Overview analog zu Nachrichten) */}
            <AnimatePresence initial={false}>
              {isCompactMessages && (
                <motion.div
                  key="calls-block"
                  layout="position"
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.52, ease: EASE }}
                  className={
                    isOverview
                      ? 'shrink-0 border-t border-white/15 pt-7'
                      : 'mt-5 flex flex-1 flex-col justify-between border-t border-white/15 pt-5'
                  }
                >
                  <div>
                    <motion.div
                      layout="position"
                      transition={{ duration: 0.48, ease: EASE }}
                      className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#4ade80]"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Telefon & FaceTime</span>
                    </motion.div>

                    {!isOverview && (
                      <motion.p
                        layout="position"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        className="mt-2.5 text-sm font-semibold text-white/80"
                      >
                        <span
                          ref={callsCountRef}
                          className="font-numbers text-base font-extrabold text-white"
                        >
                          0
                        </span>{' '}
                        Anrufe zusammen
                      </motion.p>
                    )}
                  </div>

                  {/* Gesprächszeit: groß in Phase 3, kompakt & gleichwertig zu 19.343 in Phase 4 */}
                  <motion.div
                    layout="position"
                    transition={{ duration: 0.48, ease: EASE }}
                    className={isOverview ? 'mt-2' : 'my-auto py-2'}
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span
                        ref={hoursRef}
                        className={`font-numbers leading-none font-black tracking-[-0.04em] text-white transition-[font-size] duration-500 ${
                          isOverview
                            ? 'text-[2.15rem] sm:text-[2.5rem]'
                            : 'text-[3.15rem] sm:text-[3.9rem]'
                        }`}
                      >
                        {isOverview ? calls.totalHours : 0}
                      </span>
                      <span
                        className={`font-display font-bold text-[#4ade80] transition-[font-size] duration-500 ${
                          isOverview ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        Std.
                      </span>
                      <span
                        ref={minutesRef}
                        className={`font-numbers leading-none font-extrabold tracking-[-0.03em] text-white/90 transition-[font-size] duration-500 ${
                          isOverview
                            ? 'text-[1.55rem] sm:text-[1.8rem]'
                            : 'text-[2rem] sm:text-[2.4rem]'
                        }`}
                      >
                        {isOverview
                          ? String(calls.totalMinutes).padStart(2, '0')
                          : '00'}
                      </span>
                      <span
                        className={`font-display font-bold text-[#86efac] transition-[font-size] duration-500 ${
                          isOverview ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
                        }`}
                      >
                        Min.
                      </span>
                    </div>

                    <motion.p
                      layout="position"
                      initial={{ opacity: 0, y: 8 }}
                      animate={
                        callsDone || isOverview
                          ? { opacity: 1, y: 0 }
                          : { opacity: 0, y: 8 }
                      }
                      transition={{ duration: 0.48, ease: EASE }}
                      className={
                        isOverview
                          ? 'mt-1.5 text-sm font-semibold text-[#86efac]'
                          : 'font-display mt-3 text-xl font-extrabold tracking-tight text-[#86efac] sm:text-2xl'
                      }
                    >
                      {calls.daysSummary}
                    </motion.p>
                  </motion.div>

                  {/* Zusatz-Stats: In Phase 4 kompakt nebeneinander, in Phase 3 unten als Highlight */}
                  <motion.div
                    layout="position"
                    initial={{ opacity: 0, y: 8 }}
                    animate={
                      callsDone || isOverview
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: 8 }
                    }
                    transition={{ duration: 0.48, delay: isOverview ? 0 : 0.14, ease: EASE }}
                    className={
                      isOverview
                        ? 'mt-4 flex items-baseline justify-between gap-4 text-xs'
                        : 'pt-2'
                    }
                  >
                    {isOverview ? (
                      <>
                        <div>
                          <span className="font-numbers text-sm font-bold text-white">
                            {calls.totalCalls}
                          </span>{' '}
                          <span className="text-white/60">Anrufe</span>
                        </div>
                        <div className="text-right">
                          <span className="text-white/55">Rekord </span>
                          <span className="font-numbers text-sm font-bold text-white">
                            {calls.longestValue}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/55">
                          {calls.longestLabel}
                        </p>
                        <p className="mt-0.5 flex items-baseline gap-2.5 text-sm text-white/90">
                          <span className="font-numbers text-base font-bold text-white">
                            {calls.longestValue}
                          </span>
                          <span className="text-xs text-white/55">
                            am {calls.longestDate}
                          </span>
                        </p>
                      </>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
