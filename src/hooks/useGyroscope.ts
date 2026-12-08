import { useCallback, useEffect, useRef, useState } from 'react';

type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export type GyroStatus = 'idle' | 'gyro' | 'mouse' | 'denied' | 'no-https';

interface UseGyroscopeOptions {
  /** Glättungsfaktor pro Frame (0.05 – 0.25) */
  lerpFactor?: number;
  /** Maximaler Neigungswinkel in Grad für volle Auslenkung (-1..1) */
  maxTiltDeg?: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Liest Gyroskop-Daten (DeviceOrientationEvent) mit Nullpunkt-Kalibrierung (Zeroing)
 * und Tiefpass-Glättung (lerp). Schreibt die Werte per requestAnimationFrame direkt
 * in CSS Custom Properties (--rx, --ry, --px, --py) ohne React-Re-Renders.
 * Auf Desktop-Geräten greift automatisch ein normalisierter Maus-Fallback.
 */
export function useGyroscope(
  targetRef: React.RefObject<HTMLElement | null>,
  options: UseGyroscopeOptions = {}
) {
  const { lerpFactor = 0.12, maxTiltDeg = 25 } = options;
  const [status, setStatus] = useState<GyroStatus>('idle');

  const target = useRef({ rx: 0, ry: 0, px: 0.5, py: 0.5 });
  const current = useRef({ rx: 0, ry: 0, px: 0.5, py: 0.5 });
  const zeroPoint = useRef<{ beta: number; gamma: number } | null>(null);
  const usingGyro = useRef(false);

  const recalibrate = useCallback(() => {
    zeroPoint.current = null;
  }, []);

  const requestPermission = useCallback(async (): Promise<GyroStatus> => {
    if (typeof window === 'undefined') {
      setStatus('mouse');
      return 'mouse';
    }

    if (!window.isSecureContext) {
      setStatus('no-https');
      return 'no-https';
    }

    if (!('DeviceOrientationEvent' in window)) {
      setStatus('mouse');
      return 'mouse';
    }

    const OrientationEvent =
      window.DeviceOrientationEvent as DeviceOrientationEventWithPermission;

    if (typeof OrientationEvent.requestPermission === 'function') {
      try {
        const result = await OrientationEvent.requestPermission();
        if (result === 'granted') {
          usingGyro.current = true;
          zeroPoint.current = null;
          setStatus('gyro');
          return 'gyro';
        }
        setStatus('denied');
        return 'denied';
      } catch {
        setStatus('denied');
        return 'denied';
      }
    }

    // Android / Browser ohne explizite Permission-API: aktivieren, Fallback bleibt Maus
    setStatus('mouse');
    return 'mouse';
  }, []);

  useEffect(() => {
    let rafId = 0;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;

      if (!usingGyro.current) {
        usingGyro.current = true;
        setStatus('gyro');
      }

      if (!zeroPoint.current) {
        zeroPoint.current = { beta: event.beta, gamma: event.gamma };
      }

      const dBeta = event.beta - zeroPoint.current.beta;
      const dGamma = event.gamma - zeroPoint.current.gamma;

      const rx = clamp(dBeta / maxTiltDeg, -1, 1);
      const ry = clamp(dGamma / maxTiltDeg, -1, 1);

      target.current.rx = rx;
      target.current.ry = ry;
      target.current.px = (ry + 1) * 0.5;
      target.current.py = (rx + 1) * 0.5;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (usingGyro.current) return;
      if (event.pointerType === 'touch') return;

      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = clamp(event.clientX / w, 0, 1);
      const ny = clamp(event.clientY / h, 0, 1);

      target.current.px = nx;
      target.current.py = ny;
      target.current.ry = (nx - 0.5) * 2;
      target.current.rx = (ny - 0.5) * 2;
    };

    const handlePointerLeave = () => {
      if (usingGyro.current) return;
      target.current.rx = 0;
      target.current.ry = 0;
      target.current.px = 0.5;
      target.current.py = 0.5;
    };

    const tick = () => {
      const c = current.current;
      const t = target.current;

      c.rx += (t.rx - c.rx) * lerpFactor;
      c.ry += (t.ry - c.ry) * lerpFactor;
      c.px += (t.px - c.px) * lerpFactor;
      c.py += (t.py - c.py) * lerpFactor;

      const el = targetRef.current ?? document.documentElement;
      el.style.setProperty('--rx', c.rx.toFixed(4));
      el.style.setProperty('--ry', c.ry.toFixed(4));
      el.style.setProperty('--px', c.px.toFixed(4));
      el.style.setProperty('--py', c.py.toFixed(4));

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('deviceorientation', handleOrientation, true);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [lerpFactor, maxTiltDeg, targetRef]);

  return {
    status,
    requestPermission,
    recalibrate,
  };
}
