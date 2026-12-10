import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bus,
  ChevronLeft,
  ChevronRight,
  Plane,
  TrainFront,
  X,
} from 'lucide-react';
import { STORY_CONFIG, type TripStopConfig } from '../../config/storyConfig';
import { EuropeAppleMap } from '../ui/EuropeAppleMap';
import {
  AppleMapsAppIcon,
  AppleNotesAppIcon,
  AppleNotesPreviewCard,
  DbNavigatorAppIcon,
  DbNavigatorPreviewCard,
} from '../ui/IosAppIcons';

export type TripsStage = 'intro' | 'route' | 'overview';

interface Slide10TripsProps {
  initialStage?: TripsStage;
  initialUnlockedIds?: readonly TripStopConfig['id'][];
  onStopUnlocked?: (id: TripStopConfig['id']) => void;
  onComplete?: () => void;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

function TransportBadge({ transport }: { transport: TripStopConfig['transport'] }) {
  if (transport === 'bus') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#0a84ff]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#60a5fa]">
        <Bus className="h-3 w-3" />
        <span>Bus</span>
      </span>
    );
  }
  if (transport === 'train') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#0a84ff]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#60a5fa]">
        <TrainFront className="h-3 w-3" />
        <span>Zug</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#38bdf8]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#7dd3fc]">
      <Plane className="h-3 w-3" />
      <span>Flugzeug</span>
    </span>
  );
}

/**
 * Slide 10: Unsere Reisen – Dunkler Apple-Karten-Stil + Apple-Maps-Bottom-Sheet-Galerien.
 * - Startet mit „Unsere Reisen“ über der Europakarte (Fokus Stuttgart)
 * - Geführter Ablauf: Straßburg (Bus) → Hamburg (Zug) → Rom (Flugzeug)
 * - Bei Ankunft öffnet sich das Apple-Maps-Bottom-Sheet mit horizontaler Foto-Leiste (Tippen vergrößert im Vollbild)
 * - Am Ende bleiben alle 3 Pins frei antippbar + sauberer „Weiter“-Button
 */
export function Slide10Trips({
  initialStage = 'intro',
  initialUnlockedIds,
  onStopUnlocked,
  onComplete,
  onNext,
  onPrev,
}: Slide10TripsProps) {
  const { title, home } = STORY_CONFIG.trips;
  const stops: readonly TripStopConfig[] = STORY_CONFIG.trips.stops;

  const hasSavedProgress = Boolean(
    initialUnlockedIds && initialUnlockedIds.length > 0
  );
  const allSavedUnlocked = Boolean(
    initialUnlockedIds && initialUnlockedIds.length >= stops.length
  );
  const resolvedInitialStage: TripsStage =
    initialStage === 'overview' || allSavedUnlocked ? 'overview' : initialStage;

  const [stage, setStage] = useState<TripsStage>(resolvedInitialStage);
  const [isSwitcher, setIsSwitcher] = useState<boolean>(
    resolvedInitialStage === 'intro' && !hasSavedProgress
  );
  const [activeStopIdx, setActiveStopIdx] = useState<number>(() => {
    if (!hasSavedProgress || allSavedUnlocked) return 0;
    return Math.min(stops.length - 1, initialUnlockedIds!.length - 1);
  });

  // App-Switcher (Notizen → Karten) öffnet nach kurzem Moment automatisch Apple Karten im Vollbild
  useEffect(() => {
    if (!isSwitcher) return;
    const timer = window.setTimeout(() => {
      setIsSwitcher(false);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [isSwitcher]);
  const [unlockedIds, setUnlockedIds] = useState<TripStopConfig['id'][]>(() =>
    resolvedInitialStage === 'overview'
      ? stops.map((s) => s.id)
      : [...(initialUnlockedIds ?? [])]
  );
  const [isTraveling, setIsTraveling] = useState<boolean>(false);
  const [pendingStopIdx, setPendingStopIdx] = useState<number | null>(null);
  const [sheetStopId, setSheetStopId] = useState<TripStopConfig['id'] | null>(
    null
  );
  const [lightbox, setLightbox] = useState<{
    stop: TripStopConfig;
    index: number;
  } | null>(null);

  const isReturningHome = pendingStopIdx !== null;

  const activeStop =
    isReturningHome
      ? null
      : stage === 'route'
        ? stops[activeStopIdx] ?? null
        : sheetStopId
          ? stops.find((s) => s.id === sheetStopId) ?? null
          : null;

  const sheetStop = sheetStopId
    ? stops.find((s) => s.id === sheetStopId) ?? null
    : null;

  // Startet die animierte Route (schwenkt bei Bedarf zuerst ruhig nach Stuttgart zurück)
  const launchRouteTo = (idx: number, returnHomeFirst = false) => {
    const target = stops[idx];
    if (!target) return;
    setStage('route');
    setSheetStopId(null);

    if (returnHomeFirst) {
      setIsTraveling(false);
      setPendingStopIdx(idx);
      return;
    }

    setPendingStopIdx(null);
    setActiveStopIdx(idx);
    setIsTraveling(true);
    setUnlockedIds((prev) =>
      prev.includes(target.id) ? prev : [...prev, target.id]
    );
    onStopUnlocked?.(target.id);
  };

  // Rückschwenk nach Stuttgart (~850 ms), danach startet die nächste Route direkt von Stuttgart aus
  useEffect(() => {
    if (pendingStopIdx === null) return;
    const nextIdx = pendingStopIdx;
    const target = stops[nextIdx];
    if (!target) return;

    const timer = window.setTimeout(() => {
      setPendingStopIdx(null);
      setActiveStopIdx(nextIdx);
      setIsTraveling(true);
      setUnlockedIds((prev) =>
        prev.includes(target.id) ? prev : [...prev, target.id]
      );
      onStopUnlocked?.(target.id);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [pendingStopIdx, stops, onStopUnlocked]);

  // Timer für die Live-Kamera-Verfolgung entlang der Route (~2,15 s) → öffnet danach das Bottom-Sheet
  useEffect(() => {
    if (!isTraveling || stage !== 'route') return;
    const target = stops[activeStopIdx];
    if (!target) return;

    const timer = window.setTimeout(() => {
      setIsTraveling(false);
      setSheetStopId(target.id);
    }, 2150);

    return () => window.clearTimeout(timer);
  }, [isTraveling, stage, activeStopIdx, stops]);

  const handleNextFromSheet = () => {
    if (stage === 'route') {
      if (activeStopIdx < stops.length - 1) {
        launchRouteTo(activeStopIdx + 1, true);
      } else {
        setSheetStopId(null);
        setStage('overview');
        onComplete?.();
      }
    } else {
      setSheetStopId(null);
    }
  };

  const handleSelectPin = (stopId: TripStopConfig['id']) => {
    setSheetStopId(stopId);
  };

  const handleBackButton = () => {
    if (sheetStopId && stage === 'overview') {
      setSheetStopId(null);
      return;
    }
    onPrev();
  };

  return (
    <section
      className="relative z-10 h-full w-full overflow-hidden bg-[#111318] text-left text-white"
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif',
      }}
    >
      {/* Subtiler iOS-App-Switcher-Wallpaper-Blur im Hintergrund */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 30% 25%, rgba(56,189,248,0.16) 0%, transparent 65%), radial-gradient(ellipse 80% 60% at 75% 75%, rgba(99,102,241,0.14) 0%, transparent 65%), #111318',
        }}
      />

      {/* Vorne rechts (z-30, scale 0.68): Apple Notizen – kommt von Vollbild & rutscht nach rechts weg */}
      <motion.button
        type="button"
        onClick={onPrev}
        initial={
          initialStage === 'intro'
            ? { x: '0%', scale: 1, opacity: 1 }
            : { x: '115%', scale: 0.68, opacity: 0 }
        }
        animate={
          isSwitcher
            ? { x: '56%', scale: 0.68, opacity: 0.96 }
            : { x: '115%', scale: 0.68, opacity: 0 }
        }
        transition={{ type: 'spring', stiffness: 165, damping: 25, mass: 0.95 }}
        aria-label="Zurück zu Apple Notizen"
        style={{ pointerEvents: isSwitcher ? 'auto' : 'none' }}
        className="absolute inset-0 z-30 flex h-full w-full cursor-pointer flex-col text-left focus:outline-none"
      >
        <motion.div
          animate={{ opacity: isSwitcher ? 1 : 0, y: isSwitcher ? 0 : -8 }}
          transition={{ duration: 0.22 }}
          className="absolute -top-11 left-3 flex items-center gap-2.5"
        >
          <AppleNotesAppIcon />
          <span className="text-[17px] font-semibold text-white/95">Notizen</span>
        </motion.div>
        <AppleNotesPreviewCard />
      </motion.button>

      {/* Ganz links dahinter (z-10, scale 0.56): DB Navigator im authentischen iOS-3er-Deck */}
      <motion.div
        initial={{ x: '-85%', scale: 0.54, opacity: 0 }}
        animate={
          isSwitcher
            ? { x: '-44%', scale: 0.56, opacity: 0.72 }
            : { x: '-95%', scale: 0.54, opacity: 0 }
        }
        transition={{ type: 'spring', stiffness: 165, damping: 25 }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 flex h-full w-full flex-col"
      >
        <motion.div
          animate={{ opacity: isSwitcher ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          className="absolute -top-11 left-3 flex items-center gap-2.5"
        >
          <DbNavigatorAppIcon />
          <span className="text-[18px] font-semibold text-white/80">
            DB Navigator
          </span>
        </motion.div>
        <DbNavigatorPreviewCard />
      </motion.div>

      {/* Mitte (z-20, scale 0.63 → 1.0): Apple Karten – zoomt nahtlos auf Vollbild auf */}
      <motion.div
        initial={
          initialStage === 'intro'
            ? { x: '-62%', scale: 0.6, borderRadius: 44 }
            : { x: '0%', scale: 1, borderRadius: 0 }
        }
        animate={
          isSwitcher
            ? { x: '-4%', scale: 0.63, borderRadius: 44 }
            : { x: '0%', scale: 1, borderRadius: 0 }
        }
        transition={{
          type: 'spring',
          stiffness: isSwitcher ? 165 : 190,
          damping: isSwitcher ? 24 : 26,
          mass: 0.95,
        }}
        onClick={isSwitcher ? () => setIsSwitcher(false) : undefined}
        className={`relative z-20 flex h-full w-full flex-col bg-[#0b1726] ${
          isSwitcher
            ? 'cursor-pointer shadow-[0_28px_75px_rgba(0,0,0,0.88)] ring-1 ring-white/20'
            : ''
        }`}
        style={{ overflow: isSwitcher ? 'visible' : 'hidden' }}
      >
        <motion.div
          animate={{ opacity: isSwitcher ? 1 : 0, y: isSwitcher ? 0 : -10 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute -top-11 left-3 z-30 flex items-center gap-2.5"
        >
          <AppleMapsAppIcon />
          <span className="text-[18px] font-semibold text-white">Karten</span>
        </motion.div>

        <motion.div
          animate={{ borderRadius: isSwitcher ? 44 : 0 }}
          transition={{ type: 'spring', stiffness: 190, damping: 26 }}
          className={`relative h-full w-full overflow-hidden bg-[#0b1726] ${
            isSwitcher ? 'pointer-events-none' : ''
          }`}
        >
          {/* Interaktive dunkle Apple-Maps-Europakarte im Vollbild */}
          <EuropeAppleMap
            home={home}
            stops={stops}
            activeStopId={activeStop?.id ?? null}
            unlockedIds={unlockedIds}
            isTraveling={isTraveling}
            isReturningHome={isReturningHome}
            sheetOpen={Boolean(sheetStop)}
            onSelectStop={handleSelectPin}
          />

          {/* Oberer schwebender Header (Titel + Zurück-Button, sauber unter der Progress-Bar) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-[#0b1726]/90 via-[#0b1726]/45 to-transparent px-4 pb-6"
            style={{
              paddingTop: 'calc(max(0.75rem, var(--safe-top)) + 20px)',
            }}
          >
            <button
              type="button"
              onClick={handleBackButton}
              aria-label="Zurück"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#1c1c1e]/85 text-white ring-1 ring-white/15 backdrop-blur-xl transition active:scale-90"
            >
              <ChevronLeft className="h-5 w-5 -translate-x-[1px]" />
            </button>

            <div className="rounded-full bg-[#1c1c1e]/80 px-4 py-1.5 ring-1 ring-white/12 backdrop-blur-xl">
              <span className="text-[13px] font-semibold tracking-tight text-white/95">
                {isReturningHome
                  ? 'Zurück nach Stuttgart…'
                  : isTraveling && activeStop
                    ? `Auf dem Weg nach ${activeStop.name}…`
                    : title}
              </span>
            </div>

            <div className="h-10 w-10" aria-hidden="true" />
          </div>

          {/* PHASE 1 (Intro): Großer Titel & Start-Button über der Karte */}
          <AnimatePresence>
            {stage === 'intro' && !isSwitcher && (
          <motion.div
            key="trips-intro"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.4, ease: EASE }}
            onClick={() => launchRouteTo(0)}
            className="absolute inset-x-0 bottom-0 z-20 cursor-pointer bg-gradient-to-t from-[#0b1726] via-[#0b1726]/90 to-transparent px-6 pb-safe pt-16"
          >
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-white/65">
              Straßburg, Hamburg & Rom
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                launchRouteTo(0);
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0a84ff] px-6 py-3 text-[15px] font-semibold text-white shadow-[0_10px_28px_rgba(10,132,255,0.4)] transition active:scale-95"
            >
              <span>Reise starten</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* APPLE-MAPS-BOTTOM-SHEET: Zieht sich halbhoch über die Karte mit Stadt-Infos & Foto-Leiste */}
      <AnimatePresence>
        {sheetStop && (
          <motion.div
            key={`sheet-${sheetStop.id}`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            className="absolute inset-x-0 bottom-0 z-30 flex max-h-[58dvh] flex-col rounded-t-[26px] bg-[#1c1c1e]/96 pb-safe shadow-[0_-18px_50px_rgba(0,0,0,0.75)] ring-1 ring-white/12 backdrop-blur-2xl"
          >
            {/* iOS Sheet Grabber */}
            <div className="flex justify-center pt-2.5 pb-1">
              <span
                aria-hidden="true"
                className="h-1 w-9 rounded-full bg-white/25"
              />
            </div>

            {/* Stadt-Header + Schließen */}
            <div className="flex items-start justify-between gap-3 px-5 pt-1">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[22px] leading-tight font-bold tracking-tight text-white">
                    {sheetStop.name}
                  </h2>
                  <TransportBadge transport={sheetStop.transport} />
                </div>
                <p className="mt-0.5 text-[13px] font-medium text-white/60">
                  {sheetStop.date} – {sheetStop.occasion}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (stage === 'route' && activeStopIdx === stops.length - 1) {
                    setStage('overview');
                  }
                  setSheetStopId(null);
                }}
                aria-label="Sheet schließen"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/75 transition active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Kurzer persönlicher Erinnerungssatz */}
            <p className="mt-2 px-5 text-[13.5px] leading-snug text-white/85">
              {sheetStop.note}
            </p>

            {/* Horizontal scrollbares Foto-Karussell (Antippen vergrößert im Vollbild) */}
            <div
              className="mt-3.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5 pb-1"
              style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}
            >
              {sheetStop.photos.map((photoSrc, idx) => (
                <button
                  key={photoSrc}
                  type="button"
                  onClick={() => setLightbox({ stop: sheetStop, index: idx })}
                  aria-label={`${sheetStop.name} Foto ${idx + 1} vergrößern`}
                  className="relative h-36 w-28 shrink-0 snap-start overflow-hidden rounded-2xl bg-zinc-900 ring-1 ring-white/10 transition active:scale-95 sm:h-40 sm:w-32"
                >
                  <img
                    src={`/assets/${photoSrc}`}
                    alt={`${sheetStop.name} ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>

            {/* Primärer Apple-Maps-Aktionsbutton unten im Sheet */}
            <div className="mt-3.5 flex items-center justify-between gap-3 px-5 pb-2">
              <span className="text-[12px] font-medium text-white/45">
                {sheetStop.photos.length} Fotos – zum Vergrößern tippen
              </span>

              <button
                type="button"
                onClick={handleNextFromSheet}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0a84ff] px-4 py-2 text-[13.5px] font-semibold text-white transition active:scale-95"
              >
                <span>
                  {stage === 'route'
                    ? activeStopIdx === 0
                      ? 'Nach Hamburg'
                      : activeStopIdx === 1
                        ? 'Nach Rom'
                        : 'Alle Reisen'
                    : 'Schließen'}
                </span>
                {stage === 'route' && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE 3 (Overview): Alle 3 Pins frei antippbar + sauberer „Weiter“-Button unten */}
      <AnimatePresence>
        {stage === 'overview' && !sheetStop && (
          <motion.div
            key="trips-overview-bar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0b1726] via-[#0b1726]/85 to-transparent px-5 pb-safe pt-10"
          >
            {/* Schnelle Stadt-Pills zum erneuten Öffnen */}
            <div className="mb-3.5 flex items-center justify-center gap-2">
              {stops.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setSheetStopId(stop.id)}
                  className="rounded-full bg-[#1c1c1e]/90 px-3.5 py-1.5 text-[12.5px] font-semibold text-white/90 ring-1 ring-white/15 backdrop-blur-xl transition active:scale-95"
                >
                  {stop.name}
                </button>
              ))}
            </div>

            <div className="flex justify-center pb-1">
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 rounded-full bg-[#0a84ff] px-7 py-2.5 text-[15px] font-semibold text-white shadow-[0_10px_28px_rgba(10,132,255,0.4)] transition active:scale-95"
              >
                <span>Weiter</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VOLLBILD-FOTO-LIGHTBOX (beim Tippen auf ein Foto im Apple-Maps-Sheet) */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            key="trip-photo-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex flex-col bg-black text-white"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pb-3 pt-safe">
              <div>
                <p className="text-[15px] font-semibold text-white">
                  {lightbox.stop.name}
                </p>
                <p className="tabular-nums text-[12px] text-white/55">
                  {lightbox.index + 1} / {lightbox.stop.photos.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Foto schließen"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition active:scale-90"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Foto-Fläche mit Links/Rechts-Navigation */}
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / (rect.width || 1);
                const total = lightbox.stop.photos.length;
                if (relX < 0.35) {
                  setLightbox({
                    stop: lightbox.stop,
                    index: (lightbox.index - 1 + total) % total,
                  });
                } else {
                  setLightbox({
                    stop: lightbox.stop,
                    index: (lightbox.index + 1) % total,
                  });
                }
              }}
              className="relative flex min-h-0 flex-1 cursor-pointer items-center justify-center px-3 pb-safe"
            >
              <motion.img
                key={lightbox.stop.photos[lightbox.index]}
                initial={{ opacity: 0.4, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, ease: EASE }}
                src={`/assets/${lightbox.stop.photos[lightbox.index]}`}
                alt={`${lightbox.stop.name} ${lightbox.index + 1}`}
                draggable={false}
                className="max-h-full max-w-full rounded-xl object-contain"
              />

              {/* Dezente Pfeile links/rechts */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/75"
              >
                <ChevronLeft className="h-4 w-4" />
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white/75"
              >
                <ChevronRight className="h-4 w-4" />
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
        </motion.div>
      </motion.div>
    </section>
  );
}
