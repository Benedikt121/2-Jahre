import { ChevronLeft, MoreHorizontal, Share, TrainFront, Users } from 'lucide-react';
import { STORY_CONFIG } from '../../config/storyConfig';

/** Authentisches DB-Navigator-App-Icon */
export function DbNavigatorAppIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[#ec0016] text-[9px] font-black tracking-tighter text-white shadow-sm ring-1 ring-white/20"
    >
      DB
    </span>
  );
}

/** Authentisches Apple-Notizen-App-Icon (gelbe Kopfzeile + liniertes weißes Papier) */
export function AppleNotesAppIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-6 shrink-0 flex-col overflow-hidden rounded-[6px] bg-white shadow-sm ring-1 ring-white/15"
    >
      <span className="h-[7px] w-full bg-gradient-to-b from-[#facc15] to-[#eab308]" />
      <span className="flex flex-1 flex-col justify-evenly px-1 py-0.5">
        <span className="h-[1px] w-full bg-zinc-300" />
        <span className="h-[1px] w-full bg-zinc-300" />
        <span className="h-[1px] w-3/4 bg-zinc-300" />
      </span>
    </span>
  );
}

/** Authentisches Apple-Karten-App-Icon (grün/blau/straße/navigationspfeil) */
export function AppleMapsAppIcon() {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#34c759] shadow-sm ring-1 ring-white/20"
    >
      {/* Linke helle Straßen-/Kartenhälfte */}
      <span className="absolute inset-y-0 left-0 w-1/2 bg-[#e5e5ea]" />
      {/* Blaue Autobahn quer */}
      <span className="absolute inset-x-0 top-[9px] h-[5px] bg-[#0a84ff]" />
      {/* Blauer Navigations-Kreis */}
      <span className="relative z-10 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#0a84ff] ring-1 ring-white">
        <svg viewBox="0 0 12 12" fill="white" className="h-2 w-2">
          <path d="M6 1.5L9.8 10L6 8.1L2.2 10L6 1.5Z" />
        </svg>
      </span>
    </span>
  );
}

/** Vollformat-Vorschau von Slide 8 (DB Navigator) für den iOS App-Switcher */
export function DbNavigatorPreviewCard() {
  const { cityA, cityB, rides, costQuiz, distanceQuiz } = STORY_CONFIG.commute;
  return (
    <div className="flex h-full w-full flex-col justify-between overflow-hidden rounded-[44px] bg-gradient-to-b from-[#1a1316] via-[#2c0d11] to-[#111217] p-6 text-left shadow-[-24px_16px_60px_rgba(0,0,0,0.75)] ring-1 ring-white/15">
      <div className="pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff4d5a]">
          <TrainFront className="h-4 w-4" />
          <span>Pendeln</span>
        </div>
        <div className="mt-5 flex justify-between text-xs font-semibold text-white/85">
          <span>{cityA}</span>
          <span>{cityB}</span>
        </div>
        <div className="relative mt-2.5 flex items-center">
          <div className="h-[2px] w-full bg-white/20" />
          <span className="absolute left-0 h-2.5 w-2.5 rounded-full border-2 border-[#ec0016] bg-white" />
          <span className="absolute right-0 h-2.5 w-2.5 rounded-full border-2 border-[#ec0016] bg-white" />
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-white/55">Fahrten</p>
          <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black text-white">
            ~{rides}
          </p>
        </div>
        <div className="border-t border-white/15 pt-5">
          <p className="text-xs uppercase tracking-[0.16em] text-white/55">Strecke</p>
          <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black text-white">
            ~{distanceQuiz.actual.toLocaleString('de-DE')} km
          </p>
        </div>
        <div className="border-t border-white/15 pt-5">
          <p className="text-xs uppercase tracking-[0.16em] text-white/55">Ticketkosten</p>
          <p className="font-numbers mt-1 text-[2.25rem] leading-none font-black text-white">
            ~{costQuiz.actual.toLocaleString('de-DE')} €
          </p>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}

/** Vollformat-Vorschau von Slide 9 (Apple Notizen) für den iOS App-Switcher */
export function AppleNotesPreviewCard() {
  const { title, groups } = STORY_CONFIG.concertsNote;
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[44px] bg-black p-5 text-left text-white shadow-[-24px_16px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/18">
      <div className="mb-4 flex items-center justify-between pt-2 opacity-85">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1c1c1e] text-white">
          <ChevronLeft className="h-5 w-5" />
        </span>
        <span className="flex items-center gap-4 rounded-full bg-[#1c1c1e] px-4 py-2 text-white">
          <Users className="h-4 w-4" />
          <Share className="h-4 w-4" />
          <MoreHorizontal className="h-4 w-4" />
        </span>
      </div>

      <p className="text-[22px] font-bold tracking-tight text-white">{title}</p>

      <div className="mt-3 space-y-3 text-[15px] text-white/90">
        {groups.slice(0, 2).map((g) => (
          <div key={g.year} className="space-y-2">
            <p className="text-[15px] text-white/80">{g.year}</p>
            {g.items.slice(0, g.year === '2024' ? 2 : 7).map((item) => (
              <div key={item.id} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e5b82a] text-[10px] font-bold text-black">
                  ✓
                </span>
                <span className="truncate">
                  {item.text} {item.completed ? '✅' : ''}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black to-transparent" />
    </div>
  );
}

/** Vollformat-Vorschau von Slide 10 (Apple Karten) als Teaser links hinter Notizen */
export function AppleMapsPreviewCard() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[44px] bg-[#16181d] shadow-[0_24px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/15">
      <img
        src="/assets/images/europe-dark-map.webp"
        alt="Apple Karten Vorschau"
        draggable={false}
        className="h-full w-full object-cover opacity-85"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0b1726] via-[#0b1726]/70 to-transparent" />
    </div>
  );
}
