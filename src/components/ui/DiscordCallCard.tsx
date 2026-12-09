import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Headphones, Mic, PhoneOff } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';

interface DiscordCallCardProps {
  callSeconds: number;
  compact?: boolean;
}

function formatCallDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

/**
 * Authentische Discord-Call-Karte mit organisch pulsierenden grünen Sprech-Ringen (#23a55a)
 * und laufendem Call-Timer. Nutzt layoutId="discord-call-card" für den nahtlosen Übergang
 * von Slide 3 (unten) nach Slide 4 (oben).
 */
export function DiscordCallCard({
  callSeconds,
  compact = false,
}: DiscordCallCardProps) {
  // Organisch abwechselndes Sprech-Muster (0 = Bene, 1 = Tatollini, 2 = beide)
  const [speakerState, setSpeakerState] = useState<0 | 1 | 2>(1);

  useEffect(() => {
    const pattern: readonly (0 | 1 | 2)[] = [1, 0, 2, 1, 0, 1, 2, 0];
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % pattern.length;
      setSpeakerState(pattern[idx]!);
    }, 1650);
    return () => window.clearInterval(id);
  }, []);

  const { channelLabel, users } = STORY_CONFIG.onlineBegin.discord;

  return (
    <motion.div
      layout
      layoutId="discord-call-card"
      transition={{ type: 'spring', stiffness: 220, damping: 26 }}
      className="w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1e1f22]/95 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
    >
      {/* Discord Call Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#23a55a] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#23a55a]" />
          </span>
          <span className="text-xs font-semibold text-[#f2f3f5]">
            {channelLabel}
          </span>
        </div>

        <span className="tabular-nums rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs font-medium text-[#b5bac1]">
          {formatCallDuration(callSeconds)}
        </span>
      </div>

      {/* Avatare mit organischen Sprech-Ringen */}
      <div
        className={`flex items-center justify-center gap-7 px-5 ${
          compact ? 'py-3.5' : 'py-5'
        }`}
      >
        {users.map((user, idx) => {
          const isSpeaking = speakerState === idx || speakerState === 2;
          return (
            <div key={user.id} className="flex flex-col items-center gap-2">
              <div className="relative flex items-center justify-center rounded-full bg-white/10 p-[3px]">
                {/* Echter Discord-Sprech-Rand: leuchtet direkt am Profilbild-Rand sanft auf & geht wieder aus */}
                <motion.span
                  aria-hidden="true"
                  animate={{
                    opacity: isSpeaking ? 1 : 0,
                  }}
                  transition={{
                    duration: 0.22,
                    ease: 'easeInOut',
                  }}
                  className="pointer-events-none absolute inset-0 rounded-full ring-[3px] ring-[#23a55a] shadow-[0_0_14px_rgba(35,165,90,0.45)]"
                />

                <div className="relative overflow-hidden rounded-full bg-[#1e1f22]">
                  <img
                    src={`/assets/${user.avatar}`}
                    alt={user.name}
                    draggable={false}
                    className={`rounded-full object-cover ${
                      compact ? 'h-14 w-14' : 'h-[72px] w-[72px]'
                    }`}
                  />
                </div>
              </div>

              <span className="text-xs font-medium text-[#dbdee1]">
                {user.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* Authentische Discord-Call-Steuerleiste (rein visuell) */}
      {!compact && (
        <div className="flex items-center justify-center gap-3 border-t border-white/[0.06] bg-[#18191c]/80 px-4 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2b2d31] text-[#dbdee1]">
            <Mic className="h-3.5 w-3.5" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2b2d31] text-[#dbdee1]">
            <Headphones className="h-3.5 w-3.5" />
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#da373c]/90 text-white">
            <PhoneOff className="h-3.5 w-3.5" />
          </span>
        </div>
      )}
    </motion.div>
  );
}
