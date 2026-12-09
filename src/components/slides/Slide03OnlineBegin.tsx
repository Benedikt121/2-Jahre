import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MoreVertical } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import { DiscordCallCard } from '../ui/DiscordCallCard';

interface Slide03OnlineBeginProps {
  initialPhase?: 1 | 2;
  callSeconds: number;
  onDiscordEnter: () => void;
  onNext: () => void;
  onPrev: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Slide 3: Der ganz frühe Beginn (Online – Twitch-Chat & Discord-Call).
 * - Phase 1: Echte dunkle Twitch-Chat-Box groß in der Mitte, 5 Nachrichten mit Badges & 7TV-Emotes trudeln live ein.
 * - Tap rechts -> Phase 2: Twitch-Chat rutscht per layout-Spring nach oben, Discord-Join-Sound spielt,
 *   und die Discord-Call-Karte mit pulsierenden Sprech-Ringen & Late-Night-Timer erscheint darunter.
 * - Tap links in Phase 2 -> zurück zu Phase 1; Tap links in Phase 1 -> Slide 2.
 */
export function Slide03OnlineBegin({
  initialPhase = 1,
  callSeconds,
  onDiscordEnter,
  onNext,
  onPrev,
}: Slide03OnlineBeginProps) {
  const { title, twitchLogo, twitchUsers, twitchMessages } =
    STORY_CONFIG.onlineBegin;

  const [phase, setPhase] = useState<1 | 2>(initialPhase);
  const [logoError, setLogoError] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(
    initialPhase === 2 ? twitchMessages.length : 0
  );

  // Gestaffeltes Einblenden der Twitch-Chat-Nachrichten in organisch-zufälligen, ungleichen Abständen
  useEffect(() => {
    if (visibleCount >= twitchMessages.length) return;
    // Mal schneller Doppel-Spam (260–450 ms), mal kurze echte Pause (650–1250 ms)
    const isQuickBurst = visibleCount > 0 && Math.random() < 0.45;
    const delay =
      visibleCount === 0
        ? 260 + Math.floor(Math.random() * 240)
        : isQuickBurst
          ? 240 + Math.floor(Math.random() * 240)
          : 620 + Math.floor(Math.random() * 680);

    const id = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(twitchMessages.length, prev + 1));
    }, delay);
    return () => window.clearTimeout(id);
  }, [visibleCount, twitchMessages.length]);

  const handleTap = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / (rect.width || 1);

    if (relX < 0.28) {
      if (phase === 2) {
        setPhase(1);
      } else {
        onPrev();
      }
      return;
    }

    if (phase === 1) {
      // Falls noch nicht alle Nachrichten da waren, direkt alle anzeigen + Phase 2 öffnen
      setVisibleCount(twitchMessages.length);
      setPhase(2);
      onDiscordEnter();
      audioManager.playSfx('discordJoin', 0.6);
    } else {
      onNext();
    }
  };

  const allMessagesShown = visibleCount >= twitchMessages.length;

  return (
    <motion.section
      onClick={handleTap}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between px-5 pb-safe pt-6 text-left"
    >
      {/* Schlichter, klarer Titel oben links */}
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

      {/* Bühne: Phase 1 zentriert Twitch-Chat; Phase 2 schiebt Twitch hoch und zeigt Discord-Call darunter */}
      <div
        className={`mx-auto flex min-h-0 w-full max-w-sm flex-1 flex-col gap-4 py-4 ${
          phase === 1 ? 'justify-center' : 'justify-start pt-5'
        }`}
      >
        {/* Authentische dunkle Twitch-Chat-Box */}
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          className="w-full overflow-hidden rounded-2xl border border-white/10 bg-[#18181b]/95 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
        >
          {/* Authentischer Twitch-Header wie im Screenshot: Logo · Du folgst · Durchsuchen · ⋮ */}
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#18181b] px-3.5 py-2.5">
            <div className="flex items-center gap-4">
              {!logoError ? (
                <img
                  src={twitchLogo.startsWith('/') ? twitchLogo : `/assets/${twitchLogo}`}
                  alt="Twitch"
                  draggable={false}
                  onError={() => setLogoError(true)}
                  className="h-6 w-6 shrink-0 object-contain"
                />
              ) : (
                <svg
                  viewBox="0 0 24 28"
                  className="h-6 w-5 shrink-0"
                  aria-label="Twitch"
                >
                  <path
                    fill="#9146FF"
                    d="M5 0L0 5v18h6v5l5-5h4l9-9V0H5zm17 13l-4 4h-4l-3.5 3.5V17H6V2h16v11z"
                  />
                  <path fill="#fff" d="M17 6h2v6h-2zm-5.5 0h2v6h-2z" />
                </svg>
              )}
              <span className="text-[13px] font-semibold text-[#efeff1]">
                Du folgst
              </span>
              <span className="text-[13px] font-semibold text-[#efeff1]">
                Durchsuchen
              </span>
            </div>
            <MoreVertical className="h-4 w-4 text-[#efeff1]/85" />
          </div>

          {/* Chat-Nachrichten (starten direkt oben, ohne Leerraum über den 5 Zeilen) */}
          <div className="flex min-h-[194px] flex-col justify-start gap-2.5 px-4 py-3">
            {twitchMessages.slice(0, visibleCount).map((msg) => {
              const user = twitchUsers[msg.sender];
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="flex flex-wrap items-center gap-1.5 text-[14px] leading-snug"
                >
                  <img
                    src={`/assets/${user.badge}`}
                    alt=""
                    draggable={false}
                    className="h-[18px] w-[18px] shrink-0 rounded-[3px] object-contain"
                  />
                  <span
                    className="font-bold"
                    style={{ color: user.color }}
                  >
                    {user.name}
                  </span>
                  <span className="mr-0.5 text-white/60">:</span>
                  {msg.text && (
                    <span className="text-[#efeff1]">{msg.text}</span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    {msg.emotes.map((emotePath, i) => (
                      <img
                        key={`${msg.id}-${i}`}
                        src={`/assets/${emotePath}`}
                        alt="7TV Emote"
                        draggable={false}
                        className="h-7 w-auto max-w-[96px] object-contain"
                      />
                    ))}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Phase 2: Authentische Discord-Call-Karte */}
        <AnimatePresence>
          {phase === 2 && (
            <motion.div
              key="discord-call-wrapper"
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="w-full"
            >
              <DiscordCallCard callSeconds={callSeconds} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dezenter Weiter-Hinweis unten links */}
      <div className="flex h-10 shrink-0 items-end justify-start pb-1">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: allMessagesShown ? [0.4, 0.85, 0.4] : 0 }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="text-xs font-medium tracking-wide text-white/70"
        >
          Tippen für weiter
        </motion.p>
      </div>
    </motion.section>
  );
}
