import { useEffect, useRef, useState } from 'react';
import { Lock, Share, Smartphone } from 'lucide-react';
import { STORY_CONFIG } from './config/storyConfig';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { ProgressBar } from './components/ui/ProgressBar';
import { SlidePlaceholderView } from './components/slides/SlidePlaceholderView';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { status: gyroStatus, requestPermission } = useGyroscope(containerRef);
  const {
    phase,
    slideId,
    totalSlides,
    currentSlide,
    isPaused,
    goNext,
    goPrev,
    goToSlide,
    skipInstall,
    unlockPin,
    togglePause,
  } = useStoryNav();

  const [isMuted, setIsMuted] = useState(false);
  const [pinInput, setPinInput] = useState('');

  // Kapitel-Audio beim Slide-Wechsel sanft überblenden (sobald Audio entsperrt)
  useEffect(() => {
    if (phase !== 'story' || !audioManager.isUnlocked()) return;
    audioManager.playTrack(currentSlide.audioTrack);
  }, [phase, currentSlide.audioTrack]);

  const handleUnlockAndStart = async () => {
    // Wichtig für iOS Safari: requestPermission() muss synchron im Tap-Handler starten (vor jedem await)
    const gyroPromise = requestPermission();
    const audioPromise = audioManager.unlock();
    await Promise.all([gyroPromise, audioPromise]);
    goNext();
  };

  const handleToggleMute = () => {
    const nextMuted = audioManager.toggleMute();
    setIsMuted(nextMuted);
  };

  const handlePinChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, STORY_CONFIG.pinCode.length);
    setPinInput(digitsOnly);
    if (digitsOnly === STORY_CONFIG.pinCode) {
      unlockPin();
    }
  };

  const [bgFrom, bgTo] = currentSlide.gradient;

  return (
    <main
      ref={containerRef}
      className="relative flex h-dvh w-full flex-col overflow-hidden text-zinc-50 transition-colors duration-700"
      style={{
        backgroundImage: `radial-gradient(circle at 20% 15%, ${bgFrom}, transparent 65%), linear-gradient(160deg, ${bgFrom} 0%, ${bgTo} 55%, #09090b 100%)`,
      }}
    >
      {/* Pre-Roll 0a: Install-Check (nur wenn nicht im Standalone-Modus) */}
      {phase === 'install' && (
        <section className="flex h-full w-full flex-col items-center justify-between px-6 pb-safe pt-safe text-center">
          <div className="pt-4 text-xs font-medium uppercase tracking-[0.2em] text-white/50">
            iOS PWA · Vollbild-Modus
          </div>

          <div className="mx-auto max-w-xs space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-white/15 bg-white/10 backdrop-blur-md">
              <Smartphone className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Zum Home-Bildschirm hinzufügen
            </h1>
            <p className="text-sm leading-relaxed text-white/75">
              Tippe unten auf{' '}
              <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-1.5 py-0.5 font-medium text-white">
                <Share className="h-3.5 w-3.5" /> Teilen
              </span>{' '}
              → <strong>Zum Home-Bildschirm</strong>, um dein Geschenk im Vollbild
              auszupacken.
            </p>
          </div>

          <div className="w-full max-w-xs pb-2">
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={skipInstall}
                className="w-full rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-medium text-white/85 backdrop-blur-md transition active:scale-95"
              >
                Dev-Skip: Weiter zum PIN-Screen
              </button>
            )}
          </div>
        </section>
      )}

      {/* Pre-Roll 0b: Minimalistischer PIN-Screen (Grundgerüst) */}
      {phase === 'pin' && (
        <section className="flex h-full w-full flex-col items-center justify-between px-6 pb-safe pt-safe text-center">
          <div className="pt-4 text-xs font-medium uppercase tracking-[0.2em] text-white/50">
            Pre-Roll · PIN
          </div>

          <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              <Lock className="h-6 w-6 text-white/90" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold">PIN eingeben</h1>
              <p className="text-xs text-white/60">
                Unser Datum (TTMM) – Platzhalter-PIN im Grundgerüst: {STORY_CONFIG.pinCode}
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => handlePinChange(e.target.value)}
              placeholder="••••"
              aria-label="PIN"
              className="tabular-nums w-44 rounded-2xl border border-white/20 bg-black/30 px-4 py-3 text-center text-2xl tracking-[0.5em] text-white outline-none focus:border-white/60"
            />
          </div>

          <div className="w-full max-w-xs pb-2">
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() => goToSlide(1)}
                className="w-full rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-medium text-white/85 backdrop-blur-md transition active:scale-95"
              >
                Dev-Skip: Direkt zu Slide 1 (?slide=1)
              </button>
            )}
          </div>
        </section>
      )}

      {/* Story-Bühne (Slides 1–14) */}
      {phase === 'story' && (
        <div className="flex h-full w-full flex-col">
          <header className="px-4 pt-safe">
            <ProgressBar
              total={totalSlides}
              current={slideId}
              onSelect={goToSlide}
            />
          </header>

          <div className="min-h-0 flex-1">
            <SlidePlaceholderView
              slide={currentSlide}
              totalSlides={totalSlides}
              isPaused={isPaused}
              isMuted={isMuted}
              gyroStatus={gyroStatus}
              onPrev={goPrev}
              onNext={goNext}
              onTogglePause={togglePause}
              onToggleMute={handleToggleMute}
              onUnlockSensors={handleUnlockAndStart}
            />
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
