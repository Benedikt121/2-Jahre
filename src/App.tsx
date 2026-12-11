import { useEffect, useRef, useState } from 'react';
import { LayoutGroup } from 'motion/react';
import {
  DEFAULT_EMPTY_ROOM_STATE,
  STORY_CONFIG,
  type BoosterPackConfig,
  type RoomState,
  type TripStopConfig,
} from './config/storyConfig';
import { audioManager } from './services/audioManager';
import { useGyroscope } from './hooks/useGyroscope';
import { useStoryNav } from './hooks/useStoryNav';
import { AmbientShaderBackground } from './components/background/AmbientShaderBackground';
import { ProgressBar } from './components/ui/ProgressBar';
import { preloadMinecraftAssets } from './components/ui/MinecraftScene3D';
import { preloadAppleMapKit } from './components/ui/EuropeAppleMap';
import { preloadTurntableModels } from './components/ui/TurntableScene3D';

const preloadedTripImages = new Map<string, HTMLImageElement>();

function preloadTripPhotos(): void {
  for (const stop of STORY_CONFIG.trips.stops) {
    for (const relPath of stop.photos) {
      const url = `/assets/${relPath}`;
      if (preloadedTripImages.has(url)) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
      preloadedTripImages.set(url, img);
    }
  }
}
import { InstallScreen } from './components/slides/InstallScreen';
import { PinScreen } from './components/slides/PinScreen';
import { Slide01Intro } from './components/slides/Slide01Intro';
import { Slide02Overview } from './components/slides/Slide02Overview';
import { Slide03OnlineBegin } from './components/slides/Slide03OnlineBegin';
import { Slide04Minecraft } from './components/slides/Slide04Minecraft';
import { Slide05Berlin } from './components/slides/Slide05Berlin';
import { Slide06DayOne } from './components/slides/Slide06DayOne';
import { Slide07MessagesCalls } from './components/slides/Slide07MessagesCalls';
import { Slide08Commute } from './components/slides/Slide08Commute';
import { Slide09ConcertsNotes } from './components/slides/Slide09ConcertsNotes';
import { Slide10Trips } from './components/slides/Slide10Trips';
import { Slide11BoosterPacks } from './components/slides/Slide11BoosterPacks';
import { Slide12Turntable } from './components/slides/Slide12Turntable';
import { Slide13Apartment } from './components/slides/Slide13Apartment';
import { Slide14Finale } from './components/slides/Slide14Finale';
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
  const [tripsCompleted, setTripsCompleted] = useState(false);
  const [unlockedTripIds, setUnlockedTripIds] = useState<TripStopConfig['id'][]>(
    []
  );
  const [openedBoosterPacks, setOpenedBoosterPacks] = useState<
    BoosterPackConfig['id'][]
  >([]);
  const [apartmentRoom, setApartmentRoom] = useState<RoomState>(
    DEFAULT_EMPTY_ROOM_STATE
  );
  const [maxVisitedSlide, setMaxVisitedSlide] = useState<number>(slideId);
  const [turntablePalette, setTurntablePalette] = useState<
    readonly [string, string, string] | null
  >(null);
  const [discordCallActive, setDiscordCallActive] = useState(false);
  const [discordCallSeconds, setDiscordCallSeconds] = useState<number>(
    STORY_CONFIG.onlineBegin.discord.initialCallSeconds
  );
  const hasFastForwardedCallRef = useRef<boolean>(false);
  const prevSlideIdRef = useRef<number>(slideId);
  // Synchron beim Render ermitteln, ob wir von einer späteren Slide zurückspringen (verhindert Stale-State beim Mount)
  const enteredFromAhead = prevSlideIdRef.current > slideId;

  // Höchste besuchte Slide für die Progress-Bar tracken (kein Spoilern späterer Slides)
  useEffect(() => {
    if (phase === 'story') {
      setMaxVisitedSlide((prev) => Math.max(prev, slideId));
    }
  }, [phase, slideId]);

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
        '/assets/images/europe-dark-map.webp',
      ]);
      if (slideId >= 7) {
        preloadTripPhotos();
      }
      if (slideId >= 8) {
        preloadAppleMapKit(import.meta.env.VITE_APPLE_MAPKIT_TOKEN);
      }
      if (slideId >= 10) {
        preloadTurntableModels();
      }
    }
  }, [phase, slideId, introCompleted]);

  // Beim Zurückkehren von Slide 4 -> Slide 3 direkt in Phase 2 (Twitch + Discord) starten
  // Auf Slide 4: Call-Timer symbolisch für die langen Nächte sanft von 00:14:xx auf 05:47:xx hochrasen lassen
  useEffect(() => {
    let rafId = 0;

    if (slideId === 3 && prevSlideIdRef.current > 3) {
      setDiscordCallActive(true);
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
    if (phase !== 'story') {
      audioManager.stopTrack(300);
      return;
    }
    if (!audioManager.isUnlocked()) return;
    audioManager.playTrack(currentSlide.audioTrack);
  }, [phase, slideId, currentSlide.audioTrack]);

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
          colors={
            slideId === 12 && turntablePalette
              ? turntablePalette
              : currentSlide.gradient
          }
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
            <header
              className="pointer-events-auto absolute inset-x-0 top-0 z-40 px-4"
              style={{
                paddingTop: 'max(0.35rem, calc(var(--safe-top) - 10px))',
              }}
            >
              <ProgressBar
                total={totalSlides}
                current={slideId}
                maxVisited={maxVisitedSlide}
                onSelect={goToSlide}
              />
            </header>
          )}

          <LayoutGroup>
            <div
              className="min-h-0 flex-1"
              style={
                slideId > 1 && slideId !== 9 && slideId !== 10
                  ? {
                      paddingTop:
                        'calc(max(0.75rem, var(--safe-top)) + 14px)',
                    }
                  : undefined
              }
            >
              {slideId === 1 ? (
                <Slide01Intro
                  onStart={handleUnlockAndStart}
                  initialCompleted={introCompleted}
                />
              ) : slideId === 2 ? (
                <Slide02Overview onNext={goNext} onPrev={goPrev} />
              ) : slideId === 3 ? (
                <Slide03OnlineBegin
                  initialPhase={enteredFromAhead ? 2 : 1}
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
                  initialPhase={enteredFromAhead ? 4 : 1}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 8 ? (
                <Slide08Commute
                  initialStep={enteredFromAhead ? 'summary' : 'rides'}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 9 ? (
                <Slide09ConcertsNotes
                  initialView={enteredFromAhead ? 'notes' : 'switcher'}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 10 ? (
                <Slide10Trips
                  initialStage={
                    enteredFromAhead || tripsCompleted ? 'overview' : 'intro'
                  }
                  initialUnlockedIds={unlockedTripIds}
                  onStopUnlocked={(id) =>
                    setUnlockedTripIds((prev) =>
                      prev.includes(id) ? prev : [...prev, id]
                    )
                  }
                  onComplete={() => setTripsCompleted(true)}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 11 ? (
                <Slide11BoosterPacks
                  initialCompleted={enteredFromAhead}
                  initialOpenedIds={openedBoosterPacks}
                  onPackOpened={(id) =>
                    setOpenedBoosterPacks((prev) =>
                      prev.includes(id) ? prev : [...prev, id]
                    )
                  }
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 12 ? (
                <Slide12Turntable
                  initialSkipIntro={enteredFromAhead}
                  gyroSourceRef={containerRef}
                  onPaletteChange={setTurntablePalette}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 13 ? (
                <Slide13Apartment
                  roomState={apartmentRoom}
                  onRoomStateChange={setApartmentRoom}
                  initialSkipIntro={enteredFromAhead}
                  onNext={goNext}
                  onPrev={goPrev}
                />
              ) : slideId === 14 ? (
                <Slide14Finale onPrev={goPrev} />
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
