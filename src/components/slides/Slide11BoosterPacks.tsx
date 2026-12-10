import { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'motion/react';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import {
  STORY_CONFIG,
  type BoosterCardConfig,
  type BoosterPackConfig,
} from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import { BoosterPackFoil } from '../ui/BoosterPackFoil';
import { AppleMapsPreviewCard } from '../ui/IosAppIcons';

export type BoosterStage = 'mapExit' | 'titleBeat' | 'select' | 'rip' | 'cards';

interface Slide11BoosterPacksProps {
  /** Beim Zurückkehren von Slide 12 direkt in der Übersicht mit allen 3 Packs offen starten */
  initialCompleted?: boolean;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/** Gedruckte, kartenmäßige Papier-/Kartonfarben pro Kategorie (statt dunklem Liquid Glass) */
const CARD_STOCK_PALETTES: Record<
  BoosterPackConfig['id'],
  { bg: string; border: string; ink: string; mutedInk: string; tagBg: string }
> = {
  dates: {
    bg: '#f7ede8',
    border: '#dfc4ba',
    ink: '#23181c',
    mutedInk: '#6f555d',
    tagBg: '#ecd9d1',
  },
  food: {
    bg: '#f7f1e3',
    border: '#dfd0b3',
    ink: '#241d15',
    mutedInk: '#72604a',
    tagBg: '#ece1ca',
  },
  watch: {
    bg: '#eceff7',
    border: '#cbd2e6',
    ink: '#171a29',
    mutedInk: '#565e7a',
    tagBg: '#dce2f2',
  },
};

interface StackedCardProps {
  card: BoosterCardConfig;
  pack: BoosterPackConfig;
  cardIndex: number;
  totalCards: number;
  depth: number;
  onAdvance: () => void;
}

/**
 * Einzelne Karte im sichtbaren Stapel:
 * - Karten 1–4: gedruckter, kartenmäßiger Karton-Look (kein dunkles Liquid Glass)
 * - Karte 5/5: echte Full-Art-Holo-Karte (Foto komplett vollflächig + Holo-Finish + ★ Favorit)
 */
function StackedCard({
  card,
  pack,
  cardIndex,
  totalCards,
  depth,
  onAdvance,
}: StackedCardProps) {
  const isTop = depth === 0;
  const isRare = Boolean(card.isRare);
  const stock = CARD_STOCK_PALETTES[pack.id];

  const x = useMotionValue(0);
  const dragRotate = useTransform(x, [-220, 220], [-13, 13]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!isTop) return;
    if (Math.abs(info.offset.x) > 68 || Math.abs(info.velocity.x) > 380) {
      onAdvance();
    }
  };

  const stackRotate = depth === 0 ? 0 : depth % 2 === 1 ? -2.2 : 2.2;
  const stackScale = 1 - depth * 0.045;
  const stackY = depth * 10;

  return (
    <motion.div
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? dragRotate : stackRotate,
        zIndex: totalCards - depth,
      }}
      initial={{ opacity: 0, scale: 0.9, y: 28 }}
      animate={{
        opacity: depth > 3 ? 0 : 1,
        scale: stackScale,
        y: stackY,
        rotate: stackRotate,
      }}
      exit={{
        x: -310,
        rotate: -16,
        opacity: 0,
        transition: { duration: 0.26, ease: 'easeIn' },
      }}
      transition={{
        type: 'spring',
        stiffness: isRare && isTop ? 190 : 250,
        damping: isRare && isTop ? 20 : 24,
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      onClick={isTop ? onAdvance : undefined}
      className={`absolute inset-0 select-none ${
        isTop
          ? 'gyro-tilt cursor-grab active:cursor-grabbing'
          : 'pointer-events-none'
      }`}
    >
      {/* Gold-prismatischer Glow hinter der aktiven Full-Art-Favorit-Karte */}
      {isRare && isTop && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0.85, 0.5, 0.85], scale: [1.07, 1.02, 1.07] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[30px] blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(250,204,21,0.48) 0%, rgba(236,72,153,0.3) 48%, rgba(56,189,248,0.24) 82%, transparent 100%)',
          }}
        />
      )}

      {isRare ? (
        /* KARTE 5/5: ECHTE FULL-ART-HOLO-KARTE */
        <div className="holo-card-border h-full w-full rounded-[14px] p-[3px] shadow-[0_28px_65px_rgba(0,0,0,0.75)]">
          <div className="relative h-full w-full overflow-hidden rounded-[11px] bg-zinc-950 text-left">
            {/* Vollflächiges Full-Art-Foto über die gesamte Karte */}
            <img
              src={`/assets/${card.image}`}
              alt={card.title}
              draggable={false}
              className="h-full w-full object-cover"
            />

            {/* Volles mehrfarbiges Gyroskop-Holo-Finish über die gesamte Full-Art-Karte */}
            <div className="holo-foil absolute inset-0 z-10 opacity-80" />
            <div className="holo-streak absolute inset-0 z-10 opacity-90" />
            <div className="holo-glare absolute inset-0 z-10 opacity-65" />

            {/* Oberer Verlauf + Kategorie & Nummer */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/65 via-black/25 to-transparent px-4 pb-6 pt-3.5">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-white/85 drop-shadow">
                {pack.shortTitle}
              </span>
              <span className="tabular-nums font-mono text-[10px] font-bold text-white/80 drop-shadow">
                #{String(cardIndex + 1).padStart(2, '0')} /{' '}
                {String(totalCards).padStart(2, '0')}
              </span>
            </div>

            {/* Unterer Verlauf direkt über dem Full-Art-Foto für Titel, Datum & Satz */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/92 via-black/62 to-transparent px-4 pb-4 pt-16">
              <h3 className="font-display text-[17px] leading-snug font-extrabold tracking-tight text-white drop-shadow">
                {card.title}
              </h3>
              {card.date && (
                <p className="mt-0.5 font-mono text-[10.5px] font-semibold text-[#fde047]/90">
                  {card.date}
                </p>
              )}
              <p className="mt-1.5 text-[12.5px] leading-snug font-normal text-white/92">
                {card.note}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* KARTEN 1–4: GEDRUCKTER, KARTENMÄSSIGER KARTON-LOOK (KEIN LIQUID GLASS) */
        <div
          className="flex h-full w-full flex-col overflow-hidden rounded-[14px] p-[6px] shadow-[0_20px_48px_rgba(0,0,0,0.58)]"
          style={{
            backgroundColor: stock.border,
          }}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden rounded-[10px] text-left"
            style={{
              backgroundColor: stock.bg,
              color: stock.ink,
            }}
          >
            {/* Karten-Header */}
            <div className="flex shrink-0 items-center justify-between px-3.5 pb-2 pt-3">
              <span
                className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.15em]"
                style={{ backgroundColor: stock.tagBg, color: stock.mutedInk }}
              >
                {pack.shortTitle}
              </span>
              <span
                className="tabular-nums font-mono text-[10px] font-bold"
                style={{ color: stock.mutedInk }}
              >
                #{String(cardIndex + 1).padStart(2, '0')} /{' '}
                {String(totalCards).padStart(2, '0')}
              </span>
            </div>

            {/* Foto-Fläche (min-h-0 garantiert, dass der Text unten nie abgeschnitten wird) */}
            <div className="mx-3 min-h-0 flex-1 overflow-hidden rounded-[7px] bg-zinc-200 ring-1 ring-black/10">
              <img
                src={`/assets/${card.image}`}
                alt={card.title}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Gedruckter Textbereich direkt auf der Karte */}
            <div className="shrink-0 px-3.5 pb-3.5 pt-3">
              <h3 className="font-display text-[16px] leading-snug font-extrabold tracking-tight">
                {card.title}
              </h3>
              {card.date && (
                <p
                  className="mt-0.5 font-mono text-[10.5px] font-semibold"
                  style={{ color: stock.mutedInk }}
                >
                  {card.date}
                </p>
              )}
              <p
                className="mt-1.5 text-[12px] leading-snug font-medium"
                style={{ color: stock.mutedInk }}
              >
                {card.note}
              </p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/**
 * Mini-Kartenstapel mit der Full-Art-Favorit-Karte obenauf:
 * Ersetzt ein geöffnetes Booster-Pack in der 3er-Auswahl!
 */
function OpenedPackCardStack({
  pack,
  onSelect,
}: {
  pack: BoosterPackConfig;
  onSelect: () => void;
}) {
  const rareCard =
    pack.cards.find((c) => c.isRare) ?? pack.cards[pack.cards.length - 1]!;
  const stock = CARD_STOCK_PALETTES[pack.id];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Geöffnetes Pack ${pack.shortTitle} nochmal ansehen`}
      className="gyro-tilt relative aspect-[424/740] w-full cursor-pointer select-none text-left transition-transform active:scale-95 focus:outline-none"
    >
      {/* 2 hintere Karten im Mini-Stapel */}
      <span
        aria-hidden="true"
        className="absolute inset-0 translate-y-[5px] -rotate-[5deg] rounded-[9px] opacity-85 shadow-md"
        style={{ backgroundColor: stock.border }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 translate-y-[2.5px] rotate-[4deg] rounded-[9px] opacity-90 shadow-md"
        style={{ backgroundColor: stock.bg }}
      />

      {/* Oberste Karte: die Full-Art-Favorit-Karte mit Holo-Rahmen */}
      <div className="holo-card-border relative h-full w-full rounded-[9px] p-[2px] shadow-[0_18px_36px_rgba(0,0,0,0.68)]">
        <div className="relative h-full w-full overflow-hidden rounded-[7px] bg-zinc-950">
          <img
            src={`/assets/${rareCard.image}`}
            alt={rareCard.title}
            draggable={false}
            className="h-full w-full object-cover"
          />
          <div className="holo-foil absolute inset-0 z-10 opacity-50" />
          <div className="holo-streak absolute inset-0 z-10 opacity-75" />

          {/* Kategorie-Label unten über dunklem Verlauf */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2 pb-2 pt-6">
            <p className="font-display truncate text-[10px] font-extrabold uppercase tracking-tight text-white">
              {pack.shortTitle}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}

/**
 * Slide 11: Karten-Sammelspiel – 3 fotorealistische Booster-Packs à 5 Erinnerungskarten.
 * - Übergang aus Slide 10: iOS Home-Swipe Zoom-Out von Apple Karten → Titel-Beat „Was uns verbindet“
 * - 3 Satin-Folien-Packs im Fächer; nach dem Öffnen wird das Pack durch den Kartenstapel mit der Favorit-Karte oben ersetzt
 * - Beim Öffnen sieht man direkt den physischen Kartenstapel (Karten 1–4 im gedruckten Karton-Look, Karte 5/5 als Full-Art-Holo)
 */
export function Slide11BoosterPacks({
  initialCompleted = false,
  onNext,
  onPrev,
}: Slide11BoosterPacksProps) {
  const { introTitle } = STORY_CONFIG.boosterPacks;
  const packs: readonly BoosterPackConfig[] = STORY_CONFIG.boosterPacks.packs;

  const [stage, setStage] = useState<BoosterStage>(() =>
    initialCompleted ? 'select' : 'mapExit'
  );
  const [selectedPackId, setSelectedPackId] = useState<
    BoosterPackConfig['id'] | null
  >(null);
  const [openedIds, setOpenedIds] = useState<BoosterPackConfig['id'][]>(() =>
    initialCompleted ? packs.map((p) => p.id) : []
  );
  const [isRipping, setIsRipping] = useState<boolean>(false);
  const [cardIdx, setCardIdx] = useState<number>(0);

  const selectedPack = selectedPackId
    ? packs.find((p) => p.id === selectedPackId) ?? null
    : null;

  // Alle 3 Pack-Folien + alle 15 kompakten Kartenbilder beim Mounten direkt vordekodieren (0 ms Pop-in!)
  useEffect(() => {
    const urls = [
      ...packs.map((p) => `/assets/${p.packImage}`),
      ...packs.flatMap((p) => p.cards.map((c) => `/assets/${c.image}`)),
    ];
    for (const url of urls) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      };
      img.src = url;
    }
  }, [packs]);

  // Übergang 1: Sanfter iOS Home-Swipe Zoom-Out aus Apple Karten (~620 ms) → Titel-Beat
  useEffect(() => {
    if (stage !== 'mapExit') return;
    const t = window.setTimeout(() => {
      setStage('titleBeat');
    }, 620);
    return () => window.clearTimeout(t);
  }, [stage]);

  // Übergang 2: Kurzer Titel-Beat „Was uns verbindet“ (~1,15 s) → 3 Booster-Packs fächern auf
  useEffect(() => {
    if (stage !== 'titleBeat') return;
    const t = window.setTimeout(() => {
      setStage('select');
    }, 1150);
    return () => window.clearTimeout(t);
  }, [stage]);

  const handleSelectPack = (pack: BoosterPackConfig) => {
    setSelectedPackId(pack.id);
    setCardIdx(0);
    setIsRipping(false);
    if (openedIds.includes(pack.id)) {
      setStage('cards');
    } else {
      setStage('rip');
    }
  };

  const handleRipComplete = () => {
    if (!selectedPack) return;
    setIsRipping(true);
    audioManager.playSfx('packRip', 0.72);

    window.setTimeout(() => {
      setOpenedIds((prev) =>
        prev.includes(selectedPack.id) ? prev : [...prev, selectedPack.id]
      );
      setIsRipping(false);
      setCardIdx(0);
      setStage('cards');
    }, 520);
  };

  const handleAdvanceCard = () => {
    if (!selectedPack) return;
    if (cardIdx < selectedPack.cards.length - 1) {
      setCardIdx((prev) => prev + 1);
    } else {
      setSelectedPackId(null);
      setStage('select');
    }
  };

  const handleBack = () => {
    if (stage === 'rip' || stage === 'cards') {
      setSelectedPackId(null);
      setIsRipping(false);
      setStage('select');
      return;
    }
    onPrev();
  };

  const allOpened = openedIds.length === packs.length;

  return (
    <section className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden px-5 pb-safe pt-2 text-left text-white">
      <AnimatePresence mode="wait">
        {/* PHASE 0: Sanfter iOS Home-Swipe Zoom-Out aus Apple Karten */}
        {stage === 'mapExit' && (
          <motion.div
            key="map-home-exit"
            initial={{ scale: 1, y: 0, opacity: 1, borderRadius: 0 }}
            animate={{ scale: 0.82, y: -36, opacity: 0, borderRadius: 42 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
          >
            <AppleMapsPreviewCard />
          </motion.div>
        )}

        {/* PHASE 1: Kurzer minimalistischer Titel-Beat „Was uns verbindet“ */}
        {stage === 'titleBeat' && (
          <motion.div
            key="title-beat"
            onClick={() => setStage('select')}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center text-center"
          >
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {introTitle}
            </h1>
          </motion.div>
        )}

        {/* PHASE 2: 3er-Auswahl (geschlossene Folien-Packs werden nach dem Öffnen zu Mini-Kartenstapeln mit Favorit oben) */}
        {stage === 'select' && (
          <motion.div
            key="pack-select"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="flex min-h-0 flex-1 flex-col justify-between"
          >
            {/* Header */}
            <header className="flex items-start justify-between gap-3 pt-2">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {introTitle}
                </h1>
                <p className="mt-1 text-xs font-medium text-white/60">
                  {allOpened
                    ? 'Alle 3 Packs geöffnet – jederzeit erneut ansehbar'
                    : `${openedIds.length} von ${packs.length} Packs geöffnet`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleBack}
                aria-label="Zurück zu Unsere Reisen"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition active:scale-90"
              >
                <ChevronLeft className="h-5 w-5 -translate-x-[1px]" />
              </button>
            </header>

            {/* 3er-Fächer: Geschlossenes Foil-Pack ODER geöffneter Kartenstapel mit Full-Art-Favorit */}
            <div className="my-auto flex items-center justify-center py-4">
              <div className="grid w-full max-w-[360px] grid-cols-3 items-center gap-2.5">
                {packs.map((pack, idx) => {
                  const rot = idx === 0 ? -6 : idx === 2 ? 6 : 0;
                  const yShift = idx === 1 ? -10 : 6;
                  const isOpened = openedIds.includes(pack.id);
                  return (
                    <motion.div
                      key={pack.id}
                      initial={{ opacity: 0, y: 36, rotate: rot * 1.5 }}
                      animate={{ opacity: 1, y: yShift, rotate: rot }}
                      transition={{
                        type: 'spring',
                        stiffness: 190,
                        damping: 22,
                        delay: idx * 0.08,
                      }}
                      className={idx === 1 ? 'z-20' : 'z-10'}
                    >
                      {isOpened ? (
                        <OpenedPackCardStack
                          pack={pack}
                          onSelect={() => handleSelectPack(pack)}
                        />
                      ) : (
                        <BoosterPackFoil
                          pack={pack}
                          mode="fan"
                          opened={false}
                          onSelect={() => handleSelectPack(pack)}
                        />
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Footer: „Weiter“-Button erscheint, sobald alle 3 Packs geöffnet wurden */}
            <div className="flex min-h-[56px] items-center justify-center pb-1">
              {allOpened ? (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  onClick={onNext}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-2.5 text-[15px] font-bold text-zinc-950 shadow-[0_12px_32px_rgba(255,255,255,0.2)] transition active:scale-95"
                >
                  <span>Weiter</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              ) : (
                <p className="text-xs font-medium text-white/50">
                  Wähle ein Booster-Pack zum Aufreißen
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* PHASE 3: Gewähltes Booster-Pack groß in der Mitte zum Aufreißen */}
        {stage === 'rip' && selectedPack && (
          <motion.div
            key={`rip-${selectedPack.id}`}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ type: 'spring', stiffness: 200, damping: 24 }}
            className="flex min-h-0 flex-1 flex-col justify-between"
          >
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Zurück zur Pack-Auswahl"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85 transition active:scale-90"
              >
                <ChevronLeft className="h-5 w-5 -translate-x-[1px]" />
              </button>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
                {selectedPack.shortTitle}
              </span>
              <div className="h-9 w-9" aria-hidden="true" />
            </div>

            <div className="flex flex-1 items-center justify-center">
              <BoosterPackFoil
                pack={selectedPack}
                mode="rip"
                isRipping={isRipping}
                onRipComplete={handleRipComplete}
              />
            </div>

            <div className="h-8 shrink-0" aria-hidden="true" />
          </motion.div>
        )}

        {/* PHASE 4: Sichtbarer Kartenstapel (ohne Zurück-Button – einmal geöffnet geht man alle 5 Karten durch) */}
        {stage === 'cards' && selectedPack && (
          <motion.div
            key={`cards-${selectedPack.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex min-h-0 flex-1 flex-col items-center justify-center"
          >
            {/* Sichtbarer physischer Kartenstapel der übrigen Karten */}
            <div className="relative aspect-[3/4.35] w-[min(82vw,316px)]">
                <AnimatePresence initial={false}>
                  {selectedPack.cards
                    .slice(cardIdx, cardIdx + 4)
                    .map((card, offset) => ({
                      card,
                      realIndex: cardIdx + offset,
                      depth: offset,
                    }))
                    .reverse()
                    .map(({ card, realIndex, depth }) => (
                      <StackedCard
                        key={card.id}
                        card={card}
                        pack={selectedPack}
                        cardIndex={realIndex}
                        totalCards={selectedPack.cards.length}
                        depth={depth}
                        onAdvance={handleAdvanceCard}
                      />
                    ))}
                </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
