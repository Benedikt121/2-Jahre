import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { RotateCw } from 'lucide-react';
import { MediaPlaceholder } from './MediaPlaceholder';

interface HoloCardProps {
  /** Relativer Pfad unter /assets/ (z. B. 'images/duesseldorf-holo.jpeg') */
  imageSrc: string;
  imageAlt: string;
  /** Inhalt der Rückseite (3D-Flip) */
  backContent: ReactNode;
  isFlipped: boolean;
  onToggleFlip: () => void;
  /** Optionales Seitenverhältnis (Standard: 3/4) */
  aspectClassName?: string;
  /** 'subtle' = purer Foto-Fokus mit zartem Glas-Glanz; 'holo' = voller Sammelkarten-Foil-Effekt */
  variant?: 'subtle' | 'holo';
  /** Optional dezenter Hinweis-Icon in der Ecke (Standard: true) */
  showFlipIcon?: boolean;
  /** Optionale zusätzliche Klassen für den äußeren Container */
  className?: string;
}

/**
 * Wiederverwendbare 3D-Gyroskop-Karte (Slide 6 im 'subtle'-Foto-Modus & Slide 11 im 'holo'-Modus):
 * - Reagiert über GPU-CSS-Variablen (--rx, --ry, --px, --py) ohne React-Re-Renders
 * - Sanfter 3D-Flip auf die Rückseite beim Antippen
 */
export function HoloCard({
  imageSrc,
  imageAlt,
  backContent,
  isFlipped,
  onToggleFlip,
  aspectClassName = 'aspect-[3/4]',
  variant = 'subtle',
  showFlipIcon = true,
  className = '',
}: HoloCardProps) {
  const isHolo = variant === 'holo';

  const handleCardClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    onToggleFlip();
  };

  return (
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      aria-pressed={isFlipped}
      aria-label={isFlipped ? 'Karte wieder auf die Vorderseite drehen' : 'Karte umdrehen'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onToggleFlip();
        }
      }}
      className={`gyro-tilt relative block w-full cursor-pointer select-none focus:outline-none ${aspectClassName} ${className}`}
      style={{ perspective: 1200 }}
    >
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{
          type: 'spring',
          stiffness: 170,
          damping: 22,
          mass: 0.95,
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="absolute inset-0"
      >
        {/* VORDERSEITE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(0deg) translateZ(1px)',
          }}
          className={
            isHolo
              ? 'holo-card-border absolute inset-0 rounded-[22px] p-[2px] shadow-[0_24px_55px_rgba(0,0,0,0.62)]'
              : 'absolute inset-0 rounded-[20px] shadow-[0_28px_64px_rgba(0,0,0,0.72),0_4px_18px_rgba(0,0,0,0.45)]'
          }
        >
          <div
            className={`relative h-full w-full overflow-hidden bg-zinc-950 ${
              isHolo ? 'rounded-[20px]' : 'rounded-[20px]'
            }`}
          >
            <MediaPlaceholder
              assetPath={imageSrc}
              alt={imageAlt}
              className="h-full w-full !rounded-none"
              aspectClassName="h-full w-full"
            />

            {isHolo ? (
              <>
                <div className="holo-foil absolute inset-0 z-10 opacity-45" />
                <div className="holo-streak absolute inset-0 z-10 opacity-75" />
                <div className="holo-glare absolute inset-0 z-10 opacity-70" />
              </>
            ) : (
              /* Hauchzarte, hochwertige Glas-Reflexion bei Neigung – lässt das Foto 100% im Fokus */
              <div className="holo-glare absolute inset-0 z-10 opacity-30" />
            )}

            {/* Feine innere Glas-Kante */}
            <div className="pointer-events-none absolute inset-0 z-20 rounded-[20px] ring-1 ring-inset ring-white/18" />

            {/* Winziges, unaufdringliches Flip-Icon unten rechts (nur auf aktiver Seite, verhindert Safari-Durchscheinen) */}
            {showFlipIcon && !isFlipped && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white/75"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* RÜCKSEITE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg) translateZ(1px)',
          }}
          className={
            isHolo
              ? 'holo-card-border absolute inset-0 rounded-[22px] p-[2px] shadow-[0_24px_55px_rgba(0,0,0,0.65)]'
              : 'absolute inset-0 rounded-[20px] shadow-[0_28px_64px_rgba(0,0,0,0.72)]'
          }
        >
          <div className="relative h-full w-full overflow-hidden rounded-[20px] bg-zinc-950">
            {backContent}

            {isHolo && <div className="holo-glare absolute inset-0 z-10 opacity-25" />}

            {/* Feine innere Kante */}
            <div className="pointer-events-none absolute inset-0 z-20 rounded-[20px] ring-1 ring-inset ring-white/12" />

            {showFlipIcon && isFlipped && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white/70"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
