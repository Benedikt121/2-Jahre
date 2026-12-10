 export type RoomCategoryId =
  | 'base'
  | 'window'
  | 'rug'
  | 'sofa'
  | 'table'
  | 'lamp'
  | 'wall'
  | 'extra';

export type RoomCutoutCategoryId = Exclude<RoomCategoryId, 'base'>;

export type RoomLightingMood =
  | 'golden-hour'
  | 'blue-hour'
  | 'garden'
  | 'sea'
  | 'stained-glass';

export type RoomWallSide =
  | 'left'
  | 'right'
  | 'corner'
  | 'floor'
  | 'ceiling'
  | 'front';

export type SofaSide = 'left' | 'right' | 'corner';

export interface RoomPlacement {
  cx: number;
  cy: number;
  width: number;
  zIndex: number;
  rotation: number;
}

export interface RoomBasePreset {
  id: string;
  label: string;
  wallLeft: string;
  wallRight: string;
  ceiling: string;
  baseboard: string;
  floorLight: string;
  floorDark: string;
  floorLine: string;
  hasStucco?: boolean;
  swatchAccent: string;
}

export interface RoomCutoutItem {
  id: string;
  category: RoomCutoutCategoryId;
  label: string;
  file: string;
  widthPx: number;
  heightPx: number;
  wallSide: RoomWallSide;
  lightingMood?: RoomLightingMood;
  placement: RoomPlacement;
  altPlacementBySofaSide?: Partial<Record<SofaSide, RoomPlacement>>;
}

export interface RoomState {
  baseId: string;
  windowId: string | null;
  rugId: string | null;
  sofaId: string | null;
  tableId: string | null;
  lampId: string | null;
  wallId: string | null;
  extraId: string | null;
  showOurPhoto: boolean;
}

export const ROOM_STORAGE_KEY = '2jahre_apartment_room_v1';

export const DEFAULT_EMPTY_ROOM_STATE: RoomState = {
  baseId: 'cream-oak',
  windowId: null,
  rugId: null,
  sofaId: null,
  tableId: null,
  lampId: null,
  wallId: null,
  extraId: null,
  showOurPhoto: false,
};

export const APARTMENT_CONFIG = {
  introLine1: 'Was hoffentlich bald kommt',
  introLine2: 'Unsere erste eigene Wohnung',
  headerTitle: 'Wohnzimmer',
  showcaseTitle: 'Unser erstes Wohnzimmer',
  ourPhoto: 'images/room-photo.jpeg',
  ourPhotoLabel: 'Unser Foto',
  roomGeometry: {
    canonicalWidthPx: 1000,
    canonicalHeightPx: 1250,
    cornerSeamX: 48,
    floorCorner: [48, 58] as const,
    ceilingCorner: [48, 6] as const,
  },
  categories: [
    { id: 'sofa', label: 'Sofa' },
    { id: 'window', label: 'Fenster' },
    { id: 'rug', label: 'Teppich' },
    { id: 'table', label: 'Tisch' },
    { id: 'lamp', label: 'Licht' },
    { id: 'wall', label: 'Wände' },
    { id: 'extra', label: 'Extras' },
    { id: 'base', label: 'Farben' },
  ] as readonly { id: RoomCategoryId; label: string }[],
  basePresets: [
    {
      id: 'cream-oak',
      label: 'Altbau Creme',
      wallLeft: '#F4EFE6',
      wallRight: '#EAE2D3',
      ceiling: '#FAF7F0',
      baseboard: '#E5DCCB',
      floorLight: '#D8B488',
      floorDark: '#C9A173',
      floorLine: '#B3895B',
      hasStucco: true,
      swatchAccent: '#D8B488',
    },
    {
      id: 'pink-ceiling',
      label: 'Rosa Decke',
      wallLeft: '#F5ECE8',
      wallRight: '#ECE0DA',
      ceiling: '#E4AABB',
      baseboard: '#E7D8D1',
      floorLight: '#DFBE96',
      floorDark: '#D1AC80',
      floorLine: '#BA9467',
      hasStucco: true,
      swatchAccent: '#E4AABB',
    },
    {
      id: 'sage-walnut',
      label: 'Salbei & Nuss',
      wallLeft: '#DFE6D9',
      wallRight: '#D1DBCA',
      ceiling: '#F5F3EC',
      baseboard: '#CAD4C2',
      floorLight: '#B68E68',
      floorDark: '#A17954',
      floorLine: '#876240',
      hasStucco: true,
      swatchAccent: '#9FB892',
    },
    {
      id: 'sand-terracotta',
      label: 'Warmes Sand',
      wallLeft: '#F0E2D3',
      wallRight: '#E5D3BF',
      ceiling: '#F4CEB8',
      baseboard: '#DEC9B4',
      floorLight: '#CFA274',
      floorDark: '#BE8E5F',
      floorLine: '#A47548',
      hasStucco: false,
      swatchAccent: '#E4A884',
    },
    {
      id: 'lavender-birch',
      label: 'Lavendel-Loft',
      wallLeft: '#EAE4F2',
      wallRight: '#DFD8EA',
      ceiling: '#F7F4FB',
      baseboard: '#D6CEE2',
      floorLight: '#E1CCA9',
      floorDark: '#D3BA93',
      floorLine: '#BC9F76',
      hasStucco: true,
      swatchAccent: '#C5B4DF',
    },
    {
      id: 'butter-retro',
      label: '70s Buttergelb',
      wallLeft: '#F6EDCF',
      wallRight: '#ECE0BC',
      ceiling: '#FBF6E8',
      baseboard: '#E2D4AB',
      floorLight: '#C59567',
      floorDark: '#B38254',
      floorLine: '#97693E',
      hasStucco: false,
      swatchAccent: '#E8C96D',
    },
  ] as readonly RoomBasePreset[],
  items: [
    // === FENSTER (6) ===
    {
      id: 'window-sunset-corner',
      category: 'window',
      label: 'Sunset-Eckfenster',
      file: 'room-layers/window-sunset-corner.png',
      widthPx: 780,
      heightPx: 549,
      wallSide: 'corner',
      lightingMood: 'golden-hour',
      placement: { cx: 47.5, cy: 32, width: 56, zIndex: 10, rotation: 0 },
    },
    {
      id: 'window-blue-hour-left',
      category: 'window',
      label: 'Blue-Hour Skyline',
      file: 'room-layers/window-blue-hour-left.png',
      widthPx: 365,
      heightPx: 646,
      wallSide: 'left',
      lightingMood: 'blue-hour',
      placement: { cx: 24, cy: 34, width: 29, zIndex: 10, rotation: -0.5 },
    },
    {
      id: 'window-garden-left',
      category: 'window',
      label: 'Garten-Fenster',
      file: 'room-layers/window-garden-left.png',
      widthPx: 736,
      heightPx: 780,
      wallSide: 'left',
      lightingMood: 'garden',
      placement: { cx: 23, cy: 35, width: 38, zIndex: 10, rotation: -0.5 },
    },
    {
      id: 'window-sea-arch',
      category: 'window',
      label: 'Meerblick',
      file: 'room-layers/window-sea-arch.png',
      widthPx: 532,
      heightPx: 780,
      wallSide: 'front',
      lightingMood: 'sea',
      placement: { cx: 25, cy: 34, width: 27, zIndex: 10, rotation: 0.5 },
      altPlacementBySofaSide: {
        left: { cx: 74, cy: 34, width: 27, zIndex: 10, rotation: -0.5 },
        right: { cx: 25, cy: 34, width: 27, zIndex: 10, rotation: 0.5 },
        corner: { cx: 24, cy: 33, width: 26, zIndex: 10, rotation: 0.5 },
      },
    },
    {
      id: 'window-stained-glass',
      category: 'window',
      label: 'Buntglas',
      file: 'room-layers/window-stained-glass.png',
      widthPx: 390,
      heightPx: 780,
      wallSide: 'front',
      lightingMood: 'stained-glass',
      placement: { cx: 25, cy: 34, width: 20, zIndex: 10, rotation: -0.5 },
      altPlacementBySofaSide: {
        left: { cx: 74, cy: 34, width: 20, zIndex: 10, rotation: 0.5 },
        right: { cx: 25, cy: 34, width: 20, zIndex: 10, rotation: -0.5 },
        corner: { cx: 75, cy: 33, width: 19, zIndex: 10, rotation: 0.5 },
      },
    },
    {
      id: 'window-skyline-right',
      category: 'window',
      label: 'Abend-Skyline',
      file: 'room-layers/window-skyline-right.png',
      widthPx: 143,
      heightPx: 352,
      wallSide: 'right',
      lightingMood: 'golden-hour',
      placement: { cx: 74, cy: 32, width: 18, zIndex: 10, rotation: 0.5 },
    },

    // === TEPPICHE (5) ===
    {
      id: 'rug-green-pink-wave',
      category: 'rug',
      label: 'Grün-Pink Welle',
      file: 'room-layers/rug-green-pink-wave.png',
      widthPx: 780,
      heightPx: 249,
      wallSide: 'floor',
      placement: { cx: 50, cy: 80, width: 74, zIndex: 20, rotation: -0.5 },
    },
    {
      id: 'rug-rainbow-wave',
      category: 'rug',
      label: 'Regenbogen',
      file: 'room-layers/rug-rainbow-wave.png',
      widthPx: 780,
      heightPx: 431,
      wallSide: 'floor',
      placement: { cx: 50, cy: 79, width: 71, zIndex: 20, rotation: 0 },
    },
    {
      id: 'rug-pastel-checker',
      category: 'rug',
      label: 'Pastell-Karo',
      file: 'room-layers/rug-pastel-checker.png',
      widthPx: 335,
      heightPx: 263,
      wallSide: 'floor',
      placement: { cx: 49, cy: 78.5, width: 55, zIndex: 20, rotation: 0.5 },
    },
    {
      id: 'rug-70s-geo',
      category: 'rug',
      label: '70s Geometrie',
      file: 'room-layers/rug-70s-geo.png',
      widthPx: 780,
      heightPx: 422,
      wallSide: 'floor',
      placement: { cx: 50, cy: 79.5, width: 71, zIndex: 20, rotation: 0 },
    },
    {
      id: 'rug-checker-sheep',
      category: 'rug',
      label: 'Schachbrett',
      file: 'room-layers/rug-checker-sheep.png',
      widthPx: 780,
      heightPx: 495,
      wallSide: 'floor',
      placement: { cx: 52, cy: 79, width: 64, zIndex: 20, rotation: -0.5 },
    },

    // === SOFAS (6) ===
    {
      id: 'sofa-cream-camaleonda',
      category: 'sofa',
      label: 'Creme Bouclé',
      file: 'room-layers/sofa-cream-camaleonda.png',
      widthPx: 388,
      heightPx: 232,
      wallSide: 'left',
      placement: { cx: 32, cy: 65, width: 58, zIndex: 30, rotation: 0 },
    },
    {
      id: 'sofa-olive-bubble',
      category: 'sofa',
      label: 'Oliv Bubble',
      file: 'room-layers/sofa-olive-bubble.png',
      widthPx: 442,
      heightPx: 207,
      wallSide: 'left',
      placement: { cx: 33, cy: 66, width: 60, zIndex: 30, rotation: 0 },
    },
    {
      id: 'sofa-brown-cord',
      category: 'sofa',
      label: 'Schoko-Cord',
      file: 'room-layers/sofa-brown-cord.png',
      widthPx: 780,
      heightPx: 466,
      wallSide: 'left',
      placement: { cx: 34, cy: 66, width: 62, zIndex: 30, rotation: 0 },
    },
    {
      id: 'sofa-rainbow-corner',
      category: 'sofa',
      label: 'Regenbogen-Ecke',
      file: 'room-layers/sofa-rainbow-corner.png',
      widthPx: 780,
      heightPx: 384,
      wallSide: 'corner',
      placement: { cx: 49, cy: 64.5, width: 72, zIndex: 30, rotation: 0 },
    },
    {
      id: 'sofa-orange-bubble',
      category: 'sofa',
      label: 'Orange 8-Ball',
      file: 'room-layers/sofa-orange-bubble.png',
      widthPx: 603,
      heightPx: 395,
      wallSide: 'right',
      placement: { cx: 68, cy: 65, width: 56, zIndex: 30, rotation: 0 },
    },
    {
      id: 'sofa-pink-togo',
      category: 'sofa',
      label: 'Rosa Togo',
      file: 'room-layers/sofa-pink-togo.png',
      widthPx: 624,
      heightPx: 402,
      wallSide: 'right',
      placement: { cx: 68, cy: 65, width: 56, zIndex: 30, rotation: 0 },
    },

    // === COUCHTISCHE (5) ===
    {
      id: 'table-marble-round',
      category: 'table',
      label: 'Marmor Rund',
      file: 'room-layers/table-marble-round.png',
      widthPx: 301,
      heightPx: 195,
      wallSide: 'floor',
      placement: { cx: 52, cy: 82, width: 34, zIndex: 40, rotation: -1 },
      altPlacementBySofaSide: {
        left: { cx: 53, cy: 80.5, width: 33, zIndex: 40, rotation: -1 },
        right: { cx: 48, cy: 81, width: 33, zIndex: 40, rotation: 1 },
        corner: { cx: 50, cy: 81, width: 33, zIndex: 40, rotation: 0 },
      },
    },
    {
      id: 'table-chrome-glass',
      category: 'table',
      label: 'Chrom & Glas',
      file: 'room-layers/table-chrome-glass.png',
      widthPx: 442,
      heightPx: 351,
      wallSide: 'floor',
      placement: { cx: 48, cy: 81, width: 34, zIndex: 40, rotation: 0.5 },
      altPlacementBySofaSide: {
        left: { cx: 54, cy: 81, width: 34, zIndex: 40, rotation: -0.5 },
        right: { cx: 49, cy: 81, width: 34, zIndex: 40, rotation: 0.5 },
        corner: { cx: 50, cy: 81, width: 34, zIndex: 40, rotation: 0 },
      },
    },
    {
      id: 'table-red-spaceage',
      category: 'table',
      label: 'Rot Space-Age',
      file: 'room-layers/table-red-spaceage.png',
      widthPx: 577,
      heightPx: 481,
      wallSide: 'floor',
      placement: { cx: 51, cy: 81, width: 34, zIndex: 40, rotation: -0.5 },
      altPlacementBySofaSide: {
        left: { cx: 54, cy: 81, width: 34, zIndex: 40, rotation: -0.5 },
        right: { cx: 48, cy: 81, width: 34, zIndex: 40, rotation: 0.5 },
        corner: { cx: 52, cy: 81, width: 34, zIndex: 40, rotation: -0.5 },
      },
    },
    {
      id: 'table-turquoise-ottoman',
      category: 'table',
      label: 'Türkis Samt',
      file: 'room-layers/table-turquoise-ottoman.png',
      widthPx: 279,
      heightPx: 207,
      wallSide: 'floor',
      placement: { cx: 52, cy: 81, width: 33, zIndex: 40, rotation: 0.5 },
      altPlacementBySofaSide: {
        left: { cx: 54, cy: 81, width: 33, zIndex: 40, rotation: 0.5 },
        right: { cx: 48, cy: 81, width: 33, zIndex: 40, rotation: -0.5 },
        corner: { cx: 50, cy: 81, width: 33, zIndex: 40, rotation: 0 },
      },
    },
    {
      id: 'table-mirror-orb',
      category: 'table',
      label: 'Spiegel & Kugel',
      file: 'room-layers/table-mirror-orb.png',
      widthPx: 433,
      heightPx: 278,
      wallSide: 'floor',
      placement: { cx: 50, cy: 81, width: 34, zIndex: 40, rotation: 0 },
      altPlacementBySofaSide: {
        left: { cx: 54, cy: 81, width: 34, zIndex: 40, rotation: -0.5 },
        right: { cx: 49, cy: 81, width: 34, zIndex: 40, rotation: 0.5 },
        corner: { cx: 50, cy: 81, width: 34, zIndex: 40, rotation: 0 },
      },
    },

    // === LAMPEN & LICHT (6) ===
    {
      id: 'lamp-disco-ball',
      category: 'lamp',
      label: 'Discokugel',
      file: 'room-layers/lamp-disco-ball.png',
      widthPx: 128,
      heightPx: 219,
      wallSide: 'ceiling',
      placement: { cx: 49, cy: 12, width: 16, zIndex: 50, rotation: 1 },
    },
    {
      id: 'lamp-pink-lantern',
      category: 'lamp',
      label: 'Rosa Lampion',
      file: 'room-layers/lamp-pink-lantern.png',
      widthPx: 275,
      heightPx: 276,
      wallSide: 'ceiling',
      placement: { cx: 49, cy: 13, width: 23, zIndex: 50, rotation: -1 },
    },
    {
      id: 'lamp-akari-floor',
      category: 'lamp',
      label: 'Akari-Lampe',
      file: 'room-layers/lamp-akari-floor.png',
      widthPx: 175,
      heightPx: 680,
      wallSide: 'corner',
      placement: { cx: 42, cy: 46, width: 12, zIndex: 35, rotation: 0 },
      altPlacementBySofaSide: {
        left: { cx: 60, cy: 48, width: 12, zIndex: 35, rotation: 0.5 },
        right: { cx: 39.5, cy: 48, width: 12, zIndex: 35, rotation: -0.5 },
        corner: { cx: 11, cy: 54, width: 12, zIndex: 35, rotation: 0.5 },
      },
    },
    {
      id: 'lamp-lava-green',
      category: 'lamp',
      label: 'Lavalampe',
      file: 'room-layers/lamp-lava-green.png',
      widthPx: 138,
      heightPx: 675,
      wallSide: 'corner',
      placement: { cx: 42, cy: 47, width: 9, zIndex: 35, rotation: 0 },
      altPlacementBySofaSide: {
        left: { cx: 60, cy: 47, width: 9, zIndex: 35, rotation: 0.5 },
        right: { cx: 40, cy: 47, width: 9, zIndex: 35, rotation: -0.5 },
        corner: { cx: 88, cy: 54, width: 9, zIndex: 35, rotation: -0.5 },
      },
    },
    {
      id: 'lamp-neon-palm',
      category: 'lamp',
      label: 'Neon-Palme',
      file: 'room-layers/lamp-neon-palm.png',
      widthPx: 192,
      heightPx: 338,
      wallSide: 'left',
      placement: { cx: 87, cy: 62, width: 18, zIndex: 35, rotation: 1 },
      altPlacementBySofaSide: {
        left: { cx: 63, cy: 55, width: 17, zIndex: 35, rotation: -1 },
        right: { cx: 36, cy: 55, width: 17, zIndex: 35, rotation: 1 },
        corner: { cx: 88, cy: 62, width: 18, zIndex: 35, rotation: -1 },
      },
    },
    {
      id: 'lamp-ciao-bella',
      category: 'lamp',
      label: 'CIAO BELLA',
      file: 'room-layers/lamp-ciao-bella.png',
      widthPx: 86,
      heightPx: 88,
      wallSide: 'right',
      placement: { cx: 62, cy: 26, width: 13, zIndex: 15, rotation: -2 },
      altPlacementBySofaSide: {
        left: { cx: 60, cy: 25, width: 13, zIndex: 15, rotation: 1.5 },
        right: { cx: 38, cy: 25, width: 13, zIndex: 15, rotation: -1.5 },
        corner: { cx: 87, cy: 27, width: 13, zIndex: 15, rotation: 1.5 },
      },
    },

    // === WAND-DEKO (5) ===
    {
      id: 'wall-music-posters',
      category: 'wall',
      label: 'Musik-Poster',
      file: 'room-layers/wall-music-posters.png',
      widthPx: 324,
      heightPx: 498,
      wallSide: 'right',
      placement: { cx: 77, cy: 33, width: 23, zIndex: 15, rotation: 0.5 },
    },
    {
      id: 'wall-matisse-mirror',
      category: 'wall',
      label: 'Matisse & Spiegel',
      file: 'room-layers/wall-matisse-mirror.png',
      widthPx: 545,
      heightPx: 472,
      wallSide: 'right',
      placement: { cx: 74, cy: 34, width: 36, zIndex: 15, rotation: 0 },
    },
    {
      id: 'wall-bauhaus-left',
      category: 'wall',
      label: 'Bauhaus-Galerie',
      file: 'room-layers/wall-bauhaus-left.png',
      widthPx: 246,
      heightPx: 289,
      wallSide: 'left',
      placement: { cx: 23, cy: 34, width: 24, zIndex: 15, rotation: -0.5 },
      altPlacementBySofaSide: {
        left: { cx: 23, cy: 34, width: 24, zIndex: 15, rotation: -0.5 },
        right: { cx: 23, cy: 34, width: 24, zIndex: 15, rotation: -0.5 },
        corner: { cx: 10.5, cy: 37, width: 18, zIndex: 15, rotation: -0.5 },
      },
    },
    {
      id: 'wall-shelves-front',
      category: 'wall',
      label: 'Bilderleisten',
      file: 'room-layers/wall-shelves-front.png',
      widthPx: 476,
      heightPx: 364,
      wallSide: 'front',
      placement: { cx: 74, cy: 34, width: 31, zIndex: 15, rotation: 0.5 },
      altPlacementBySofaSide: {
        left: { cx: 74, cy: 34, width: 31, zIndex: 15, rotation: 0.5 },
        right: { cx: 24, cy: 34, width: 31, zIndex: 15, rotation: -0.5 },
        corner: { cx: 82, cy: 35, width: 26, zIndex: 15, rotation: 0.5 },
      },
    },
    {
      id: 'wall-fire-of-love',
      category: 'wall',
      label: 'Fire of Love',
      file: 'room-layers/wall-fire-of-love.png',
      widthPx: 305,
      heightPx: 397,
      wallSide: 'left',
      placement: { cx: 21, cy: 35, width: 23, zIndex: 15, rotation: -1 },
    },

    // === EXTRAS (5) ===
    {
      id: 'extra-vinyl-shelf',
      category: 'extra',
      label: 'Vinyl-Regal',
      file: 'room-layers/extra-vinyl-shelf.png',
      widthPx: 237,
      heightPx: 324,
      wallSide: 'right',
      placement: { cx: 79, cy: 65.5, width: 27, zIndex: 25, rotation: 0 },
      altPlacementBySofaSide: {
        left: { cx: 79, cy: 65.5, width: 27, zIndex: 25, rotation: 0 },
        right: { cx: 19, cy: 66, width: 25, zIndex: 25, rotation: 0 },
        corner: { cx: 86, cy: 68, width: 24, zIndex: 25, rotation: 0 },
      },
    },
    {
      id: 'extra-monstera',
      category: 'extra',
      label: 'Monstera',
      file: 'room-layers/extra-monstera.png',
      widthPx: 303,
      heightPx: 265,
      wallSide: 'corner',
      placement: { cx: 48, cy: 54, width: 27, zIndex: 25, rotation: 0 },
      altPlacementBySofaSide: {
        left: { cx: 61, cy: 56, width: 27, zIndex: 25, rotation: 1 },
        right: { cx: 36, cy: 56, width: 27, zIndex: 25, rotation: -1 },
        corner: { cx: 14, cy: 65, width: 25, zIndex: 25, rotation: -1 },
      },
    },
    {
      id: 'extra-togo-chair',
      category: 'extra',
      label: 'Togo-Sessel',
      file: 'room-layers/extra-togo-chair.png',
      widthPx: 680,
      heightPx: 579,
      wallSide: 'left',
      placement: { cx: 20, cy: 74.5, width: 31, zIndex: 45, rotation: -1 },
      altPlacementBySofaSide: {
        left: { cx: 80, cy: 74.5, width: 31, zIndex: 45, rotation: 1 },
        right: { cx: 20, cy: 74.5, width: 31, zIndex: 45, rotation: -1 },
        corner: { cx: 17, cy: 80, width: 29, zIndex: 45, rotation: -1 },
      },
    },
    {
      id: 'extra-magenta-chair',
      category: 'extra',
      label: 'Magenta-Sessel',
      file: 'room-layers/extra-magenta-chair.png',
      widthPx: 227,
      heightPx: 200,
      wallSide: 'right',
      placement: { cx: 80, cy: 75, width: 29, zIndex: 45, rotation: 1 },
      altPlacementBySofaSide: {
        left: { cx: 80, cy: 75, width: 29, zIndex: 45, rotation: 1 },
        right: { cx: 21, cy: 75, width: 29, zIndex: 45, rotation: -1 },
        corner: { cx: 83, cy: 80, width: 27, zIndex: 45, rotation: 1 },
      },
    },
    {
      id: 'extra-black-cat',
      category: 'extra',
      label: 'Schwarze Katze',
      file: 'room-layers/extra-black-cat.png',
      widthPx: 119,
      heightPx: 125,
      wallSide: 'floor',
      placement: { cx: 21, cy: 84.5, width: 13, zIndex: 45, rotation: -1 },
      altPlacementBySofaSide: {
        left: { cx: 78, cy: 85, width: 13, zIndex: 45, rotation: 1 },
        right: { cx: 22, cy: 85, width: 13, zIndex: 45, rotation: -1 },
        corner: { cx: 21, cy: 84.5, width: 13, zIndex: 45, rotation: -1 },
      },
    },
  ] as readonly RoomCutoutItem[],
};
