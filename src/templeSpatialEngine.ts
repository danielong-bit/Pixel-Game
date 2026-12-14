/**
 * Temple Spatial Decomposition, Metric Depth (Near=Black, Far=Purple) & Surface Normal Engine.
 *
 * Pure geometry + pixel-buffer synthesis so both Node unit tests and the browser WebGL/Canvas
 * renderer share identical architectural fold-line (折线) decomposition, per-object Metric Depth,
 * per-object Surface Normal (macro face orientation + fine-carving Sobel gradients), and
 * interactive pick-up-and-move state.
 */

export type TempleRenderViewMode = 'lit' | 'depth' | 'normal' | 'decompose';

export type TempleLayerKind = 'statue' | 'pillar' | 'censer' | 'table' | 'cushion';

export interface TempleLayerSpec {
  id: string;
  nameZh: string;
  nameEn: string;
  kind: TempleLayerKind;
  /** Bounding box in 1280x720 temple space */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 2.5D ground-contact Y coordinate used for painter's-order occlusion against player */
  sortY: number;
  /** Normalized metric depth: 0 = closest foreground (black), 1 = farthest sanctuary wall (purple) */
  baseDepth: number;
  /** Silhouette mask shape when extracting from the temple background */
  maskShape: 'sprite' | 'pillar' | 'ellipse' | 'censer' | 'table' | 'sideTableL' | 'sideTableR';
  /** Whether picking/moving inpaints the footprint underneath on the room backdrop */
  inpaintFootprint: boolean;
}

export interface TempleLayerRuntimeState {
  id: string;
  offsetX: number;
  offsetY: number;
  depthBias: number; // -0.25 .. +0.25 manual depth adjustment
  scale: number;     // 0.7 .. 1.35
}

export interface PerspectivePlaneSample {
  /** Metric depth in [0, 1]: 0 = near (black), 1 = far (purple) */
  depth: number;
  /** Macro unit surface normal in tangent space: +X right, +Y up, +Z toward viewer */
  nx: number;
  ny: number;
  nz: number;
  plane: 'back_wall' | 'left_wall' | 'right_wall' | 'floor' | 'ceiling' | 'altar';
}

export const TEMPLE_SPACE_W = 1280;
export const TEMPLE_SPACE_H = 720;

/**
 * Architectural perspective fold lines (折线) of the Temple Hall interior in normalized [0..1] space.
 * All 4 temple stages share this exact symmetrical one-point perspective box.
 */
export const TEMPLE_FOLD_LINES = {
  backLeft: 0.275,
  backRight: 0.725,
  backTop: 0.225,
  backBottom: 0.605,
  vanishingX: 0.5,
  vanishingY: 0.43,
} as const;

/**
 * 13 decomposed architectural & prop layers extracted along the room's perspective fold lines.
 * Every object owns its own Metric Depth map, Surface Normal map, 2.5D sortY, and pick/move transform.
 */
export const TEMPLE_LAYER_SPECS: readonly TempleLayerSpec[] = [
  {
    id: 'buddha',
    nameZh: '中央佛像',
    nameEn: 'Central Buddha',
    kind: 'statue',
    x: 541,
    y: 125,
    w: 198,
    h: 264,
    sortY: 383,
    baseDepth: 0.63,
    maskShape: 'sprite',
    inpaintFootprint: false,
  },
  {
    id: 'altar_table',
    nameZh: '供桌香案',
    nameEn: 'Offering Table',
    kind: 'table',
    x: 518,
    y: 430,
    w: 244,
    h: 96,
    sortY: 472,
    baseDepth: 0.50,
    maskShape: 'table',
    inpaintFootprint: true,
  },
  {
    id: 'censer',
    nameZh: '青铜香炉',
    nameEn: 'Bronze Censer',
    kind: 'censer',
    x: 586,
    y: 458,
    w: 108,
    h: 104,
    sortY: 548,
    baseDepth: 0.37,
    maskShape: 'censer',
    inpaintFootprint: true,
  },
  {
    id: 'pillar_mid_l',
    nameZh: '左中殿红柱',
    nameEn: 'Left Mid Pillar',
    kind: 'pillar',
    x: 294,
    y: 170,
    w: 62,
    h: 372,
    sortY: 536,
    baseDepth: 0.45,
    maskShape: 'pillar',
    inpaintFootprint: true,
  },
  {
    id: 'pillar_mid_r',
    nameZh: '右中殿红柱',
    nameEn: 'Right Mid Pillar',
    kind: 'pillar',
    x: 924,
    y: 170,
    w: 62,
    h: 372,
    sortY: 536,
    baseDepth: 0.45,
    maskShape: 'pillar',
    inpaintFootprint: true,
  },
  {
    id: 'side_table_l',
    nameZh: '左壁供桌',
    nameEn: 'Left Side Table',
    kind: 'table',
    x: 52,
    y: 446,
    w: 132,
    h: 118,
    sortY: 556,
    baseDepth: 0.34,
    maskShape: 'sideTableL',
    inpaintFootprint: true,
  },
  {
    id: 'side_table_r',
    nameZh: '右壁供桌',
    nameEn: 'Right Side Table',
    kind: 'table',
    x: 1096,
    y: 446,
    w: 132,
    h: 118,
    sortY: 556,
    baseDepth: 0.34,
    maskShape: 'sideTableR',
    inpaintFootprint: true,
  },
  {
    id: 'pillar_front_l',
    nameZh: '左前景大柱',
    nameEn: 'Left Front Pillar',
    kind: 'pillar',
    x: 176,
    y: 96,
    w: 76,
    h: 508,
    sortY: 598,
    baseDepth: 0.21,
    maskShape: 'pillar',
    inpaintFootprint: true,
  },
  {
    id: 'pillar_front_r',
    nameZh: '右前景大柱',
    nameEn: 'Right Front Pillar',
    kind: 'pillar',
    x: 1028,
    y: 96,
    w: 76,
    h: 508,
    sortY: 598,
    baseDepth: 0.21,
    maskShape: 'pillar',
    inpaintFootprint: true,
  },
  {
    id: 'cushion_mid_l',
    nameZh: '左中排蒲团',
    nameEn: 'Left Mid Cushion',
    kind: 'cushion',
    x: 386,
    y: 590,
    w: 98,
    h: 48,
    sortY: 626,
    baseDepth: 0.24,
    maskShape: 'ellipse',
    inpaintFootprint: true,
  },
  {
    id: 'cushion_mid_r',
    nameZh: '右中排蒲团',
    nameEn: 'Right Mid Cushion',
    kind: 'cushion',
    x: 796,
    y: 590,
    w: 98,
    h: 48,
    sortY: 626,
    baseDepth: 0.24,
    maskShape: 'ellipse',
    inpaintFootprint: true,
  },
  {
    id: 'cushion_front_l',
    nameZh: '左前景蒲团',
    nameEn: 'Left Front Cushion',
    kind: 'cushion',
    x: 344,
    y: 636,
    w: 122,
    h: 56,
    sortY: 676,
    baseDepth: 0.12,
    maskShape: 'ellipse',
    inpaintFootprint: true,
  },
  {
    id: 'cushion_front_r',
    nameZh: '右前景蒲团',
    nameEn: 'Right Front Cushion',
    kind: 'cushion',
    x: 814,
    y: 636,
    w: 122,
    h: 56,
    sortY: 676,
    baseDepth: 0.12,
    maskShape: 'ellipse',
    inpaintFootprint: true,
  },
];

export function createInitialLayerStates(): Record<string, TempleLayerRuntimeState> {
  const states: Record<string, TempleLayerRuntimeState> = {};
  for (const spec of TEMPLE_LAYER_SPECS) {
    states[spec.id] = {
      id: spec.id,
      offsetX: 0,
      offsetY: 0,
      depthBias: 0,
      scale: 1,
    };
  }
  return states;
}

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/**
 * Encodes normalized Metric Depth (0 = closest foreground, 1 = farthest back wall)
 * into the user-requested visual palette:
 *   Near  (0.0) -> Deep Black (#07040d)
 *   Mid   (0.5) -> Deep Indigo / Violet (#55258f)
 *   Far   (1.0) -> Luminous Purple / Lavender (#c896ff)
 */
export function encodeMetricDepthColor(depth01: number): [number, number, number] {
  const d = clamp01(depth01);
  // Smooth perceptual curve so foreground objects are distinctly dark/black and far hall glows purple
  const p = Math.pow(d, 1.15);
  let r: number;
  let g: number;
  let b: number;
  if (p < 0.45) {
    const t = p / 0.45;
    r = 6 + t * (74 - 6);
    g = 4 + t * (26 - 4);
    b = 12 + t * (126 - 12);
  } else {
    const t = (p - 0.45) / 0.55;
    r = 74 + t * (206 - 74);
    g = 26 + t * (152 - 26);
    b = 126 + t * (255 - 126);
  }
  return [Math.round(r), Math.round(g), Math.round(b)];
}

/**
 * Encodes a unit tangent-space surface normal (nx, ny, nz) into standard RGB [0..255]:
 *   Facing viewer (0, 0, +1) -> Lavender-Blue (128, 128, 255)
 *   Facing up     (0, +1, 0) -> Green         (128, 255, 128)
 *   Facing right  (+1, 0, 0) -> Red/Pink      (255, 128, 128)
 *   Facing left   (-1, 0, 0) -> Cyan/Teal     (0,   128, 128)
 */
export function encodeSurfaceNormalRGB(nx: number, ny: number, nz: number): [number, number, number] {
  const len = Math.hypot(nx, ny, nz) || 1;
  const ux = nx / len;
  const uy = ny / len;
  const uz = nz / len;
  return [
    Math.round(clamp01(ux * 0.5 + 0.5) * 255),
    Math.round(clamp01(uy * 0.5 + 0.5) * 255),
    Math.round(clamp01(uz * 0.5 + 0.5) * 255),
  ];
}

/**
 * Evaluates the 3D architectural perspective box of the Temple Hall along its fold lines (折线).
 * Gives every room pixel its exact macro Metric Depth and macro Surface Normal before fine-carving detail is layered on.
 */
export function sampleTempleRoomPerspective(nx: number, ny: number): PerspectivePlaneSample {
  const { backLeft, backRight, backTop, backBottom } = TEMPLE_FOLD_LINES;

  // Perspective fold lines connecting the 4 viewport corners to the back sanctuary rectangle
  const leftEdgeAtY =
    ny < backTop
      ? (ny / backTop) * backLeft
      : ny > backBottom
        ? ((1 - ny) / (1 - backBottom)) * backLeft
        : backLeft;
  const rightEdgeAtY =
    ny < backTop
      ? 1 - (ny / backTop) * (1 - backRight)
      : ny > backBottom
        ? 1 - ((1 - ny) / (1 - backBottom)) * (1 - backRight)
        : backRight;

  // Stepped central stone altar block projecting forward from the back wall
  if (nx >= 0.32 && nx <= 0.68 && ny >= 0.505 && ny <= 0.695) {
    const isTopSlab = (ny >= 0.505 && ny <= 0.545) || (ny >= 0.575 && ny <= 0.605);
    const altarDepth = 0.66 - ((ny - 0.505) / 0.19) * 0.10;
    if (isTopSlab) {
      return { depth: altarDepth, nx: 0, ny: 0.84, nz: 0.54, plane: 'altar' };
    }
    return { depth: altarDepth, nx: 0, ny: 0.08, nz: 0.996, plane: 'altar' };
  }

  // Left wall (angled inward, facing right +X and slightly toward viewer +Z)
  if (nx < leftEdgeAtY) {
    const t = clamp01(nx / Math.max(0.001, backLeft));
    const depth = 0.04 + Math.pow(t, 0.92) * 0.84;
    return { depth, nx: 0.86, ny: 0.04, nz: 0.51, plane: 'left_wall' };
  }

  // Right wall (angled inward, facing left -X and slightly toward viewer +Z)
  if (nx > rightEdgeAtY) {
    const t = clamp01((1 - nx) / Math.max(0.001, 1 - backRight));
    const depth = 0.04 + Math.pow(t, 0.92) * 0.84;
    return { depth, nx: -0.86, ny: 0.04, nz: 0.51, plane: 'right_wall' };
  }

  // Ceiling & beams (sloping away from top edge toward back sanctuary top beam, facing DOWN -Y)
  if (ny < backTop) {
    const t = clamp01(ny / backTop);
    const depth = 0.06 + Math.pow(t, 0.88) * 0.86;
    return { depth, nx: 0, ny: -0.82, nz: 0.57, plane: 'ceiling' };
  }

  // Floor flagstones (receding from bottom edge up to altar base, facing UP +Y)
  if (ny > backBottom) {
    const t = clamp01((1 - ny) / (1 - backBottom));
    const depth = 0.02 + Math.pow(t, 0.86) * 0.78;
    return { depth, nx: 0, ny: 0.88, nz: 0.47, plane: 'floor' };
  }

  // Far back sanctuary wall (facing directly toward viewer +Z)
  const centerArch = 1 - Math.hypot((nx - 0.5) * 2.4, (ny - 0.41) * 2.8);
  const depth = clamp01(0.88 + Math.max(0, centerArch) * 0.08);
  return { depth, nx: 0, ny: 0.04, nz: 0.999, plane: 'back_wall' };
}

/**
 * Evaluates the cutout alpha [0..1] for a decomposed architectural/prop layer mask.
 */
export function evaluateLayerMaskAlpha(
  maskShape: TempleLayerSpec['maskShape'],
  u: number, // 0..1 across layer box width
  v: number, // 0..1 across layer box height
): number {
  if (maskShape === 'sprite') return 1;

  if (maskShape === 'pillar') {
    // Straight tapered column shaft with flared capital at top and stone plinth base at bottom
    const capFlare = v < 0.14 ? 0.12 * (1 - v / 0.14) : 0;
    const baseFlare = v > 0.90 ? 0.18 * ((v - 0.90) / 0.10) : 0;
    const halfW = 0.34 + capFlare + baseFlare;
    const dist = Math.abs(u - 0.5);
    const edgeX = clamp01((halfW - dist) / 0.06);
    const edgeY = Math.min(clamp01(v / 0.03), clamp01((1 - v) / 0.03));
    return edgeX * edgeY;
  }

  if (maskShape === 'ellipse') {
    // Round prayer cushion / flesh mound footprint
    const dx = (u - 0.5) / 0.46;
    const dy = (v - 0.52) / 0.44;
    const r = Math.hypot(dx, dy);
    return clamp01((1.04 - r) / 0.14);
  }

  if (maskShape === 'censer') {
    // Bronze tripod incense burner silhouette: rim + rounded belly + three feet
    const dx = (u - 0.5) / 0.44;
    const dy = (v - 0.48) / 0.44;
    const belly = clamp01((1.02 - Math.hypot(dx * 0.98, dy * 1.05)) / 0.12);
    const ears =
      v >= 0.24 && v <= 0.48 && Math.abs(u - 0.5) <= 0.48
        ? clamp01((0.48 - Math.abs(u - 0.5)) / 0.06)
        : 0;
    const feet =
      v >= 0.72 && v <= 0.97 && (Math.abs(u - 0.27) < 0.12 || Math.abs(u - 0.5) < 0.12 || Math.abs(u - 0.73) < 0.12)
        ? clamp01((0.98 - v) / 0.05)
        : 0;
    return Math.max(belly, ears * 0.92, feet);
  }

  if (maskShape === 'table') {
    // Offering table top + legs (leaving central underside semi-open)
    const topBar = v <= 0.38 ? clamp01((0.48 - Math.abs(u - 0.5)) / 0.04) * clamp01(v / 0.06) : 0;
    const leftLeg = u >= 0.07 && u <= 0.20 && v >= 0.32 ? clamp01((0.97 - v) / 0.05) : 0;
    const rightLeg = u >= 0.80 && u <= 0.93 && v >= 0.32 ? clamp01((0.97 - v) / 0.05) : 0;
    const apron = v >= 0.30 && v <= 0.54 && Math.abs(u - 0.5) <= 0.42 ? 0.92 : 0;
    return Math.max(topBar, leftLeg, rightLeg, apron);
  }

  if (maskShape === 'sideTableL' || maskShape === 'sideTableR') {
    const edgeX = clamp01((0.47 - Math.abs(u - 0.5)) / 0.05);
    const topHalf = v <= 0.46 ? edgeX * clamp01(v / 0.06) : 0;
    const legs =
      v > 0.40 && v <= 0.97 && (Math.abs(u - 0.16) < 0.10 || Math.abs(u - 0.42) < 0.08 || Math.abs(u - 0.84) < 0.10)
        ? clamp01((0.98 - v) / 0.05)
        : 0;
    return Math.max(topHalf, legs);
  }

  return 1;
}

/**
 * Generates Metric Depth (grayscale scalar + purple/black visualization) and Tangent-Space Surface Normal
 * buffers for the full temple room by combining perspective fold-line geometry with Sobel fine-carving gradients.
 */
export function buildTempleRoomDepthAndNormal(
  albedoRgba: Uint8ClampedArray,
  width: number,
  height: number,
  reliefStrength = 1.65,
): {
  depthFloat: Float32Array;
  depthVisRgba: Uint8ClampedArray;
  depthGrayRgba: Uint8ClampedArray;
  normalRgba: Uint8ClampedArray;
} {
  const total = width * height;
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    luma[i] = (albedoRgba[o] * 0.299 + albedoRgba[o + 1] * 0.587 + albedoRgba[o + 2] * 0.114) / 255;
  }

  const depthFloat = new Float32Array(total);
  const depthVisRgba = new Uint8ClampedArray(total * 4);
  const depthGrayRgba = new Uint8ClampedArray(total * 4);
  const normalRgba = new Uint8ClampedArray(total * 4);

  for (let y = 0; y < height; y++) {
    const ym1 = y > 0 ? y - 1 : 0;
    const yp1 = y < height - 1 ? y + 1 : height - 1;
    const ny = y / Math.max(1, height - 1);

    for (let x = 0; x < width; x++) {
      const xm1 = x > 0 ? x - 1 : 0;
      const xp1 = x < width - 1 ? x + 1 : width - 1;
      const nx = x / Math.max(1, width - 1);

      const idx = y * width + x;
      const o = idx * 4;

      // 3x3 Sobel gradient for fine stone/wood/flesh carving relief
      const tl = luma[ym1 * width + xm1];
      const tc = luma[ym1 * width + x];
      const tr = luma[ym1 * width + xp1];
      const ml = luma[y * width + xm1];
      const mr = luma[y * width + xp1];
      const bl = luma[yp1 * width + xm1];
      const bc = luma[yp1 * width + x];
      const br = luma[yp1 * width + xp1];

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      // Macro room geometry along architectural fold lines
      const geom = sampleTempleRoomPerspective(nx, ny);

      // Micro-relief depth modulation (brighter carved ridges pop slightly closer; dark crevices recede)
      const microDepth = (0.5 - luma[idx]) * 0.045;
      const d = clamp01(geom.depth + microDepth);
      depthFloat[idx] = d;

      // Metric depth purple-to-black visualization
      const [dr, dg, db] = encodeMetricDepthColor(d);
      depthVisRgba[o] = dr;
      depthVisRgba[o + 1] = dg;
      depthVisRgba[o + 2] = db;
      depthVisRgba[o + 3] = 255;

      // Grayscale metric depth texture for WebGL 3D light transport & raycast shadows
      // Store (1 - d) in G (nearness/height) and d in R (metric distance)
      const dByte = Math.round(d * 255);
      const nearByte = Math.round((1 - d) * 255);
      depthGrayRgba[o] = dByte;
      depthGrayRgba[o + 1] = nearByte;
      depthGrayRgba[o + 2] = dByte;
      depthGrayRgba[o + 3] = 255;

      // Combine macro plane normal (gives room 3D orientation) + Sobel carving normal (holds fine carving)
      const fnx = geom.nx - gx * reliefStrength;
      const fny = geom.ny + gy * reliefStrength;
      const fnz = Math.max(0.22, geom.nz);
      const [nr, ng, nb] = encodeSurfaceNormalRGB(fnx, fny, fnz);
      normalRgba[o] = nr;
      normalRgba[o + 1] = ng;
      normalRgba[o + 2] = nb;
      normalRgba[o + 3] = 255;
    }
  }

  return { depthFloat, depthVisRgba, depthGrayRgba, normalRgba };
}

/**
 * Generates an individual object's Metric Depth (near=black, far=purple) and Surface Normal map
 * tailored to its 3D volume kind ('statue' | 'pillar' | 'censer' | 'table' | 'cushion')
 * PLUS Sobel fine-carving normals extracted from its RGBA sprite pixels.
 */
export function buildObjectDepthAndNormal(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  kind: TempleLayerKind,
  baseDepth: number,
  reliefStrength = 2.1,
): {
  depthVisRgba: Uint8ClampedArray;
  depthGrayRgba: Uint8ClampedArray;
  normalRgba: Uint8ClampedArray;
} {
  const total = width * height;
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    luma[i] = (rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114) / 255;
  }

  const depthVisRgba = new Uint8ClampedArray(total * 4);
  const depthGrayRgba = new Uint8ClampedArray(total * 4);
  const normalRgba = new Uint8ClampedArray(total * 4);

  for (let y = 0; y < height; y++) {
    const ym1 = y > 0 ? y - 1 : 0;
    const yp1 = y < height - 1 ? y + 1 : height - 1;
    const v = y / Math.max(1, height - 1);

    for (let x = 0; x < width; x++) {
      const xm1 = x > 0 ? x - 1 : 0;
      const xp1 = x < width - 1 ? x + 1 : width - 1;
      const u = x / Math.max(1, width - 1);

      const idx = y * width + x;
      const o = idx * 4;
      const alpha = rgba[o + 3];
      if (alpha < 6) continue;

      const tl = luma[ym1 * width + xm1];
      const tc = luma[ym1 * width + x];
      const tr = luma[ym1 * width + xp1];
      const ml = luma[y * width + xm1];
      const mr = luma[y * width + xp1];
      const bl = luma[yp1 * width + xm1];
      const bc = luma[yp1 * width + x];
      const br = luma[yp1 * width + xp1];

      const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
      const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);

      let macroNx = 0;
      let macroNy = 0;
      let macroNz = 1;
      let localBulge = 0; // positive = protrudes closer toward camera (lower depth value)

      if (kind === 'pillar') {
        // Cylindrical volume: left side faces -X (cyan), center faces +Z (blue), right side faces +X (red)
        const cx = clamp01((u - 0.16) / 0.68) * 2 - 1;
        macroNx = cx * 0.88;
        macroNy = 0;
        macroNz = Math.sqrt(Math.max(0.12, 1 - macroNx * macroNx));
        localBulge = macroNz * 0.065;
      } else if (kind === 'cushion') {
        // Domed prayer cushion: top faces UP (+Y green), rim curves radially
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.5) * 2;
        const r = Math.min(1, Math.hypot(dx, dy));
        macroNx = dx * 0.58;
        macroNy = 0.68 - dy * 0.42;
        macroNz = Math.max(0.28, 1 - r * 0.52);
        localBulge = (1 - r * r) * 0.05;
      } else if (kind === 'censer') {
        // Spherical/tripod bronze urn
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.48) * 2;
        const r = Math.min(1, Math.hypot(dx, dy));
        macroNx = dx * 0.82;
        macroNy = -dy * 0.62 + (v < 0.28 ? 0.35 : 0);
        macroNz = Math.sqrt(Math.max(0.14, 1 - Math.min(0.85, r * r * 0.85)));
        localBulge = macroNz * 0.07;
      } else if (kind === 'table') {
        // Top tabletop plane faces UP (+Y green); front apron & legs face viewer (+Z blue)
        if (v < 0.34) {
          macroNx = (u - 0.5) * 0.12;
          macroNy = 0.86;
          macroNz = 0.50;
          localBulge = (v / 0.34) * 0.04;
        } else {
          macroNx = (u - 0.5) * 0.22;
          macroNy = 0.06;
          macroNz = 0.97;
          localBulge = 0.045;
        }
      } else {
        // 'statue' (Buddha): sculpted 3D torso/head/lotus projection + curved outer halo
        const dx = (u - 0.5) * 2;
        const dy = (v - 0.52) * 2;
        const isHalo = Math.hypot(dx * 0.9, (v - 0.38) * 2.1) > 0.58 && v < 0.72;
        macroNx = dx * (isHalo ? 0.48 : 0.72);
        macroNy = -dy * 0.35 + (v > 0.72 ? 0.30 : 0);
        macroNz = Math.max(0.32, 1 - Math.hypot(dx, dy) * 0.45);
        localBulge = isHalo ? 0.02 : (1 - Math.min(1, Math.hypot(dx * 1.1, dy * 0.9))) * 0.11;
      }

      const d = clamp01(baseDepth - localBulge + (0.5 - luma[idx]) * 0.045);
      const [dr, dg, db] = encodeMetricDepthColor(d);
      depthVisRgba[o] = dr;
      depthVisRgba[o + 1] = dg;
      depthVisRgba[o + 2] = db;
      depthVisRgba[o + 3] = alpha;

      const dByte = Math.round(d * 255);
      const nearByte = Math.round((1 - d) * 255);
      depthGrayRgba[o] = dByte;
      depthGrayRgba[o + 1] = nearByte;
      depthGrayRgba[o + 2] = dByte;
      depthGrayRgba[o + 3] = alpha;

      const fnx = macroNx - gx * reliefStrength;
      const fny = macroNy + gy * reliefStrength;
      const fnz = Math.max(0.24, macroNz);
      const [nr, ng, nb] = encodeSurfaceNormalRGB(fnx, fny, fnz);
      normalRgba[o] = nr;
      normalRgba[o + 1] = ng;
      normalRgba[o + 2] = nb;
      normalRgba[o + 3] = alpha;
    }
  }

  return { depthVisRgba, depthGrayRgba, normalRgba };
}

/**
 * Hit-tests all decomposed temple layers at canvas coordinate (px, py) in top-most sortY order
 * so users can pick up and move foreground props (cushions, censer, pillars, tables, Buddha).
 */
export function hitTestTempleLayer(
  px: number,
  py: number,
  states: Record<string, TempleLayerRuntimeState>,
): TempleLayerSpec | null {
  // Check closest / highest sortY objects first
  const ordered = [...TEMPLE_LAYER_SPECS].sort((a, b) => {
    const sa = a.sortY + (states[a.id]?.offsetY || 0);
    const sb = b.sortY + (states[b.id]?.offsetY || 0);
    return sb - sa;
  });

  for (const spec of ordered) {
    const st = states[spec.id] || { offsetX: 0, offsetY: 0, scale: 1, depthBias: 0 };
    const cx = spec.x + spec.w * 0.5 + st.offsetX;
    const cy = spec.y + spec.h * 0.5 + st.offsetY;
    const dw = spec.w * st.scale;
    const dh = spec.h * st.scale;
    const x0 = cx - dw * 0.5;
    const y0 = cy - dh * 0.5;
    if (px >= x0 && px <= x0 + dw && py >= y0 && py <= y0 + dh) {
      const u = (px - x0) / dw;
      const v = (py - y0) / dh;
      if (evaluateLayerMaskAlpha(spec.maskShape, u, v) > 0.25) {
        return spec;
      }
    }
  }
  return null;
}

/**
 * Computes effective 2.5D sortY and metric depth for a decomposed layer after pick-up/move offsets.
 */
export function computeLayerEffectiveSpatial(
  spec: TempleLayerSpec,
  state: TempleLayerRuntimeState,
): {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  sortY: number;
  metricDepth: number;
} {
  const cx = spec.x + spec.w * 0.5 + state.offsetX;
  const cy = spec.y + spec.h * 0.5 + state.offsetY;
  const dw = spec.w * state.scale;
  const dh = spec.h * state.scale;
  const sortY = spec.sortY + state.offsetY;
  // Moving an object lower in the room brings it closer (lower depth); higher pushes it farther (purple)
  const depthFromY = -state.offsetY / TEMPLE_SPACE_H * 0.65;
  const metricDepth = clamp01(spec.baseDepth + depthFromY + state.depthBias);
  return {
    dx: cx - dw * 0.5,
    dy: cy - dh * 0.5,
    dw,
    dh,
    sortY,
    metricDepth,
  };
}

export interface TempleCollider {
  id: string;
  label: string;
  shape: 'ellipse' | 'box';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface TempleWalkableResult {
  walkable: boolean;
  z: number;
  blockedBy: string | null;
}

/**
 * Perspective baseboard wall X boundaries for the temple floor (y in [468..682]).
 * Matches the painted side colonnade walls across all 4 temple stages.
 */
export function getTempleFloorWallBounds(y: number): { minX: number; maxX: number } {
  const t = clamp01((y - 468) / (682 - 468));
  const minX = 205 * (1 - t) + 48 * t;
  return { minX, maxX: TEMPLE_SPACE_W - minX };
}

/**
 * Computes active 2.5D ground-contact solid colliders for the temple architecture
 * and every decomposed solid prop (pillars, bronze censer, offering table, side tables,
 * and a Buddha statue if moved down onto the floor). Moves dynamically with layerStates!
 */
export function getTempleLayerColliders(
  states: Record<string, TempleLayerRuntimeState> = {},
): TempleCollider[] {
  const colliders: TempleCollider[] = [
    // Fixed architectural stepped stone altar plinth along the rear sanctuary wall
    {
      id: 'stone_altar',
      label: '石制供台基座',
      shape: 'box',
      cx: 640,
      cy: 432,
      rx: 274,
      ry: 64, // blocks y <= 496 across x in [366..914]
    },
  ];

  for (const spec of TEMPLE_LAYER_SPECS) {
    if (spec.kind === 'cushion') continue; // Flat kneeling prayer mats are walkable
    const st = states[spec.id] || { id: spec.id, offsetX: 0, offsetY: 0, depthBias: 0, scale: 1 };
    const s = Math.max(0.7, Math.min(1.35, st.scale || 1));

    if (spec.id === 'buddha') {
      // Only add floor collider if Buddha is dragged down off the altar onto the floor
      const pedestalY = spec.sortY + st.offsetY - 10;
      if (pedestalY > 470) {
        colliders.push({
          id: spec.id,
          label: spec.nameZh,
          shape: 'ellipse',
          cx: 640 + st.offsetX,
          cy: pedestalY,
          rx: 66 * s,
          ry: 24 * s,
        });
      }
      continue;
    }

    const cx = spec.x + spec.w * 0.5 + st.offsetX;
    if (spec.kind === 'pillar') {
      const isFront = spec.id.includes('front');
      colliders.push({
        id: spec.id,
        label: spec.nameZh,
        shape: 'ellipse',
        cx,
        cy: spec.sortY + st.offsetY - (isFront ? 8 : 6),
        rx: (isFront ? 34 : 27) * s,
        ry: (isFront ? 17 : 14) * s,
      });
    } else if (spec.kind === 'censer') {
      colliders.push({
        id: spec.id,
        label: spec.nameZh,
        shape: 'ellipse',
        cx,
        cy: spec.sortY + st.offsetY - 10,
        rx: 42 * s,
        ry: 18 * s,
      });
    } else if (spec.id === 'altar_table') {
      colliders.push({
        id: spec.id,
        label: spec.nameZh,
        shape: 'box',
        cx,
        cy: 500 + st.offsetY,
        rx: 112 * s,
        ry: 22 * s,
      });
    } else if (spec.kind === 'table') {
      colliders.push({
        id: spec.id,
        label: spec.nameZh,
        shape: 'box',
        cx,
        cy: spec.sortY + st.offsetY - 14,
        rx: 58 * s,
        ry: 20 * s,
      });
    }
  }

  return colliders;
}

function pointHitsCollider(x: number, y: number, c: TempleCollider, padX: number, padY: number): boolean {
  const rx = c.rx + padX;
  const ry = c.ry + padY;
  const dx = x - c.cx;
  const dy = y - c.cy;
  if (c.shape === 'box') {
    return Math.abs(dx) < rx && Math.abs(dy) < ry;
  }
  const nx = dx / Math.max(1, rx);
  const ny = dy / Math.max(1, ry);
  return nx * nx + ny * ny < 1;
}

/**
 * Evaluates whether a player foot position (x, y) is walkable inside the Temple Hall,
 * enforcing perspective room walls, stone altar plinth, and all dynamic solid prop footprints.
 */
export function evaluateTempleWalkable(
  x: number,
  y: number,
  states: Record<string, TempleLayerRuntimeState> = {},
  playerRadius = 14,
): TempleWalkableResult {
  const padX = playerRadius;
  const padY = Math.round(playerRadius * 0.55);

  if (y < 470 || y > 682) {
    return { walkable: false, z: 0, blockedBy: 'room_bounds' };
  }
  const walls = getTempleFloorWallBounds(y);
  if (x < walls.minX + padX || x > walls.maxX - padX) {
    return { walkable: false, z: 0, blockedBy: 'side_wall' };
  }

  const colliders = getTempleLayerColliders(states);
  for (const c of colliders) {
    if (pointHitsCollider(x, y, c, padX, padY)) {
      return { walkable: false, z: 0, blockedBy: c.id };
    }
  }

  return { walkable: true, z: 0, blockedBy: null };
}

/**
 * If a point is inside a wall or solid prop (e.g., user dragged a pillar onto the player),
 * finds the nearest valid walkable foot position so the player never clips or gets stuck.
 */
export function resolveTempleWalkablePosition(
  x: number,
  y: number,
  states: Record<string, TempleLayerRuntimeState> = {},
  playerRadius = 14,
): { x: number; y: number } {
  let cy = Math.max(472, Math.min(680, y));
  const wb = getTempleFloorWallBounds(cy);
  let cx = Math.max(wb.minX + playerRadius + 1, Math.min(wb.maxX - playerRadius - 1, x));

  if (evaluateTempleWalkable(cx, cy, states, playerRadius).walkable) {
    return { x: cx, y: cy };
  }

  // Spiral search outward for nearest clean walkable point
  for (let r = 8; r <= 180; r += 8) {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r * 0.72;
      if (evaluateTempleWalkable(tx, ty, states, playerRadius).walkable) {
        return { x: tx, y: ty };
      }
    }
  }
  return { x: 640, y: 628 };
}

/**
 * Sub-stepped 2.5D movement solver with smooth wall & circular-pillar sliding so the player
 * never tunnels during a dash and glides naturally around pillars and the bronze censer.
 */
export function resolveTempleMovement(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  states: Record<string, TempleLayerRuntimeState> = {},
  playerRadius = 14,
): { x: number; y: number; blocked: boolean; blockedBy: string | null } {
  let curX = fromX;
  let curY = fromY;

  // Recover cleanly if player was overlapped by a newly dragged object
  if (!evaluateTempleWalkable(curX, curY, states, playerRadius).walkable) {
    const safe = resolveTempleWalkablePosition(curX, curY, states, playerRadius);
    curX = safe.x;
    curY = safe.y;
  }

  const totalDx = toX - curX;
  const totalDy = toY - curY;
  const dist = Math.hypot(totalDx, totalDy);
  if (dist < 1e-4) {
    return { x: curX, y: curY, blocked: false, blockedBy: null };
  }

  const steps = Math.max(1, Math.ceil(dist / 6));
  const stepDx = totalDx / steps;
  const stepDy = totalDy / steps;
  let blocked = false;
  let blockedBy: string | null = null;

  for (let s = 0; s < steps; s++) {
    const nextX = curX + stepDx;
    const nextY = curY + stepDy;
    const fullCheck = evaluateTempleWalkable(nextX, nextY, states, playerRadius);
    if (fullCheck.walkable) {
      curX = nextX;
      curY = nextY;
      continue;
    }

    blocked = true;
    blockedBy = fullCheck.blockedBy;

    // Try axis-separated sliding
    const tryX = evaluateTempleWalkable(nextX, curY, states, playerRadius);
    const tryY = evaluateTempleWalkable(curX, nextY, states, playerRadius);
    if (tryX.walkable && !tryY.walkable) {
      curX = nextX;
    } else if (tryY.walkable && !tryX.walkable) {
      curY = nextY;
    } else if (tryX.walkable && tryY.walkable) {
      if (Math.abs(stepDx) >= Math.abs(stepDy)) curX = nextX;
      else curY = nextY;
    } else {
      // Gentle lateral nudge around curved pillars/censer when walking straight into an off-center edge
      const nudge = Math.min(4, Math.hypot(stepDx, stepDy) * 0.75);
      if (Math.abs(stepDy) > Math.abs(stepDx)) {
        const leftOk = evaluateTempleWalkable(curX - nudge, curY, states, playerRadius).walkable;
        const rightOk = evaluateTempleWalkable(curX + nudge, curY, states, playerRadius).walkable;
        if (leftOk && !rightOk) curX -= nudge;
        else if (rightOk && !leftOk) curX += nudge;
      } else {
        const upOk = evaluateTempleWalkable(curX, curY - nudge * 0.7, states, playerRadius).walkable;
        const downOk = evaluateTempleWalkable(curX, curY + nudge * 0.7, states, playerRadius).walkable;
        if (upOk && !downOk) curY -= nudge * 0.7;
        else if (downOk && !upOk) curY += nudge * 0.7;
      }
    }
  }

  return { x: curX, y: curY, blocked, blockedBy };
}

