import { useState } from 'react';

interface InstallScreenProps {
  onDevSkip?: () => void;
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return true;
  const ua = navigator.userAgent;
  const isIos =
    /iP(hone|ad|od)/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isOtherBrowser =
    /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Instagram|FBAN|FBAV|WhatsApp|Line|Snapchat|TikTok|GSA/i.test(
      ua
    );
  const isSafari = /Safari/i.test(ua) && !isOtherBrowser;
  return isIos && isSafari;
}

/** Echtes iOS Safari Seitenmenü-Symbol (links neben der URL-Leiste) */
function IosPageMenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="16" height="6" rx="1.5" />
      <line x1="4" y1="14.5" x2="20" y2="14.5" />
      <line x1="4" y1="19" x2="14" y2="19" />
    </svg>
  );
}

/** Echtes iOS Teilen-Symbol (SF Symbol: square.and.arrow.up) */
function IosShareIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m8 7 4-4 4 4" />
      <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </svg>
  );
}

/** Echtes iOS Zum-Home-Bildschirm-Symbol (SF Symbol: plus.app) */
function IosAddToHomeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <line x1="12" y1="8.5" x2="12" y2="15.5" />
      <line x1="8.5" y1="12" x2="15.5" y2="12" />
    </svg>
  );
}

/**
 * Pre-Roll 0a: Schlichter Install-Hinweis im Stil der PIN-Eingabe.
 * Zeigt in anderen Browsern „bitte in safari öffnen :))“ und in iOS Safari
 * die 3-schrittige Anleitung zum Hinzufügen auf den Home-Bildschirm.
 */
export function InstallScreen({ onDevSkip }: InstallScreenProps) {
  const [devForceSafari, setDevForceSafari] = useState(false);
  const inSafari = isIosSafari() || (import.meta.env.DEV && devForceSafari);

  return (
    <section className="relative flex h-full w-full flex-col items-center justify-between bg-zinc-950 px-6 pb-safe pt-safe text-zinc-100">
      <div className="h-4" aria-hidden="true" />

      {!inSafari ? (
        <div className="mx-auto flex w-full max-w-xs flex-col items-center text-center">
          <p className="text-lg font-medium tracking-tight text-zinc-100">
            bitte in safari öffnen :))
          </p>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-xs flex-col gap-3">
          <div className="mb-2 text-center">
            <h1 className="text-lg font-medium tracking-tight text-zinc-100">
              Zum Home-Bildschirm hinzufügen
            </h1>
            <p className="mt-1 text-xs text-white/45">
              Danach Geschenk über die neue App auf dem Home-Bildschirm starten :)).
            </p>
          </div>

          <ol className="flex flex-col gap-2.5">
            <li className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-white/[0.02] px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-zinc-100">
                <IosPageMenuIcon />
              </span>
              <div className="min-w-0 text-left">
                <p className="tabular-nums text-[11px] text-white/40">
                  Schritt 1
                </p>
                <p className="text-sm text-zinc-100">
                  Unten links neben der URL tippen
                </p>
              </div>
            </li>

            <li className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-white/[0.02] px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-zinc-100">
                <IosShareIcon />
              </span>
              <div className="min-w-0 text-left">
                <p className="tabular-nums text-[11px] text-white/40">
                  Schritt 2
                </p>
                <p className="text-sm text-zinc-100">
                  Auf <span className="font-medium">Teilen</span> tippen
                </p>
              </div>
            </li>

            <li className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-white/[0.02] px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-zinc-100">
                <IosAddToHomeIcon />
              </span>
              <div className="min-w-0 text-left">
                <p className="tabular-nums text-[11px] text-white/40">
                  Schritt 3
                </p>
                <p className="text-sm text-zinc-100">
                  <span className="font-medium">Zum Home-Bildschirm</span> wählen
                </p>
              </div>
            </li>
          </ol>
        </div>
      )}

      <div className="flex w-full max-w-xs flex-col items-center gap-1 pb-2">
        {import.meta.env.DEV && !isIosSafari() && (
          <button
            type="button"
            onClick={() => setDevForceSafari((v) => !v)}
            className="rounded-full px-3 py-1 text-[11px] text-white/35 transition hover:text-white/65"
          >
            {devForceSafari
              ? 'Dev: Nicht-Safari-Hinweis anzeigen'
              : 'Dev: Safari-Anleitung anzeigen'}
          </button>
        )}
        {import.meta.env.DEV && onDevSkip && (
          <button
            type="button"
            onClick={onDevSkip}
            className="rounded-full px-3 py-1.5 text-[11px] text-white/35 transition hover:text-white/65"
          >
            Dev-Skip → PIN
          </button>
        )}
      </div>
    </section>
  );
}
