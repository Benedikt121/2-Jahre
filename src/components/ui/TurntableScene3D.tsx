import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const TURNTABLE_MODEL_URLS = {
  chassis: '/assets/models/turntable-chassis.glb',
  platter: '/assets/models/turntable-platter.glb',
  tonearm: '/assets/models/turntable-tonearm.glb',
  lid: '/assets/models/turntable-lid.glb',
} as const;

const sharedGltfLoader = new GLTFLoader();
const glbPromiseCache = new Map<string, Promise<THREE.Group>>();

function loadCachedGlb(url: string): Promise<THREE.Group> {
  const existing = glbPromiseCache.get(url);
  if (existing) return existing;

  const promise = new Promise<THREE.Group>((resolve, reject) => {
    sharedGltfLoader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => {
        glbPromiseCache.delete(url);
        reject(err);
      }
    );
  });
  glbPromiseCache.set(url, promise);
  return promise;
}

let modelsLoadedFlag = false;
let preloadAllPromise: Promise<void> | null = null;

export function areTurntableModelsLoaded(): boolean {
  return modelsLoadedFlag;
}

/**
 * Lädt und parst alle 4 Sculta-GLB-Baugruppen vorab im Hintergrund in den Speicher,
 * damit Slide 12 auf dem iPhone ohne Lade-Ruckler sofort startet.
 */
export function preloadTurntableModels(): Promise<void> {
  if (modelsLoadedFlag) return Promise.resolve();
  if (!preloadAllPromise) {
    preloadAllPromise = Promise.allSettled(
      Object.values(TURNTABLE_MODEL_URLS).map((url) => loadCachedGlb(url))
    ).then(() => {
      modelsLoadedFlag = true;
    });
  }
  return preloadAllPromise;
}

interface TurntableScene3DProps {
  /** Relativer Cover-Pfad (z. B. 'images/vinyl-01-btw.jpg') oder null wenn leer */
  coverSrc: string | null;
  /** Ob die Schallplatte gerade läuft (dreht Teller + senkt Tonarm auf die Rille) */
  isPlaying: boolean;
  /** Dezente Akzentfarbe vom Album-Cover für das Studio-Rim-Licht */
  accentHex?: string;
  gyroSourceRef?: React.RefObject<HTMLElement | null>;
  onTogglePlay: () => void;
}

/** Erzeugt eine realistische konzentrische Vinyl-Rillen-Textur */
function createVinylGrooveTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  ctx.fillStyle = '#0e0e11';
  ctx.fillRect(0, 0, size, size);

  for (let r = 82; r < 248; r += 2) {
    const isTrackGap = r === 136 || r === 188 || r === 226;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isTrackGap
      ? 'rgba(255,255,255,0.14)'
      : r % 4 === 0
        ? 'rgba(255,255,255,0.075)'
        : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = isTrackGap ? 1.4 : 0.85;
    ctx.stroke();
  }

  const cone = ctx.createConicGradient(0.45, cx, cy);
  cone.addColorStop(0, 'rgba(255,255,255,0)');
  cone.addColorStop(0.08, 'rgba(255,255,255,0.20)');
  cone.addColorStop(0.16, 'rgba(255,255,255,0)');
  cone.addColorStop(0.5, 'rgba(255,255,255,0)');
  cone.addColorStop(0.58, 'rgba(255,255,255,0.16)');
  cone.addColorStop(0.66, 'rgba(255,255,255,0)');
  cone.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Hochdetaillierter 3D-Plattenspieler (Technics SL-1200MK2 Stil) aus Sculta-GLB-Modellen:
 * - 4 präzise gelagerte Sculta-Baugruppen (Chassis, Strobe-Plattenteller, S-Tonarm, Acryl-Deckel)
 * - Deckel öffnet sich beim Einblenden der Slide sanft um die hinteren Scharniere (~56°)
 * - Dynamische 3D-Schallplatte mit echtem Album-Cover, drehendem Teller & schwenkendem Tonarm
 * - Gyroskop-/Maus-Kamera-Parallax über --rx / --ry ohne React-Re-Renders
 */
export function TurntableScene3D({
  coverSrc,
  isPlaying,
  accentHex = '#f59e0b',
  gyroSourceRef,
  onTogglePlay,
}: TurntableScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const hasVinylRef = useRef(Boolean(coverSrc));
  hasVinylRef.current = Boolean(coverSrc);

  const vinylDropTsRef = useRef<number>(0);
  const labelMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const vinylGroupRef = useRef<THREE.Group | null>(null);
  const accentLightRef = useRef<THREE.PointLight | null>(null);
  const texLoaderRef = useRef<THREE.TextureLoader | null>(null);
  const activeCoverTexRef = useRef<THREE.Texture | null>(null);

  // Album-Cover auf das runde Vinyl-Label laden & beim Wechsel sanften Drop-In auslösen
  useEffect(() => {
    const vinylGroup = vinylGroupRef.current;
    const labelMat = labelMatRef.current;
    if (!vinylGroup || !labelMat) return;

    if (!coverSrc) {
      vinylGroup.visible = false;
      return;
    }

    vinylGroup.visible = true;
    vinylDropTsRef.current = performance.now();

    if (!texLoaderRef.current) {
      texLoaderRef.current = new THREE.TextureLoader();
    }

    let cancelled = false;
    texLoaderRef.current.load(`/assets/${coverSrc}`, (tex) => {
      if (cancelled) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      if (activeCoverTexRef.current) {
        activeCoverTexRef.current.dispose();
      }
      activeCoverTexRef.current = tex;
      labelMat.map = tex;
      labelMat.color.set('#ffffff');
      labelMat.needsUpdate = true;
    });

    return () => {
      cancelled = true;
    };
  }, [coverSrc]);

  // Dezentes Studio-Rim-Licht an die Cover-Farbe anpassen
  useEffect(() => {
    if (accentLightRef.current) {
      accentLightRef.current.color.set(accentHex);
    }
  }, [accentHex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = Math.max(260, container.clientWidth);
    const height = Math.max(220, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    // Filmischer 3/4-Blick mit sauberem Abstand, damit geöffneter Acryl-Deckel & Füße komplett im Bild sind
    const baseCamPos = new THREE.Vector3(0.42, 4.05, 8.15);
    const lookTarget = new THREE.Vector3(0, 0.98, -0.25);
    camera.position.copy(baseCamPos);
    camera.lookAt(lookTarget);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // === WARMES STUDIO- & FENSTERLICHT (passend zur Foto-Referenz) ===
    const hemiLight = new THREE.HemisphereLight(0xfff4e6, 0x26202a, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(4.8, 7.2, 5.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.95);
    fillLight.position.set(-5.2, 4.2, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.15);
    rimLight.position.set(-1.5, 5.5, -5.0);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(accentHex, 2.4, 10, 1.4);
    accentLight.position.set(-1.8, 1.9, 2.4);
    scene.add(accentLight);
    accentLightRef.current = accentLight;

    // === ROOT-GRUPPE (Skaliert Sculta-Meter × 10 → ~4.52 × 3.52 Three.js-Einheiten) ===
    const rootGroup = new THREE.Group();
    rootGroup.scale.setScalar(10);
    rootGroup.position.set(0, -0.58, 0.15);
    rootGroup.rotation.y = -0.06;
    scene.add(rootGroup);

    // Exakte Pivot-Gruppen aus unseren Sculta-Koordinaten (mm → m, Z-up → Y-up)
    const chassisGroup = new THREE.Group();
    rootGroup.add(chassisGroup);

    const platterPivot = new THREE.Group();
    platterPivot.position.set(-0.044, 0.074, 0.004);
    rootGroup.add(platterPivot);

    const tonearmPivot = new THREE.Group();
    tonearmPivot.position.set(0.152, 0.108, -0.076);
    tonearmPivot.rotation.y = 0.28; // Startet geparkt auf der Stütze
    tonearmPivot.rotation.x = 0.05;
    rootGroup.add(tonearmPivot);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.082, -0.172);
    lidPivot.rotation.x = 0; // Startet geschlossen → öffnet sich weich beim Slide-Eintritt!
    rootGroup.add(lidPivot);

    // === DYNAMISCHE 3D-SCHALLPLATTE + ALBUM-COVER (dreht auf dem Sculta-Plattenteller) ===
    const grooveTex = createVinylGrooveTexture();
    const vinylGroup = new THREE.Group();
    vinylGroup.position.y = 0.0268;
    vinylGroup.visible = Boolean(coverSrc);
    platterPivot.add(vinylGroup);
    vinylGroupRef.current = vinylGroup;

    const vinylDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.146, 0.146, 0.0022, 64),
      new THREE.MeshStandardMaterial({
        map: grooveTex,
        roughness: 0.24,
        metalness: 0.42,
      })
    );
    vinylDisc.castShadow = true;
    vinylDisc.receiveShadow = true;
    vinylGroup.add(vinylDisc);

    const labelMat = new THREE.MeshStandardMaterial({
      color: 0xe5e5e5,
      roughness: 0.42,
      metalness: 0.05,
    });
    labelMatRef.current = labelMat;
    const labelMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.052, 48),
      labelMat
    );
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.y = 0.0014;
    vinylGroup.add(labelMesh);

    // Falls coverSrc bereits beim Mount gesetzt ist, direkt laden
    if (coverSrc) {
      if (!texLoaderRef.current) {
        texLoaderRef.current = new THREE.TextureLoader();
      }
      texLoaderRef.current.load(`/assets/${coverSrc}`, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        activeCoverTexRef.current = tex;
        labelMat.map = tex;
        labelMat.color.set('#ffffff');
        labelMat.needsUpdate = true;
      });
    }

    // === 4 SCULTA-GLB-BAUGRUPPEN AUS DEM PRELOAD-CACHE LADEN ===
    let disposed = false;

    const enableShadows = (obj: THREE.Object3D, cast = true, receive = true) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = cast;
          mesh.receiveShadow = receive;
        }
      });
    };

    void loadCachedGlb(TURNTABLE_MODEL_URLS.chassis)
      .then((sceneObj) => {
        if (disposed) return;
        const clone = sceneObj.clone(true);
        enableShadows(clone, true, true);
        chassisGroup.add(clone);
      })
      .catch(() => {});

    void loadCachedGlb(TURNTABLE_MODEL_URLS.platter)
      .then((sceneObj) => {
        if (disposed) return;
        const clone = sceneObj.clone(true);
        enableShadows(clone, true, true);
        platterPivot.add(clone);
      })
      .catch(() => {});

    void loadCachedGlb(TURNTABLE_MODEL_URLS.tonearm)
      .then((sceneObj) => {
        if (disposed) return;
        const clone = sceneObj.clone(true);
        enableShadows(clone, true, true);
        tonearmPivot.add(clone);
      })
      .catch(() => {});

    void loadCachedGlb(TURNTABLE_MODEL_URLS.lid)
      .then((sceneObj) => {
        if (disposed) return;
        const clone = sceneObj.clone(true);
        // Acryl-Deckel mit edlem, realistisch-transparentem Glas-Finish veredeln
        clone.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            if (mesh.name.includes('lid_acrylic')) {
              mesh.material = new THREE.MeshPhysicalMaterial({
                color: new THREE.Color('#eef2f6'),
                transparent: true,
                opacity: 0.22,
                roughness: 0.08,
                metalness: 0.06,
                clearcoat: 1.0,
                clearcoatRoughness: 0.05,
                side: THREE.DoubleSide,
                depthWrite: false,
              });
              mesh.renderOrder = 10;
            } else {
              mesh.castShadow = false;
              mesh.receiveShadow = false;
            }
          }
        });
        lidPivot.add(clone);
      })
      .catch(() => {});

    // === ANIMATIONSSCHLEIFE (Deckel-Öffnen + Plattenteller + Tonarm + Gyro-Parallax) ===
    const mountTs = performance.now();
    let rafId = 0;
    let lastTs = mountTs;
    let spinSpeed = 0;
    let armYaw = 0.28;
    let armPitch = 0.05;
    let smoothRx = 0;
    let smoothRy = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // 1. Deckel öffnet sich sanft nach dem Slide-Eintritt (0° -> ~56° offen!)
      const lidElapsed = (now - mountTs - 260) / 1250;
      const lidT = Math.max(0, Math.min(1, lidElapsed));
      const lidEased = 1 - Math.pow(1 - lidT, 3);
      lidPivot.rotation.x = -0.98 * lidEased;

      // 2. Plattenteller & Vinyl sanft hoch- oder auslaufen lassen (33 1/3 RPM Feeling)
      const targetSpeed = isPlayingRef.current ? 1.85 : 0;
      spinSpeed += (targetSpeed - spinSpeed) * Math.min(1, dt * 4.5);
      platterPivot.rotation.y -= spinSpeed * dt;

      // 3. Sanfter Vinyl-Drop-In beim Auflegen
      if (vinylGroup.visible && vinylDropTsRef.current > 0) {
        const dropP = Math.min(1, (now - vinylDropTsRef.current) / 360);
        const eased = 1 - Math.pow(1 - dropP, 3);
        vinylGroup.position.y = 0.0268 + (1 - eased) * 0.055;
      }

      // 4. Tonarm schwenkt geschmeidig auf die Rille & senkt Nadel ab
      const targetYaw = isPlayingRef.current
        ? -0.09
        : hasVinylRef.current
          ? 0.14
          : 0.28;
      const targetPitch = isPlayingRef.current ? -0.015 : 0.05;
      armYaw += (targetYaw - armYaw) * Math.min(1, dt * 5.0);
      armPitch += (targetPitch - armPitch) * Math.min(1, dt * 6.0);
      tonearmPivot.rotation.y = armYaw;
      tonearmPivot.rotation.x = armPitch;

      // 5. Subtiles Gyroskop-/Maus-Parallax ohne React-State
      const sourceEl = gyroSourceRef?.current ?? document.documentElement;
      const style = window.getComputedStyle(sourceEl);
      const rx = parseFloat(style.getPropertyValue('--rx')) || 0;
      const ry = parseFloat(style.getPropertyValue('--ry')) || 0;
      smoothRx += (rx - smoothRx) * Math.min(1, dt * 7);
      smoothRy += (ry - smoothRy) * Math.min(1, dt * 7);

      camera.position.x = baseCamPos.x + smoothRy * 0.55;
      camera.position.y = baseCamPos.y - smoothRx * 0.35;
      camera.position.z = baseCamPos.z;
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(220, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      grooveTex.dispose();
      if (activeCoverTexRef.current) {
        activeCoverTexRef.current.dispose();
        activeCoverTexRef.current = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={mountRef}
      onClick={onTogglePlay}
      role="button"
      tabIndex={0}
      aria-label={isPlaying ? 'Platte pausieren' : 'Platte abspielen'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTogglePlay();
        }
      }}
      className="h-full w-full cursor-pointer select-none focus:outline-none"
    />
  );
}
