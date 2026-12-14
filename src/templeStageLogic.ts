export type TempleStageIndex = 0 | 1 | 2 | 3;

export interface TempleStageConfig {
  stage: TempleStageIndex;
  id: string;
  nameZh: string;
  nameEn: string;
  bgKey: string;
  buddhaKey: string;
  bgUrl: string;
  buddhaUrl: string;
  flashColor: string;
  shakeMag: number;
  ambientWash: string;
  buddhaTint: string;
  buddhaTintAlpha: number;
  candleColor: string;
  heroLights: Array<{
    dx: number;
    dy: number;
    r: number;
    g: number;
    b: number;
    range: number;
    str: number;
  }>;
  heroAmbient: [number, number, number];
}

export const TEMPLE_STAGE_COUNT = 4;
export const TEMPLE_TRANSITION_DURATION = 0.62;

// Unified altar placement anchor in 1280x720 world coordinates:
// Bottom-center of the Buddha lotus/pedestal base sits squarely on the central stone altar top slab.
export const TEMPLE_ALTAR_ANCHOR = {
  x: 640,
  y: 383,
  drawHeight: 264,
  // Normalized bottom baseline of the statue base in all 4 384x512 Buddha PNGs (y=500 / 512)
  spriteBaseYRatio: 500 / 512,
  spriteAspect: 384 / 512,
} as const;

export const TEMPLE_STAGES: readonly TempleStageConfig[] = [
  {
    stage: 0,
    id: 'stage_0',
    nameZh: '正常形态',
    nameEn: 'Normal',
    bgKey: 'temple_stage_0',
    buddhaKey: 'buddha_stage_0',
    bgUrl: '/assets/temple/temple_stage_0_hd.jpg',
    buddhaUrl: '/assets/aistudio/image_83fa618c.png',
    flashColor: 'rgba(255, 224, 150, 0.34)',
    shakeMag: 4,
    ambientWash: 'rgba(255, 240, 210, 0.16)',
    buddhaTint: 'rgba(255, 232, 186, 1)',
    buddhaTintAlpha: 0.22,
    candleColor: 'rgba(255, 178, 72, 0.24)',
    heroLights: [
      { dx: 640, dy: 250, r: 1.0, g: 0.80, b: 0.40, range: 660, str: 0.96 },
      { dx: 470, dy: 390, r: 1.0, g: 0.58, b: 0.24, range: 480, str: 0.80 },
    ],
    heroAmbient: [0.64, 0.60, 0.56],
  },
  {
    stage: 1,
    id: 'stage_1',
    nameZh: '阴森异变',
    nameEn: 'Eerie',
    bgKey: 'temple_stage_1',
    buddhaKey: 'buddha_stage_1',
    bgUrl: '/assets/temple/temple_stage_1_hd.jpg',
    buddhaUrl: '/assets/aistudio/image_43936895.png',
    flashColor: 'rgba(10, 24, 20, 0.62)',
    shakeMag: 6,
    ambientWash: 'rgba(168, 206, 188, 0.48)',
    buddhaTint: 'rgba(176, 208, 190, 1)',
    buddhaTintAlpha: 0.34,
    candleColor: 'rgba(134, 204, 168, 0.14)',
    heroLights: [
      { dx: 640, dy: 250, r: 0.56, g: 0.82, b: 0.68, range: 640, str: 0.86 },
      { dx: 470, dy: 390, r: 0.48, g: 0.66, b: 0.58, range: 460, str: 0.72 },
    ],
    heroAmbient: [0.46, 0.56, 0.52],
  },
  {
    stage: 2,
    id: 'stage_2',
    nameZh: '血肉露骨',
    nameEn: 'Flesh & Bone',
    bgKey: 'temple_stage_2',
    buddhaKey: 'buddha_stage_2',
    bgUrl: '/assets/temple/temple_stage_2_hd.jpg',
    buddhaUrl: '/assets/aistudio/image_18ed3eaa.png',
    flashColor: 'rgba(128, 12, 20, 0.58)',
    shakeMag: 8,
    ambientWash: 'rgba(214, 146, 146, 0.44)',
    buddhaTint: 'rgba(220, 152, 148, 1)',
    buddhaTintAlpha: 0.34,
    candleColor: 'rgba(220, 62, 54, 0.18)',
    heroLights: [
      { dx: 640, dy: 250, r: 0.94, g: 0.26, b: 0.24, range: 640, str: 0.94 },
      { dx: 470, dy: 390, r: 0.86, g: 0.20, b: 0.22, range: 460, str: 0.78 },
    ],
    heroAmbient: [0.58, 0.38, 0.40],
  },
  {
    stage: 3,
    id: 'stage_3',
    nameZh: '活体腹腔',
    nameEn: 'Living Eldritch',
    bgKey: 'temple_stage_3',
    buddhaKey: 'buddha_stage_3',
    bgUrl: '/assets/aistudio/image_694b6786.png',
    buddhaUrl: '/assets/aistudio/image_b15e1532.png',
    flashColor: 'rgba(148, 8, 18, 0.64)',
    shakeMag: 11,
    ambientWash: 'rgba(216, 134, 138, 0.46)',
    buddhaTint: 'rgba(222, 138, 140, 1)',
    buddhaTintAlpha: 0.38,
    candleColor: 'rgba(235, 42, 48, 0.20)',
    heroLights: [
      { dx: 640, dy: 250, r: 1.0, g: 0.20, b: 0.22, range: 680, str: 1.02 },
      { dx: 640, dy: 430, r: 0.92, g: 0.16, b: 0.24, range: 520, str: 0.86 },
    ],
    heroAmbient: [0.62, 0.30, 0.34],
  },
];

export function clampTempleStage(stageIndex: number): TempleStageIndex {
  if (!Number.isFinite(stageIndex)) return 0;
  const rounded = Math.round(stageIndex);
  if (rounded <= 0) return 0;
  if (rounded >= 3) return 3;
  return rounded as TempleStageIndex;
}

export function getTempleStageConfig(stageIndex: number): TempleStageConfig {
  return TEMPLE_STAGES[clampTempleStage(stageIndex)];
}

export interface TempleTransitionState {
  currentStage: TempleStageIndex;
  prevStage: TempleStageIndex;
  elapsed: number;
  duration: number;
  active: boolean;
}

export function createTempleTransitionState(initialStage: number = 0): TempleTransitionState {
  const s = clampTempleStage(initialStage);
  return {
    currentStage: s,
    prevStage: s,
    elapsed: TEMPLE_TRANSITION_DURATION,
    duration: TEMPLE_TRANSITION_DURATION,
    active: false,
  };
}

export function beginTempleStageTransition(
  state: TempleTransitionState,
  targetStage: number,
  instant = false,
  duration = TEMPLE_TRANSITION_DURATION,
): { state: TempleTransitionState; changed: boolean } {
  const next = clampTempleStage(targetStage);
  if (next === state.currentStage && !state.active) {
    return { state, changed: false };
  }
  if (instant || duration <= 0) {
    return {
      state: {
        currentStage: next,
        prevStage: next,
        elapsed: duration,
        duration,
        active: false,
      },
      changed: next !== state.currentStage,
    };
  }
  return {
    state: {
      currentStage: next,
      prevStage: state.currentStage,
      elapsed: 0,
      duration,
      active: true,
    },
    changed: true,
  };
}

export function stepTempleTransition(state: TempleTransitionState, dt: number): TempleTransitionState {
  if (!state.active) return state;
  const nextElapsed = state.elapsed + Math.max(0, dt);
  if (nextElapsed >= state.duration) {
    return {
      ...state,
      prevStage: state.currentStage,
      elapsed: state.duration,
      active: false,
    };
  }
  return {
    ...state,
    elapsed: nextElapsed,
  };
}

export function getTempleTransitionWeights(state: TempleTransitionState): {
  blend: number;
  flashAlpha: number;
} {
  if (!state.active || state.duration <= 0) {
    return { blend: 1, flashAlpha: 0 };
  }
  const t = Math.max(0, Math.min(1, state.elapsed / state.duration));
  // Smoothstep cross-dissolve for synchronized background + Buddha morph
  const blend = t * t * (3 - 2 * t);
  // Flash peaks quickly around t = 0.24 then decays smoothly to 0
  const peak = 0.24;
  const flashAlpha = t < peak ? t / peak : Math.pow(1 - (t - peak) / (1 - peak), 1.6);
  return { blend, flashAlpha };
}

export interface TempleDeformation {
  bgScaleX: number;
  bgScaleY: number;
  camOffsetX: number;
  camOffsetY: number;
  buddhaScaleX: number;
  buddhaScaleY: number;
  buddhaAnchorX: number;
  buddhaAnchorY: number;
  flicker: number;
  vignetteAlpha: number;
  heartbeat: number;
}

/**
 * Computes stage-specific lighting flicker, organic breathing deformation, heartbeat camera pulse,
 * and synchronized bottom-center Buddha anchor coordinates so the statue stays locked to the altar.
 */
export function computeTempleAtmosphere(
  stageIndex: number,
  timeSec: number,
  sceneW = 1280,
  sceneH = 720,
): TempleDeformation {
  const stage = clampTempleStage(stageIndex);
  const cx = sceneW * 0.5;
  const cy = sceneH * 0.5;

  let bgScaleX = 1.0;
  let bgScaleY = 1.0;
  let camOffsetX = 0;
  let camOffsetY = 0;
  let buddhaScaleX = 1.0;
  let buddhaScaleY = 1.0;
  let flicker = 1.0;
  let vignetteAlpha = 0.14;
  let heartbeat = 0;

  if (stage === 0) {
    // Warm solemn candle sway
    flicker = 1.0 + Math.sin(timeSec * 4.8) * 0.045 + Math.sin(timeSec * 11.3) * 0.018;
    vignetteAlpha = 0.14;
  } else if (stage === 1) {
    // Eerie cold grey-green light with uneasy flicker
    const sputter = Math.sin(timeSec * 17.3) * Math.sin(timeSec * 6.1);
    flicker = 0.92 + Math.sin(timeSec * 3.4) * 0.08 + (sputter > 0.72 ? -0.18 : 0);
    vignetteAlpha = 0.30;
  } else if (stage === 2) {
    // Oppressive dark crimson + subtle slow Buddha Y-breathing
    flicker = 0.90 + Math.sin(timeSec * 2.6) * 0.07 + Math.sin(timeSec * 8.9) * 0.03;
    buddhaScaleY = 1.0 + Math.sin(timeSec * 1.45) * 0.016;
    buddhaScaleX = 1.0 - Math.sin(timeSec * 1.45) * 0.005;
    vignetteAlpha = 0.44;
  } else {
    // Stage 3: Living eldritch cavity — organic breathing/writhing + low-frequency double heartbeat
    const breathWave = Math.sin(timeSec * 1.35);
    const writheWave = Math.sin(timeSec * 2.1 + 1.1);
    // Double-beat lub-dub heartbeat cycle (~0.82 Hz)
    const beatPhase = (timeSec * 0.82) % 1;
    const lub = Math.exp(-Math.pow((beatPhase - 0.14) / 0.055, 2));
    const dub = 0.65 * Math.exp(-Math.pow((beatPhase - 0.30) / 0.065, 2));
    heartbeat = Math.min(1, lub + dub);

    // Base overscan keeps edges covered during breathing & heartbeat
    const pulseZoom = heartbeat * 0.011;
    bgScaleX = 1.028 + breathWave * 0.012 + writheWave * 0.004 + pulseZoom;
    bgScaleY = 1.028 - breathWave * 0.010 + Math.cos(timeSec * 1.7) * 0.004 + pulseZoom;
    camOffsetX = Math.sin(timeSec * 0.9) * 2.2;
    camOffsetY = Math.cos(timeSec * 1.15) * 1.8 + heartbeat * 2.4;

    buddhaScaleX = bgScaleX * (1.0 + Math.sin(timeSec * 1.55 + 0.4) * 0.014);
    buddhaScaleY = bgScaleY * (1.0 + Math.sin(timeSec * 1.35) * 0.022 + heartbeat * 0.008);
    flicker = 0.88 + Math.sin(timeSec * 2.2) * 0.08 + heartbeat * 0.14;
    vignetteAlpha = 0.56 + heartbeat * 0.18;
  }

  // Transform the fixed altar anchor identically to how the background scales around (cx, cy),
  // guaranteeing the Buddha lotus base never slips off the central stone altar during Stage 3 breathing.
  const buddhaAnchorX = cx + (TEMPLE_ALTAR_ANCHOR.x - cx) * bgScaleX + camOffsetX;
  const buddhaAnchorY = cy + (TEMPLE_ALTAR_ANCHOR.y - cy) * bgScaleY + camOffsetY;

  return {
    bgScaleX,
    bgScaleY,
    camOffsetX,
    camOffsetY,
    buddhaScaleX,
    buddhaScaleY,
    buddhaAnchorX,
    buddhaAnchorY,
    flicker,
    vignetteAlpha,
    heartbeat,
  };
}

export interface BuddhaDrawRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Computes destination draw rectangle so the Buddha's lotus base bottom-center
 * lands at exactly (anchorX, anchorY).
 */
export function computeBuddhaDrawRect(
  anchorX: number,
  anchorY: number,
  scaleX = 1,
  scaleY = 1,
): BuddhaDrawRect {
  const baseH = TEMPLE_ALTAR_ANCHOR.drawHeight;
  const baseW = baseH * TEMPLE_ALTAR_ANCHOR.spriteAspect;
  const dw = baseW * scaleX;
  const dh = baseH * scaleY;
  const dx = anchorX - dw * 0.5;
  const dy = anchorY - dh * TEMPLE_ALTAR_ANCHOR.spriteBaseYRatio;
  return { dx, dy, dw, dh };
}

/**
 * Removes pure-black exterior background and enclosed halo gaps from RGBA pixel data
 * while strictly preserving interior dark ink outlines, black eye sockets, tears, and chest cavity.
 */
export function removeBuddhaBlackBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const total = width * height;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);

  const maxChannel = (p: number): number => {
    const i = p * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    return r > g ? (r > b ? r : b) : (g > b ? g : b);
  };

  // Pass 1: Flood-fill exterior dark background starting from all perimeter pixels
  let qHead = 0;
  let qTail = 0;
  const enqueueExterior = (x: number, y: number) => {
    const p = y * width + x;
    if (visited[p]) return;
    if (maxChannel(p) <= 22) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueueExterior(x, 0);
    enqueueExterior(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueExterior(0, y);
    enqueueExterior(width - 1, y);
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const x = cur % width;
    const y = (cur - x) / width;
    if (x > 0) {
      const nb = cur - 1;
      if (!visited[nb] && maxChannel(nb) <= 22) {
        visited[nb] = 1;
        isBg[nb] = 1;
        queue[qTail++] = nb;
      }
    }
    if (x < width - 1) {
      const nb = cur + 1;
      if (!visited[nb] && maxChannel(nb) <= 22) {
        visited[nb] = 1;
        isBg[nb] = 1;
        queue[qTail++] = nb;
      }
    }
    if (y > 0) {
      const nb = cur - width;
      if (!visited[nb] && maxChannel(nb) <= 22) {
        visited[nb] = 1;
        isBg[nb] = 1;
        queue[qTail++] = nb;
      }
    }
    if (y < height - 1) {
      const nb = cur + width;
      if (!visited[nb] && maxChannel(nb) <= 22) {
        visited[nb] = 1;
        isBg[nb] = 1;
        queue[qTail++] = nb;
      }
    }
  }

  // Pass 2: Cut enclosed pure-black halo/arm gaps outside protected face, torso, and pedestal regions
  const isInProtectedBodyCore = (nx: number, ny: number): boolean => {
    // Head / face / black eyes / black tears
    if (nx >= 0.415 && nx <= 0.585 && ny >= 0.205 && ny <= 0.345) return true;
    // Torso / split chest cavity / lap folds
    if (nx >= 0.352 && nx <= 0.648 && ny >= 0.345 && ny <= 0.720) return true;
    // Lotus seat & stone/gold pedestal
    if (ny >= 0.720) return true;
    return false;
  };

  const holeVisited = new Uint8Array(total);
  const compPixels = new Int32Array(total);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p0 = y * width + x;
      if (isBg[p0] || holeVisited[p0] || maxChannel(p0) > 9) continue;
      let cHead = 0;
      let cTail = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let sumX = 0;
      let sumY = 0;
      holeVisited[p0] = 1;
      compPixels[cTail++] = p0;

      while (cHead < cTail) {
        const cur = compPixels[cHead++];
        const cx = cur % width;
        const cy = (cur - cx) / width;
        sumX += cx;
        sumY += cy;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        if (cx > 0) {
          const nb = cur - 1;
          if (!isBg[nb] && !holeVisited[nb] && maxChannel(nb) <= 10) {
            holeVisited[nb] = 1;
            compPixels[cTail++] = nb;
          }
        }
        if (cx < width - 1) {
          const nb = cur + 1;
          if (!isBg[nb] && !holeVisited[nb] && maxChannel(nb) <= 10) {
            holeVisited[nb] = 1;
            compPixels[cTail++] = nb;
          }
        }
        if (cy > 0) {
          const nb = cur - width;
          if (!isBg[nb] && !holeVisited[nb] && maxChannel(nb) <= 10) {
            holeVisited[nb] = 1;
            compPixels[cTail++] = nb;
          }
        }
        if (cy < height - 1) {
          const nb = cur + width;
          if (!isBg[nb] && !holeVisited[nb] && maxChannel(nb) <= 10) {
            holeVisited[nb] = 1;
            compPixels[cTail++] = nb;
          }
        }
      }

      const compW = maxX - minX + 1;
      const compH = maxY - minY + 1;
      const centerNx = sumX / cTail / width;
      const centerNy = sumY / cTail / height;
      if (cTail >= 32 && compW >= 4 && compH >= 4 && !isInProtectedBodyCore(centerNx, centerNy)) {
        for (let i = 0; i < cTail; i++) {
          isBg[compPixels[i]] = 1;
        }
      }
    }
  }

  // Pass 3: Apply transparency and smooth 1px dark-fringe feathering adjacent to transparent pixels
  for (let p = 0; p < total; p++) {
    if (isBg[p]) {
      rgba[p * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const p = y * width + x;
      if (isBg[p]) continue;
      const touchesBg =
        isBg[p - 1] || isBg[p + 1] || isBg[p - width] || isBg[p + width];
      if (!touchesBg) continue;
      const mc = maxChannel(p);
      if (mc < 40) {
        const feather = Math.max(0, Math.min(1, (mc - 10) / 30));
        rgba[p * 4 + 3] = Math.round(rgba[p * 4 + 3] * feather);
      }
    }
  }

  return rgba;
}
