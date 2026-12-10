import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface MinecraftScene3DProps {
  beneSkinSrc: string;
  tatiSkinSrc: string;
  /** Zähler, der bei jedem Tap aufs Huhn hochgezählt wird und einen Hühner-Hüpfer auslöst */
  hopTrigger: number;
  gyroSourceRef?: React.RefObject<HTMLElement | null>;
}

const PX = 1 / 16; // 16 Minecraft-Pixel = 1 Block

/**
 * Setzt die UVs einer BoxGeometry exakt nach dem 64x64 Minecraft-Skin-Layout.
 * Face-Reihenfolge in Three.js BoxGeometry: 0:+x (links), 1:-x (rechts), 2:+y (oben), 3:-y (unten), 4:+z (vorne), 5:-z (hinten)
 */
function applyMinecraftBoxUVs(
  geo: THREE.BoxGeometry,
  u: number,
  v: number,
  w: number,
  h: number,
  d: number,
  texW = 64,
  texH = 64
) {
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;

  const setFace = (
    faceIndex: number,
    x: number,
    y: number,
    fw: number,
    fh: number,
    flipX = false
  ) => {
    const u0 = x / texW;
    const u1 = (x + fw) / texW;
    const vTop = 1 - y / texH;
    const vBot = 1 - (y + fh) / texH;

    const left = flipX ? u1 : u0;
    const right = flipX ? u0 : u1;

    const base = faceIndex * 4;
    uvAttr.setXY(base + 0, left, vTop);
    uvAttr.setXY(base + 1, right, vTop);
    uvAttr.setXY(base + 2, left, vBot);
    uvAttr.setXY(base + 3, right, vBot);
  };

  // +x (Charakter-Links)
  setFace(0, u + d + w, v + d, d, h);
  // -x (Charakter-Rechts)
  setFace(1, u, v + d, d, h);
  // +y (Oben)
  setFace(2, u + d, v, w, d);
  // -y (Unten)
  setFace(3, u + d + w, v, w, d);
  // +z (Vorne)
  setFace(4, u + d, v + d, w, h);
  // -z (Hinten)
  setFace(5, u + d + w + d, v + d, w, h);

  uvAttr.needsUpdate = true;
}

function makeSkinPart(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  mat: THREE.Material,
  inflate = 0
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(
    w * PX + inflate,
    h * PX + inflate,
    d * PX + inflate
  );
  applyMinecraftBoxUVs(geo, u, v, w, h, d);
  return new THREE.Mesh(geo, mat);
}

interface CharacterRig {
  root: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

function buildMinecraftCharacter(texture: THREE.Texture): CharacterRig {
  const baseMat = new THREE.MeshLambertMaterial({ map: texture });
  const overlayMat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });

  const root = new THREE.Group();

  // Beine (y: 0..12px)
  const rightLeg = makeSkinPart(4, 12, 4, 0, 16, baseMat);
  rightLeg.position.set(-2 * PX, 6 * PX, 0);
  const rightPants = makeSkinPart(4, 12, 4, 0, 32, overlayMat, 0.025);
  rightLeg.add(rightPants);
  root.add(rightLeg);

  const leftLeg = makeSkinPart(4, 12, 4, 16, 48, baseMat);
  leftLeg.position.set(2 * PX, 6 * PX, 0);
  const leftPants = makeSkinPart(4, 12, 4, 0, 48, overlayMat, 0.025);
  leftLeg.add(leftPants);
  root.add(leftLeg);

  // Körper (y: 12..24px)
  const body = makeSkinPart(8, 12, 4, 16, 16, baseMat);
  body.position.set(0, 18 * PX, 0);
  const jacket = makeSkinPart(8, 12, 4, 16, 32, overlayMat, 0.03);
  body.add(jacket);
  root.add(body);

  // Kopf + Hut-Overlay (Pivot bei y: 24px)
  const head = new THREE.Group();
  head.position.set(0, 24 * PX, 0);
  const headMesh = makeSkinPart(8, 8, 8, 0, 0, baseMat);
  headMesh.position.set(0, 4 * PX, 0);
  const hatMesh = makeSkinPart(8, 8, 8, 32, 0, overlayMat, 0.055);
  headMesh.add(hatMesh);
  head.add(headMesh);
  root.add(head);

  // Rechter Arm (Pivot bei Schulter y: 22px)
  const rightArm = new THREE.Group();
  rightArm.position.set(-6 * PX, 22 * PX, 0);
  const rightArmMesh = makeSkinPart(4, 12, 4, 40, 16, baseMat);
  rightArmMesh.position.set(0, -4 * PX, 0);
  rightArmMesh.add(makeSkinPart(4, 12, 4, 40, 32, overlayMat, 0.025));
  rightArm.add(rightArmMesh);
  root.add(rightArm);

  // Linker Arm (Pivot bei Schulter y: 22px)
  const leftArm = new THREE.Group();
  leftArm.position.set(6 * PX, 22 * PX, 0);
  const leftArmMesh = makeSkinPart(4, 12, 4, 32, 48, baseMat);
  leftArmMesh.position.set(0, -4 * PX, 0);
  leftArmMesh.add(makeSkinPart(4, 12, 4, 48, 48, overlayMat, 0.025));
  leftArm.add(leftArmMesh);
  root.add(leftArm);

  return { root, head, leftArm, rightArm };
}

interface ChickenRig {
  root: THREE.Group;
  head: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
}

function makeChickenPart(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w * PX, h * PX, d * PX);
  applyMinecraftBoxUVs(geo, u, v, w, h, d, 64, 32);
  return new THREE.Mesh(geo, mat);
}

function buildMinecraftChicken(texture: THREE.Texture): ChickenRig {
  const root = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,
    side: THREE.DoubleSide,
  });

  // Originale Mojang ChickenModel UV-Koordinaten (64x32 Textur)
  // Beine & Füße: 3x5x3 bei UV (26, 0)
  for (const side of [-1, 1]) {
    const leg = makeChickenPart(3, 5, 3, 26, 0, mat);
    leg.position.set(side * 1.5 * PX, 2.5 * PX, 0.5 * PX);
    root.add(leg);
  }

  // Körper: 6x8x6 bei UV (0, 9), um 90° nach vorne gekippt wie im originalen ChickenModel
  const body = makeChickenPart(6, 8, 6, 0, 9, mat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 8 * PX, 0);
  root.add(body);

  // Flügel: 1x4x6 bei UV (24, 13)
  const leftWing = makeChickenPart(1, 4, 6, 24, 13, mat);
  leftWing.position.set(3.5 * PX, 8.5 * PX, 0);
  root.add(leftWing);

  const rightWing = makeChickenPart(1, 4, 6, 24, 13, mat);
  rightWing.position.set(-3.5 * PX, 8.5 * PX, 0);
  root.add(rightWing);

  // Kopf + Schnabel + Kehllappen
  const head = new THREE.Group();
  head.position.set(0, 9.5 * PX, 3.8 * PX);

  const headCube = makeChickenPart(4, 6, 3, 0, 0, mat);
  headCube.position.set(0, 2.2 * PX, 0.2 * PX);
  head.add(headCube);

  const beak = makeChickenPart(4, 2, 2, 14, 0, mat);
  beak.position.set(0, 2.2 * PX, 2.7 * PX);
  head.add(beak);

  const wattle = makeChickenPart(2, 2, 2, 14, 4, mat);
  wattle.position.set(0, 0.4 * PX, 2.2 * PX);
  head.add(wattle);

  root.add(head);

  return { root, head, leftWing, rightWing };
}

const PLAINS_GRASS_TINT = { r: 0x79 / 255, g: 0xc0 / 255, b: 0x5a / 255 };

/** Alle offiziellen Minecraft-Texturen für Slide 4 – werden ab Slide 2/3 vorab in den RAM geladen */
const MINECRAFT_TEXTURE_PATHS = [
  '/assets/images/minecraft/grass_block_top.png',
  '/assets/images/minecraft/grass_block_side.png',
  '/assets/images/minecraft/grass_block_side_overlay.png',
  '/assets/images/minecraft/dirt.png',
  '/assets/images/minecraft/torch.png',
  '/assets/images/minecraft/chicken_temperate.png',
  '/assets/images/minecraft/flame.png',
  '/assets/images/minecraft/generic_0.png',
  '/assets/images/minecraft/generic_1.png',
  '/assets/images/minecraft/generic_2.png',
  '/assets/images/minecraft/generic_3.png',
  '/assets/images/minecraft/generic_4.png',
  '/assets/images/minecraft/pink_tulip.png',
  '/assets/images/minecraft/red_tulip.png',
  '/assets/images/minecraft/white_tulip.png',
  '/assets/images/minecraft/short_grass.png',
  '/assets/images/minecraft/crafting_table_top.png',
  '/assets/images/minecraft/crafting_table_front.png',
  '/assets/images/minecraft/crafting_table_side.png',
  '/assets/images/minecraft/furnace_front_on.png',
  '/assets/images/minecraft/furnace_side.png',
  '/assets/images/minecraft/furnace_top.png',
  '/assets/images/minecraft/wheat_seeds.png',
  '/assets/images/minecraft/moon_phases.png',
] as const;

const preloadedImages = new Map<string, HTMLImageElement>();

function preloadImage(src: string) {
  if (preloadedImages.has(src)) return;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  };
  img.src = src;
  preloadedImages.set(src, img);
}

function getReadyCachedImage(src: string): HTMLImageElement | null {
  const img = preloadedImages.get(src);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

/**
 * Lädt alle Minecraft-Texturen und beide Skins frühzeitig (z. B. ab Slide 2/3) vor,
 * damit Slide 4 beim ersten Übergang ohne Verzögerung sofort vollständig rendert.
 */
export function preloadMinecraftAssets(extraSrcs: string[] = []) {
  for (const path of MINECRAFT_TEXTURE_PATHS) {
    preloadImage(path);
  }
  for (const path of extraSrcs) {
    preloadImage(path);
  }
}

/**
 * Erstellt die echte Minecraft-Grasblock-Seiten-Textur aus den originalen
 * Mojang-PNGs: grass_block_side.png + biome-gefärbtem grass_block_side_overlay.png.
 */
function createCompositeGrassSideTexture(
  sideSrc: string,
  overlaySrc: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  // Sofortiger Fallback bis Bilder geladen sind
  ctx.fillStyle = '#866043';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#5d9b3b';
  ctx.fillRect(0, 0, 16, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;

  const drawComposite = (sideImg: HTMLImageElement, overlayImg: HTMLImageElement) => {
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(sideImg, 0, 0, 16, 16);

    // Overlay mit Plains-Biome-Grün (#79c05a) einfärben
    const ovCanvas = document.createElement('canvas');
    ovCanvas.width = 16;
    ovCanvas.height = 16;
    const ovCtx = ovCanvas.getContext('2d')!;
    ovCtx.imageSmoothingEnabled = false;
    ovCtx.drawImage(overlayImg, 0, 0, 16, 16);
    const imgData = ovCtx.getImageData(0, 0, 16, 16);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.round(d[i]! * PLAINS_GRASS_TINT.r);
      d[i + 1] = Math.round(d[i + 1]! * PLAINS_GRASS_TINT.g);
      d[i + 2] = Math.round(d[i + 2]! * PLAINS_GRASS_TINT.b);
    }
    ovCtx.putImageData(imgData, 0, 0);

    ctx.drawImage(ovCanvas, 0, 0, 16, 16);
    tex.needsUpdate = true;
  };

  const cachedSide = getReadyCachedImage(sideSrc);
  const cachedOverlay = getReadyCachedImage(overlaySrc);
  if (cachedSide && cachedOverlay) {
    drawComposite(cachedSide, cachedOverlay);
    return tex;
  }

  const sideImg = cachedSide ?? new Image();
  const overlayImg = cachedOverlay ?? new Image();
  let loaded = (cachedSide ? 1 : 0) + (cachedOverlay ? 1 : 0);

  const onImgLoad = () => {
    loaded++;
    if (loaded < 2) return;
    drawComposite(sideImg, overlayImg);
  };

  if (!cachedSide) {
    sideImg.onload = onImgLoad;
    sideImg.src = sideSrc;
  }
  if (!cachedOverlay) {
    overlayImg.onload = onImgLoad;
    overlayImg.src = overlaySrc;
  }

  return tex;
}

/**
 * Entfernt den schwarzen Hintergrund von Minecrafts full_moon.png (echte Alpha-Transparenz
 * für transparente WebGL-Canvas über dem Nacht-Shader).
 */
function createTransparentMoonTexture(src: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;

  const drawMoon = (img: HTMLImageElement) => {
    canvas.width = img.width || 32;
    canvas.height = img.height || 32;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    // Exaktes Screen-zu-Alpha-Unpremultiply: das 8x8 Mond-Quadrat bleibt messerscharf eckig,
    // und der feine Halo-Rand blendet nahtlos ohne harte Kreis- oder Schwarzkante in den Himmel aus.
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i]!;
      const g = d[i + 1]!;
      const b = d[i + 2]!;
      const maxC = Math.max(r, g, b);
      if (maxC <= 6) {
        d[i + 3] = 0;
      } else {
        const a = Math.min(255, Math.round(maxC * 1.15));
        const scale = 255 / maxC;
        d[i] = Math.min(255, Math.round(r * scale));
        d[i + 1] = Math.min(255, Math.round(g * scale));
        d[i + 2] = Math.min(255, Math.round(b * scale));
        d[i + 3] = a;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    tex.needsUpdate = true;
  };

  const cachedMoon = getReadyCachedImage(src);
  if (cachedMoon) {
    drawMoon(cachedMoon);
    return tex;
  }

  const img = new Image();
  img.onload = () => drawMoon(img);
  img.src = src;
  return tex;
}

/**
 * Setzt die UVs der 2x10x2 Minecraft-Fackel direkt auf die echte 16x16 torch.png (x: 7..9, y: 6..16).
 */
function applyTorchUVs(geo: THREE.BoxGeometry) {
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
  const setFace = (faceIdx: number, x0: number, y0: number, x1: number, y1: number) => {
    const u0 = x0 / 16;
    const u1 = x1 / 16;
    const vTop = 1 - y0 / 16;
    const vBot = 1 - y1 / 16;
    const base = faceIdx * 4;
    uvAttr.setXY(base + 0, u0, vTop);
    uvAttr.setXY(base + 1, u1, vTop);
    uvAttr.setXY(base + 2, u0, vBot);
    uvAttr.setXY(base + 3, u1, vBot);
  };
  // Seiten (+x, -x, +z, -z): voller 2x10 Fackel-Streifen (x: 7..9, y: 6..16)
  setFace(0, 7, 6, 9, 16);
  setFace(1, 7, 6, 9, 16);
  setFace(4, 7, 6, 9, 16);
  setFace(5, 7, 6, 9, 16);
  // Oberseite (+y): 2x2 Glut-Spitze (x: 7..9, y: 6..8)
  setFace(2, 7, 6, 9, 8);
  // Unterseite (-y): 2x2 Holz-Boden (x: 7..9, y: 14..16)
  setFace(3, 7, 14, 9, 16);
  uvAttr.needsUpdate = true;
}

/** Erstellt ein echtes gekreuztes Minecraft-Pflanzen-/Blumen-Mesh (2 sich kreuzende Planes im ±45°-Winkel) */
function buildCrossPlant(
  texture: THREE.Texture,
  size = 0.72,
  tintHex?: number
): THREE.Group {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshLambertMaterial({
    map: texture,
    color: tintHex ?? 0xffffff,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
  });

  const p1 = new THREE.Mesh(geo, mat);
  p1.position.y = size / 2;
  p1.rotation.y = Math.PI / 4;

  const p2 = new THREE.Mesh(geo, mat);
  p2.position.y = size / 2;
  p2.rotation.y = -Math.PI / 4;

  group.add(p1, p2);
  return group;
}

/** Erstellt ein echtes Minecraft-Hand-Item (flaches Pixel-Item für die Hand eines Charakters) */
function buildHeldItem(texture: THREE.Texture, size = 0.44): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshLambertMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Leichte 3D-Minecraft-Szene (Three.js) für Slide 4:
 * - Eure beiden Skins (skin_Bene.png & Skin_Tati.png) auf echten 3D-Minecraft-Figuren
 * - Blockiges 3D-Minecraft-Huhn mit Hüpf- & Flügel-Animation bei Tap
 * - Schwebende Grasblock-Insel mit warm flackernder Fackel, Funken & Pixel-Sternen
 * - Gyroskop-Kamera-Parallax über --rx / --ry ohne React-Re-Renders
 */
export function MinecraftScene3D({
  beneSkinSrc,
  tatiSkinSrc,
  hopTrigger,
  gyroSourceRef,
}: MinecraftScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hopStartRef = useRef<number>(-1);

  useEffect(() => {
    if (hopTrigger > 0) {
      hopStartRef.current = performance.now();
    }
  }, [hopTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const width = container.clientWidth || 390;
    const height = container.clientHeight || 390;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 2.25, 5.45);
    camera.lookAt(0, 0.88, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Kühle Nacht-Grundbeleuchtung + warmes Fackel-Punktlicht
    const ambient = new THREE.AmbientLight(0x88a2dc, 0.95);
    scene.add(ambient);

    const moonLight = new THREE.DirectionalLight(0xb9d0ff, 0.8);
    moonLight.position.set(-3, 6, 4);
    scene.add(moonLight);

    const torchLight = new THREE.PointLight(0xff9b3d, 4.2, 9, 1.5);
    torchLight.position.set(-1.35, 0.92, 0.85);
    scene.add(torchLight);

    // Schwebende Insel-Gruppe (leichtes sanftes Schweben)
    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    const loader = new THREE.TextureLoader();
    const loadPixelTex = (src: string) => {
      const cached = getReadyCachedImage(src);
      const tex = cached ? new THREE.Texture(cached) : loader.load(src);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      if (cached) {
        tex.needsUpdate = true;
      }
      return tex;
    };

    // Originale Minecraft-Block-Texturen aus public/assets/images/minecraft/
    const grassTopTex = loadPixelTex('/assets/images/minecraft/grass_block_top.png');
    const grassSideTex = createCompositeGrassSideTexture(
      '/assets/images/minecraft/grass_block_side.png',
      '/assets/images/minecraft/grass_block_side_overlay.png'
    );
    const dirtTex = loadPixelTex('/assets/images/minecraft/dirt.png');
    const torchTex = loadPixelTex('/assets/images/minecraft/torch.png');
    const chickenTex = loadPixelTex('/assets/images/minecraft/chicken_temperate.png');
    const flameTex = loadPixelTex('/assets/images/minecraft/flame.png');
    const smokeTextures = [0, 1, 2, 3, 4].map((i) =>
      loadPixelTex(`/assets/images/minecraft/generic_${i}.png`)
    );
    const pinkTulipTex = loadPixelTex('/assets/images/minecraft/pink_tulip.png');
    const redTulipTex = loadPixelTex('/assets/images/minecraft/red_tulip.png');
    const whiteTulipTex = loadPixelTex('/assets/images/minecraft/white_tulip.png');
    const shortGrassTex = loadPixelTex('/assets/images/minecraft/short_grass.png');
    const craftTopTex = loadPixelTex('/assets/images/minecraft/crafting_table_top.png');
    const craftFrontTex = loadPixelTex('/assets/images/minecraft/crafting_table_front.png');
    const craftSideTex = loadPixelTex('/assets/images/minecraft/crafting_table_side.png');
    const furnaceFrontTex = loadPixelTex('/assets/images/minecraft/furnace_front_on.png');
    const furnaceSideTex = loadPixelTex('/assets/images/minecraft/furnace_side.png');
    const furnaceTopTex = loadPixelTex('/assets/images/minecraft/furnace_top.png');
    const wheatSeedsTex = loadPixelTex('/assets/images/minecraft/wheat_seeds.png');
    const moonTex = createTransparentMoonTexture(
      '/assets/images/minecraft/moon_phases.png'
    );

    const grassMaterials = [
      new THREE.MeshLambertMaterial({ map: grassSideTex }),
      new THREE.MeshLambertMaterial({ map: grassSideTex }),
      new THREE.MeshLambertMaterial({ map: grassTopTex, color: 0x79c05a }),
      new THREE.MeshLambertMaterial({ map: dirtTex }),
      new THREE.MeshLambertMaterial({ map: grassSideTex }),
      new THREE.MeshLambertMaterial({ map: grassSideTex }),
    ];
    const dirtMat = new THREE.MeshLambertMaterial({ map: dirtTex });

    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    // Breiter Minecraft-Boden von Rand zu Rand (10 Blöcke breit, 4 Blöcke tief + solide Erdschicht darunter)
    for (let x = -4.5; x <= 4.5; x += 1) {
      for (let z = -2; z <= 1; z += 1) {
        const block = new THREE.Mesh(blockGeo, grassMaterials);
        block.position.set(x, -0.5, z);
        islandGroup.add(block);
      }
      // 2 Lagen Erde direkt darunter für durchgehenden Boden bis ganz nach unten
      for (let y = -1.5; y >= -2.5; y -= 1) {
        for (let z = -1; z <= 1; z += 1) {
          const under = new THREE.Mesh(blockGeo, dirtMat);
          under.position.set(x, y, z);
          islandGroup.add(under);
        }
      }
    }

    // Originale Minecraft-Fackel vorne links auf der Insel (gemappt aus torch.png)
    const torchGroup = new THREE.Group();
    torchGroup.position.set(-1.35, 0, 0.85);
    const torchGeo = new THREE.BoxGeometry(2 * PX, 10 * PX, 2 * PX);
    applyTorchUVs(torchGeo);
    const stick = new THREE.Mesh(
      torchGeo,
      new THREE.MeshBasicMaterial({ map: torchTex })
    );
    stick.position.y = 5 * PX;
    torchGroup.add(stick);

    // Echte Minecraft-Fackelflamme (flame.png als Billboard-Sprite direkt über der Fackelspitze)
    const flameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameTex,
        transparent: true,
        depthWrite: false,
      })
    );
    flameSprite.position.set(0, 11.8 * PX, 0);
    flameSprite.scale.set(0.24, 0.24, 1);
    torchGroup.add(flameSprite);
    islandGroup.add(torchGroup);

    // Echte Minecraft-Fackel-Rauchpartikel (generic_0..4.png) + zweite kleine Flammen-Partikel
    const smokeParticles: {
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      offset: number;
      speed: number;
      driftX: number;
      driftZ: number;
    }[] = [];
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTextures[0],
        color: 0x9ca3af,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(0.22, 0.22, 1);
      islandGroup.add(sprite);
      smokeParticles.push({
        sprite,
        mat,
        offset: i * 0.25,
        speed: 0.42 + i * 0.06,
        driftX: (i % 2 === 0 ? 1 : -1) * 0.05,
        driftZ: (i < 2 ? 1 : -1) * 0.04,
      });
    }

    // Werkbank & glühender Ofen hinten auf der Insel (originale Mojang-Texturen)
    const utilityGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
    const craftingTable = new THREE.Mesh(utilityGeo, [
      new THREE.MeshLambertMaterial({ map: craftSideTex }),
      new THREE.MeshLambertMaterial({ map: craftSideTex }),
      new THREE.MeshLambertMaterial({ map: craftTopTex }),
      new THREE.MeshLambertMaterial({ map: craftSideTex }),
      new THREE.MeshLambertMaterial({ map: craftFrontTex }),
      new THREE.MeshLambertMaterial({ map: craftSideTex }),
    ]);
    craftingTable.position.set(-0.42, 0.34, -0.95);
    islandGroup.add(craftingTable);

    const furnace = new THREE.Mesh(utilityGeo, [
      new THREE.MeshLambertMaterial({ map: furnaceSideTex }),
      new THREE.MeshLambertMaterial({ map: furnaceSideTex }),
      new THREE.MeshLambertMaterial({ map: furnaceTopTex }),
      new THREE.MeshLambertMaterial({ map: furnaceTopTex }),
      new THREE.MeshLambertMaterial({ map: furnaceFrontTex }),
      new THREE.MeshLambertMaterial({ map: furnaceSideTex }),
    ]);
    furnace.position.set(0.32, 0.34, -0.95);
    islandGroup.add(furnace);

    // Tulpen (ihre Lieblingsblumen!) & kurzes Minecraft-Gras verteilt über den breiten Boden
    const plants: [THREE.Texture, number, number, number, number | undefined][] = [
      [pinkTulipTex, 1.48, 0.72, 0.62, undefined],
      [pinkTulipTex, -1.62, -0.15, 0.56, undefined],
      [pinkTulipTex, -2.65, 0.45, 0.6, undefined],
      [whiteTulipTex, 1.56, 0.08, 0.56, undefined],
      [whiteTulipTex, 2.55, 0.52, 0.58, undefined],
      [redTulipTex, -0.95, 1.08, 0.52, undefined],
      [redTulipTex, 2.25, -0.45, 0.56, undefined],
      [shortGrassTex, 1.05, 1.02, 0.58, 0x79c05a],
      [shortGrassTex, -1.55, 0.42, 0.52, 0x79c05a],
      [shortGrassTex, -2.35, -0.55, 0.58, 0x79c05a],
      [shortGrassTex, 2.95, 0.15, 0.56, 0x79c05a],
    ];
    for (const [tex, px, pz, size, tint] of plants) {
      const plant = buildCrossPlant(tex, size, tint);
      plant.position.set(px, 0, pz);
      islandGroup.add(plant);
    }

    // Originaler Minecraft-Vollmond (geht beim Wechsel von Slide 3 -> 4 synchron zum Call-Timer auf!)
    const moonMat = new THREE.SpriteMaterial({
      map: moonTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const moonSprite = new THREE.Sprite(moonMat);
    moonSprite.scale.set(1.55, 1.55, 1);
    moonSprite.position.set(0.6, 0.5, -5.2);
    scene.add(moonSprite);

    // 3D-Minecraft-Huhn vorne mittig mit originaler Mojang-Textur (chicken_temperate.png)
    const chicken = buildMinecraftChicken(chickenTex);
    chicken.root.position.set(0, 0, 0.72);
    chicken.root.scale.setScalar(1.05);
    islandGroup.add(chicken.root);

    // Eure beiden 3D-Minecraft-Skins laden (+ Items in den Händen: Bene Weizensamen, Tati pinke Tulpe)
    let beneRig: CharacterRig | null = null;
    let tatiRig: CharacterRig | null = null;
    const loadedTextures: THREE.Texture[] = [
      grassTopTex,
      grassSideTex,
      dirtTex,
      torchTex,
      chickenTex,
      flameTex,
      ...smokeTextures,
      pinkTulipTex,
      redTulipTex,
      whiteTulipTex,
      shortGrassTex,
      craftTopTex,
      craftFrontTex,
      craftSideTex,
      furnaceFrontTex,
      furnaceSideTex,
      furnaceTopTex,
      wheatSeedsTex,
      moonTex,
    ];

    const loadSkin = (src: string, onReady: (tex: THREE.Texture) => void) => {
      const cached = getReadyCachedImage(src);
      if (cached) {
        const tex = new THREE.Texture(cached);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        loadedTextures.push(tex);
        onReady(tex);
        return;
      }
      loader.load(src, (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(tex);
        onReady(tex);
      });
    };

    loadSkin(beneSkinSrc, (tex) => {
      beneRig = buildMinecraftCharacter(tex);
      beneRig.root.position.set(-0.92, 0, -0.08);
      beneRig.root.rotation.y = 0.28;
      // Bene hält originale Minecraft-Weizensamen (frontal Richtung Kamera & Huhn)
      const seeds = buildHeldItem(wheatSeedsTex, 0.42);
      seeds.position.set(0.4 * PX, -7.8 * PX, 2.9 * PX);
      seeds.rotation.set(-0.18, 0.12, 0.08);
      beneRig.rightArm.add(seeds);
      islandGroup.add(beneRig.root);
    });

    loadSkin(tatiSkinSrc, (tex) => {
      tatiRig = buildMinecraftCharacter(tex);
      tatiRig.root.position.set(0.92, 0, -0.08);
      tatiRig.root.rotation.y = -0.28;
      // Tati hält eine originale pinke Minecraft-Tulpe (Stiel sauber in der Hand, Blüte oben)
      const tulip = buildHeldItem(pinkTulipTex, 0.48);
      tulip.position.set(-0.3 * PX, -6.6 * PX, 2.7 * PX);
      tulip.rotation.set(0.18, -0.15, -0.08);
      tatiRig.leftArm.add(tulip);
      islandGroup.add(tatiRig.root);
    });

    const handleResize = () => {
      const w = container.clientWidth || 340;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const startMs = performance.now();

    const animate = (now: number) => {
      // Sofort ersten Frame rendern, damit beim Slide-Übergang kein leerer Frame aufblitzt
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = (now - startMs) / 1000;

      // Fester Boden (kein Schweben nach oben, damit unten kein Spalt entsteht)
      islandGroup.position.y = 0;

      // Flackerndes Fackel-Licht + echte Minecraft-Flamme & Rauch-Sprites (generic_0..4.png)
      torchLight.intensity =
        3.9 + Math.sin(t * 11.3) * 0.35 + Math.cos(t * 17.7) * 0.22;
      const flameScale = 0.23 + Math.sin(t * 12.5) * 0.025;
      flameSprite.scale.set(flameScale, flameScale, 1);
      flameSprite.position.y = 11.8 * PX + Math.sin(t * 9.5) * 0.012;

      for (const p of smokeParticles) {
        const life = (t * p.speed + p.offset) % 1;
        const frameIdx = Math.min(
          smokeTextures.length - 1,
          Math.floor(life * smokeTextures.length)
        );
        if (p.mat.map !== smokeTextures[frameIdx]) {
          p.mat.map = smokeTextures[frameIdx]!;
          p.mat.needsUpdate = true;
        }
        p.sprite.position.set(
          -1.35 + p.driftX * life + Math.sin(t * 2.2 + p.offset * 8) * 0.03,
          0.78 + life * 0.78,
          0.85 + p.driftZ * life
        );
        const s = 0.16 + life * 0.14;
        p.sprite.scale.set(s, s, 1);
        p.mat.opacity = Math.sin(life * Math.PI) * 0.72;
      }

      // Aufgehender Minecraft-Vollmond (synchron zum 2,4s Zeitraffer des Call-Timers!)
      const moonProgress = Math.min(1, t / 2.4);
      const moonEase = 1 - Math.pow(1 - moonProgress, 3);
      moonSprite.position.set(
        0.55 + moonEase * 1.25,
        0.65 + moonEase * 2.45 + Math.sin(t * 0.6) * 0.04,
        -5.2
      );
      moonMat.opacity = Math.min(0.95, moonEase * 1.15);

      // Sanfte Idle-Bewegung für beide Charaktere (Arme mit Items leicht nach vorne gehoben)
      if (beneRig) {
        beneRig.head.rotation.y = Math.sin(t * 0.9) * 0.16;
        beneRig.head.rotation.x = Math.sin(t * 0.65) * 0.06;
        beneRig.leftArm.rotation.x = Math.sin(t * 1.6) * 0.07;
        beneRig.rightArm.rotation.x = -0.42 - Math.sin(t * 1.4) * 0.06;
      }
      if (tatiRig) {
        tatiRig.head.rotation.y = Math.sin(t * 0.85 + 1.4) * 0.16;
        tatiRig.head.rotation.x = Math.cos(t * 0.7) * 0.06;
        tatiRig.leftArm.rotation.x = -0.40 - Math.sin(t * 1.35 + 0.5) * 0.06;
        tatiRig.rightArm.rotation.x = Math.sin(t * 1.55 + 0.5) * 0.07;
      }

      // Huhn: sanftes Kopfnicken + Hüpf- & Flügel-Animation bei Tap
      chicken.head.rotation.y = Math.sin(t * 1.4) * 0.25;
      chicken.head.rotation.x = Math.sin(t * 2.1) * 0.08;

      if (hopStartRef.current > 0) {
        const hopElapsed = (now - hopStartRef.current) / 480;
        if (hopElapsed >= 1) {
          hopStartRef.current = -1;
          chicken.root.position.y = 0;
          chicken.leftWing.rotation.z = 0;
          chicken.rightWing.rotation.z = 0;
        } else {
          chicken.root.position.y = Math.sin(hopElapsed * Math.PI) * 0.55;
          const flap = Math.abs(Math.sin(hopElapsed * Math.PI * 3)) * 0.95;
          chicken.leftWing.rotation.z = flap;
          chicken.rightWing.rotation.z = -flap;
        }
      } else {
        chicken.leftWing.rotation.z = Math.abs(Math.sin(t * 2.2)) * 0.06;
        chicken.rightWing.rotation.z = -Math.abs(Math.sin(t * 2.2)) * 0.06;
      }

      // Gyroskop- / Maus-Kamera-Parallax direkt aus CSS-Variablen
      const el = gyroSourceRef?.current ?? document.documentElement;
      const rx = Number.parseFloat(el.style.getPropertyValue('--rx')) || 0;
      const ry = Number.parseFloat(el.style.getPropertyValue('--ry')) || 0;

      camera.position.x = ry * 1.05;
      camera.position.y = 2.35 - rx * 0.48;
      camera.lookAt(0, 0.92, 0);

      renderer.render(scene, camera);
    };

    // Sofort ersten Frame rendern, damit beim Slide-Übergang kein leerer Frame aufblitzt
    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      for (const tex of loadedTextures) tex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [beneSkinSrc, tatiSkinSrc, gyroSourceRef]);

  return (
    <div
      ref={mountRef}
      className="h-full w-full"
      aria-label="3D Minecraft-Szene mit euren Skins und dem Huhn"
    />
  );
}
