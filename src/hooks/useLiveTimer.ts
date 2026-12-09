import { useEffect, useState } from 'react';
import { STORY_CONFIG } from '../config/storyConfig';

export interface LiveTimerValues {
  totalSeconds: number;
  totalMinutes: number;
  totalHours: number;
  totalDays: number;
  totalWeeks: number;
  approxMonths: number;
  approxYears: number;
}

const START_MS = new Date(STORY_CONFIG.anniversaryStartIso).getTime();

function computeElapsed(nowMs: number): LiveTimerValues {
  const diffMs = Math.max(0, nowMs - START_MS);
  const totalSeconds = Math.floor(diffMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const totalWeeks = Math.floor(totalDays / 7);
  const approxMonths = Math.floor(totalDays / 30.4375);
  const approxYears = Math.floor(totalDays / 365.25);

  return {
    totalSeconds,
    totalMinutes,
    totalHours,
    totalDays,
    totalWeeks,
    approxMonths,
    approxYears,
  };
}

/**
 * Live-Berechnung der gemeinsamen Zeit seit 2024-12-13T00:00:00+01:00.
 */
export function useLiveTimer(intervalMs = 1000): LiveTimerValues {
  const [values, setValues] = useState<LiveTimerValues>(() =>
    computeElapsed(Date.now())
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setValues(computeElapsed(Date.now()));
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [intervalMs]);

  return values;
}
