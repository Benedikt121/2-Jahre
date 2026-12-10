import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { DiscordCallCard } from '../ui/DiscordCallCard';
import { MinecraftScene3D } from '../ui/MinecraftScene3D';

interface Slide04MinecraftProps {
  callSeconds: number;
  gyroSourceRef?: React.RefObject<HTMLElement | null>;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Slide 4: Lange Minecraft-Nächte.
 * - Discord-Call-Karte rutscht per layoutId="discord-call-card" nahtlos aus Slide 3 nach oben
 * - Darunter die 3D-Minecraft-Szene mit beiden Skins, Grasblock-Insel, Fackel & 3D-Huhn
 * - Authentisches Minecraft-Nametag wechselt alle ~2,1s automatisch durch alle 6 Namen
 * - Tap direkt aufs Huhn/Nametag löst sofort einen Hühner-Hüpfer + nächsten Namen aus
 */
export function Slide04Minecraft({
  callSeconds,
  gyroSourceRef,
  onNext,
  onPrev,
}: Slide04MinecraftProps) {
  const { title, skins, chickenNames } = STORY_CONFIG.minecraft;
  const [nameIndex, setNameIndex] = useState(0);
  const [hopTrigger, setHopTrigger] = useState(0);

  // Automatischer Nametag-Wechsel alle ~2,1 Sekunden (setzt sich bei manuellem Tap sauber zurück)
  useEffect(() => {
    const id = window.setInterval(() => {
      setNameIndex((prev) => (prev + 1) % chickenNames.length);
    }, 2150);
    return () => window.clearInterval(id);
  }, [chickenNames.length, hopTrigger]);

  const handleChickenTap = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setHopTrigger((prev) => prev + 1);
    setNameIndex((prev) => (prev + 1) % chickenNames.length);
  };

  const handleSectionTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.28) {
      onPrev();
    } else {
      onNext();
    }
  };

  const currentChickenName = chickenNames[nameIndex] ?? chickenNames[0]!;

  return (
    <motion.section
      onClick={handleSectionTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-5 pb-safe pt-6 text-left"
    >
      {/* Titel oben links (konsistent zu Slide 3) */}
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="shrink-0 pt-1"
      >
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white/95 sm:text-3xl">
          {title}
        </h1>
      </motion.header>

      {/* Exakt dasselbe Discord-Call-Fenster aus Slide 3, gleitet per layoutId nahtlos nach oben */}
      <div className="mx-auto mt-2.5 w-full max-w-sm shrink-0">
        <DiscordCallCard callSeconds={callSeconds} />
      </div>

      {/* 3D-Minecraft-Bühne mit Skins, Fackel-Insel & interaktivem Huhn-Nametag */}
      <div className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 items-center justify-center">
        <MinecraftScene3D
          beneSkinSrc={`/assets/${skins.bene}`}
          tatiSkinSrc={`/assets/${skins.tati}`}
          hopTrigger={hopTrigger}
          gyroSourceRef={gyroSourceRef}
        />

        {/* Interaktive Huhn- & Nametag-Zone direkt über dem 3D-Huhn */}
        <button
          type="button"
          onClick={handleChickenTap}
          aria-label={`Huhn antippen – aktueller Name: ${currentChickenName}`}
          className="group absolute left-1/2 top-[60%] z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center focus:outline-none"
        >
          {/* 100% echtes Minecraft-Nametag: direkt über dem Hühnerkopf, hüpft synchron mit */}
          <motion.div
            key={`hop-${hopTrigger}`}
            initial={{ y: 0 }}
            animate={hopTrigger > 0 ? { y: [0, -24, 0] } : { y: 0 }}
            transition={{ duration: 0.46, ease: 'easeInOut' }}
            className="mb-1 flex items-center justify-center bg-black/40 px-2 py-[3px] transition-transform duration-150 group-active:scale-95"
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={currentChickenName}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                style={{ textShadow: '1.5px 1.5px 0px #3f3f3f' }}
                className="font-pixel whitespace-nowrap text-[11px] leading-none tracking-tight text-white"
              >
                {currentChickenName}
              </motion.span>
            </AnimatePresence>
          </motion.div>

          {/* Unsichtbare Touch-Fläche direkt über dem 3D-Huhn */}
          <span className="block h-20 w-24" aria-hidden="true" />
        </button>
      </div>

      {/* Dezenter Hinweis unten links */}
      <div className="flex h-10 shrink-0 items-end justify-between pb-1">
        <p className="text-xs font-medium tracking-wide text-white/60">
          Tipp aufs Huhn · Tippen für weiter
        </p>
      </div>
    </motion.section>
  );
}
