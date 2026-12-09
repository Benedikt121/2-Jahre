import { useEffect, useRef, useState } from 'react';
import { LayoutGroup } from 'motion/react';
import { STORY_CONFIG } from './config/storyConfig';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { AmbientShaderBackground } from './components/background/AmbientShaderBackground';
import { ProgressBar } from './components/ui/ProgressBar';
import { InstallScreen } from './components/slides/InstallScreen';
import { PinScreen } from './components/slides/PinScreen';
import { Slide01Intro } from './components/slides/Slide01Intro';
import { Slide02Overview } from './components/slides/Slide02Overview';
import { Slide03OnlineBegin } from './components/slides/Slide03OnlineBegin';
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
  const [discordCallActive, setDiscordCallActive] = useState(false);
  const [discordCallSeconds, setDiscordCallSeconds] = useState<number>(
    STORY_CONFIG.onlineBegin.discord.initialCallSeconds
  );
  const prevSlideIdRef = useRef<number>(slideId);
  const [slide3InitialPhase, setSlide3InitialPhase] = useState<1 | 2>(1);

  // Sobald Slide 1 einmal verlassen wurde, beim Zurückkehren direkt den finalen Sekunden-State zeigen
  useEffect(() => {
    if (phase === 'story' && slideId > 1 && !introCompleted) {
      setIntroCompleted(true);
    }
  }, [phase, slideId, introCompleted]);

  // Beim Zurückkehren von Slide 4 -> Slide 3 direkt in Phase 2 (Twitch + Discord) starten
  useEffect(() => {
    if (slideId === 3 && prevSlideIdRef.current > 3) {
      setSlide3InitialPhase(2);
      setDiscordCallActive(true);
    } else if (slideId === 3 && prevSlideIdRef.current < 3) {
      setSlide3InitialPhase(1);
    }
    prevSlideIdRef.current = slideId;
  }, [slideId]);

  // Durchlaufender Discord-Call-Timer (läuft nahtlos von Slide 3 Phase 2 in Slide 4 weiter)
  useEffect(() => {
    if (!discordCallActive) return;
    const id = window.setInterval(() => {
      setDiscordCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [discordCallActive]);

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

          <LayoutGroup>
            <div className="min-h-0 flex-1">
              {slideId === 1 ? (
                <Slide01Intro
                  onStart={handleUnlockAndStart}
                  initialCompleted={introCompleted}
                />
              ) : slideId === 2 ? (
                <Slide02Overview onNext={goNext} onPrev={goPrev} />
              ) : slideId === 3 ? (
                <Slide03OnlineBegin
                  initialPhase={slide3InitialPhase}
                  callSeconds={discordCallSeconds}
                  onDiscordEnter={() => setDiscordCallActive(true)}
                  onNext={goNext}
                  onPrev={goPrev}
                />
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
          </LayoutGroup>
        </div>
      )}
    </main>
  );
}

export default App;
