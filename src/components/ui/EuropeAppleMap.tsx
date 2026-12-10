import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Bus, Plane, TrainFront } from 'lucide-react';
import type { TripStopConfig } from '../../config/storyConfig';

interface HomePoint {
  name: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
}

interface EuropeAppleMapProps {
  home: HomePoint;
  stops: readonly TripStopConfig[];
  /** Aktuell fokussierter Stop (null = Gesamtübersicht / Start) */
  activeStopId: TripStopConfig['id'] | null;
  /** Welche Stops bereits besucht/freigeschaltet sind */
  unlockedIds: readonly TripStopConfig['id'][];
  /** Ob gerade eine Route animiert wird */
  isTraveling: boolean;
  /** Ob die Kamera erst wieder zurück nach Stuttgart schwenkt, bevor die nächste Route startet */
  isReturningHome?: boolean;
  /** Ob das Bottom-Sheet offen ist (schiebt Ziel sauber in die obere freie Kartenhälfte) */
  sheetOpen: boolean;
  onSelectStop: (stopId: TripStopConfig['id']) => void;
}

/* -------------------------------------------------------------------------- */
/*  Minimale Typisierung für Apple MapKit JS v5 (cdn.apple-mapkit.com)        */
/* -------------------------------------------------------------------------- */
interface MapKitCoordinate {
  latitude: number;
  longitude: number;
}

interface MapKitOverlay {
  points: MapKitCoordinate[];
  style: unknown;
}

interface MapKitAnnotation {
  coordinate: MapKitCoordinate;
  selected?: boolean;
  addEventListener: (event: string, cb: () => void) => void;
}

interface MapKitMapInstance {
  region: unknown;
  setRegionAnimated: (region: unknown, animated?: boolean) => void;
  addAnnotations: (annotations: MapKitAnnotation[]) => void;
  removeAnnotations: (annotations: MapKitAnnotation[]) => void;
  addOverlay: (overlay: MapKitOverlay) => void;
  removeOverlay: (overlay: MapKitOverlay) => void;
  destroy: () => void;
}

interface AppleMapKitGlobal {
  init: (opts: {
    authorizationCallback: (done: (token: string) => void) => void;
    language?: string;
  }) => void;
  Coordinate: new (lat: number, lon: number) => MapKitCoordinate;
  CoordinateSpan: new (latDelta: number, lonDelta: number) => unknown;
  CoordinateRegion: new (center: MapKitCoordinate, span: unknown) => unknown;
  Style: new (opts: Record<string, unknown>) => unknown;
  PolylineOverlay: new (
    points: MapKitCoordinate[],
    opts?: { style?: unknown }
  ) => MapKitOverlay;
  MarkerAnnotation: new (
    coord: MapKitCoordinate,
    opts?: Record<string, unknown>
  ) => MapKitAnnotation;
  FeatureVisibility: {
    Hidden: string;
    Visible: string;
    Adaptive: string;
  };
  Map: {
    new (container: HTMLElement, opts?: Record<string, unknown>): MapKitMapInstance;
    ColorSchemes: { Dark: string; Light: string };
    MapTypes: { Standard: string; MutedStandard: string; Hybrid: string; Satellite: string };
  };
}

declare global {
  interface Window {
    mapkit?: AppleMapKitGlobal;
  }
}

let mapKitLoadPromise: Promise<AppleMapKitGlobal> | null = null;
let mapKitInitialized = false;

export function preloadAppleMapKit(token?: string) {
  const clean = token?.trim();
  if (!clean) return;
  loadAppleMapKit(clean).catch(() => {});
}

function loadAppleMapKit(token: string): Promise<AppleMapKitGlobal> {
  if (window.mapkit && mapKitInitialized) {
    return Promise.resolve(window.mapkit);
  }
  if (mapKitLoadPromise) return mapKitLoadPromise;

  mapKitLoadPromise = new Promise<AppleMapKitGlobal>((resolve, reject) => {
    const finishInit = () => {
      const mk = window.mapkit;
      if (!mk) {
        reject(new Error('MapKit JS global missing'));
        return;
      }
      if (!mapKitInitialized) {
        mk.init({
          authorizationCallback: (done) => done(token),
          language: 'de',
        });
        mapKitInitialized = true;
      }
      resolve(mk);
    };

    if (window.mapkit) {
      finishInit();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onload = finishInit;
    script.onerror = () => {
      mapKitLoadPromise = null;
      reject(new Error('MapKit JS script failed to load'));
    };
    document.head.appendChild(script);
  });

  return mapKitLoadPromise;
}

/** Berechnet die exakte Position (lat, lon) entlang der geschwungenen Route bei t ∈ [0, 1] */
function sampleCurvedPoint(
  home: HomePoint,
  stop: TripStopConfig,
  t: number
): { lat: number; lon: number } {
  const midLat = (home.lat + stop.lat) / 2;
  const midLon = (home.lon + stop.lon) / 2;
  const ctrlLat =
    stop.id === 'strassburg'
      ? midLat + 0.16
      : stop.id === 'hamburg'
        ? midLat + 0.15
        : midLat + 0.55;
  const ctrlLon =
    stop.id === 'strassburg'
      ? midLon
      : stop.id === 'hamburg'
        ? midLon - 0.75
        : midLon + 1.65;

  const inv = 1 - t;
  return {
    lat: inv * inv * home.lat + 2 * inv * t * ctrlLat + t * t * stop.lat,
    lon: inv * inv * home.lon + 2 * inv * t * ctrlLon + t * t * stop.lon,
  };
}

/** Erzeugt eine sanft geschwungene GPS-Kurve (quadratische Bezier) zwischen Start & Ziel */
function buildCurvedCoords(
  mk: AppleMapKitGlobal,
  home: HomePoint,
  stop: TripStopConfig,
  steps = 48
): MapKitCoordinate[] {
  const coords: MapKitCoordinate[] = [];
  for (let i = 0; i <= steps; i++) {
    const pt = sampleCurvedPoint(home, stop, i / steps);
    coords.push(new mk.Coordinate(pt.lat, pt.lon));
  }
  return coords;
}

/** Berechnet die optimale Apple-Maps-Kameraregion:
 * - Während isTraveling: weiter Schwenk entlang der Route von Stuttgart Richtung Ziel
 * - Nach Ankunft (sheetOpen): naher Stadt-Zoom direkt auf den Zielort (obere Kartenhälfte über dem Sheet)
 * - Übersicht (null): ganz Deutschland bis Rom
 */
function getRegionForState(
  mk: AppleMapKitGlobal,
  home: HomePoint,
  stops: readonly TripStopConfig[],
  activeStopId: TripStopConfig['id'] | null,
  isTraveling: boolean,
  sheetOpen: boolean
) {
  const stop = activeStopId ? stops.find((s) => s.id === activeStopId) : null;
  if (!stop) {
    return new mk.CoordinateRegion(
      new mk.Coordinate(47.6, 10.1),
      new mk.CoordinateSpan(14.8, 11.2)
    );
  }

  // Während der Reise: Kamera schwenkt entlang der Route zum Zielort
  if (isTraveling) {
    const latDelta = Math.max(2.1, Math.abs(home.lat - stop.lat) * 1.45);
    const lonDelta = Math.max(2.4, Math.abs(home.lon - stop.lon) * 1.7);
    // Leicht Richtung Ziel gewichtet (65 % Ziel, 35 % Stuttgart) für echten Schwenk-Effekt
    const targetLat = home.lat * 0.35 + stop.lat * 0.65;
    const targetLon = home.lon * 0.35 + stop.lon * 0.65;
    return new mk.CoordinateRegion(
      new mk.Coordinate(targetLat, targetLon),
      new mk.CoordinateSpan(latDelta, lonDelta)
    );
  }

  // Am Ziel angekommen: nah auf der Stadt bleiben (optimales Zoom-Level für schnelle Tile-Ladung + klare Stadtstruktur)
  const citySpanLat = stop.id === 'strassburg' ? 0.45 : stop.id === 'hamburg' ? 0.52 : 0.56;
  const citySpanLon = stop.id === 'strassburg' ? 0.54 : stop.id === 'hamburg' ? 0.64 : 0.68;
  // Wenn Bottom-Sheet unten offen ist, Stadt sauber in die sichtbare obere Hälfte schieben
  const sheetLatShift = sheetOpen ? citySpanLat * 0.3 : 0;

  return new mk.CoordinateRegion(
    new mk.Coordinate(stop.lat - sheetLatShift, stop.lon),
    new mk.CoordinateSpan(citySpanLat, citySpanLon)
  );
}

/* -------------------------------------------------------------------------- */
/*  Offline-Fallback (unsere lokale 1280×2048 Retina-Dark-Mode-Europakarte)   */
/* -------------------------------------------------------------------------- */
const EASE = [0.22, 1, 0.36, 1] as const;

function getFallbackRoutePath(home: HomePoint, stop: TripStopConfig) {
  if (stop.id === 'strassburg') {
    return {
      d: `M ${home.x} ${home.y} Q 512 772 ${stop.x} ${stop.y}`,
      midX: 514,
      midY: 787,
    };
  }
  if (stop.id === 'hamburg') {
    return {
      d: `M ${home.x} ${home.y} Q 548 440 ${stop.x} ${stop.y}`,
      midX: 583,
      midY: 440,
    };
  }
  return {
    d: `M ${home.x} ${home.y} Q 920 1140 ${stop.x} ${stop.y}`,
    midX: 825,
    midY: 1187,
  };
}

function getFallbackCamera(
  activeStopId: TripStopConfig['id'] | null,
  sheetOpen: boolean
) {
  if (activeStopId === 'strassburg') {
    return sheetOpen
      ? { scale: 2.35, x: '16%', y: '-6%' }
      : { scale: 2.35, x: '16%', y: '12%' };
  }
  if (activeStopId === 'hamburg') {
    return sheetOpen
      ? { scale: 1.48, x: '-2%', y: '24%' }
      : { scale: 1.45, x: '-2%', y: '28%' };
  }
  if (activeStopId === 'rom') {
    return sheetOpen
      ? { scale: 1.32, x: '-14%', y: '-34%' }
      : { scale: 1.28, x: '-12%', y: '-22%' };
  }
  return { scale: 1.02, x: '-2%', y: '2%' };
}

function OfflineFallbackMap({
  home,
  stops,
  activeStopId,
  unlockedIds,
  isTraveling,
  sheetOpen,
  onSelectStop,
}: EuropeAppleMapProps) {
  const cam = getFallbackCamera(activeStopId, sheetOpen);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1e2022]">
      <motion.div
        animate={{ scale: cam.scale, x: cam.x, y: cam.y }}
        transition={{ duration: 1.05, ease: EASE }}
        className="flex h-full w-full items-center justify-center will-change-transform"
      >
        <svg
          viewBox="0 0 1280 2048"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full select-none"
          aria-label="Interaktive Europakarte unserer Reisen"
        >
          <image
            href="/assets/images/europe-dark-map.webp"
            x="0"
            y="0"
            width="1280"
            height="2048"
            preserveAspectRatio="none"
          />
          {stops.map((stop) => {
            const isUnlocked = unlockedIds.includes(stop.id);
            const isActive = activeStopId === stop.id;
            if (!isUnlocked && !isActive) return null;
            const route = getFallbackRoutePath(home, stop);
            const isPlane = stop.transport === 'plane';
            return (
              <g key={`route-${stop.id}`}>
                <motion.path
                  d={route.d}
                  fill="none"
                  stroke={isActive ? (isPlane ? '#7dd3fc' : '#0a84ff') : 'rgba(10,132,255,0.58)'}
                  strokeWidth={isActive ? 8.5 : 5.5}
                  strokeLinecap="round"
                  strokeDasharray={isPlane ? '18 14' : undefined}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.35, ease: EASE }}
                />
                {isActive && (
                  <motion.g
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: isTraveling ? [1, 1.14, 1] : 1 }}
                    transition={{ opacity: { duration: 0.35, delay: 0.45 } }}
                    style={{ transformOrigin: `${route.midX}px ${route.midY}px` }}
                  >
                    <circle cx={route.midX} cy={route.midY} r="30" fill="#0a84ff" stroke="#fff" strokeWidth="4.5" />
                    <foreignObject x={route.midX - 18} y={route.midY - 18} width="36" height="36">
                      <div className="flex h-full w-full items-center justify-center text-white">
                        {stop.transport === 'bus' ? (
                          <Bus className="h-7 w-7" strokeWidth={2.3} />
                        ) : stop.transport === 'train' ? (
                          <TrainFront className="h-7 w-7" strokeWidth={2.3} />
                        ) : (
                          <Plane className="h-7 w-7" strokeWidth={2.3} />
                        )}
                      </div>
                    </foreignObject>
                  </motion.g>
                )}
              </g>
            );
          })}
          <circle cx={home.x} cy={home.y} r="14" fill="#0a84ff" stroke="#fff" strokeWidth="5" />
          {stops.map((stop) => {
            if (!unlockedIds.includes(stop.id) && activeStopId !== stop.id) return null;
            return (
              <g key={stop.id} onClick={() => onSelectStop(stop.id)} style={{ cursor: 'pointer' }}>
                <circle cx={stop.x} cy={stop.y} r="60" fill="transparent" />
                <circle cx={stop.x} cy={stop.y} r="19" fill="#ff453a" stroke="#fff" strokeWidth="6" />
              </g>
            );
          })}
        </svg>
      </motion.div>
    </div>
  );
}

/**
 * Echtes natives Apple Maps (MapKit JS v5 im Dark Mode) für Slide 10:
 * - Authentisches MutedStandard-Dark-Theme, sanfter Kamera-Flyover & Pinch-to-Zoom
 * - Animierte #0a84ff-Routen (Bus, Zug & gestrichelter Flugzeug-Bogen nach Rom)
 * - Native Apple-Maps-Pins (antippbar zum Öffnen des Bottom-Sheets)
 * - Automatischer Offline-Fallback auf die lokale Dark-Mode-Karte, falls kein Token/Netz
 */
export function EuropeAppleMap(props: EuropeAppleMapProps) {
  const {
    home,
    stops,
    activeStopId,
    unlockedIds,
    isTraveling,
    isReturningHome = false,
    sheetOpen,
    onSelectStop,
  } = props;
  const token = import.meta.env.VITE_APPLE_MAPKIT_TOKEN?.trim() || '';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<MapKitMapInstance | null>(null);
  const annotationsRef = useRef<MapKitAnnotation[]>([]);
  const overlaysRef = useRef<MapKitOverlay[]>([]);
  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;

  const [mapState, setMapState] = useState<'loading' | 'ready' | 'fallback'>(
    token ? 'loading' : 'fallback'
  );

  // 1. Apple MapKit JS einmalig initialisieren
  useEffect(() => {
    if (!token) {
      setMapState('fallback');
      return;
    }

    let cancelled = false;
    loadAppleMapKit(token)
      .then((mk) => {
        if (cancelled || !mapContainerRef.current) return;
        const map = new mk.Map(mapContainerRef.current, {
          colorScheme: mk.Map.ColorSchemes.Dark,
          mapType: mk.Map.MapTypes.MutedStandard,
          showsCompass: mk.FeatureVisibility.Hidden,
          showsZoomControl: false,
          showsMapTypeControl: false,
          showsScale: mk.FeatureVisibility.Hidden,
          showsUserLocationControl: false,
          isRotationEnabled: false,
          tintColor: '#0a84ff',
          region: getRegionForState(mk, home, stops, activeStopId, isTraveling, sheetOpen),
        });
        mapInstanceRef.current = map;
        setMapState('ready');
      })
      .catch((err) => {
        console.warn('[MapKit JS] Fallback auf lokale Karte:', err);
        if (!cancelled) setMapState('fallback');
      });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.destroy();
        mapInstanceRef.current = null;
      }
      annotationsRef.current = [];
      overlaysRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // 2. Kamera nach Ankunft, beim Rückschwenk nach Stuttgart oder in der Übersicht positionieren
  useEffect(() => {
    const map = mapInstanceRef.current;
    const mk = window.mapkit;
    if (mapState !== 'ready' || !map || !mk || isTraveling) return;

    if (isReturningHome) {
      map.setRegionAnimated(
        new mk.CoordinateRegion(
          new mk.Coordinate(home.lat, home.lon),
          new mk.CoordinateSpan(0.75, 0.88)
        ),
        true
      );
      return;
    }

    const region = getRegionForState(
      mk,
      home,
      stops,
      activeStopId,
      false,
      sheetOpen
    );
    map.setRegionAnimated(region, true);
  }, [mapState, home, stops, activeStopId, isTraveling, isReturningHome, sheetOpen]);

  // 3. Native Pins & animierte Routen-Polylines inkl. Live-Kamera-Verfolgung entlang der Spitze
  useEffect(() => {
    const map = mapInstanceRef.current;
    const mk = window.mapkit;
    if (mapState !== 'ready' || !map || !mk) return;

    if (annotationsRef.current.length > 0) {
      map.removeAnnotations(annotationsRef.current);
      annotationsRef.current = [];
    }
    for (const ov of overlaysRef.current) {
      map.removeOverlay(ov);
    }
    overlaysRef.current = [];

    // Home-Pin (Stuttgart)
    const newAnnotations: MapKitAnnotation[] = [
      new mk.MarkerAnnotation(new mk.Coordinate(home.lat, home.lon), {
        title: home.name,
        color: '#0a84ff',
        glyphText: '●',
        titleVisibility: mk.FeatureVisibility.Visible,
        subtitleVisibility: mk.FeatureVisibility.Hidden,
      }),
    ];

    let animRafId = 0;

    for (const stop of stops) {
      const isUnlocked = unlockedIds.includes(stop.id);
      const isActive = activeStopId === stop.id;
      if (!isUnlocked && !isActive) continue;

      const glyph =
        stop.transport === 'bus' ? '🚌' : stop.transport === 'train' ? '🚆' : '✈️';
      const marker = new mk.MarkerAnnotation(
        new mk.Coordinate(stop.lat, stop.lon),
        {
          title: stop.name,
          subtitle: stop.date,
          color: isActive ? '#ff453a' : '#ff6961',
          glyphText: glyph,
          titleVisibility: mk.FeatureVisibility.Visible,
          subtitleVisibility: mk.FeatureVisibility.Adaptive,
        }
      );
      marker.addEventListener('select', () => {
        onSelectStopRef.current(stop.id);
      });
      newAnnotations.push(marker);

      const fullCoords = buildCurvedCoords(mk, home, stop, 60);
      const isPlane = stop.transport === 'plane';
      const style = new mk.Style({
        lineWidth: isActive ? 4.5 : 2.5,
        strokeColor: isActive
          ? isPlane
            ? '#7dd3fc'
            : '#0a84ff'
          : 'rgba(10,132,255,0.55)',
        lineCap: 'round',
        lineJoin: 'round',
        lineDash: isPlane ? [8, 7] : [],
      });

      if (isActive && isTraveling) {
        // Beweglicher Transport-Marker direkt an der Spitze der gezeichneten Route
        const startCoord = new mk.Coordinate(home.lat, home.lon);
        const traveler = new mk.MarkerAnnotation(startCoord, {
          color: '#0a84ff',
          glyphText: glyph,
          titleVisibility: mk.FeatureVisibility.Hidden,
          subtitleVisibility: mk.FeatureVisibility.Hidden,
        });
        newAnnotations.push(traveler);

        const animatedOverlay = new mk.PolylineOverlay([startCoord, startCoord], {
          style,
        });
        map.addOverlay(animatedOverlay);
        overlaysRef.current.push(animatedOverlay);

        const startTs = performance.now();
        const durationMs = 2000;
        const cruiseSpanLat =
          stop.id === 'strassburg' ? 1.35 : stop.id === 'hamburg' ? 2.8 : 3.8;
        const endSpanLat =
          stop.id === 'strassburg' ? 0.48 : stop.id === 'hamburg' ? 0.56 : 0.62;

        const step = (now: number) => {
          const p = Math.min(1, (now - startTs) / durationMs);
          // Sanfte Ease-in-out-Kurve für ruhige Kamerafahrt entlang der Route
          const eased =
            p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

          const head = sampleCurvedPoint(home, stop, eased);
          const headCoord = new mk.Coordinate(head.lat, head.lon);

          // Gezeichnete Linie bis exakt zur aktuellen Spitze aktualisieren
          const upto = Math.max(1, Math.floor(eased * (fullCoords.length - 1)));
          animatedOverlay.points = [...fullCoords.slice(0, upto + 1), headCoord];
          traveler.coordinate = headCoord;

          // Kamera folgt direkt der Spitze und zoomt bei Ankunft weich auf die Stadt hinein
          const arcZoom = Math.sin(eased * Math.PI); // 0 am Start/Ende, 1 in der Mitte
          const latDelta = endSpanLat + (cruiseSpanLat - endSpanLat) * arcZoom;
          const lonDelta = latDelta * 1.15;
          map.setRegionAnimated(
            new mk.CoordinateRegion(
              headCoord,
              new mk.CoordinateSpan(latDelta, lonDelta)
            ),
            false
          );

          if (p < 1) {
            animRafId = window.requestAnimationFrame(step);
          }
        };
        animRafId = window.requestAnimationFrame(step);
      } else {
        const staticOverlay = new mk.PolylineOverlay(fullCoords, { style });
        map.addOverlay(staticOverlay);
        overlaysRef.current.push(staticOverlay);
      }
    }

    map.addAnnotations(newAnnotations);
    annotationsRef.current = newAnnotations;

    return () => {
      window.cancelAnimationFrame(animRafId);
    };
  }, [mapState, home, stops, activeStopId, unlockedIds, isTraveling]);

  if (mapState === 'fallback') {
    return <OfflineFallbackMap {...props} />;
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#16181d]">
      {/* Echtes Apple MapKit JS Canvas */}
      <div ref={mapContainerRef} className="h-full w-full" />

      {/* Dezente lokale Vorschau solange MapKit JS initialisiert */}
      {mapState === 'loading' && (
        <div className="pointer-events-none absolute inset-0">
          <OfflineFallbackMap {...props} />
        </div>
      )}
    </div>
  );
}
