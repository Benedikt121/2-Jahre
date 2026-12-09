import { useEffect, useRef, useState } from 'react';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { AmbientShaderBackground } from './components/background/AmbientShaderBackground';
import { ProgressBar } from './components/ui/ProgressBar';
import { InstallScreen } from './components/slides/InstallScreen';
import { PinScreen } from './components/slides/PinScreen';
import { Slide01Intro } from './components/slides/Slide01Intro';
import { Slide02Overview } from './components/slides/Slide02Overview';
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
  const [introCompleted, setIntroCompleted] = useState(false);

  // Sobald Slide 1 einmal verlassen wurde, beim Zurückkehren direkt den finalen Sekunden-State zeigen
  useEffect(() => {
    if (phase === 'story' && slideId > 1 && !introCompleted) {
      setIntroCompleted(true);
    }
  }, [phase, slideId, introCompleted]);

  // Kapitel-Audio beim Slide-Wechsel sanft überblenden (sobald Audio entsperrt)
  useEffect(() => {
    if (phase !== 'story' || !audioManager.isUnlocked()) return;
    audioManager.playTrack(currentSlide.audioTrack);
  }, [phase, currentSlide.audioTrack]);

  const handleUnlockAndStart = async () => {
    setIntroCompleted(true);
    // Wichtig für iOS Safari: requestPermission() muss synchron im Tap-Handler starten (vor jedem await)
    const gyroPromise = requestPermission();
    const audioPromise = audioManager.unlock();
    const fadeDelay = new Promise<void>((resolve) =>
      window.setTimeout(resolve, 360)
    );
    await Promise.all([gyroPromise, audioPromise, fadeDelay]);
    goNext();
  };

  const handleToggleMute = () => {
    const nextMuted = audioManager.toggleMute();
    setIsMuted(nextMuted);
  };

  return (
    <main
      ref={containerRef}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-zinc-950 text-zinc-50"
    >
      {/* Animierter WebGL-Aurora-Hintergrund für alle Story-Slides (auf Slide 1 stark gedimmt) */}
      {phase === 'story' && (
        <AmbientShaderBackground
          colors={currentSlide.gradient}
          dimmed={slideId === 1}
          gyroSourceRef={containerRef}
        />
      )}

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
        <div className="relative z-10 flex h-full w-full flex-col">
          {slideId > 1 && (
            <header className="px-4 pt-safe">
              <ProgressBar
                total={totalSlides}
                current={slideId}
                onSelect={goToSlide}
              />
            </header>
          )}

          <div className="min-h-0 flex-1">
            {slideId === 1 ? (
              <Slide01Intro
                onStart={handleUnlockAndStart}
                initialCompleted={introCompleted}
              />
            ) : slideId === 2 ? (
              <Slide02Overview onNext={goNext} onPrev={goPrev} />
            ) : (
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
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
