import {
  DEFAULT_EMPTY_ROOM_STATE,
  ROOM_STORAGE_KEY,
  STORY_CONFIG,
  type RoomBasePreset,
  type RoomCutoutItem,
  type RoomLightingMood,
  type RoomPlacement,
  type RoomState,
  type SofaSide,
} from '../config/storyConfig';

const { apartment } = STORY_CONFIG;

export function getSofaSide(sofaId: string | null): SofaSide | null {
  if (!sofaId) return null;
  const sofa = apartment.items.find((i) => i.id === sofaId);
  if (!sofa) return null;
  if (sofa.wallSide === 'left' || sofa.wallSide === 'right' || sofa.wallSide === 'corner') {
    return sofa.wallSide;
  }
  return null;
}

export function resolveItemPlacement(
  item: RoomCutoutItem,
  sofaSide: SofaSide | null
): RoomPlacement {
  if (sofaSide && item.altPlacementBySofaSide?.[sofaSide]) {
    return item.altPlacementBySofaSide[sofaSide]!;
  }
  return item.placement;
}

export function resolveOurPhotoPlacement(state: RoomState): RoomPlacement {
  const win = apartment.items.find((i) => i.id === state.windowId);
  const wall = apartment.items.find((i) => i.id === state.wallId);
  const sofaSide = getSofaSide(state.sofaId);

  const winX = win ? resolveItemPlacement(win, sofaSide).cx : null;
  const wallX = wall ? resolveItemPlacement(wall, sofaSide).cx : null;

  // Prefer the freer wall side for our Washi-Tape Polaroid
  const leftOccupied = (winX !== null && winX < 46) || (wallX !== null && wallX < 46);
  const rightOccupied = (winX !== null && winX > 52) || (wallX !== null && wallX > 52);

  if (!rightOccupied) {
    return { cx: 66, cy: 32, width: 15.5, zIndex: 17, rotation: 3.2 };
  }
  if (!leftOccupied) {
    return { cx: 31, cy: 32, width: 15.5, zIndex: 17, rotation: -3.2 };
  }
  // Both sides have something: tuck neatly near the inner corner seam
  return { cx: 58, cy: 23, width: 13.5, zIndex: 18, rotation: 2.5 };
}

export function getPlacedCutouts(state: RoomState): RoomCutoutItem[] {
  const ids = [
    state.windowId,
    state.rugId,
    state.sofaId,
    state.tableId,
    state.lampId,
    state.wallId,
    state.extraId,
  ].filter((id): id is string => Boolean(id));

  const sofaSide = getSofaSide(state.sofaId);
  const items = ids
    .map((id) => apartment.items.find((item) => item.id === id))
    .filter((item): item is RoomCutoutItem => Boolean(item));

  return items.sort(
    (a, b) =>
      resolveItemPlacement(a, sofaSide).zIndex -
      resolveItemPlacement(b, sofaSide).zIndex
  );
}

export function countPlacedItems(state: RoomState): number {
  let count = 0;
  if (state.windowId) count++;
  if (state.rugId) count++;
  if (state.sofaId) count++;
  if (state.tableId) count++;
  if (state.lampId) count++;
  if (state.wallId) count++;
  if (state.extraId) count++;
  if (state.showOurPhoto) count++;
  return count;
}

export function getBasePreset(baseId: string): RoomBasePreset {
  return (
    apartment.basePresets.find((b) => b.id === baseId) ??
    apartment.basePresets[0]!
  );
}

export function getLightingMood(windowId: string | null): RoomLightingMood | null {
  if (!windowId) return null;
  const win = apartment.items.find((i) => i.id === windowId);
  return win?.lightingMood ?? null;
}

export function loadSavedRoomState(): RoomState | null {
  try {
    const raw = window.localStorage.getItem(ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RoomState>;
    return {
      ...DEFAULT_EMPTY_ROOM_STATE,
      ...parsed,
    };
  } catch {
    return null;
  }
}

export function saveRoomState(state: RoomState): void {
  try {
    window.localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoomBaseOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: RoomBasePreset
) {
  const cx = 0.48 * w;
  const floorY = 0.58 * h;
  const sideFloorY = 0.73 * h;
  const ceilY = 0.06 * h;

  // Left wall
  ctx.fillStyle = base.wallLeft;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cx, ceilY);
  ctx.lineTo(cx, floorY);
  ctx.lineTo(0, sideFloorY);
  ctx.closePath();
  ctx.fill();

  // Right wall
  ctx.fillStyle = base.wallRight;
  ctx.beginPath();
  ctx.moveTo(cx, ceilY);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, sideFloorY);
  ctx.lineTo(cx, floorY);
  ctx.closePath();
  ctx.fill();

  // Ceiling
  ctx.fillStyle = base.ceiling;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(cx, ceilY);
  ctx.closePath();
  ctx.fill();

  // Corner seam subtle shadow
  const seamGrad = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
  seamGrad.addColorStop(0, 'rgba(40,30,20,0)');
  seamGrad.addColorStop(0.5, 'rgba(40,30,20,0.08)');
  seamGrad.addColorStop(1, 'rgba(40,30,20,0)');
  ctx.fillStyle = seamGrad;
  ctx.fillRect(cx - 40, ceilY, 80, floorY - ceilY);

  // Parquet floor base
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, sideFloorY);
  ctx.lineTo(cx, floorY);
  ctx.lineTo(w, sideFloorY);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.clip();

  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, base.floorDark);
  floorGrad.addColorStop(1, base.floorLight);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Perspective parquet lines radiating from vanishing point near corner
  ctx.strokeStyle = base.floorLine;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  for (let i = -8; i <= 14; i++) {
    const bx = (i / 10) * w;
    ctx.beginPath();
    ctx.moveTo(cx, floorY - 30);
    ctx.lineTo(bx, h + 40);
    ctx.stroke();
  }
  for (let j = 1; j <= 10; j++) {
    const t = Math.pow(j / 10, 1.35);
    const y = floorY + t * (h - floorY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Baseboards
  ctx.strokeStyle = base.baseboard;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, sideFloorY);
  ctx.lineTo(cx, floorY);
  ctx.lineTo(w, sideFloorY);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(40,30,20,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, ceilY);
  ctx.lineTo(cx, floorY);
  ctx.stroke();
}

function drawLightingMoodOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mood: RoomLightingMood | null
) {
  if (!mood) return;
  ctx.save();
  if (mood === 'golden-hour') {
    const g = ctx.createLinearGradient(0, 0.1 * h, w, 0.9 * h);
    g.addColorStop(0, 'rgba(255, 195, 95, 0.24)');
    g.addColorStop(0.5, 'rgba(255, 165, 70, 0.10)');
    g.addColorStop(1, 'rgba(255, 120, 50, 0.04)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'blue-hour') {
    ctx.fillStyle = 'rgba(22, 34, 72, 0.22)';
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'garden') {
    const g = ctx.createRadialGradient(0.2 * w, 0.35 * h, 40, 0.35 * w, 0.5 * h, w * 0.75);
    g.addColorStop(0, 'rgba(210, 245, 190, 0.18)');
    g.addColorStop(1, 'rgba(210, 245, 190, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'sea') {
    const g = ctx.createRadialGradient(0.3 * w, 0.3 * h, 40, 0.4 * w, 0.5 * h, w * 0.8);
    g.addColorStop(0, 'rgba(170, 230, 255, 0.2)');
    g.addColorStop(1, 'rgba(170, 230, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (mood === 'stained-glass') {
    const spots = [
      { x: 0.36 * w, y: 0.52 * h, r: 160, c: 'rgba(244, 114, 182, 0.18)' },
      { x: 0.54 * w, y: 0.64 * h, r: 150, c: 'rgba(251, 191, 36, 0.16)' },
      { x: 0.65 * w, y: 0.48 * h, r: 140, c: 'rgba(56, 189, 248, 0.16)' },
    ];
    for (const s of spots) {
      const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, s.r);
      g.addColorStop(0, s.c);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }
  ctx.restore();
}

export async function renderRoomToBlob(state: RoomState): Promise<Blob | null> {
  const W = apartment.roomGeometry.canonicalWidthPx;
  const H = apartment.roomGeometry.canonicalHeightPx;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = getBasePreset(state.baseId);
  drawRoomBaseOnCanvas(ctx, W, H, base);

  const sofaSide = getSofaSide(state.sofaId);
  const cutouts = getPlacedCutouts(state);

  const loadedCutouts = await Promise.all(
    cutouts.map(async (item) => ({
      item,
      img: await loadImage(`/assets/${item.file}`),
    }))
  );

  const photoImg = state.showOurPhoto
    ? await loadImage(`/assets/${apartment.ourPhoto}`)
    : null;
  const photoPlacement = resolveOurPhotoPlacement(state);
  let drewPhoto = false;

  const drawPhoto = () => {
    if (!photoImg || drewPhoto) return;
    drewPhoto = true;
    const pw = (photoPlacement.width / 100) * W;
    const ph = pw * 1.2;
    const px = (photoPlacement.cx / 100) * W;
    const py = (photoPlacement.cy / 100) * H;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((photoPlacement.rotation * Math.PI) / 180);
    ctx.shadowColor = 'rgba(20, 15, 10, 0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';
    const pad = pw * 0.075;
    const imgW = pw - pad * 2;
    const imgH = imgW;
    // Cover-crop square photo
    const sRatio = photoImg.width / photoImg.height;
    let sx = 0;
    let sy = 0;
    let sw = photoImg.width;
    let sh = photoImg.height;
    if (sRatio > 1) {
      sw = photoImg.height;
      sx = (photoImg.width - sw) / 2;
    } else {
      sh = photoImg.width;
      sy = (photoImg.height - sh) / 2;
    }
    ctx.drawImage(photoImg, sx, sy, sw, sh, -imgW / 2, -ph / 2 + pad, imgW, imgH);
    // Washi tape strip on top
    ctx.fillStyle = 'rgba(244, 180, 198, 0.78)';
    ctx.fillRect(-pw * 0.24, -ph / 2 - 10, pw * 0.48, 22);
    ctx.restore();
  };

  for (const { item, img } of loadedCutouts) {
    const p = resolveItemPlacement(item, sofaSide);
    if (state.showOurPhoto && !drewPhoto && p.zIndex > photoPlacement.zIndex) {
      drawPhoto();
    }
    if (!img) continue;
    const dw = (p.width / 100) * W;
    const dh = dw * (img.height / img.width);
    const dx = (p.cx / 100) * W;
    const dy = (p.cy / 100) * H;

    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.shadowColor = 'rgba(18, 12, 8, 0.26)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  if (state.showOurPhoto && !drewPhoto) {
    drawPhoto();
  }

  drawLightingMoodOnCanvas(ctx, W, H, getLightingMood(state.windowId));

  // Subtle editorial Zine stamp bottom-right
  ctx.save();
  ctx.fillStyle = 'rgba(28, 22, 18, 0.55)';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Unser Wohnzimmer · 2 Jahre', W - 28, H - 24);
  ctx.restore();

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}

export async function exportRoomImage(state: RoomState): Promise<boolean> {
  const blob = await renderRoomToBlob(state);
  if (!blob) return false;

  const file = new File([blob], 'unser-wohnzimmer.png', { type: 'image/png' });

  // Prefer native iOS Share Sheet (allows direct "Bild sichern" into Photos)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: 'Unser erstes Wohnzimmer',
      });
      return true;
    } catch {
      // User cancelled share sheet or unsupported; fall back to download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'unser-wohnzimmer.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}
