import { useCallback, useEffect, useState } from 'react';
import { STORY_CONFIG } from '../config/storyConfig';

export type AppPhase = 'install' | 'pin' | 'story';

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = window.navigator as NavigatorWithStandalone;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function getInitialNavState(): { phase: AppPhase; slideId: number } {
  const totalSlides = STORY_CONFIG.slides.length;

  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const slideParam = params.get('slide');
    const skipInstallParam = params.get('skipInstall');

    // Dev-Shortcut: ?slide=1..14 springt direkt auf die gewünschte Slide
    if (import.meta.env.DEV && slideParam) {
      const parsed = Number.parseInt(slideParam, 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= totalSlides) {
        return { phase: 'story', slideId: parsed };
      }
    }

    if (import.meta.env.DEV && skipInstallParam === '1') {
      return { phase: 'pin', slideId: 1 };
    }
  }

  if (!isRunningStandalone()) {
    return { phase: 'install', slideId: 1 };
  }

  return { phase: 'pin', slideId: 1 };
}

export function useStoryNav() {
  const initial = getInitialNavState();
  const [phase, setPhase] = useState<AppPhase>(initial.phase);
  const [slideId, setSlideId] = useState<number>(initial.slideId);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const totalSlides = STORY_CONFIG.slides.length;

  const goToSlide = useCallback(
    (targetId: number) => {
      const clamped = Math.min(totalSlides, Math.max(1, targetId));
      setPhase('story');
      setSlideId(clamped);
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    setSlideId((prev) => Math.min(totalSlides, prev + 1));
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setSlideId((prev) => Math.max(1, prev - 1));
  }, []);

  const skipInstall = useCallback(() => {
    setPhase('pin');
  }, []);

  const unlockPin = useCallback(() => {
    setPhase('story');
    setSlideId(1);
  }, []);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  // Desktop-Fallback: Tastatursteuerung (ArrowRight / ArrowLeft / Space)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (phase !== 'story') return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        togglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, goNext, goPrev, togglePause]);

  // URL im Dev-Modus synchron halten, damit Reloads auf derselben Slide bleiben
  useEffect(() => {
    if (!import.meta.env.DEV || phase !== 'story') return;
    const url = new URL(window.location.href);
    if (url.searchParams.get('slide') !== String(slideId)) {
      url.searchParams.set('slide', String(slideId));
      window.history.replaceState({}, '', url.toString());
    }
  }, [phase, slideId]);

  const currentSlide =
    STORY_CONFIG.slides.find((s) => s.id === slideId) ?? STORY_CONFIG.slides[0]!;

  return {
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
  };
}
