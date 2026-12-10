import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import type { BoosterPackConfig } from '../../config/storyConfig';

interface BoosterPackFoilProps {
  pack: BoosterPackConfig;
  opened?: boolean;
  /** 'fan' = Auswahl-Fächer, 'rip' = groß in der Mitte zum Aufreißen */
  mode: 'fan' | 'rip';
  isRipping?: boolean;
  onSelect?: () => void;
  onRipComplete?: () => void;
}

/**
 * Hochdetaillierte, organisch-feine Folien-Risslinie (40 Mikro-Punkte)
 * direkt unter der oberen Krimp-Naht (~11,5 % Pack-Höhe).
 * Exakt komplementär für Unterkörper, Oberstreifen und die feine Risskante.
 */
const TEAR_POINTS: readonly [number, number][] = [
  [0, 11.5],
  [2.1, 11.2],
  [4.0, 11.8],
  [6.7, 11.0],
  [8.9, 11.6],
  [11.3, 11.3],
  [13.4, 12.1],
  [16.2, 11.1],
  [18.1, 11.7],
  [20.8, 10.8],
  [23.5, 11.5],
  [25.7, 11.2],
  [28.4, 12.0],
  [31.1, 11.0],
  [33.8, 11.6],
  [36.0, 11.1],
  [38.9, 12.1],
  [41.4, 11.3],
  [44.2, 11.8],
  [46.8, 10.9],
  [49.5, 11.6],
  [52.3, 11.1],
  [55.1, 12.0],
  [57.4, 11.3],
  [60.2, 11.7],
  [63.0, 10.9],
  [65.8, 11.5],
  [68.3, 11.2],
  [71.2, 12.0],
  [73.9, 11.0],
  [76.5, 11.8],
  [79.4, 11.1],
  [82.1, 11.6],
  [84.8, 10.9],
  [87.6, 11.9],
  [90.3, 11.2],
  [93.1, 11.7],
  [95.8, 11.1],
  [98.2, 11.6],
  [100, 11.4],
];

const BODY_CLIP = `polygon(${TEAR_POINTS.map(([x, y]) => `${x}% ${y}%`).join(', ')}, 100% 100%, 0% 100%)`;

const TOP_CAP_CLIP = `polygon(0% 0%, 100% 0%, ${[...TEAR_POINTS]
  .reverse()
  .map(([x, y]) => `${x}% ${y}%`)
  .join(', ')})`;

/** SVG-Polyline-Koordinaten (viewBox 0 0 100 100) entlang der feinen Risslinie */
const TEAR_SVG_POINTS = TEAR_POINTS.map(([x, y]) => `${x},${y}`).join(' ');

/**
 * Fotorealistisches Satin-Folien-Booster-Pack (424×740 WebP mit Alpha):
 * - Option 1 + 3: Beim Wischen bleibt der obere Streifen komplett sichtbar und hebt sich
 *   nur minimal gerade an, sodass sich entlang der 40-Zacken-Risskante ein schmaler Spalt öffnet.
 * - Im Spalt blitzt das dunkle Folien-Innere + der obere Rand der ersten echten Karte durch,
 *   begleitet von einem sehr dezenten, edlen Lichtschimmer entlang der Schnittkante.
 * - Bei 100 % gleitet das Oberteil gerade nach oben weg und die Karte schiebt sich aus der Folie.
 */
export function BoosterPackFoil({
  pack,
  opened = false,
  mode,
  isRipping = false,
  onSelect,
  onRipComplete,
}: BoosterPackFoilProps) {
  const [ripProgress, setRipProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerActiveRef = useRef<boolean>(false);
  const dragMovedRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);
  const triggeredRef = useRef<boolean>(false);

  const triggerRip = () => {
    if (triggeredRef.current || isRipping) return;
    triggeredRef.current = true;
    setRipProgress(1);
    onRipComplete?.();
  };

  const updateProgressFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const raw = (clientX - rect.left) / Math.max(1, rect.width);
    const clamped = Math.max(0, Math.min(1, raw));
    setRipProgress((prev) => Math.max(prev, clamped));
    return clamped;
  };

  const handleRipPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isRipping || triggeredRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerActiveRef.current = true;
    dragMovedRef.current = false;
    startXRef.current = e.clientX;
  };

  const handleRipPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerActiveRef.current || isRipping || triggeredRef.current) return;
    if (Math.abs(e.clientX - startXRef.current) > 8) {
      dragMovedRef.current = true;
    }
    if (!dragMovedRef.current) return;
    const p = updateProgressFromClientX(e.clientX);
    if (p >= 0.84) {
      pointerActiveRef.current = false;
      triggerRip();
    }
  };

  const handleRipPointerUp = () => {
    if (!pointerActiveRef.current || triggeredRef.current) return;
    pointerActiveRef.current = false;
    if (!dragMovedRef.current || ripProgress >= 0.52) {
      triggerRip();
    } else {
      setRipProgress(0);
    }
  };

  const isRipMode = mode === 'rip';
  const imgSrc = `/assets/${pack.packImage}`;
  const activeProgress = isRipping ? 1 : ripProgress;
  const ripPct = Math.round(activeProgress * 1000) / 10;

  return (
    <div
      ref={containerRef}
      onClick={mode === 'fan' ? onSelect : undefined}
      role={mode === 'fan' ? 'button' : undefined}
      tabIndex={mode === 'fan' ? 0 : undefined}
      aria-label={mode === 'fan' ? `Pack ${pack.shortTitle} öffnen` : undefined}
      className={`gyro-tilt relative select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.72)] ${
        isRipMode
          ? 'aspect-[424/740] w-[min(66vw,246px)]'
          : 'aspect-[424/740] w-full cursor-pointer transition-transform active:scale-95'
      }`}
    >
      {/* 1. UNTERER HAUPTKÖRPER DER ECHTEN FOLIE (unterhalb der 40-Punkt-Risslinie) */}
      <motion.div
        animate={isRipping ? { y: 18, opacity: 0.35 } : { y: 0, opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 z-10"
        style={{ clipPath: isRipMode ? BODY_CLIP : undefined }}
      >
        <img
          src={imgSrc}
          alt={pack.shortTitle}
          draggable={false}
          className="h-full w-full object-contain"
        />
      </motion.div>

      {/* 3. OBERER GEKRIMPTER FOIL-STREIFEN (bleibt beim Wischen bündig geschlossen, gleitet bei 100 % sauber gerade nach oben weg) */}
      {isRipMode && (
        <motion.div
          animate={
            isRipping
              ? { y: -58, opacity: 0 }
              : { y: 0, opacity: 1 }
          }
          transition={
            isRipping
              ? { duration: 0.36, ease: [0.32, 0, 0.67, 0] }
              : { duration: 0.06 }
          }
          className="pointer-events-none absolute inset-0 z-20"
          style={{ clipPath: TOP_CAP_CLIP }}
        >
          <img
            src={imgSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-full w-full object-contain"
          />
        </motion.div>
      )}

      {/* 4. DEZENTER, EDLER LICHTSCHIMMER & FEINE SILBER-RISSKANTE IM SPALT (kein übertriebener Nebel!) */}
      {isRipMode && activeProgress > 0.01 && (
        <div className="pointer-events-none absolute inset-0 z-25 overflow-visible">
          {/* Sehr dezenter, schmaler Lichtsaum direkt am geöffneten Spalt */}
          <motion.div
            animate={{
              opacity: isRipping ? 0.65 : Math.min(0.55, 0.15 + activeProgress * 0.4),
            }}
            transition={{ duration: 0.18 }}
            className="absolute left-[4%] top-[9.2%] h-[4.8%]"
            style={{
              width: `${Math.max(6, ripPct * 0.92)}%`,
              background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 22%, ${pack.accentColor} 80%, #ffffff 100%)`,
              filter: 'blur(6px)',
              mixBlendMode: 'screen',
            }}
          />

          {/* Rasiermesserscharfe, fein gezackte Folien-Schnittkante entlang der 40 Punkte */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            style={{
              clipPath: `inset(0% ${Math.max(0, 100 - ripPct)}% 0% 0%)`,
              opacity: isRipping ? 0 : 1,
              transition: 'opacity 200ms ease-out',
            }}
          >
            <polyline
              points={TEAR_SVG_POINTS}
              fill="none"
              stroke={pack.accentColor}
              strokeWidth="0.95"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.7"
            />
            <polyline
              points={TEAR_SVG_POINTS}
              fill="none"
              stroke="#ffffff"
              strokeWidth="0.45"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.95"
            />
          </svg>

          {/* Winziger, edler Glanzpunkt exakt an der aktuellen Rissspitze */}
          {!isRipping && activeProgress > 0.03 && activeProgress < 0.97 && (
            <div
              className="absolute top-[11.4%] -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${ripPct}%` }}
            >
              <span
                className="block h-5 w-5 rounded-full"
                style={{
                  background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, ${pack.accentColor} 45%, transparent 75%)`,
                  filter: 'blur(1.5px)',
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* 5. INTERAKTIVE WISCH-ZONE OBEN ÜBER DER RISSKANTE */}
      {isRipMode && !isRipping && (
        <div
          onPointerDown={handleRipPointerDown}
          onPointerMove={handleRipPointerMove}
          onPointerUp={handleRipPointerUp}
          onPointerCancel={handleRipPointerUp}
          className="absolute inset-x-[-6%] top-[-2%] z-30 flex h-[20%] cursor-grab touch-none flex-col items-center justify-end pb-1 active:cursor-grabbing"
        >
          <motion.div
            animate={{ opacity: activeProgress > 0.04 ? 0 : 1 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col items-center"
          >
            <div className="h-[1px] w-[140px] bg-gradient-to-r from-transparent via-white/65 to-transparent" />
            <span className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]">
              Wischen zum Aufreißen
            </span>
          </motion.div>
        </div>
      )}

      {/* Geöffnet-Haken dezent oben rechts */}
      {opened && !isRipMode && (
        <span
          aria-label="Bereits geöffnet"
          className="absolute right-2 top-3 z-20 flex h-4 w-4 items-center justify-center rounded-full bg-white text-zinc-950 shadow-md"
        >
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      )}

      {/* Einziger cleaner, plakativer Schriftzug direkt auf der echten zerknitterten Folie */}
      <motion.div
        animate={isRipping ? { y: 18, opacity: 0.25 } : { y: 0, opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-3 text-center"
      >
        <h3
          className={`font-display leading-[1.05] font-black uppercase tracking-[-0.02em] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.45)] ${
            isRipMode ? 'text-[1.7rem]' : 'text-[13px]'
          }`}
        >
          {pack.shortTitle}
        </h3>
      </motion.div>
    </div>
  );
}
