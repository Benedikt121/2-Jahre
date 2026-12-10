import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ListChecks,
  MoreHorizontal,
  Paperclip,
  PenTool,
  Share,
  SquarePen,
  Users,
} from 'lucide-react';
import {
  STORY_CONFIG,
  type ConcertNoteGroup,
  type ConcertNoteItem,
} from '../../config/storyConfig';
import { audioManager } from '../../services/audioManager';
import { ConcertQuickLook } from '../ui/ConcertQuickLook';
import {
  AppleMapsAppIcon,
  AppleMapsPreviewCard,
  AppleNotesAppIcon,
  DbNavigatorAppIcon,
  DbNavigatorPreviewCard,
} from '../ui/IosAppIcons';

export type NotesViewMode = 'switcher' | 'notes';

interface Slide09ConcertsNotesProps {
  initialView?: NotesViewMode;
  onNext: () => void;
  onPrev: () => void;
}

/** Authentischer gelber iOS-Notizen-Haken (oder leerer Kreis für offene 2027-Punkte) */
function NotesCheckbox({ checked }: { checked: boolean }) {
  if (!checked) {
    return (
      <span
        aria-hidden="true"
        className="mt-[2px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.75px] border-[#636366]"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="mt-[2px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#e5b82a]"
    >
      <svg
        viewBox="0 0 14 14"
        fill="none"
        className="h-3.5 w-3.5 text-black"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.8 7.3L5.6 10.1L11.3 4.2" />
      </svg>
    </span>
  );
}

/** Rendert den Zeilentext mit optionaler iOS-Notizen-Datums-Unterstreichung in Gelb */
function NoteLineText({
  text,
  yellowUnderline,
}: {
  text: string;
  yellowUnderline?: string;
}) {
  if (!yellowUnderline || !text.includes(yellowUnderline)) {
    return <span>{text}</span>;
  }
  const idx = text.indexOf(yellowUnderline);
  const before = text.slice(0, idx);
  const after = text.slice(idx + yellowUnderline.length);
  return (
    <span>
      {before}
      <span className="text-[#e5b82a] underline decoration-[#e5b82a]/85 underline-offset-[3px]">
        {yellowUnderline}
      </span>
      {after}
    </span>
  );
}

/**
 * Slide 9: Konzerte & Festival – Interaktiver iOS App-Switcher → 1:1 Apple Notizen (Dark Mode).
 * - Startet im authentischen iOS App-Switcher (DB Navigator links, Apple Notizen im Fokus)
 * - Tippen auf „Notizen“ zoomt nahtlos in die 1:1 nachgebaute Konzert-Notiz
 * - Alle 17 gemeinsamen Konzerte (mit ✅) sind puristisch antippbar und öffnen das Vollbild-Overlay
 *   (Video mit Originalton & playsInline, Sampagne Pop-up als Foto, Splash! mit 6 Clips durchtippbar)
 */
export function Slide09ConcertsNotes({
  initialView = 'switcher',
  onNext,
  onPrev,
}: Slide09ConcertsNotesProps) {
  const title = STORY_CONFIG.concertsNote.title;
  const groups: readonly ConcertNoteGroup[] = STORY_CONFIG.concertsNote.groups;

  const [view, setView] = useState<NotesViewMode>(initialView);
  const [hasOpenedAny, setHasOpenedAny] = useState<boolean>(false);
  const [activeSelection, setActiveSelection] = useState<{
    item: ConcertNoteItem;
    year: string;
  } | null>(null);

  // App-Switcher wechselt nach kurzem Moment automatisch in die Apple-Notizen-App
  useEffect(() => {
    if (view !== 'switcher') return;
    const timer = window.setTimeout(() => {
      setView('notes');
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [view]);

  // Beim Verlassen der Slide sicherstellen, dass Hintergrundmusik nicht pausiert bleibt
  useEffect(() => {
    return () => {
      audioManager.resumeTrack(300);
    };
  }, []);

  const openConcert = (item: ConcertNoteItem, year: string) => {
    if (!item.media || item.media.length === 0) return;
    setHasOpenedAny(true);
    // Hintergrund-Song nur während Konzert-Videos sanft pausieren
    if (item.media.some((m) => m.kind === 'video')) {
      audioManager.pauseTrack(300);
    }
    setActiveSelection({ item, year });
  };

  const closeOverlay = () => {
    if (activeSelection?.item.media?.some((m) => m.kind === 'video')) {
      audioManager.resumeTrack(500);
    }
    setActiveSelection(null);
  };

  const isSwitcher = view === 'switcher';

  return (
    <section
      className="relative z-10 h-full w-full overflow-hidden bg-[#14171c] text-left"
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

      {/* 1. Ganz links dahinter (z-10, scale 0.56): Apple Karten als authentischer iOS-Deck-Teaser */}
      <motion.div
        initial={
          initialView === 'switcher'
            ? { x: '-85%', scale: 0.54, opacity: 0 }
            : { x: '-95%', scale: 0.54, opacity: 0 }
        }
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
          <AppleMapsAppIcon />
          <span className="text-[18px] font-semibold text-white/80">Karten</span>
        </motion.div>
        <AppleMapsPreviewCard />
      </motion.div>

      {/* 3. Vorne rechts (z-30, scale 0.68): DB Navigator – kommt von Vollbild & rutscht nach rechts weg */}
      <motion.button
        type="button"
        onClick={onPrev}
        initial={
          initialView === 'switcher'
            ? { x: '0%', scale: 1, opacity: 1 }
            : { x: '115%', scale: 0.68, opacity: 0 }
        }
        animate={
          isSwitcher
            ? { x: '56%', scale: 0.68, opacity: 0.96 }
            : { x: '115%', scale: 0.68, opacity: 0 }
        }
        transition={{ type: 'spring', stiffness: 165, damping: 25, mass: 0.95 }}
        aria-label="Zurück zu DB Navigator (Pendeln)"
        style={{ pointerEvents: isSwitcher ? 'auto' : 'none' }}
        className="absolute inset-0 z-30 flex h-full w-full cursor-pointer flex-col text-left focus:outline-none"
      >
        <motion.div
          animate={{ opacity: isSwitcher ? 1 : 0, y: isSwitcher ? 0 : -8 }}
          transition={{ duration: 0.22 }}
          className="absolute -top-11 left-3 flex items-center gap-2.5"
        >
          <DbNavigatorAppIcon />
          <span className="text-[17px] font-semibold text-white/95">
            DB Navigator
          </span>
        </motion.div>
        <DbNavigatorPreviewCard />
      </motion.button>

      {/* 2. Mitte (z-20, scale 0.63 → 1.0): Apple Notizen – exakt wie im echten iPhone-App-Switcher */}
      <motion.div
        initial={
          initialView === 'switcher'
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
        onClick={isSwitcher ? () => setView('notes') : undefined}
        className={`relative z-20 flex h-full w-full flex-col bg-black text-white ${
          isSwitcher
            ? 'cursor-pointer shadow-[0_28px_75px_rgba(0,0,0,0.88)] ring-1 ring-white/20'
            : ''
        }`}
        style={{ overflow: isSwitcher ? 'visible' : 'hidden' }}
      >
        {/* App-Icon + „Notizen“-Label direkt über dem Fenster */}
        <motion.div
          animate={{ opacity: isSwitcher ? 1 : 0, y: isSwitcher ? 0 : -10 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute -top-11 left-3 z-30 flex items-center gap-2.5"
        >
          <AppleNotesAppIcon />
          <span className="text-[18px] font-semibold text-white">Notizen</span>
        </motion.div>

        {/* Echter 1:1 Apple-Notizen-Inhalt */}
        <motion.div
          animate={{ borderRadius: isSwitcher ? 44 : 0 }}
          transition={{ type: 'spring', stiffness: 190, damping: 26 }}
          className={`relative flex h-full w-full flex-col overflow-hidden bg-black ${
            isSwitcher ? 'pointer-events-none' : ''
          }`}
        >
          {/* Schwebende iOS-Notizen-Top-Leiste (1:1 wie im Screenshot, sauber unter der Progress-Bar) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black via-black/85 to-transparent px-4 pb-4"
            style={{
              paddingTop: 'calc(max(0.75rem, var(--safe-top)) + 20px)',
            }}
          >
            <button
              type="button"
              onClick={onPrev}
              aria-label="Zurück zu Pendeln"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#1c1c1e]/90 text-white ring-1 ring-white/12 backdrop-blur-xl transition active:scale-90"
            >
              <ChevronLeft className="h-5 w-5 -translate-x-[1px]" />
            </button>

            <div
              aria-hidden="true"
              className="pointer-events-auto flex h-10 items-center gap-5 rounded-full bg-[#1c1c1e]/90 px-4 text-white ring-1 ring-white/12 backdrop-blur-xl"
            >
              <Users className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <Share className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <MoreHorizontal className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </div>
          </div>

          {/* Vertikal scrollbare Konzert-Notiz */}
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-28 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{
              WebkitOverflowScrolling: 'touch',
              paddingTop: 'calc(max(0.75rem, var(--safe-top)) + 74px)',
            }}
          >
            <h1 className="text-[24px] leading-tight font-bold tracking-[-0.02em] text-white">
              {title}
            </h1>

            <div className="mt-3 space-y-4">
              {groups.map((group) => (
                <div key={group.year}>
                  <p className="mb-2 text-[17px] leading-[1.35] font-normal text-white">
                    {group.year}
                  </p>

                  <ul className="space-y-2.5">
                    {group.items.map((item) => {
                      const hasMedia = Boolean(item.media && item.media.length > 0);
                      const showFirstHint =
                        !hasOpenedAny && !isSwitcher && item.id === 'c01';
                      return (
                        <li key={item.id}>
                          <motion.button
                            type="button"
                            disabled={!hasMedia}
                            onClick={() => openConcert(item, group.year)}
                            animate={
                              showFirstHint
                                ? {
                                    backgroundColor: [
                                      'rgba(229,184,42,0)',
                                      'rgba(229,184,42,0.16)',
                                      'rgba(229,184,42,0.06)',
                                    ],
                                  }
                                : { backgroundColor: 'rgba(229,184,42,0)' }
                            }
                            transition={
                              showFirstHint
                                ? {
                                    duration: 2.2,
                                    delay: 0.45,
                                    repeat: Infinity,
                                    repeatType: 'reverse',
                                    ease: 'easeInOut',
                                  }
                                : { duration: 0.2 }
                            }
                            className={`flex w-full items-center justify-between gap-3 rounded-xl px-1.5 -mx-1.5 py-1 text-left transition ${
                              hasMedia
                                ? 'cursor-pointer active:bg-white/10'
                                : 'cursor-default'
                            }`}
                          >
                            <span className="flex items-start gap-3">
                              <NotesCheckbox checked={item.checked} />
                              <span className="text-[17px] leading-[1.35] font-normal tracking-[-0.01em] text-white">
                                <NoteLineText
                                  text={item.text}
                                  yellowUnderline={item.yellowUnderline}
                                />
                                {item.completed && (
                                  <span className="ml-1.5 inline-block align-baseline text-[16px]">
                                    ✅
                                  </span>
                                )}
                              </span>
                            </span>
                          </motion.button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {/* Cleaner, unauffälliger „Weiter“-Button ganz am Ende der Notiz im Apple-Notizen-Gelb */}
            <div className="mt-10 flex justify-center pb-4">
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center gap-2 rounded-full bg-[#e5b82a] px-6 py-2.5 text-[15px] font-semibold text-black transition active:scale-95"
              >
                <span>Weiter</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Schwebende iOS-Notizen-Bottom-Toolbar (1:1 wie im Screenshot) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-safe pt-6">
            <div
              aria-hidden="true"
              className="flex h-11 items-center gap-6 rounded-full bg-[#1c1c1e]/90 px-5 text-white ring-1 ring-white/12 backdrop-blur-xl"
            >
              <ListChecks className="h-[19px] w-[19px]" strokeWidth={1.75} />
              <Paperclip className="h-[19px] w-[19px]" strokeWidth={1.75} />
              <PenTool className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </div>

            <div
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1c1c1e]/90 text-white ring-1 ring-white/12 backdrop-blur-xl"
            >
              <SquarePen className="h-[19px] w-[19px]" strokeWidth={1.75} />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* iOS-Fotos Quick-Look Erinnerungs-Player */}
      <AnimatePresence>
        {activeSelection && (
          <ConcertQuickLook
            key={activeSelection.item.id}
            concert={activeSelection.item}
            year={activeSelection.year}
            onClose={closeOverlay}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
