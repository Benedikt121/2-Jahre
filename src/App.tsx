import { useEffect, useRef, useState } from 'react';
import { LayoutGroup } from 'motion/react';
import { STORY_CONFIG } from './config/storyConfig';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { AmbientShaderBackground } from './components/background/AmbientShaderBackground';
import { ProgressBar } from './components/ui/ProgressBar';
import { preloadMinecraftAssets } from './components/ui/MinecraftScene3D';
import { InstallScreen } from './components/slides/InstallScreen';
import { PinScreen } from './components/slides/PinScreen';
import { Slide01Intro } from './components/slides/Slide01Intro';
import { Slide02Overview } from './components/slides/Slide02Overview';
import { Slide03OnlineBegin } from './components/slides/Slide03OnlineBegin';
import { Slide04Minecraft } from './components/slides/Slide04Minecraft';
import { Slide05Berlin } from './components/slides/Slide05Berlin';
import { Slide06DayOne } from './components/slides/Slide06DayOne';
import { Slide07MessagesCalls } from './components/slides/Slide07MessagesCalls';
import { Slide08Commute, type CommuteStep } from './components/slides/Slide08Commute';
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
  const [dayOneCompleted, setDayOneCompleted] = useState(false);
  const [discordCallActive, setDiscordCallActive] = useState(false);
  const [discordCallSeconds, setDiscordCallSeconds] = useState<number>(
    STORY_CONFIG.onlineBegin.discord.initialCallSeconds
  );
  const hasFastForwardedCallRef = useRef<boolean>(false);
  const prevSlideIdRef = useRef<number>(slideId);
  const [slide3InitialPhase, setSlide3InitialPhase] = useState<1 | 2>(1);
  const [slide7InitialPhase, setSlide7InitialPhase] = useState<1 | 2 | 3 | 4>(1);
  const [slide8InitialStep, setSlide8InitialStep] = useState<CommuteStep>('rides');

  // Sobald Slide 1 einmal verlassen wurde, beim Zurückkehren direkt den finalen Sekunden-State zeigen
  // und alle Minecraft-Texturen + Skins für Slide 4 vorab in den Speicher laden
  useEffect(() => {
    if (phase === 'story' && slideId > 1) {
      if (!introCompleted) {
        setIntroCompleted(true);
      }
      preloadMinecraftAssets([
        `/assets/${STORY_CONFIG.minecraft.skins.bene}`,
        `/assets/${STORY_CONFIG.minecraft.skins.tati}`,
        `/assets/${STORY_CONFIG.dayOne.photo}`,
        `/assets/${STORY_CONFIG.dayOne.arenaPhoto}`,
      ]);
    }
  }, [phase, slideId, introCompleted]);

  // Beim Zurückkehren von Slide 4 -> Slide 3 direkt in Phase 2 (Twitch + Discord) starten
  // Auf Slide 4: Call-Timer symbolisch für die langen Nächte sanft von 00:14:xx auf 05:47:xx hochrasen lassen
  useEffect(() => {
    let rafId = 0;

    if (slideId === 3 && prevSlideIdRef.current > 3) {
      setSlide3InitialPhase(2);
      setDiscordCallActive(true);
    } else if (slideId === 3 && prevSlideIdRef.current < 3) {
      setSlide3InitialPhase(1);
    } else if (slideId === 4) {
      setDiscordCallActive(true);
      const target = STORY_CONFIG.onlineBegin.discord.minecraftTargetCallSeconds;
      if (!hasFastForwardedCallRef.current && discordCallSeconds < target) {
        hasFastForwardedCallRef.current = true;
        const startVal = discordCallSeconds;
        const durationMs = 2400;
        const startTs = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - startTs) / durationMs);
          // Ease-in-out für natürliches Zeitraffer-Gefühl
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          setDiscordCallSeconds(Math.round(startVal + (target - startVal) * eased));
          if (p < 1) {
            rafId = window.requestAnimationFrame(step);
          }
        };
        rafId = window.requestAnimationFrame(step);
      }
    } else if (slideId === 7 && prevSlideIdRef.current > 7) {
      setSlide7InitialPhase(4);
    } else if (slideId === 7 && prevSlideIdRef.current < 7) {
      setSlide7InitialPhase(1);
    } else if (slideId === 8 && prevSlideIdRef.current > 8) {
      setSlide8InitialStep('summary');
    } else if (slideId === 8 && prevSlideIdRef.current < 8) {
      setSlide8InitialStep('rides');
    }
    prevSlideIdRef.current = slideId;

    return () => {
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
              ) : slideId === 4 ? (
                <Slide04Minecraft
                  callSeconds={discordCallSeconds}
                  gyroSourceRef={containerRef}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 5 ? (
                <Slide05Berlin onNext={goNext} onPrev={goPrev} />
              ) : slideId === 6 ? (
                <Slide06DayOne
                  initialCompleted={dayOneCompleted}
                  onIntroComplete={() => setDayOneCompleted(true)}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 7 ? (
                <Slide07MessagesCalls
                  initialPhase={slide7InitialPhase}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 8 ? (
                <Slide08Commute
                  initialStep={slide8InitialStep}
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
