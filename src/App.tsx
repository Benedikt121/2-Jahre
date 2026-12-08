import { useEffect, useRef, useState } from 'react';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { ProgressBar } from './components/ui/ProgressBar';
import { InstallScreen } from './components/slides/InstallScreen';
import { PinScreen } from './components/slides/PinScreen';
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

  const [bgFrom, bgTo] = currentSlide.gradient;

  return (
    <main
      ref={containerRef}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-zinc-950 text-zinc-50 transition-colors duration-700"
      style={
        phase === 'story'
          ? {
              backgroundImage: `radial-gradient(circle at 20% 15%, ${bgFrom}, transparent 65%), linear-gradient(160deg, ${bgFrom} 0%, ${bgTo} 55%, #09090b 100%)`,
            }
          : undefined
      }
    >
      {/* Pre-Roll 0a: Install-Check (nur wenn nicht im Standalone-Modus) */}
      {phase === 'install' && <InstallScreen onDevSkip={skipInstall} />}

      {/* Pre-Roll 0b: Schlichter 6-stelliger PIN-Screen */}
      {phase === 'pin' && (
        <PinScreen
          onSuccess={unlockPin}
          onDevSkip={() => goToSlide(1)}
        />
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
