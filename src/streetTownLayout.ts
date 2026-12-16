export const STREET_W = 2240;
export const STREET_H = 2040;

export interface StreetZoneResult {
  walkable: boolean;
  z: number;
  region?:
    | 'main_street'
    | 'west_alley'
    | 'east_alley'
    | 'lower_lane'
    | 'pier'
    | 'bridge'
    | 'graveyard'
    | 'temple_steps'
    | 'doorstep';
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
 * Seamless 2D walkable zones (2240x2040) combining Lingfo Town (y: 0..1260),
 * 3 arched canal bridges (y: 1110..1465), and the sprawling southern Graveyard (y: 1435..1965):
 * - Top-Left: School gate & Mysterious Mansion steps
 * - Center horizontal: Wide cobblestone Main Street (West Paifang -> Apothecary -> Noodle Stall -> Aquarium -> East Temple Steps)
 * - Right side: Crimson-walled Ancient Temple (upper east stairs + grand south Mountain Gate)
 * - Vertical downward: West Alley (西小巷) & East Alley (东小巷)
 * - Lower horizontal: Waterside cobblestone lane fronting Lin Family (⑤ 林家老宅) & Paper Shop (⑥ 纸扎铺)
 * - Canal Pier & 3 Arched Bridges: Walk straight down onto the wooden pier and across any of 3 bridges
 * - South Bank (y: 1435..1965): Expanded ⑧ 荒山乱葬岗 with dense tombstones, brazier & interactive graves
 */
export const STREET_WALK_RECTS: readonly StreetRect[] = [
  // Main horizontal cobblestone avenue (West archway to East Temple stairs)
  { x1: 65, x2: 1735, y1: 345, y2: 545, z: 0, region: 'main_street' },
  // Upper doorways & stone step pads along north edge of Main Street (cleanly spaced, zero overlap)
  { x1: 240, x2: 380, y1: 295, y2: 360, z: 8, region: 'doorstep' },   // ③ School gate steps
  { x1: 485, x2: 610, y1: 325, y2: 360, z: 4, region: 'doorstep' },   // 🥟 Baozi Shop front
  { x1: 780, x2: 910, y1: 280, y2: 360, z: 8, region: 'doorstep' },   // ④ Mysterious mansion steps
  { x1: 1030, x2: 1155, y1: 325, y2: 360, z: 4, region: 'doorstep' }, // 🍵 Apothecary front
  { x1: 1280, x2: 1430, y1: 325, y2: 360, z: 4, region: 'doorstep' }, // 🍜 Noodle stall front
  { x1: 1515, x2: 1705, y1: 335, y2: 365, z: 4, region: 'doorstep' }, // 🐟 Fused Outer Temple Plaza

  // East Temple approach steps directly off east Main Street
  { x1: 1690, x2: 1765, y1: 385, y2: 535, z: 12, region: 'temple_steps' },

  // Two vertical cobblestone alleys descending DOWN from Main Street to the lower lane
  { x1: 1058, x2: 1182, y1: 530, y2: 1015, z: 0, region: 'west_alley' }, // 西小巷
  { x1: 1422, x2: 1536, y1: 530, y2: 1015, z: 0, region: 'east_alley' }, // 东小巷

  // Continuous lower waterside cobblestone lane (Lin Family -> Paper Shop -> Alleys -> Pier -> Temple steps)
  { x1: 78, x2: 2160, y1: 976, y2: 1076, z: 0, region: 'lower_lane' },
  // Doorway pads for ⑤ Lin Family & ⑥ Paper Effigy Shop on the lower-left lane
  { x1: 225, x2: 330, y1: 942, y2: 985, z: 4, region: 'doorstep' },   // ⑤ Lin Family courtyard gate
  { x1: 610, x2: 760, y1: 942, y2: 985, z: 4, region: 'doorstep' },   // ⑥ Paper Effigy Shop storefront

  // Grand south Temple Mountain Gate (山门) stone steps & terrace on the RIGHT side
  { x1: 1915, x2: 2095, y1: 875, y2: 995, z: 8, region: 'temple_steps' },
  { x1: 1908, x2: 2078, y1: 706, y2: 895, z: 16, region: 'temple_steps' },

  // Stone stairways & wooden Ferry Pier (⑦ 码头渡口) on the north canal bank
  { x1: 1142, x2: 1245, y1: 1058, y2: 1135, z: -4, region: 'pier' },  // Left pier steps
  { x1: 1410, x2: 1558, y1: 1015, y2: 1135, z: -4, region: 'pier' },  // Center pier steps
  { x1: 1758, x2: 1860, y1: 1058, y2: 1135, z: -4, region: 'pier' },  // Right pier steps
  { x1: 1228, x2: 1770, y1: 1096, y2: 1184, z: -8, region: 'pier' },  // Wooden pier planks

  // Three arched canal bridges spanning south straight into the Graveyard (continuous walking, zero cut!)
  { x1: 1144, x2: 1242, y1: 1110, y2: 1468, z: 2, region: 'bridge' }, // 西石拱桥 (West Bridge)
  { x1: 1420, x2: 1550, y1: 1165, y2: 1468, z: 4, region: 'bridge' }, // 渡口中桥 (Center Grand Bridge)
  { x1: 1758, x2: 1858, y1: 1110, y2: 1468, z: 2, region: 'bridge' }, // 东木石桥 (East Bridge)

  // Expanded ⑧ 荒山乱葬岗 (Haunted Hillside Graveyard) across south canal bank
  { x1: 210, x2: 2040, y1: 1435, y2: 1565, z: -2, region: 'graveyard' }, // North riverside bank linking all 3 bridges
  { x1: 180, x2: 2020, y1: 1550, y2: 1965, z: 0, region: 'graveyard' },  // Main graveyard mound trails & shrine plateau
];

export function getStreetZone(x: number, y: number): StreetZoneResult {
  if (x < 65 || x > STREET_W - 65 || y < 275 || y > STREET_H - 65) {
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
 * Streamlined continuous Lingfo Town landmarks (zero overlapping shop radii + southern bridges & graveyard):
 */
export const STREET_ENTITIES: readonly StreetEntityDef[] = [
  { id: 'street_to_gate',        type: 'facility',      name: '⑨ 灵佛镇牌坊 · 归路迷雾',     x: 120,  y: 454,  radius: 90 },
  { id: 'street_to_school',      type: 'portal',        name: '③ 灵佛学堂 · 校门',           x: 310,  y: 332,  radius: 92 },
  { id: 'street_baozi_shop',     type: 'facility',      name: '🥟 王大娘包子铺 · 现蒸笼屉',  x: 545,  y: 358,  radius: 68 },
  { id: 'street_news_stand',     type: 'facility',      name: '📰 灵佛早报摊 · 报童阿明',    x: 445,  y: 534,  radius: 66 },
  { id: 'street_fortune_stall',  type: 'facility',      name: '🎋 铁口算命摊 · 袁半仙',      x: 760,  y: 534,  radius: 66 },
  { id: 'street_to_mansion',     type: 'portal',        name: '④ 神秘房子 · 封锁铁门后',     x: 846,  y: 325,  radius: 92 },
  { id: 'street_apothecary',     type: 'facility',      name: '🍵 百草堂医馆 · 孙大夫',      x: 1085, y: 358,  radius: 68 },
  { id: 'noodle',                type: 'facility',      name: '🍜 深夜茶面摊 · 赵师傅',      x: 1355, y: 368,  radius: 72 },
  { id: 'vending',               type: 'facility',      name: '🐟 诡异贩卖机 · 灵视探查',    x: 1588, y: 372,  radius: 68 },
  { id: 'cat_alley',             type: 'cat',           name: '🐈‍⬛ 黑猫 · 开启灵视',          x: 1488, y: 448,  radius: 66 },
  { id: 'alley_spirit_seal',     type: 'spirit_puzzle', name: '古寺墙铭 · 灵视线索',         x: 1692, y: 358,  radius: 62, spiritOnly: true },
  { id: 'street_to_alley',       type: 'portal',        name: '⛩️ 灵佛古寺 · 东阶入内院',    x: 1715, y: 468,  radius: 82 },
  { id: 'street_to_temple_gate', type: 'portal',        name: '⛩️ 灵佛古寺正山门 · 智净法师', x: 1988, y: 760,  radius: 96 },
  { id: 'street_to_back_alley',  type: 'facility',      name: '🏮 阴暗小巷 · 更夫老耿',      x: 1120, y: 745,  radius: 84 },
  { id: 'street_to_lin_house',   type: 'portal',        name: '⑤ 林家老宅 · 推门入宅院',     x: 276,  y: 978,  radius: 92 },
  { id: 'street_to_paper_shop',  type: 'portal',        name: '⑥ 红灯纸扎铺 · 孙掌柜',       x: 684,  y: 978,  radius: 92 },
  { id: 'street_flower_stall',   type: 'facility',      name: '🌸 水岸花摊 · 卖花姑娘阿莲',  x: 960,  y: 986,  radius: 66 },
  { id: 'street_to_pier',        type: 'facility',      name: '⑦ 水巷码头 · 船夫老蒋',       x: 1485, y: 1142, radius: 88 },
  // ⑧ Expanded Southern Graveyard interactive landmarks (walkable across any of the 3 bridges)
  { id: 'grave_brazier',         type: 'facility',      name: '🔥 乱葬岗 · 引魂火盆',        x: 980,  y: 1618, radius: 82 },
  { id: 'grave_stone_1',         type: 'facility',      name: '🪦 民国残碑 · 模糊遗照',      x: 620,  y: 1705, radius: 78 },
  { id: 'grave_stone_2',         type: 'facility',      name: '🪦 青苔合葬碑 · 林氏故人',    x: 1265, y: 1665, radius: 78 },
  { id: 'grave_stone_3',         type: 'facility',      name: '🪦 断碑孤冢 · 异乡旅人',      x: 1565, y: 1775, radius: 78 },
  { id: 'grave_shrine',          type: 'facility',      name: '⛩️ 岗南荒祠 · 残香旧冢',      x: 1825, y: 1835, radius: 86 },
];

export const STREET_CAT_WAYPOINTS = [
  { x: 1530, y: 446, prefer: 'sit' as const },     // Watching the glowing cyan aquarium vending machine
  { x: 1418, y: 446, prefer: 'sleep' as const },   // Warm noodle stall edge
  { x: 1500, y: 492, prefer: 'stretch' as const }, // Wet cobblestones between stall & temple
  { x: 1626, y: 456, prefer: 'sit' as const },     // Beside temple east steps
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
  graveyard:       { x: 1485, y: 1520, facing4: 'down' },
  default:         { x: 1320, y: 470,  facing4: 'down' },
};

export function getStreetSpawn(prevScene?: string): StreetSpawn {
  return (prevScene && STREET_SPAWNS[prevScene]) || STREET_SPAWNS.default;
}

/**
 * Automatic walk-boundary exits for the continuous one-shot 2D street scene:
 * - Outdoor landmarks (West Paifang, Back Alley, Bottom Wooden Pier, 3 Bridges & Graveyard) stay seamlessly on 'street'.
 * - Far East Main Street stairs OR South Temple Mountain Gate -> 'temple_door_anim' (triggers first-person temple door opening animation -> inner_courtyard!).
 * - Real building interiors only -> 'school_yard', 'house', 'home' (multi-zone Lin Family Manor), 'paper_shop'.
 */
export function checkStreetBoundaryExit(x: number, y: number): string | null {
  if (x >= 1732 && y >= 390 && y <= 530) return 'temple_door_anim';
  if (y <= 724 && x >= 1912 && x <= 2070) return 'temple_door_anim';
  if (y <= 306 && x >= 250 && x <= 370) return 'school_yard';
  if (y <= 292 && x >= 790 && x <= 900) return 'house';
  if (y <= 952 && x >= 232 && x <= 322 && y >= 940) return 'home';
  if (y <= 952 && x >= 632 && x <= 736 && y >= 940) return 'paper_shop';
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
    v: 0.28 + ty * 0.62,
  };
}
