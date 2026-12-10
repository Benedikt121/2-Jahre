import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Ban, Heart } from 'lucide-react';
import {
  DEFAULT_EMPTY_ROOM_STATE,
  STORY_CONFIG,
  type RoomBasePreset,
  type RoomCategoryId,
  type RoomCutoutCategoryId,
  type RoomCutoutItem,
  type RoomLightingMood,
  type RoomState,
} from '../../config/storyConfig';
import {
  countPlacedItems,
  getBasePreset,
  getLightingMood,
  getPlacedCutouts,
  getSofaSide,
  loadSavedRoomState,
  resolveItemPlacement,
  resolveOurPhotoPlacement,
  saveRoomState,
} from '../../utils/roomCanvasExport';

interface Slide13ApartmentProps {
  initialSkipIntro?: boolean;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const STICK_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 26,
  mass: 0.75,
} as const;

function getParallaxDepth(zIndex: number): { x: number; y: number } {
  if (zIndex <= 18) return { x: -3, y: 2.5 };
  if (zIndex <= 35) return { x: -6, y: 4.5 };
  return { x: -9.5, y: 6.5 };
}

/** Eck-Perspektive Zine-Basis-Raum (SVG 1000×1250) inkl. Klick-Hotspots */
function RoomCornerSvg({
  base,
  interactive,
  onSelectCategory,
}: {
  base: RoomBasePreset;
  interactive: boolean;
  onSelectCategory: (cat: RoomCategoryId) => void;
}) {
  return (
    <svg
      viewBox="0 0 1000 1250"
      preserveAspectRatio="none"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cornerSeamShade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1e150d" stopOpacity="0" />
          <stop offset="50%" stopColor="#1e150d" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#1e150d" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="floorDepth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={base.floorDark} />
          <stop offset="100%" stopColor={base.floorLight} />
        </linearGradient>
        <linearGradient id="floorCornerAO" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b120a" stopOpacity="0.18" />
          <stop offset="35%" stopColor="#1b120a" stopOpacity="0" />
        </linearGradient>
        <clipPath id="floorClip">
          <polygon points="0,912.5 480,725 1000,912.5 1000,1250 0,1250" />
        </clipPath>
      </defs>

      {/* Linke Wand */}
      <polygon
        points="0,0 480,75 480,725 0,912.5"
        fill={base.wallLeft}
        className={interactive ? 'cursor-pointer' : undefined}
        onClick={interactive ? () => onSelectCategory('window') : undefined}
      />

      {/* Rechte Wand */}
      <polygon
        points="480,75 1000,0 1000,912.5 480,725"
        fill={base.wallRight}
        className={interactive ? 'cursor-pointer' : undefined}
        onClick={interactive ? () => onSelectCategory('wall') : undefined}
      />

      {/* Decke */}
      <polygon
        points="0,0 1000,0 480,75"
        fill={base.ceiling}
        className={interactive ? 'cursor-pointer' : undefined}
        onClick={interactive ? () => onSelectCategory('lamp') : undefined}
      />

      {/* Dezenter Altbau-Stuck */}
      {base.hasStucco && (
        <g
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.52"
          strokeWidth="3.5"
          className="pointer-events-none"
        >
          <polygon points="48,145 436,195 436,645 48,795" />
          <polygon points="524,195 952,145 952,795 524,645" />
        </g>
      )}

      {/* Eck-Schatten & Deckenkante */}
      <rect
        x="435"
        y="75"
        width="90"
        height="650"
        fill="url(#cornerSeamShade)"
        className="pointer-events-none"
      />
      <polyline
        points="0,0 480,75 1000,0"
        fill="none"
        stroke="#2b1f14"
        strokeOpacity="0.1"
        strokeWidth="2.5"
        className="pointer-events-none"
      />
      <line
        x1="480"
        y1="75"
        x2="480"
        y2="725"
        stroke="#2b1f14"
        strokeOpacity="0.16"
        strokeWidth="2"
        className="pointer-events-none"
      />

      {/* Perspektivischer Parkettboden */}
      <g
        clipPath="url(#floorClip)"
        className={interactive ? 'cursor-pointer' : undefined}
        onClick={interactive ? () => onSelectCategory('rug') : undefined}
      >
        <rect x="0" y="725" width="1000" height="525" fill="url(#floorDepth)" />
        <g stroke={base.floorLine} strokeOpacity="0.38" strokeWidth="2">
          {Array.from({ length: 19 }).map((_, idx) => {
            const bx = -380 + idx * 100;
            return (
              <line key={`v-${idx}`} x1="480" y1="695" x2={bx} y2="1280" />
            );
          })}
          {[0.08, 0.17, 0.28, 0.4, 0.54, 0.7, 0.88].map((t, idx) => {
            const y = 725 + t * 525;
            return <line key={`h-${idx}`} x1="0" y1={y} x2="1000" y2={y} />;
          })}
        </g>
        <rect
          x="0"
          y="725"
          width="1000"
          height="240"
          fill="url(#floorCornerAO)"
          className="pointer-events-none"
        />
      </g>

      {/* Fußleisten */}
      <polyline
        points="0,912.5 480,725 1000,912.5"
        fill="none"
        stroke={base.baseboard}
        strokeWidth="15"
        strokeLinejoin="miter"
        className="pointer-events-none"
      />
      <polyline
        points="0,905 480,717.5 1000,905"
        fill="none"
        stroke="#2b1f14"
        strokeOpacity="0.12"
        strokeWidth="2"
        className="pointer-events-none"
      />
    </svg>
  );
}

/** Dynamische Lichtstimmung gekoppelt ans gewählte Fenster */
function WindowLightingOverlay({
  mood,
  lampPlacement,
}: {
  mood: RoomLightingMood | null;
  lampPlacement: { cx: number; cy: number } | null;
}) {
  if (!mood) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[55] overflow-hidden">
      {mood === 'golden-hour' && (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,198,92,0.28) 0%, rgba(255,158,64,0.12) 45%, rgba(255,112,48,0.03) 100%)',
              mixBlendMode: 'soft-light',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'repeating-linear-gradient(122deg, rgba(255,222,145,0.16) 0%, rgba(255,222,145,0.16) 9%, transparent 9%, transparent 21%)',
              maskImage:
                'radial-gradient(ellipse at 35% 35%, black 10%, transparent 78%)',
              WebkitMaskImage:
                'radial-gradient(ellipse at 35% 35%, black 10%, transparent 78%)',
            }}
          />
        </>
      )}

      {mood === 'blue-hour' && (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,30,68,0.26) 0%, rgba(24,32,64,0.22) 60%, rgba(16,18,38,0.28) 100%)',
            }}
          />
          {lampPlacement && (
            <div
              className="absolute inset-0 transition-all duration-500"
              style={{
                background: `radial-gradient(circle at ${lampPlacement.cx}% ${lampPlacement.cy}%, rgba(255, 200, 120, 0.36) 0%, rgba(255, 160, 110, 0.14) 24%, transparent 52%)`,
                mixBlendMode: 'screen',
              }}
            />
          )}
        </>
      )}

      {mood === 'garden' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 24% 34%, rgba(220,252,196,0.22) 0%, rgba(187,247,208,0.06) 45%, transparent 75%)',
            mixBlendMode: 'soft-light',
          }}
        />
      )}

      {mood === 'sea' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 30% 30%, rgba(186,230,253,0.24) 0%, rgba(224,242,254,0.08) 48%, transparent 78%)',
            mixBlendMode: 'soft-light',
          }}
        />
      )}

      {mood === 'stained-glass' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 36% 52%, rgba(244,114,182,0.22) 0%, transparent 28%), radial-gradient(circle at 55% 66%, rgba(251,191,36,0.20) 0%, transparent 26%), radial-gradient(circle at 66% 48%, rgba(56,189,248,0.19) 0%, transparent 26%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
    </div>
  );
}

/**
 * Slide 13: Zine-/Zeitschrift-Cutout-Wohnzimmer-Konfigurator in Eck-Perspektive.
 * - Übergangsslide („Was hoffentlich bald kommt“ → „Unsere erste eigene Wohnung“) wartet auf Tap
 * - 38 echte Original-Pixel-Cutouts aus den Pinterest-Fotos + gerahmtes gemeinsames Foto
 * - Minimalistische Steuerung im Stil der übrigen Slides (Showcase mit Links/Rechts-Tap-Zonen)
 */
export function Slide13Apartment({
  initialSkipIntro = false,
  onNext,
  onPrev,
}: Slide13ApartmentProps) {
  const cfg = STORY_CONFIG.apartment;

  const [roomState, setRoomState] = useState<RoomState>(() => {
    return loadSavedRoomState() ?? DEFAULT_EMPTY_ROOM_STATE;
  });

  const [showIntro, setShowIntro] = useState<boolean>(() => !initialSkipIntro);
  const [activeCategory, setActiveCategory] = useState<RoomCategoryId>('sofa');
  const [isShowcase, setIsShowcase] = useState<boolean>(false);

  // Zustand persistent für Slide 14 speichern
  useEffect(() => {
    saveRoomState(roomState);
  }, [roomState]);

  const basePreset = useMemo(
    () => getBasePreset(roomState.baseId),
    [roomState.baseId]
  );

  const sofaSide = useMemo(
    () => getSofaSide(roomState.sofaId),
    [roomState.sofaId]
  );

  const placedCutouts = useMemo(
    () => getPlacedCutouts(roomState),
    [roomState]
  );

  const placedCount = useMemo(() => countPlacedItems(roomState), [roomState]);

  const lightingMood = useMemo(
    () => getLightingMood(roomState.windowId),
    [roomState.windowId]
  );

  const activeLampPlacement = useMemo(() => {
    if (!roomState.lampId) return null;
    const lamp = cfg.items.find((i) => i.id === roomState.lampId);
    if (!lamp) return null;
    const p = resolveItemPlacement(lamp, sofaSide);
    return { cx: p.cx, cy: p.cy };
  }, [cfg.items, roomState.lampId, sofaSide]);

  const ourPhotoPlacement = useMemo(
    () => resolveOurPhotoPlacement(roomState),
    [roomState]
  );

  const itemsForActiveCategory = useMemo(() => {
    if (activeCategory === 'base') return [];
    return cfg.items.filter((item) => item.category === activeCategory);
  }, [cfg.items, activeCategory]);

  const getSelectedIdForCategory = (cat: RoomCategoryId): string | null => {
    switch (cat) {
      case 'base':
        return roomState.baseId;
      case 'window':
        return roomState.windowId;
      case 'rug':
        return roomState.rugId;
      case 'sofa':
        return roomState.sofaId;
      case 'table':
        return roomState.tableId;
      case 'lamp':
        return roomState.lampId;
      case 'wall':
        return roomState.wallId;
      case 'extra':
        return roomState.extraId;
    }
  };

  const selectCutout = (cat: RoomCutoutCategoryId, id: string | null) => {
    setRoomState((prev) => {
      switch (cat) {
        case 'window':
          return { ...prev, windowId: id };
        case 'rug':
          return { ...prev, rugId: id };
        case 'sofa':
          return { ...prev, sofaId: id };
        case 'table':
          return { ...prev, tableId: id };
        case 'lamp':
          return { ...prev, lampId: id };
        case 'wall':
          return { ...prev, wallId: id };
        case 'extra':
          return { ...prev, extraId: id };
      }
    });
  };

  const isCategoryFilled = (cat: RoomCategoryId): boolean => {
    if (cat === 'base') return roomState.baseId !== DEFAULT_EMPTY_ROOM_STATE.baseId;
    if (cat === 'wall') return Boolean(roomState.wallId) || roomState.showOurPhoto;
    return Boolean(getSelectedIdForCategory(cat));
  };

  // PHASE 1: Übergangsslide (wartet auf Tippen)
  if (showIntro) {
    return (
      <section className="relative z-10 flex h-full w-full flex-col items-center justify-center overflow-hidden px-7 pb-safe text-center text-white">
        {/* Unsichtbare Story-Tap-Zonen: Links = zurück, Rechts/Mitte = zum Raum */}
        <button
          type="button"
          aria-label="Zurück zum Plattenspieler"
          onClick={onPrev}
          className="absolute inset-y-0 left-0 z-20 w-[30%] cursor-pointer bg-transparent focus:outline-none"
        />
        <button
          type="button"
          aria-label="Wohnzimmer einrichten"
          onClick={() => setShowIntro(false)}
          className="absolute inset-y-0 right-0 z-20 w-[70%] cursor-pointer bg-transparent focus:outline-none"
        />

        <div className="pointer-events-none relative z-10 flex max-w-[320px] flex-col items-center gap-4">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="text-base font-medium tracking-tight text-white/75"
          >
            {cfg.introLine1}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.6, ease: EASE }}
            className="font-display text-[2rem] leading-[1.08] font-extrabold tracking-tight text-white sm:text-[2.25rem]"
          >
            {cfg.introLine2}
          </motion.h1>
        </div>
      </section>
    );
  }

  const handleReturnToIntro = () => {
    saveRoomState(roomState);
    setShowIntro(true);
  };

  const handleEditorBackgroundTap = (e: React.MouseEvent<HTMLElement>) => {
    if (isShowcase) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.35) {
      handleReturnToIntro();
    }
  };

  return (
    <section
      onClick={handleEditorBackgroundTap}
      className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden px-5 pb-safe pt-2 text-white"
    >
      {/* SHOWCASE TAP-ZONEN: Linke Seite = zurück zum Bearbeiten, Rechte Seite = Weiter zu Slide 14 */}
      {isShowcase && (
        <>
          <button
            type="button"
            aria-label="Zurück zum Bearbeiten"
            onClick={() => setIsShowcase(false)}
            className="absolute inset-y-0 left-0 z-40 w-[38%] cursor-pointer bg-transparent focus:outline-none"
          />
          <button
            type="button"
            aria-label="Weiter zum Finale"
            onClick={onNext}
            className="absolute inset-y-0 right-0 z-40 w-[62%] cursor-pointer bg-transparent focus:outline-none"
          />
        </>
      )}

      {/* HEADER (minimalistisch, konsistent mit Slide 12 – links auf Titel/Rand tippen = zurück zum Intro) */}
      <header className="flex shrink-0 items-center justify-between gap-3 pt-1 pb-2">
        <h1
          onClick={
            !isShowcase
              ? (e) => {
                  e.stopPropagation();
                  handleReturnToIntro();
                }
              : undefined
          }
          className={`min-w-0 font-display leading-tight font-extrabold tracking-tight text-white ${
            isShowcase
              ? 'w-full text-center text-[1.1rem] sm:text-xl'
              : 'cursor-pointer text-[1.05rem] sm:text-xl'
          }`}
        >
          {isShowcase ? cfg.showcaseTitle : cfg.headerTitle}
        </h1>

        {!isShowcase && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              saveRoomState(roomState);
              setIsShowcase(true);
            }}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition active:scale-95 ${
              placedCount >= 3
                ? 'bg-white text-zinc-950 shadow-md'
                : 'bg-white/15 text-white/90'
            }`}
          >
            <span>Fertig</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </header>

      {/* MITTE: ECK-PERSPEKTIVE ZINE-RAUM (strikt 4:5) */}
      <div className="flex min-h-0 flex-1 items-center justify-center py-1">
        <motion.div
          layout
          onClick={(e) => e.stopPropagation()}
          transition={{ duration: 0.4, ease: EASE }}
          className="relative aspect-[4/5] max-h-full max-w-[min(100%,440px)] overflow-hidden rounded-[20px] bg-[#f4efe6] p-[5px] shadow-[0_18px_50px_rgba(0,0,0,0.58)] ring-1 ring-white/25"
          style={{
            height: 'min(100%, calc((100vw - 2.5rem) * 1.25))',
            width: 'auto',
          }}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[15px]">
            <RoomCornerSvg
              base={basePreset}
              interactive={!isShowcase}
              onSelectCategory={(cat) => setActiveCategory(cat)}
            />

            {/* Dezente Papierkorn-Textur */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[52] opacity-[0.07] mix-blend-multiply"
              style={{
                backgroundImage:
                  'radial-gradient(#3b2a1c 0.75px, transparent 0.75px)',
                backgroundSize: '8px 8px',
              }}
            />

            {/* Platzierte Original-Pixel-Cutouts mit Gyroskop-Parallax & Feder-Aufkleben */}
            <AnimatePresence>
              {placedCutouts.map((item: RoomCutoutItem) => {
                const p = resolveItemPlacement(item, sofaSide);
                const depth = getParallaxDepth(p.zIndex);
                const isWallArt = item.category === 'wall';

                return (
                  <div
                    key={item.id}
                    onClick={
                      !isShowcase
                        ? (e) => {
                            e.stopPropagation();
                            setActiveCategory(item.category);
                          }
                        : undefined
                    }
                    className={`absolute transition-[left,top,width] duration-300 ease-out ${
                      !isShowcase ? 'cursor-pointer' : ''
                    }`}
                    style={{
                      left: `${p.cx}%`,
                      top: `${p.cy}%`,
                      width: `${p.width}%`,
                      zIndex: p.zIndex,
                      transform: `translate3d(calc(-50% + var(--ry) * ${depth.x}px), calc(-50% + var(--rx) * ${depth.y}px), 0) rotate(${p.rotation}deg)`,
                      willChange: 'transform',
                    }}
                  >
                    <motion.div
                      initial={{ opacity: 0, scale: 1.09 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={STICK_SPRING}
                      className="relative w-full"
                    >
                      {isWallArt && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1.5 left-1/2 z-10 h-2.5 w-10 -translate-x-1/2 -rotate-2 rounded-[1px] bg-amber-200/75 shadow-xs backdrop-blur-[1px]"
                        />
                      )}
                      <img
                        src={`/assets/${item.file}`}
                        alt={item.label}
                        draggable={false}
                        className="block h-auto w-full select-none drop-shadow-[0_6px_12px_rgba(24,16,10,0.34)]"
                      />
                    </motion.div>
                  </div>
                );
              })}
            </AnimatePresence>

            {/* Persönliches Easter Egg: Gerahmtes gemeinsames Foto mit Washi-Tape */}
            <AnimatePresence>
              {roomState.showOurPhoto && (
                <div
                  key="our-photo-polaroid"
                  onClick={
                    !isShowcase
                      ? (e) => {
                          e.stopPropagation();
                          setActiveCategory('wall');
                        }
                      : undefined
                  }
                  className={`absolute transition-[left,top,width] duration-300 ease-out ${
                    !isShowcase ? 'cursor-pointer' : ''
                  }`}
                  style={{
                    left: `${ourPhotoPlacement.cx}%`,
                    top: `${ourPhotoPlacement.cy}%`,
                    width: `${ourPhotoPlacement.width}%`,
                    zIndex: ourPhotoPlacement.zIndex,
                    transform: `translate3d(calc(-50% + var(--ry) * -3px), calc(-50% + var(--rx) * 2.5px), 0) rotate(${ourPhotoPlacement.rotation}deg)`,
                    willChange: 'transform',
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 1.12 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.88 }}
                    transition={STICK_SPRING}
                    className="relative w-full"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 left-1/2 z-10 h-2.5 w-8 -translate-x-1/2 rotate-2 rounded-[1px] bg-rose-300/80 shadow-xs"
                    />
                    <div className="rounded-[3px] bg-[#faf6f0] p-[6%] pb-[16%] shadow-[0_6px_14px_rgba(24,16,10,0.35)]">
                      <div className="aspect-square w-full overflow-hidden rounded-[1px] bg-zinc-200">
                        <img
                          src={`/assets/${cfg.ourPhoto}`}
                          alt={cfg.ourPhotoLabel}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Gekoppelte Fenster-Lichtstimmung */}
            <WindowLightingOverlay
              mood={lightingMood}
              lampPlacement={activeLampPlacement}
            />
          </div>
        </motion.div>
      </div>

      {/* UNTEN: ZINE-PICKER-SCHUBLADE (im Showcase komplett ausgeblendet) */}
      <AnimatePresence>
        {!isShowcase && (
          <motion.div
            key="picker-drawer"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="-mx-5 shrink-0 pt-2"
          >
            {/* Zeile 1: Kategorie-Tabs */}
            <div
              className="flex gap-1.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {cfg.categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                const filled = isCategoryFilled(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition active:scale-95 ${
                      isActive
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'bg-white/10 text-white/75'
                    }`}
                  >
                    <span>{cat.label}</span>
                    {filled && (
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isActive ? 'bg-amber-600' : 'bg-amber-300'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Zeile 2: Ausgeschnittene Thumbnails (py-1.5 damit ring-2 oben/unten nie abgeschnitten wird) */}
            <div
              className="flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {activeCategory === 'base' ? (
                cfg.basePresets.map((preset) => {
                  const isSelected = roomState.baseId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setRoomState((prev) => ({ ...prev, baseId: preset.id }))
                      }
                      className={`flex w-[76px] shrink-0 snap-start flex-col items-center rounded-xl p-1.5 transition active:scale-95 ${
                        isSelected
                          ? 'bg-white/20 ring-2 ring-white'
                          : 'bg-white/8 ring-1 ring-white/10'
                      }`}
                    >
                      <div className="relative h-12 w-full overflow-hidden rounded-lg border border-black/15">
                        <div
                          className="absolute inset-x-0 top-0 h-2.5"
                          style={{ backgroundColor: preset.ceiling }}
                        />
                        <div
                          className="absolute bottom-3.5 left-0 top-2.5 w-1/2"
                          style={{ backgroundColor: preset.wallLeft }}
                        />
                        <div
                          className="absolute bottom-3.5 right-0 top-2.5 w-1/2"
                          style={{ backgroundColor: preset.wallRight }}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-3.5"
                          style={{ backgroundColor: preset.floorLight }}
                        />
                      </div>
                      <span className="mt-1 w-full truncate text-center text-[10px] font-medium text-white/85">
                        {preset.label}
                      </span>
                    </button>
                  );
                })
              ) : (
                <>
                  {/* „Ohne“-Karte */}
                  <button
                    type="button"
                    onClick={() => selectCutout(activeCategory, null)}
                    className={`flex w-[66px] shrink-0 snap-start flex-col items-center justify-between rounded-xl p-1.5 transition active:scale-95 ${
                      getSelectedIdForCategory(activeCategory) === null
                        ? 'bg-white/20 ring-2 ring-white'
                        : 'bg-white/8 ring-1 ring-white/10'
                    }`}
                  >
                    <div className="flex h-12 w-full items-center justify-center rounded-lg bg-black/25 text-white/55">
                      <Ban className="h-4.5 w-4.5" />
                    </div>
                    <span className="mt-1 w-full truncate text-center text-[10px] font-medium text-white/80">
                      Ohne
                    </span>
                  </button>

                  {/* Spezial-Karte in Wände: Unser Foto (unabhängiger Washi-Polaroid-Toggle) */}
                  {activeCategory === 'wall' && (
                    <button
                      type="button"
                      onClick={() =>
                        setRoomState((prev) => ({
                          ...prev,
                          showOurPhoto: !prev.showOurPhoto,
                        }))
                      }
                      className={`relative flex w-[76px] shrink-0 snap-start flex-col items-center rounded-xl p-1.5 transition active:scale-95 ${
                        roomState.showOurPhoto
                          ? 'bg-rose-400/25 ring-2 ring-rose-300'
                          : 'bg-white/8 ring-1 ring-white/10'
                      }`}
                    >
                      <div className="relative flex h-12 w-full items-center justify-center rounded-lg bg-black/25 p-1">
                        <div className="h-10 w-8.5 rounded-[2px] bg-[#faf6f0] p-[2px] pb-[5px] shadow">
                          <img
                            src={`/assets/${cfg.ourPhoto}`}
                            alt={cfg.ourPhotoLabel}
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white shadow">
                          <Heart className="h-2.5 w-2.5 fill-current" />
                        </span>
                      </div>
                      <span className="mt-1 w-full truncate text-center text-[10px] font-semibold text-rose-100">
                        {cfg.ourPhotoLabel}
                      </span>
                    </button>
                  )}

                  {/* Cutout-Thumbnails */}
                  {itemsForActiveCategory.map((item) => {
                    const isSelected =
                      getSelectedIdForCategory(activeCategory) === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          selectCutout(
                            activeCategory,
                            isSelected ? null : item.id
                          )
                        }
                        className={`flex w-[76px] shrink-0 snap-start flex-col items-center rounded-xl p-1.5 transition active:scale-95 ${
                          isSelected
                            ? 'bg-white/20 ring-2 ring-white'
                            : 'bg-white/8 ring-1 ring-white/10'
                        }`}
                      >
                        <div className="flex h-12 w-full items-center justify-center overflow-hidden rounded-lg bg-black/25 p-1">
                          <img
                            src={`/assets/${item.file}`}
                            alt={item.label}
                            loading="eager"
                            draggable={false}
                            className="max-h-full max-w-full object-contain drop-shadow"
                          />
                        </div>
                        <span className="mt-1 w-full truncate text-center text-[10px] font-medium text-white/85">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
