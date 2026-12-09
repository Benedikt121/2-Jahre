import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { STORY_CONFIG } from '../../config/storyConfig';

interface Slide02OverviewProps {
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Slide 2: Kapitel-Übersicht (ohne Auto-Advance, rein per Tap links/rechts).
 * - Plakativer Editorial-Look passend zu Slide 1 (Syne + Unbounded, linksbündig)
 * - Gestaffeltes Einblenden aller 5 Kapitel aus STORY_CONFIG.chapters
 * - Danach sanftes Hervorheben von Kapitel 01 als Übergang zu Slide 3
 */
export function Slide02Overview({ onNext, onPrev }: Slide02OverviewProps) {
  const [spotlightFirst, setSpotlightFirst] = useState(false);

  const chapters = STORY_CONFIG.chapters;

  // Nachdem alle 5 Kapitel eingeblendet sind, Kapitel 01 sanft hervorheben
  useEffect(() => {
    const revealTotalMs = 350 + chapters.length * 420 + 650;
    const id = window.setTimeout(() => {
      setSpotlightFirst(true);
    }, revealTotalMs);
    return () => window.clearTimeout(id);
  }, [chapters.length]);

  const handleTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);
    if (relX < 0.28) {
      onPrev();
    } else {
      onNext();
    }
  };

  return (
    <motion.section
      onClick={handleTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-6 pb-safe pt-7 text-left"
    >
      {/* Überschrift oben links */}
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE }}
        className="shrink-0 pt-2"
      >
        <p className="font-display text-xs font-bold uppercase tracking-[0.22em] text-[#FDE68A]/85">
          {STORY_CONFIG.overviewHeading}
        </p>
      </motion.header>

      {/* Gestaffelte Kapitel-Liste */}
      <ol className="my-auto flex w-full max-w-md flex-col gap-5 py-6">
        {chapters.map((chapterTitle, index) => {
          const num = String(index + 1).padStart(2, '0');
          const isFirst = index === 0;
          const dimmedBySpotlight = spotlightFirst && !isFirst;

          return (
            <motion.li
              key={chapterTitle}
              initial={{ opacity: 0, x: -16, y: 10 }}
              animate={{
                opacity: dimmedBySpotlight ? 0.36 : 1,
                x: spotlightFirst && isFirst ? 6 : 0,
                y: 0,
              }}
              transition={{
                opacity: {
                  duration: spotlightFirst ? 0.65 : 0.52,
                  delay: spotlightFirst ? 0 : 0.3 + index * 0.42,
                  ease: EASE,
                },
                x: {
                  duration: spotlightFirst ? 0.6 : 0.52,
                  delay: spotlightFirst ? 0 : 0.3 + index * 0.42,
                  ease: EASE,
                },
                y: {
                  duration: 0.52,
                  delay: 0.3 + index * 0.42,
                  ease: EASE,
                },
              }}
              className="flex items-baseline gap-4"
            >
              <span
                className={`font-numbers shrink-0 text-sm font-extrabold tracking-tight transition-colors duration-500 sm:text-base ${
                  spotlightFirst && isFirst
                    ? 'text-[#FDE047]'
                    : 'text-[#FDBA74]/85'
                }`}
              >
                {num}
              </span>

              <div className="min-w-0 flex-1">
                <span
                  className={`font-display block text-[1.65rem] leading-[1.08] font-extrabold tracking-[-0.02em] drop-shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-colors duration-500 sm:text-[1.95rem] ${
                    spotlightFirst && isFirst ? 'text-white' : 'text-white/95'
                  }`}
                >
                  {chapterTitle}
                </span>

                {/* Feine Akzent-Linie unter Kapitel 01 als Übergang zu Slide 3 */}
                {isFirst && (
                  <motion.div
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{
                      scaleX: spotlightFirst ? 1 : 0,
                      opacity: spotlightFirst ? 1 : 0,
                    }}
                    transition={{ duration: 0.65, ease: EASE }}
                    className="mt-2 h-[2px] w-16 origin-left rounded-full bg-[#FDE047]"
                  />
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>

      {/* Dezenter, schlichter Weiter-Hinweis (erscheint nach Abschluss der Animation) */}
      <div className="flex h-10 shrink-0 items-end justify-start pb-1">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: spotlightFirst ? [0.4, 0.85, 0.4] : 0 }}
          transition={{
            duration: 2.6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="text-xs font-medium tracking-wide text-white/70"
        >
          Tippen für weiter
        </motion.p>
      </div>
    </motion.section>
  );
}
