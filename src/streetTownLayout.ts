export const STREET_W = 2240;
export const STREET_H = 1260;

export interface StreetZoneResult {
  walkable: boolean;
  z: number;
  region?: 'main_street' | 'west_alley' | 'east_alley' | 'lower_lane' | 'pier' | 'temple_steps' | 'doorstep';
}

export interface StreetEntityDef {
  id: string;
  type: 'portal' | 'facility' | 'cat' | 'spirit_puzzle';
  name: string;
  x: number;
  y: number;
  radius: number;
  spiritOnly?: boolean;
}

export interface StreetSpawn {
  x: number;
  y: number;
  facing4: 'up' | 'down' | 'left' | 'right';
}

export interface StreetRect {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  z: number;
  region: NonNullable<StreetZoneResult['region']>;
}

/**
 * 2D walkable zones aligned 1:1 with public/assets/map_street_town.jpg (2240x1260):
 * - Top-Left: School gate & Mysterious Mansion steps
 * - Center horizontal: Wide cobblestone Main Street (West Paifang -> Noodle Stall -> Fused Outer Temple Plaza -> East Temple Steps)
 * - Right side: Crimson-walled Ancient Temple (upper east stairs + grand south Mountain Gate -> opens door animation directly into inner_courtyard!)
 * - Vertical downward: West Alley (西小巷) & East Alley (东小巷)
 * - Lower horizontal: Waterside cobblestone lane fronting Lin Family (⑤ 林家) & Paper Shop (⑥ 纸扎铺)
 * - Very bottom: Stone steps down onto wooden Ferry Pier (⑦ 码头渡口) beside the canal boat
 */
export const STREET_WALK_RECTS: readonly StreetRect[] = [
  // Main horizontal cobblestone avenue (West archway to East Temple stairs)
  { x1: 65, x2: 1735, y1: 345, y2: 545, z: 0, region: 'main_street' },
  // Upper doorways & stone step pads along north edge of Main Street
  { x1: 240, x2: 380, y1: 295, y2: 360, z: 8, region: 'doorstep' },   // ③ School gate steps
  { x1: 780, x2: 910, y1: 280, y2: 360, z: 8, region: 'doorstep' },   // ④ Mysterious mansion steps
  { x1: 1085, x2: 1220, y1: 325, y2: 360, z: 4, region: 'doorstep' }, // 🍵 Apothecary front
  { x1: 1280, x2: 1430, y1: 325, y2: 360, z: 4, region: 'doorstep' }, // 🍜 Noodle stall front
  { x1: 1515, x2: 1695, y1: 335, y2: 365, z: 4, region: 'doorstep' }, // 🐟 Fused Outer Temple Plaza (Aquarium Vending + Spirit Seal)

  // East Temple approach steps directly off east Main Street
  { x1: 1690, x2: 1765, y1: 385, y2: 535, z: 12, region: 'temple_steps' },

  // Two vertical cobblestone alleys descending DOWN from Main Street to the lower lane
  { x1: 1058, x2: 1182, y1: 530, y2: 1015, z: 0, region: 'west_alley' }, // 西小巷 (under central Paifang)
  { x1: 1422, x2: 1536, y1: 530, y2: 1015, z: 0, region: 'east_alley' }, // 东小巷 (aligned with pier steps)

  // Continuous lower waterside cobblestone lane (Lin Family -> Paper Shop -> Alleys -> Pier -> Temple steps)
  { x1: 78, x2: 2160, y1: 976, y2: 1076, z: 0, region: 'lower_lane' },
  // Doorway pads for ⑤ Lin Family & ⑥ Paper Effigy Shop on the lower-left lane
  { x1: 225, x2: 330, y1: 942, y2: 985, z: 4, region: 'doorstep' },   // ⑤ Lin Family courtyard gate
  { x1: 610, x2: 760, y1: 942, y2: 985, z: 4, region: 'doorstep' },   // ⑥ Paper Effigy Shop storefront

  // Grand south Temple Mountain Gate (山门) stone steps & terrace on the RIGHT side
  { x1: 1915, x2: 2095, y1: 875, y2: 995, z: 8, region: 'temple_steps' },
  { x1: 1908, x2: 2078, y1: 706, y2: 895, z: 16, region: 'temple_steps' },

  // Stone stairways & bottom wooden Ferry Pier (⑦ 码头渡口) on the canal
  { x1: 1142, x2: 1245, y1: 1058, y2: 1125, z: -4, region: 'pier' },  // Left pier steps
  { x1: 1410, x2: 1558, y1: 1015, y2: 1125, z: -4, region: 'pier' },  // Center pier steps
  { x1: 1758, x2: 1860, y1: 1058, y2: 1125, z: -4, region: 'pier' },  // Right pier steps
  { x1: 1228, x2: 1770, y1: 1096, y2: 1184, z: -8, region: 'pier' },  // Wooden pier planks
];

export function getStreetZone(x: number, y: number): StreetZoneResult {
  if (x < 65 || x > STREET_W - 65 || y < 275 || y > STREET_H - 72) {
    return { walkable: false, z: 0 };
  }
  for (const r of STREET_WALK_RECTS) {
    if (x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2) {
      return { walkable: true, z: r.z, region: r.region };
    }
  }
  return { walkable: false, z: 0 };
}

export function clampStreetCamera(
  px: number,
  py: number,
  viewW = 1280,
  viewH = 720
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(STREET_W - viewW, px - viewW * 0.5)),
    y: Math.max(0, Math.min(STREET_H - viewH, py - viewH * 0.52)),
  };
}

/**
 * Fused Outer-Temple ("古寺外 · 子时水巷") landmarks now live right beside the Noodle Stall & Temple Wall:
 * - vending: Aquarium Vending Machine (x: 1582, y: 372)
 * - cat_alley: Living Ginger Cat A-Gan strolling right on the wet cobblestones (home x: 1490, y: 425)
 * - alley_spirit_seal: Hidden Spirit Vision Wall Inscription on the temple masonry (x: 1680, y: 365)
 * - street_to_alley & street_to_temple_gate: Trigger first-person temple door opening animation -> inner_courtyard (前院)!
 */
export const STREET_ENTITIES: readonly StreetEntityDef[] = [
  { id: 'street_to_gate',        type: 'portal',        name: '⑨ 入镇牌坊 (西镇口)',         x: 120,  y: 454,  radius: 96 },
  { id: 'street_to_school',      type: 'portal',        name: '③ 古镇学校 · 校门',           x: 310,  y: 332,  radius: 96 },
  { id: 'street_to_mansion',     type: 'portal',        name: '④ 神秘老宅 (紧挨学校)',       x: 846,  y: 325,  radius: 96 },
  { id: 'street_apothecary',     type: 'facility',      name: '🍵 百草堂药铺 (热汤回阳)',    x: 1152, y: 362,  radius: 90 },
  { id: 'noodle',                type: 'facility',      name: '🍜 深夜茶面摊 (第一视角)',    x: 1355, y: 368,  radius: 90 },
  { id: 'vending',               type: 'facility',      name: '🐟 水族馆贩卖机 (投币/阴债)', x: 1582, y: 372,  radius: 92 },
  { id: 'cat_alley',             type: 'cat',           name: '🐱 橘猫·阿柑',                x: 1490, y: 428,  radius: 76 },
  { id: 'alley_spirit_seal',     type: 'spirit_puzzle', name: '隐墨壁铭 (阴阳眼谜题)',       x: 1678, y: 365,  radius: 84, spiritOnly: true },
  { id: 'street_to_alley',       type: 'portal',        name: '⛩️ 推门进入【② 古寺前院】',   x: 1700, y: 462,  radius: 96 },
  { id: 'street_to_temple_gate', type: 'portal',        name: '⛩️ 古寺正山门 · 推门入前院',  x: 1988, y: 760,  radius: 102 },
  { id: 'street_to_back_alley',  type: 'portal',        name: '🏮 阴雾小巷 · 巷中暗弄',      x: 1120, y: 745,  radius: 86 },
  { id: 'street_to_lin_house',   type: 'portal',        name: '⑤ 林家 · 青砖宅院',           x: 276,  y: 978,  radius: 96 },
  { id: 'street_to_paper_shop',  type: 'portal',        name: '⑥ 纸扎铺 · 红灯铺面',         x: 684,  y: 978,  radius: 96 },
  { id: 'street_to_pier',        type: 'portal',        name: '⑦ 码头渡口 · 登船入运河',     x: 1485, y: 1142, radius: 104 },
];

export const STREET_CAT_WAYPOINTS = [
  { x: 1530, y: 424, prefer: 'sit' as const },     // Watching the glowing cyan aquarium vending machine
  { x: 1418, y: 432, prefer: 'sleep' as const },   // Warm noodle stall edge
  { x: 1500, y: 486, prefer: 'stretch' as const }, // Wet cobblestones between stall & temple
  { x: 1626, y: 446, prefer: 'sit' as const },     // Beside temple east steps
];

export const STREET_SPAWNS: Record<string, StreetSpawn> = {
  gate:            { x: 165,  y: 454,  facing4: 'right' },
  school_yard:     { x: 310,  y: 365,  facing4: 'down' },
  school_hall:     { x: 310,  y: 365,  facing4: 'down' },
  house:           { x: 846,  y: 365,  facing4: 'down' },
  alley:           { x: 1560, y: 462,  facing4: 'down' },
  inner_courtyard: { x: 1615, y: 462,  facing4: 'left' },
  courtyard:       { x: 1988, y: 810,  facing4: 'down' },
  back_alley:      { x: 1120, y: 790,  facing4: 'down' },
  home_front:      { x: 276,  y: 1018, facing4: 'down' },
  home:            { x: 276,  y: 1018, facing4: 'down' },
  paper_shop:      { x: 684,  y: 1018, facing4: 'down' },
  pier:            { x: 1485, y: 1120, facing4: 'up' },
  graveyard:       { x: 1650, y: 1025, facing4: 'left' },
  default:         { x: 1320, y: 470,  facing4: 'down' },
};

export function getStreetSpawn(prevScene?: string): StreetSpawn {
  return (prevScene && STREET_SPAWNS[prevScene]) || STREET_SPAWNS.default;
}

/**
 * Automatic walk-boundary exits for the 2D street scene:
 * - Far West -> 'gate' (⑨ 入镇牌坊)
 * - Far East Main Street stairs OR South Temple Mountain Gate -> 'temple_door_anim' (triggers first-person temple door opening animation -> inner_courtyard!)
 * - North doorways -> 'school_yard', 'house'
 * - Lower-left doorways -> 'home_front' (⑤ 林家), 'paper_shop' (⑥ 纸扎铺)
 * - Very bottom wooden pier edge -> 'pier' (⑦ 码头渡口)
 */
export function checkStreetBoundaryExit(x: number, y: number): string | null {
  if (x <= 72 && y >= 350 && y <= 540) return 'gate';
  if (x >= 1732 && y >= 390 && y <= 530) return 'temple_door_anim';
  if (y <= 724 && x >= 1912 && x <= 2070) return 'temple_door_anim';
  if (y <= 306 && x >= 250 && x <= 370) return 'school_yard';
  if (y <= 292 && x >= 790 && x <= 900) return 'house';
  if (y <= 952 && x >= 232 && x <= 322 && y >= 940) return 'home_front';
  if (y <= 952 && x >= 632 && x <= 736 && y >= 940) return 'paper_shop';
  if (y >= 1174 && x >= 1245 && x <= 1755) return 'pier';
  return null;
}

/**
 * Door-opening animation policy:
 * ONLY plays when entering the Ancient Temple from Main Street ('street').
 * Leaving inner_courtyard or navigating inside the temple skips the door animation.
 */
export function shouldPlayTempleDoorAnim(fromScene: string, toScene: string): boolean {
  return fromScene === 'street' && (toScene === 'inner_courtyard' || toScene === 'temple_door_anim');
}

export const STREET_ECHO_STOP: readonly [number, number, string, string] = [
  1700,
  462,
  '古寺山门 · 推门入前院',
  'Temple Gate to Front Courtyard',
];

export const STREET_ECHO_CORNERS: readonly (readonly [number, number])[] = [
  [520, 455],
  [1120, 455],
  [1480, 455],
  [1120, 1020],
  [1480, 1020],
];

export function projectStreetToTownMap(wx: number, wy: number): { u: number; v: number } {
  const tx = Math.max(0, Math.min(1, wx / STREET_W));
  const ty = Math.max(0, Math.min(1, wy / STREET_H));
  return {
    u: 0.20 + tx * 0.54,
    v: 0.34 + ty * 0.50,
  };
}
