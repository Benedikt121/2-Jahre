import { useEffect, useRef } from 'react';
import * as THREE from 'three';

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

/** Erzeugt eine realistische warme Walnuss-Holzmaserung als CanvasTexture */
function createWalnutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#6a4024');
  grad.addColorStop(0.5, '#4e2d18');
  grad.addColorStop(1, '#3b2111');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Feine organische Holzmaserungs-Streifen
  for (let i = 0; i < 140; i++) {
    const y = (i / 140) * 512;
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(28,14,6,0.28)' : 'rgba(138,88,52,0.16)';
    ctx.lineWidth = 1 + (i % 4) * 0.7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      const wave = Math.sin((x / 512) * Math.PI * 2 + i * 0.45) * 3.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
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

  // Konzentrische feine Rillen + subtile Track-Pausen-Ringe
  for (let r = 82; r < 248; r += 2) {
    const isTrackGap = r === 136 || r === 188 || r === 226;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isTrackGap
      ? 'rgba(255,255,255,0.12)'
      : r % 4 === 0
        ? 'rgba(255,255,255,0.065)'
        : 'rgba(0,0,0,0.45)';
    ctx.lineWidth = isTrackGap ? 1.4 : 0.85;
    ctx.stroke();
  }

  // Diagonaler seidiger Vinyl-Lichtreflex (realistischer Anisotropie-Glanz)
  const cone = ctx.createConicGradient(0.45, cx, cy);
  cone.addColorStop(0, 'rgba(255,255,255,0)');
  cone.addColorStop(0.08, 'rgba(255,255,255,0.16)');
  cone.addColorStop(0.16, 'rgba(255,255,255,0)');
  cone.addColorStop(0.5, 'rgba(255,255,255,0)');
  cone.addColorStop(0.58, 'rgba(255,255,255,0.14)');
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
 * Hochwertiger 3D-Vintage-Plattenspieler (Three.js) für Slide 12:
 * - Warmes Walnuss-Holzgehäuse, gebürstete Alu-Deckplatte & gedrehter Metall-Plattenteller
 * - Echte 3D-Schallplatte mit Rillen-Textur & rundem Album-Cover in der Mitte
 * - Schwenkender & absenkbarer S-förmiger Metall-Tonarm mit Gegengewicht & Headshell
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
  const rimLightRef = useRef<THREE.PointLight | null>(null);
  const textureLoaderRef = useRef<THREE.TextureLoader | null>(null);
  const currentCoverTexRef = useRef<THREE.Texture | null>(null);

  // Album-Cover auf das Vinyl-Label laden + sanfte Drop-In-Animation auslösen
  useEffect(() => {
    const loader = textureLoaderRef.current;
    const labelMat = labelMatRef.current;
    const vinylGroup = vinylGroupRef.current;

    if (!coverSrc) {
      if (vinylGroup) vinylGroup.visible = false;
      return;
    }

    if (vinylGroup) {
      vinylGroup.visible = true;
      vinylDropTsRef.current = performance.now();
    }

    if (!loader || !labelMat) return;

    const tex = loader.load(`/assets/${coverSrc}`, () => {
      labelMat.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.center.set(0.5, 0.5);

    if (currentCoverTexRef.current) {
      currentCoverTexRef.current.dispose();
    }
    currentCoverTexRef.current = tex;
    labelMat.map = tex;
    labelMat.color.setHex(0xffffff);
    labelMat.needsUpdate = true;
  }, [coverSrc]);

  // Dezentes Studio-Rim-Licht an Cover-Farbe anpassen
  useEffect(() => {
    if (rimLightRef.current) {
      rimLightRef.current.color.set(accentHex);
    }
  }, [accentHex]);

  // Three.js Szene einmalig aufbauen
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || 350;
    const height = container.clientHeight || 290;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0.15, 4.35, 4.85);
    camera.lookAt(0, 0.08, 0.12);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // 3-Punkt-Studio-Beleuchtung
    const ambient = new THREE.AmbientLight(0xf6efe6, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(-3.5, 6.5, 4.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.65);
    fillLight.position.set(4.5, 3.2, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(accentHex, 2.2, 12, 1.5);
    rimLight.position.set(-2.4, 2.2, -2.6);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const turntableRoot = new THREE.Group();
    scene.add(turntableRoot);

    const walnutTex = createWalnutTexture();
    const grooveTex = createVinylGrooveTexture();
    const loader = new THREE.TextureLoader();
    textureLoaderRef.current = loader;

    // 1. WALNUSS-HOLZ-GEHÄUSE (Plinth)
    const plinthGeo = new THREE.BoxGeometry(3.7, 0.42, 2.95);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.48,
      metalness: 0.06,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.1;
    turntableRoot.add(plinth);

    // 4 Gummi-/Messing-Füße unter dem Gehäuse
    const footGeo = new THREE.CylinderGeometry(0.16, 0.14, 0.14, 20);
    const footMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.7,
      metalness: 0.2,
    });
    for (const [fx, fz] of [
      [-1.52, -1.15],
      [1.52, -1.15],
      [-1.52, 1.15],
      [1.52, 1.15],
    ] as const) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(fx, -0.36, fz);
      turntableRoot.add(foot);
    }

    // 2. GEBÜRSTETE DUNKLE METALL-DECKPLATTE
    const deckGeo = new THREE.BoxGeometry(3.42, 0.06, 2.68);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1e1f24,
      roughness: 0.36,
      metalness: 0.62,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = 0.12;
    turntableRoot.add(deck);

    // 3. GEDREHTER ALUMINIUM-PLATTENTELLER (links-zentriert)
    const platterX = -0.34;
    const platterZ = 0.03;

    const aluMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      roughness: 0.24,
      metalness: 0.85,
    });
    const platterGeo = new THREE.CylinderGeometry(1.18, 1.22, 0.12, 64);
    const platter = new THREE.Mesh(platterGeo, aluMat);
    platter.position.set(platterX, 0.21, platterZ);
    turntableRoot.add(platter);

    // Schwarze Filz-/Gummi-Auflage auf dem Teller
    const matGeo = new THREE.CylinderGeometry(1.13, 1.13, 0.02, 64);
    const matMaterial = new THREE.MeshStandardMaterial({
      color: 0x121215,
      roughness: 0.85,
      metalness: 0.05,
    });
    const platterMat = new THREE.Mesh(matGeo, matMaterial);
    platterMat.position.set(platterX, 0.275, platterZ);
    turntableRoot.add(platterMat);

    // Chrom-Mittelspindel
    const spindleGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.16, 20);
    const spindle = new THREE.Mesh(spindleGeo, aluMat);
    spindle.position.set(platterX, 0.34, platterZ);
    turntableRoot.add(spindle);

    // 4. 3D-SCHALLPLATTE (Vinyl + rundes Album-Cover-Label)
    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(platterX, 0.3, platterZ);
    vinylGroup.visible = Boolean(coverSrc);
    turntableRoot.add(vinylGroup);
    vinylGroupRef.current = vinylGroup;

    const vinylSideMat = new THREE.MeshStandardMaterial({
      color: 0x0b0b0e,
      roughness: 0.3,
      metalness: 0.2,
    });
    const vinylTopMat = new THREE.MeshStandardMaterial({
      map: grooveTex,
      roughness: 0.22,
      metalness: 0.35,
    });
    const vinylGeo = new THREE.CylinderGeometry(1.12, 1.12, 0.024, 64);
    const vinylMesh = new THREE.Mesh(vinylGeo, [
      vinylSideMat,
      vinylTopMat,
      vinylSideMat,
    ]);
    vinylGroup.add(vinylMesh);

    // Rundes Album-Cover-Label in der Mitte der Vinyl
    const labelGeo = new THREE.CircleGeometry(0.41, 48);
    const labelMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.55,
      metalness: 0.05,
    });
    labelMatRef.current = labelMat;
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.y = 0.0135;
    vinylGroup.add(labelMesh);

    // Falls coverSrc beim Mount schon gesetzt ist, sofort laden
    if (coverSrc) {
      const tex = loader.load(`/assets/${coverSrc}`, () => {
        labelMat.needsUpdate = true;
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      currentCoverTexRef.current = tex;
      labelMat.map = tex;
      labelMat.color.setHex(0xffffff);
    }

    // 5. SCHWENKENDER & ABSENKBARER 3D-METALL-TONARM (rechts hinten verankert)
    const armBaseX = 1.24;
    const armBaseZ = -0.82;

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.35,
      metalness: 0.78,
    });

    // Tonarm-Sockel
    const baseOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.28, 0.08, 32),
      darkMetalMat
    );
    baseOuter.position.set(armBaseX, 0.19, armBaseZ);
    turntableRoot.add(baseOuter);

    const baseCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.18, 28),
      aluMat
    );
    baseCollar.position.set(armBaseX, 0.28, armBaseZ);
    turntableRoot.add(baseCollar);

    // Tonarm-Ablage-Stütze (vorne rechts)
    const restPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.22, 12),
      darkMetalMat
    );
    restPost.position.set(1.24, 0.25, 0.05);
    turntableRoot.add(restPost);

    // Dreh-Pivot (Y-Rotation = Schwenk über die Platte)
    const armYawPivot = new THREE.Group();
    armYawPivot.position.set(armBaseX, 0.38, armBaseZ);
    turntableRoot.add(armYawPivot);

    // Hebe-Pivot (X-Rotation = Nadel heben/senken)
    const armLiftPivot = new THREE.Group();
    armYawPivot.add(armLiftPivot);

    // Gegengewicht hinten
    const counterweight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.18, 24),
      aluMat
    );
    counterweight.rotation.x = Math.PI / 2;
    counterweight.position.set(0, 0, -0.26);
    armLiftPivot.add(counterweight);

    // S-förmiges Metall-Tonarmrohr (TubeGeometry entlang 3D-Kurve)
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.2),
      new THREE.Vector3(0, 0, 0.45),
      new THREE.Vector3(0.05, 0, 1.05),
      new THREE.Vector3(-0.08, -0.02, 1.56),
    ]);
    const armTubeGeo = new THREE.TubeGeometry(armCurve, 28, 0.024, 12, false);
    const armTube = new THREE.Mesh(armTubeGeo, aluMat);
    armLiftPivot.add(armTube);

    // Headshell & Tonabnehmer vorne
    const headshell = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.055, 0.22),
      darkMetalMat
    );
    headshell.position.set(-0.12, -0.03, 1.66);
    headshell.rotation.y = -0.32;
    armLiftPivot.add(headshell);

    const cartridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.055, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.35,
        metalness: 0.4,
      })
    );
    cartridge.position.set(-0.13, -0.065, 1.68);
    cartridge.rotation.y = -0.32;
    armLiftPivot.add(cartridge);

    // Animations-Loop (60 fps GPU)
    let rafId = 0;
    let lastTs = performance.now();
    let curYaw = 0;
    let curLift = -0.08;
    let spinSpeed = 0;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 350;
      const h = container.clientHeight || 290;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const playing = isPlayingRef.current && hasVinylRef.current;

      // Sanftes Anlaufen / Auslaufen des Plattentellers (echtes Trägheitsgefühl)
      const targetSpeed = playing ? 1.55 : 0;
      spinSpeed += (targetSpeed - spinSpeed) * Math.min(1, dt * 4.5);
      if (vinylGroup.visible) {
        vinylGroup.rotation.y -= spinSpeed * dt;

        // Sanftes Absenken der neuen Vinyl auf die Spindel (~380 ms)
        const dropElapsed = Math.min(1, (now - vinylDropTsRef.current) / 380);
        const dropEase = 1 - Math.pow(1 - dropElapsed, 3);
        vinylGroup.position.y = 0.3 + (1 - dropEase) * 0.55;
      }

      // Tonarm schwenkt auf die Rille (yaw ≈ -0.44 rad) und senkt sich sanft ab
      const targetYaw = playing ? -0.44 : 0.04;
      const targetLift = playing ? 0.025 : -0.09;
      curYaw += (targetYaw - curYaw) * Math.min(1, dt * 5.2);
      curLift += (targetLift - curLift) * Math.min(1, dt * 6.5);
      armYawPivot.rotation.y = curYaw;
      armLiftPivot.rotation.x = curLift;

      // Gyroskop- / Maus-Kamera-Parallax direkt aus CSS-Variablen
      const el = gyroSourceRef?.current ?? document.documentElement;
      const rx = Number.parseFloat(el.style.getPropertyValue('--rx')) || 0;
      const ry = Number.parseFloat(el.style.getPropertyValue('--ry')) || 0;

      camera.position.x = 0.15 + ry * 0.95;
      camera.position.y = 4.35 - rx * 0.45;
      camera.lookAt(0, 0.06, 0.12);

      renderer.render(scene, camera);
    };

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      walnutTex.dispose();
      grooveTex.dispose();
      if (currentCoverTexRef.current) {
        currentCoverTexRef.current.dispose();
        currentCoverTexRef.current = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gyroSourceRef]);

  return (
    <div
      ref={mountRef}
      onClick={onTogglePlay}
      role="button"
      tabIndex={0}
      aria-label={
        coverSrc
          ? isPlaying
            ? 'Plattenspieler pausieren'
            : 'Plattenspieler fortsetzen'
          : '3D-Plattenspieler – tippe auf eine Platte unten'
      }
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
