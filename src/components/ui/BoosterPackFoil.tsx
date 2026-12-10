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

/** Gezackte Folien-Risslinie direkt unter der oberen Krimp-Naht (~11 % Höhe) */
const TOP_CAP_CLIP =
  'polygon(0 0, 100% 0, 100% 11.4%, 90% 10.5%, 79% 12.1%, 66% 10.7%, 53% 12.2%, 40% 10.6%, 27% 12.1%, 14% 10.8%, 0 11.4%)';

const BODY_CLIP =
  'polygon(0 11.4%, 14% 10.8%, 27% 12.1%, 40% 10.6%, 53% 12.2%, 66% 10.7%, 79% 12.1%, 90% 10.5%, 100% 11.4%, 100% 100%, 0 100%)';

/**
 * Fotorealistisches, echt zerknittertes Satin-Folien-Booster-Pack (424×740 WebP mit Alpha):
 * - Null übertriebener CSS-Shine – die echte Studio-Folienbeleuchtung wirkt natürlich & hochwertig
 * - Nur der plakative Schriftzug auf der Verpackung
 * - Beim Aufreißen im 'rip'-Modus trennt sich der obere gekrimpte Streifen gezackt ab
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
  const startXRef = useRef<number | null>(null);
  const trackWidthRef = useRef<number>(220);
  const triggeredRef = useRef<boolean>(false);

  const triggerRip = () => {
    if (triggeredRef.current || isRipping) return;
    triggeredRef.current = true;
    setRipProgress(1);
    onRipComplete?.();
  };

  const handleRipPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isRipping || triggeredRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    trackWidthRef.current = Math.max(140, e.currentTarget.clientWidth * 0.72);
  };

  const handleRipPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null || isRipping || triggeredRef.current) return;
    const dx = Math.abs(e.clientX - startXRef.current);
    const p = Math.min(1, dx / trackWidthRef.current);
    setRipProgress(p);
    if (p >= 0.75) {
      startXRef.current = null;
      triggerRip();
    }
  };

  const handleRipPointerUp = () => {
    if (startXRef.current === null || triggeredRef.current) return;
    const current = ripProgress;
    startXRef.current = null;
    if (current < 0.08 || current >= 0.5) {
      triggerRip();
    } else {
      setRipProgress(0);
    }
  };

  const isRipMode = mode === 'rip';
  const imgSrc = `/assets/${pack.packImage}`;

  return (
    <div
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
      {/* UNTERER HAUPTKÖRPER DER ECHTEN FOLIE (unterhalb der gezackten Risslinie) */}
      <div
        className="absolute inset-0"
        style={{ clipPath: isRipMode ? BODY_CLIP : undefined }}
      >
        <img
          src={imgSrc}
          alt={pack.shortTitle}
          draggable={false}
          className="h-full w-full object-contain"
        />
      </div>

      {/* OBERER GEKRIMPTER FOIL-STREIFEN (trennt sich beim Aufreißen gezackt ab!) */}
      {isRipMode && (
        <motion.div
          animate={
            isRipping
              ? { y: -88, x: 58, rotate: 20, opacity: 0 }
              : {
                  y: ripProgress * -6,
                  x: ripProgress * 10,
                  rotate: ripProgress * 4,
                  opacity: 1,
                }
          }
          transition={
            isRipping
              ? { duration: 0.46, ease: [0.32, 0, 0.67, 0] }
              : { duration: 0.08 }
          }
          style={{
            clipPath: TOP_CAP_CLIP,
            transformOrigin: 'left top',
          }}
          className="pointer-events-none absolute inset-0 z-20"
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

      {/* Interaktive Wisch-Zone oben über der Krimp-Naht im Rip-Modus */}
      {isRipMode && !isRipping && (
        <div
          onPointerDown={handleRipPointerDown}
          onPointerMove={handleRipPointerMove}
          onPointerUp={handleRipPointerUp}
          className="absolute inset-x-0 top-0 z-30 flex h-[16%] cursor-grab touch-none flex-col items-center justify-end pb-1 active:cursor-grabbing"
        >
          {/* Feine leuchtende Riss-Fortschrittslinie direkt auf der Perforation */}
          <div className="relative h-[2px] w-[92%] overflow-hidden rounded-full bg-white/25">
            <span
              className="block h-full bg-white shadow-[0_0_10px_#ffffff]"
              style={{ width: `${Math.round(ripProgress * 100)}%` }}
            />
          </div>
          <span className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
            Zum Aufreißen wischen
          </span>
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
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-3 text-center">
        <h3
          className={`font-display leading-[1.05] font-black uppercase tracking-[-0.02em] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.45)] ${
            isRipMode ? 'text-[1.7rem]' : 'text-[13px]'
          }`}
        >
          {pack.shortTitle}
        </h3>
      </div>
    </div>
  );
}
