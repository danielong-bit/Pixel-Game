export interface ZoneCheckResult {
  walkable: boolean;
  z: number;
  region?: string;
}

export type ZoneCheckFn = (x: number, y: number) => ZoneCheckResult;

export interface RectObstacle {
  id: string;
  kind: 'rect';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
}

export interface EllipseObstacle {
  id: string;
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  label?: string;
}

export type SolidObstacle = RectObstacle | EllipseObstacle;

export interface FootCapsule {
  rx: number;
  ry: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ZeroClipMoveResult {
  x: number;
  y: number;
  z: number;
  blockedX: boolean;
  blockedY: boolean;
  slid: boolean;
  pushedOut: boolean;
}

export interface ForegroundOccluder {
  id: string;
  kind: 'pillar' | 'lantern_post' | 'stele_crown' | 'gate_lintel' | 'bridge_pavilion';
  x: number;
  y: number;
  w: number;
  h: number;
  sortY: number;
  color: string;
  accent?: string;
}

export const DEFAULT_FOOT_CAPSULE: FootCapsule = { rx: 13, ry: 6 };
export const MAX_SWEPT_STEP = 8;

/**
 * Scene-specific solid obstacle colliders (furniture, pillars, braziers, tombstones, props).
 * Every obstacle is placed cleanly clear of spawns, portals, and interactive standing radii.
 */
export const SCENE_OBSTACLES: Record<string, readonly SolidObstacle[]> = {
  street: [
    { id: 'vending_plinth', kind: 'rect', x1: 1546, y1: 334, x2: 1622, y2: 354, label: '贩卖机底座' },
    { id: 'grave_brazier_base', kind: 'ellipse', cx: 980, cy: 1598, rx: 24, ry: 11, label: '引魂火盆' },
    { id: 'grave_mound_w1', kind: 'ellipse', cx: 410, cy: 1660, rx: 26, ry: 12, label: '荒冢土丘' },
    { id: 'grave_stele_1', kind: 'rect', x1: 598, y1: 1664, x2: 642, y2: 1688, label: '民国残碑' },
    { id: 'grave_stele_2', kind: 'rect', x1: 1244, y1: 1624, x2: 1286, y2: 1648, label: '青苔合葬碑' },
    { id: 'grave_stele_3', kind: 'rect', x1: 1544, y1: 1734, x2: 1586, y2: 1758, label: '断碑孤冢' },
    { id: 'grave_shrine_base', kind: 'rect', x1: 1796, y1: 1782, x2: 1854, y2: 1812, label: '荒祠石台' },
  ],
  home: [
    { id: 'home_study_desk', kind: 'rect', x1: 176, y1: 260, x2: 242, y2: 292, label: '厢房书案' },
    { id: 'home_canopy_bed', kind: 'rect', x1: 350, y1: 258, x2: 448, y2: 286, label: '雕花旧卧榻' },
    { id: 'home_hall_pillar_l', kind: 'ellipse', cx: 734, cy: 332, rx: 14, ry: 8, label: '祠堂左朱柱' },
    { id: 'home_hall_pillar_r', kind: 'ellipse', cx: 1062, cy: 332, rx: 14, ry: 8, label: '祠堂右朱柱' },
    { id: 'home_ancestral_altar', kind: 'rect', x1: 888, y1: 266, x2: 1002, y2: 298, label: '林氏牌位供桌' },
  ],
  inner_courtyard: [
    { id: 'inner_bronze_censer', kind: 'ellipse', cx: 585, cy: 434, rx: 28, ry: 13, label: '青铜香炉' },
  ],
};

/**
 * Layer 4 (2.5D Foreground Y-Sort Occluders):
 * Painted AFTER Lin Xiaozhan whenever explorer.y < occluder.sortY so characters walk naturally
 * BEHIND bridge lantern posts, ancestral hall pillars, doorway beams, and upper tombstone crowns.
 */
export const SCENE_OCCLUDERS: Record<string, readonly ForegroundOccluder[]> = {
  street: [
    // South & north bridge stone lantern posts
    { id: 'br_w_sl', kind: 'lantern_post', x: 1141, y: 1418, w: 10, h: 34, sortY: 1450, color: '#342c26', accent: '#fbbf24' },
    { id: 'br_w_sr', kind: 'lantern_post', x: 1236, y: 1418, w: 10, h: 34, sortY: 1450, color: '#342c26', accent: '#fbbf24' },
    { id: 'br_c_sl', kind: 'lantern_post', x: 1417, y: 1420, w: 10, h: 36, sortY: 1452, color: '#342c26', accent: '#fbbf24' },
    { id: 'br_c_sr', kind: 'lantern_post', x: 1544, y: 1420, w: 10, h: 36, sortY: 1452, color: '#342c26', accent: '#fbbf24' },
    // Center Jiangnan Covered Bridge Pavilion flying-eaves roof (player walks naturally underneath!)
    { id: 'br_c_pavilion', kind: 'bridge_pavilion', x: 1404, y: 1236, w: 162, h: 128, sortY: 1388, color: '#26313a', accent: '#c99449' },
    { id: 'br_e_sl', kind: 'lantern_post', x: 1755, y: 1418, w: 10, h: 34, sortY: 1450, color: '#342c26', accent: '#fbbf24' },
    { id: 'br_e_sr', kind: 'lantern_post', x: 1852, y: 1418, w: 10, h: 34, sortY: 1450, color: '#342c26', accent: '#fbbf24' },
    // Graveyard foreground stele crowns (player walks cleanly behind tombstones)
    { id: 'stele_crown_1', kind: 'stele_crown', x: 602, y: 1624, w: 36, h: 60, sortY: 1686, color: '#3d4548', accent: '#8ca0a4' },
    { id: 'stele_crown_2', kind: 'stele_crown', x: 1247, y: 1584, w: 36, h: 60, sortY: 1646, color: '#384644', accent: '#769a90' },
    { id: 'stele_crown_3', kind: 'stele_crown', x: 1547, y: 1696, w: 36, h: 58, sortY: 1756, color: '#423f42', accent: '#928c96' },
    { id: 'shrine_crown', kind: 'stele_crown', x: 1802, y: 1732, w: 46, h: 76, sortY: 1810, color: '#483430', accent: '#d9a452' },
  ],
  home: [
    // Twin crimson lacquer columns flanking Lin Family Ancestral Hall
    { id: 'home_col_l', kind: 'pillar', x: 724, y: 218, w: 20, h: 122, sortY: 338, color: '#5c1f1c', accent: '#c89b52' },
    { id: 'home_col_r', kind: 'pillar', x: 1052, y: 218, w: 20, h: 122, sortY: 338, color: '#5c1f1c', accent: '#c89b52' },
    // Outer-to-central courtyard red-lantern gate lintel
    { id: 'home_gate_beam', kind: 'gate_lintel', x: 472, y: 432, w: 126, h: 24, sortY: 516, color: '#3a221b', accent: '#d9a452' },
  ],
};

export function getSceneObstacles(scene: string): readonly SolidObstacle[] {
  return SCENE_OBSTACLES[scene] ?? [];
}

export function getSceneOccluders(scene: string): readonly ForegroundOccluder[] {
  return SCENE_OCCLUDERS[scene] ?? [];
}

export function pointHitsObstacle(x: number, y: number, obs: SolidObstacle): boolean {
  if (obs.kind === 'rect') {
    return x >= obs.x1 && x <= obs.x2 && y >= obs.y1 && y <= obs.y2;
  }
  const dx = (x - obs.cx) / obs.rx;
  const dy = (y - obs.cy) / obs.ry;
  return dx * dx + dy * dy <= 1;
}

export function getFootSamplePoints(
  x: number,
  y: number,
  capsule: FootCapsule = DEFAULT_FOOT_CAPSULE
): [number, number][] {
  const { rx, ry } = capsule;
  return [
    [x, y],
    [x - rx, y],
    [x + rx, y],
    [x, y - ry],
    [x, y + ry],
  ];
}

/**
 * Layer 1: 5-point foot capsule check against BOTH walkable zone bounds and solid scene obstacles.
 * Eliminates shoulder/ankle wall clipping and ensures characters cannot step into furniture, pillars, or tombstones.
 */
export function isFootprintClear(
  x: number,
  y: number,
  getZone: ZoneCheckFn,
  obstacles: readonly SolidObstacle[] = [],
  capsule: FootCapsule = DEFAULT_FOOT_CAPSULE
): ZoneCheckResult {
  const centerZone = getZone(x, y);
  if (!centerZone.walkable) return { walkable: false, z: centerZone.z };

  const samples = getFootSamplePoints(x, y, capsule);
  for (let i = 0; i < samples.length; i++) {
    const [sx, sy] = samples[i];
    if (i > 0 && !getZone(sx, sy).walkable) {
      return { walkable: false, z: centerZone.z };
    }
    for (let j = 0; j < obstacles.length; j++) {
      if (pointHitsObstacle(sx, sy, obstacles[j])) {
        return { walkable: false, z: centerZone.z };
      }
    }
  }
  return centerZone;
}

/**
 * Spiral safe push-out recovery: if a spawn or external force ever leaves a character clipped into a boundary,
 * smoothly searches outward rings to place them on the nearest valid footprint.
 */
export function findNearestSafePoint(
  x: number,
  y: number,
  getZone: ZoneCheckFn,
  obstacles: readonly SolidObstacle[] = [],
  capsule: FootCapsule = DEFAULT_FOOT_CAPSULE,
  maxRadius = 96
): Point2D | null {
  if (isFootprintClear(x, y, getZone, obstacles, capsule).walkable) {
    return { x, y };
  }
  for (let r = 6; r <= maxRadius; r += 6) {
    const steps = Math.max(8, Math.round((Math.PI * 2 * r) / 10));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const tx = x + Math.cos(a) * r;
      const ty = y + Math.sin(a) * r;
      if (isFootprintClear(tx, ty, getZone, obstacles, capsule).walkable) {
        return { x: tx, y: ty };
      }
    }
  }
  return null;
}

/**
 * Layer 2: Swept sub-stepping movement solver with wall sliding + gentle corner bevel nudging.
 * Subdivides displacements > MAX_SWEPT_STEP so fast motion / lag spikes can never tunnel through thin walls or bridge rails.
 */
export function resolveZeroClipMove(
  fromX: number,
  fromY: number,
  dx: number,
  dy: number,
  getZone: ZoneCheckFn,
  obstacles: readonly SolidObstacle[] = [],
  capsule: FootCapsule = DEFAULT_FOOT_CAPSULE,
  maxStep = MAX_SWEPT_STEP
): ZeroClipMoveResult {
  let curX = fromX;
  let curY = fromY;
  let pushedOut = false;

  const initialClear = isFootprintClear(curX, curY, getZone, obstacles, capsule);
  let curZ = initialClear.z;

  if (!initialClear.walkable) {
    // Only push out if we are genuinely embedded; allow graceful recovery to nearest clear foot placement
    const safe = findNearestSafePoint(curX, curY, getZone, obstacles, capsule, 64);
    if (safe) {
      curX = safe.x;
      curY = safe.y;
      curZ = getZone(curX, curY).z;
      pushedOut = true;
    }
  }

  const dist = Math.hypot(dx, dy);
  if (dist < 0.0001) {
    return { x: curX, y: curY, z: curZ, blockedX: false, blockedY: false, slid: false, pushedOut };
  }

  const subSteps = Math.max(1, Math.ceil(dist / Math.max(2, maxStep)));
  const stepX = dx / subSteps;
  const stepY = dy / subSteps;

  let blockedX = false;
  let blockedY = false;
  let slid = false;

  for (let s = 0; s < subSteps; s++) {
    // 1. Try combined diagonal step first for cleanest feel
    const combined = isFootprintClear(curX + stepX, curY + stepY, getZone, obstacles, capsule);
    if (combined.walkable) {
      curX += stepX;
      curY += stepY;
      curZ = combined.z;
      continue;
    }

    // 2. Separate axis sliding (X then Y)
    let movedThisStep = false;
    if (Math.abs(stepX) > 0.0001) {
      const tryX = isFootprintClear(curX + stepX, curY, getZone, obstacles, capsule);
      if (tryX.walkable) {
        curX += stepX;
        curZ = tryX.z;
        movedThisStep = true;
        if (Math.abs(stepY) > 0.0001) slid = true;
      } else {
        blockedX = true;
      }
    }

    if (Math.abs(stepY) > 0.0001) {
      const tryY = isFootprintClear(curX, curY + stepY, getZone, obstacles, capsule);
      if (tryY.walkable) {
        curY += stepY;
        curZ = tryY.z;
        movedThisStep = true;
        if (Math.abs(stepX) > 0.0001) slid = true;
      } else {
        blockedY = true;
      }
    }

    // 3. Gentle corner bevel nudge when pressing purely along one axis against a doorway corner
    if (!movedThisStep) {
      const nudge = Math.min(4.5, Math.max(2, Math.hypot(stepX, stepY)));
      if (Math.abs(stepX) >= Math.abs(stepY)) {
        // Blocked horizontally -> nudge slightly up or down around corner
        for (const ny of [-nudge, nudge]) {
          const tryCorner = isFootprintClear(curX + stepX * 0.65, curY + ny, getZone, obstacles, capsule);
          if (tryCorner.walkable) {
            curX += stepX * 0.65;
            curY += ny;
            curZ = tryCorner.z;
            slid = true;
            movedThisStep = true;
            break;
          }
        }
      } else {
        // Blocked vertically -> nudge slightly left or right around corner (great for alley mouths & bridges!)
        for (const nx of [-nudge, nudge]) {
          const tryCorner = isFootprintClear(curX + nx, curY + stepY * 0.65, getZone, obstacles, capsule);
          if (tryCorner.walkable) {
            curX += nx;
            curY += stepY * 0.65;
            curZ = tryCorner.z;
            slid = true;
            movedThisStep = true;
            break;
          }
        }
      }
    }
  }

  return { x: curX, y: curY, z: curZ, blockedX, blockedY, slid, pushedOut };
}

/**
 * Checks whether a straight segment from A to B is completely clear for the 5-point foot capsule.
 */
export function hasLineOfSight(
  a: Point2D,
  b: Point2D,
  getZone: ZoneCheckFn,
  obstacles: readonly SolidObstacle[] = [],
  capsule: FootCapsule = DEFAULT_FOOT_CAPSULE,
  sampleStep = 14
): boolean {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(1, Math.ceil(dist / sampleStep));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (!isFootprintClear(x, y, getZone, obstacles, capsule).walkable) {
      return false;
    }
  }
  return true;
}

export interface GridPathOptions {
  boundsW: number;
  boundsH: number;
  cellSize?: number;
  capsule?: FootCapsule;
  maxIterations?: number;
}

/**
 * Layer 3: Fast Grid A* Auto-Detour Pathfinder with Line-of-Sight string-pulling.
 * Routes click-to-walk smoothly around walls, alleys, canal bridges, pillars, and tombstones.
 */
export function findGridPath(
  start: Point2D,
  goal: Point2D,
  getZone: ZoneCheckFn,
  obstacles: readonly SolidObstacle[] = [],
  options: GridPathOptions
): Point2D[] {
  const capsule = options.capsule ?? DEFAULT_FOOT_CAPSULE;
  const cellSize = options.cellSize ?? (options.boundsW > 1600 ? 32 : 24);
  const maxIterations = options.maxIterations ?? 2400;

  // Snap start & goal to nearest safe footprint if click landed slightly on a wall or building facade
  const safeStart = isFootprintClear(start.x, start.y, getZone, obstacles, capsule).walkable
    ? start
    : findNearestSafePoint(start.x, start.y, getZone, obstacles, capsule, 72) ?? start;

  const safeGoal = isFootprintClear(goal.x, goal.y, getZone, obstacles, capsule).walkable
    ? goal
    : findNearestSafePoint(goal.x, goal.y, getZone, obstacles, capsule, 120);

  if (!safeGoal) return [];

  // Fast path: direct straight line is clear -> no A* needed!
  if (hasLineOfSight(safeStart, safeGoal, getZone, obstacles, capsule, 14)) {
    return [{ x: safeGoal.x, y: safeGoal.y }];
  }

  const cols = Math.ceil(options.boundsW / cellSize);
  const rows = Math.ceil(options.boundsH / cellSize);
  const clampCol = (c: number) => Math.max(0, Math.min(cols - 1, c));
  const clampRow = (r: number) => Math.max(0, Math.min(rows - 1, r));
  const toKey = (c: number, r: number) => r * cols + c;
  const toWorld = (c: number, r: number): Point2D => ({
    x: c * cellSize + cellSize * 0.5,
    y: r * cellSize + cellSize * 0.5,
  });

  const walkCache = new Int8Array(cols * rows); // 0 = unknown, 1 = clear, -1 = blocked
  const isCellClear = (c: number, r: number): boolean => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
    const k = toKey(c, r);
    const cached = walkCache[k];
    if (cached !== 0) return cached === 1;
    const p = toWorld(c, r);
    // Slightly relaxed clearance inside A* cells so narrow bridges/doorways remain navigable;
    // final movement still uses full 5-point capsule!
    const ok = isFootprintClear(p.x, p.y, getZone, obstacles, {
      rx: Math.max(8, capsule.rx - 2),
      ry: Math.max(4, capsule.ry - 1),
    }).walkable;
    walkCache[k] = ok ? 1 : -1;
    return ok;
  };

  const findNearestClearCell = (p: Point2D): [number, number] | null => {
    const c0 = clampCol(Math.floor(p.x / cellSize));
    const r0 = clampRow(Math.floor(p.y / cellSize));
    if (isCellClear(c0, r0)) return [c0, r0];
    for (let rad = 1; rad <= 4; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
          if (isCellClear(c0 + dc, r0 + dr)) return [c0 + dc, r0 + dr];
        }
      }
    }
    return null;
  };

  const startCell = findNearestClearCell(safeStart);
  const goalCell = findNearestClearCell(safeGoal);
  if (!startCell || !goalCell) return [{ x: safeGoal.x, y: safeGoal.y }];

  const startKey = toKey(startCell[0], startCell[1]);
  const goalKey = toKey(goalCell[0], goalCell[1]);

  if (startKey === goalKey) {
    return [{ x: safeGoal.x, y: safeGoal.y }];
  }

  // Binary min-heap for fast A* open set
  const gScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const closed = new Uint8Array(cols * rows);
  const heap: { key: number; c: number; r: number; f: number }[] = [];

  const pushHeap = (node: { key: number; c: number; r: number; f: number }) => {
    heap.push(node);
    let idx = heap.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heap[parent].f <= heap[idx].f) break;
      const tmp = heap[parent];
      heap[parent] = heap[idx];
      heap[idx] = tmp;
      idx = parent;
    }
  };

  const popHeap = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let idx = 0;
      const len = heap.length;
      while (true) {
        let smallest = idx;
        const l = idx * 2 + 1;
        const r = idx * 2 + 2;
        if (l < len && heap[l].f < heap[smallest].f) smallest = l;
        if (r < len && heap[r].f < heap[smallest].f) smallest = r;
        if (smallest === idx) break;
        const tmp = heap[idx];
        heap[idx] = heap[smallest];
        heap[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  };

  const heuristic = (c: number, r: number) =>
    Math.hypot(c - goalCell[0], r - goalCell[1]);

  gScore.set(startKey, 0);
  pushHeap({ key: startKey, c: startCell[0], r: startCell[1], f: heuristic(startCell[0], startCell[1]) });

  const dirs: readonly [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.4142],
    [1, -1, 1.4142],
    [-1, 1, 1.4142],
    [-1, -1, 1.4142],
  ];

  let foundKey = -1;
  let bestPartialKey = startKey;
  let bestPartialH = heuristic(startCell[0], startCell[1]);
  let iterations = 0;

  while (heap.length > 0 && iterations < maxIterations) {
    iterations++;
    const cur = popHeap();
    if (closed[cur.key]) continue;
    closed[cur.key] = 1;

    if (cur.key === goalKey) {
      foundKey = goalKey;
      break;
    }

    const curH = heuristic(cur.c, cur.r);
    if (curH < bestPartialH) {
      bestPartialH = curH;
      bestPartialKey = cur.key;
    }

    const curG = gScore.get(cur.key) ?? Infinity;
    for (let i = 0; i < dirs.length; i++) {
      const [dc, dr, cost] = dirs[i];
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (!isCellClear(nc, nr)) continue;
      // Prevent corner cutting on diagonal steps
      if (dc !== 0 && dr !== 0 && (!isCellClear(cur.c + dc, cur.r) || !isCellClear(cur.c, cur.r + dr))) {
        continue;
      }
      const nKey = toKey(nc, nr);
      if (closed[nKey]) continue;
      const tentativeG = curG + cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, cur.key);
        gScore.set(nKey, tentativeG);
        pushHeap({ key: nKey, c: nc, r: nr, f: tentativeG + heuristic(nc, nr) * 1.05 });
      }
    }
  }

  const endKey = foundKey !== -1 ? foundKey : bestPartialKey;
  if (endKey === startKey) return [{ x: safeGoal.x, y: safeGoal.y }];

  // Reconstruct raw grid path
  const raw: Point2D[] = [];
  let trace = endKey;
  while (trace !== startKey) {
    const r = Math.floor(trace / cols);
    const c = trace - r * cols;
    raw.push(toWorld(c, r));
    const prev = cameFrom.get(trace);
    if (prev === undefined) break;
    trace = prev;
  }
  raw.reverse();
  if (foundKey === goalKey) {
    raw.push({ x: safeGoal.x, y: safeGoal.y });
  }

  // String-pull smoothing via Line-of-Sight so movement feels natural & organic (zero staircase jitter)
  const smoothed: Point2D[] = [];
  let anchor: Point2D = safeStart;
  let idx = 0;
  while (idx < raw.length) {
    let farthest = idx;
    for (let probe = raw.length - 1; probe > idx; probe--) {
      if (hasLineOfSight(anchor, raw[probe], getZone, obstacles, capsule, 14)) {
        farthest = probe;
        break;
      }
    }
    smoothed.push(raw[farthest]);
    anchor = raw[farthest];
    idx = farthest + 1;
  }

  return smoothed;
}
