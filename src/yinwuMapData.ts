export type MapLayerId = 'world' | 'overworld' | 'street' | 'home_shop' | 'school' | 'temple';

export type PlayableGameSceneId =
  | 'alley'
  | 'street'
  | 'inner_courtyard'
  | 'buddha_hall'
  | 'courtyard'
  | 'house'
  | 'home_doorstep'
  | 'home_house'
  | 'home_shop'
  | 'school_yard'
  | 'school_corridor';

export type ZoneColorTheme = 'blue' | 'teal' | 'amber' | 'orange' | 'crimson' | 'purple';

export interface MapHotspot {
  id: string;
  label: string;
  actionType: 'inspect' | 'unlock_door' | 'teleport_layer' | 'scene_entity';
  targetId?: string;
  description: string;
}

export interface MapZone {
  id: string;
  numberBadge: string;
  name: string;
  shortName: string;
  subtitle: string;
  theme: ZoneColorTheme;
  /** Schematic mode normalized rect [0..1] */
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  /** Illustrated-texture mode exact architectural pin center [0..1] */
  pinX: number;
  pinY: number;
  /** Clicking this zone zooms into a child map layer (used on overworld / world macro zones) */
  zoomToLayer?: MapLayerId;
  /** Real playable game scene ID in index.html */
  gameSceneId?: PlayableGameSceneId;
  /** Optional target spawn inside the playable game scene (e.g. west vs east Main Street) */
  spawnOverride?: { x: number; y: number; facing?: number };
  /** Parent macro zone ID on the overworld map so live player position persists across layers */
  overworldMacroId?: string;
  /** Optional door ID that must be unlocked before traveling here */
  lockedByDoorId?: string;
  /** Contextual interactive hotspots shown in the bottom bar when this zone is active */
  hotspots: MapHotspot[];
}

export interface MapConnection {
  id: string;
  fromZoneId: string;
  toZoneId: string;
  doorLabel?: string;
  doorId?: string;
  /** Optional explicit normalized anchor [u, v] for schematic mode */
  badgePos?: [number, number];
  /** Optional explicit normalized anchor [u, v] for illustrated-texture mode */
  pinPos?: [number, number];
}

export interface MapExitPortal {
  id: string;
  label: string;
  fromZoneId: string;
  targetLayer: MapLayerId;
  targetZoneId?: string;
  /** Optional direct playable scene travel when clicked */
  targetGameScene?: PlayableGameSceneId;
  /** Schematic normalized center position [u, v] */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Illustrated-texture normalized center position [u, v] */
  pinX: number;
  pinY: number;
}

export interface MapLayerConfig {
  id: MapLayerId;
  tabLabel: string;
  title: string;
  subtitle: string;
  hintText: string;
  /** Official Nano Banana illustrated map texture */
  bgImage: string;
  /** Clean source crop [0..1] removing baked static headers/footers from reference artworks */
  bgCrop?: { sx: number; sy: number; sw: number; sh: number };
  hasCanal?: boolean;
  precinctBox?: { rx: number; ry: number; rw: number; rh: number; label: string };
  legendTitle: string;
  legendLines: string[];
  zones: MapZone[];
  connections: MapConnection[];
  exits: MapExitPortal[];
}

export interface MapState {
  activeLayer: MapLayerId;
  playerZoneId: string;
  unlockedDoors: Record<string, boolean>;
  /** True by default: renders the actual Nano Banana illustrated map textures */
  showIllustratedBg: boolean;
}

export const ZONE_THEME_STYLES: Record<
  ZoneColorTheme,
  {
    fill: string;
    activeFill: string;
    stroke: string;
    glow: string;
    btnText: string;
    btnBorder: string;
  }
> = {
  blue: {
    fill: 'rgba(18, 62, 96, 0.82)',
    activeFill: 'rgba(14, 114, 168, 0.94)',
    stroke: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.52)',
    btnText: '#bae6fd',
    btnBorder: 'rgba(56, 189, 248, 0.45)',
  },
  teal: {
    fill: 'rgba(16, 76, 74, 0.84)',
    activeFill: 'rgba(13, 148, 136, 0.94)',
    stroke: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.54)',
    btnText: '#99f6e4',
    btnBorder: 'rgba(45, 212, 191, 0.45)',
  },
  amber: {
    fill: 'rgba(96, 70, 20, 0.85)',
    activeFill: 'rgba(186, 130, 18, 0.94)',
    stroke: '#facc15',
    glow: 'rgba(250, 204, 21, 0.54)',
    btnText: '#fef08a',
    btnBorder: 'rgba(250, 204, 21, 0.45)',
  },
  orange: {
    fill: 'rgba(98, 48, 24, 0.84)',
    activeFill: 'rgba(196, 102, 22, 0.94)',
    stroke: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.52)',
    btnText: '#fed7aa',
    btnBorder: 'rgba(251, 146, 60, 0.45)',
  },
  crimson: {
    fill: 'rgba(92, 26, 44, 0.85)',
    activeFill: 'rgba(176, 28, 66, 0.94)',
    stroke: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.54)',
    btnText: '#fecdd3',
    btnBorder: 'rgba(251, 113, 133, 0.45)',
  },
  purple: {
    fill: 'rgba(64, 30, 90, 0.85)',
    activeFill: 'rgba(118, 42, 188, 0.94)',
    stroke: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.54)',
    btnText: '#e9d5ff',
    btnBorder: 'rgba(192, 132, 252, 0.45)',
  },
};

export const MAP_LAYER_ORDER: readonly MapLayerId[] = [
  'overworld',
  'street',
  'home_shop',
  'school',
  'temple',
  'world',
];

export const MAP_TAB_LAYERS: readonly MapLayerId[] = [
  'overworld',
  'temple',
  'school',
  'home_shop',
  'street',
];

/**
 * Single centralized MAP_DATA covering all 5 official illustrated maps + regional World Preview (`world`).
 * Every interior zone maps directly to a real, walkable 2.5D scene.
 */
export const MAP_DATA: Record<MapLayerId, MapLayerConfig> = {
  world: {
    id: 'world',
    tabLabel: '九州大地图',
    title: '九州阴雾域 · 宏观大地图预览',
    subtitle: '当前探索域：【阴雾古镇】（点击古镇印记返回城镇舆图，其余域界尚笼罩于子时迷雾之中）',
    hintText: '提示：点击中央【阴雾古镇】印记或左上角【↩ 返回小镇舆图】可切回古镇全貌。',
    bgImage: '/assets/aistudio/image_b4d69ea2.png',
    bgCrop: { sx: 0, sy: 0.09, sw: 1, sh: 0.91 },
    legendTitle: '九州阴雾域 · 全境预览',
    legendLines: [
      '已解锁：阴雾古镇（古寺 · 学校 · 大街 · 林家 · 纸扎铺）',
      '迷雾封域：青雾泽 · 黑水渡 · 白骨岭 · 荒山古道',
    ],
    zones: [
      {
        id: 'world_yinwu_town',
        numberBadge: '★',
        name: '★ 阴雾古镇',
        shortName: '阴雾古镇',
        subtitle: '当前章节 · 全五区连通',
        theme: 'amber',
        rx: 0.37,
        ry: 0.36,
        rw: 0.26,
        rh: 0.24,
        pinX: 0.50,
        pinY: 0.48,
        zoomToLayer: 'overworld',
        hotspots: [
          { id: 'hs_world_enter_town', label: '进入【阴雾古镇舆图】', actionType: 'teleport_layer', targetId: 'overworld', description: '返回阴雾古镇全貌小地图。' },
        ],
      },
      {
        id: 'world_mist_marsh',
        numberBadge: '雾',
        name: '青雾泽（迷雾封锁）',
        shortName: '青雾泽',
        subtitle: '运河下游 · 尚未开放',
        theme: 'teal',
        rx: 0.70,
        ry: 0.62,
        rw: 0.22,
        rh: 0.18,
        pinX: 0.81,
        pinY: 0.71,
        lockedByDoorId: 'world_outer_mist',
        hotspots: [],
      },
      {
        id: 'world_bone_ridge',
        numberBadge: '雾',
        name: '白骨岭（迷雾封锁）',
        shortName: '白骨岭',
        subtitle: '古寺北麓 · 尚未开放',
        theme: 'crimson',
        rx: 0.69,
        ry: 0.14,
        rw: 0.22,
        rh: 0.18,
        pinX: 0.80,
        pinY: 0.23,
        lockedByDoorId: 'world_outer_mist',
        hotspots: [],
      },
      {
        id: 'world_black_ferry',
        numberBadge: '雾',
        name: '黑水渡（迷雾封锁）',
        shortName: '黑水渡',
        subtitle: '西境古渡 · 尚未开放',
        theme: 'purple',
        rx: 0.08,
        ry: 0.58,
        rw: 0.22,
        rh: 0.18,
        pinX: 0.19,
        pinY: 0.67,
        lockedByDoorId: 'world_outer_mist',
        hotspots: [],
      },
    ],
    connections: [
      { id: 'wd_town_marsh', fromZoneId: 'world_yinwu_town', toZoneId: 'world_mist_marsh', doorLabel: '青雾运河' },
      { id: 'wd_town_ridge', fromZoneId: 'world_yinwu_town', toZoneId: 'world_bone_ridge', doorLabel: '古寺山道' },
      { id: 'wd_town_ferry', fromZoneId: 'world_yinwu_town', toZoneId: 'world_black_ferry', doorLabel: '西郊石路' },
    ],
    exits: [
      {
        id: 'exit_world_to_town',
        label: '↩ 返回阴雾古镇舆图',
        fromZoneId: 'world_yinwu_town',
        targetLayer: 'overworld',
        x: 0.17,
        y: 0.14,
        w: 0.24,
        h: 0.10,
        pinX: 0.14,
        pinY: 0.12,
      },
    ],
  },

  overworld: {
    id: 'overworld',
    tabLabel: '全镇舆图',
    title: '阴雾古镇 · 城镇舆图',
    subtitle: '五大实景连通坐标：主要大街 ⇄ 古寺 / 古镇学校 / 林家 / 纸扎铺（点击地标缩放详图或快速传送）',
    hintText: '提示：点击任意城镇地标可进入内部详图或直接传送；左上角【大地图】可预览九州大地图。',
    bgImage: '/assets/aistudio/image_b4d69ea2.png',
    bgCrop: { sx: 0.0, sy: 0.09, sw: 1.0, sh: 0.91 },
    hasCanal: true,
    precinctBox: { rx: 0.65, ry: 0.08, rw: 0.30, rh: 0.43, label: '古寺围墙' },
    legendTitle: '阴雾古镇 · 城镇全图',
    legendLines: [
      '北：古镇学校 / 阴雾古寺    南：林家 / 纸扎铺',
      '〜 青雾水巷运河   ┅ 古寺围墙   ● 林小盏位置',
    ],
    zones: [
      {
        id: 'macro_street',
        numberBadge: '①',
        name: '① 主要大街',
        shortName: '主要大街',
        subtitle: '阴雾长街 · 四通八达',
        theme: 'blue',
        rx: 0.37,
        ry: 0.34,
        rw: 0.24,
        rh: 0.25,
        pinX: 0.51,
        pinY: 0.39,
        zoomToLayer: 'street',
        gameSceneId: 'street',
        spawnOverride: { x: 640, y: 585, facing: 1 },
        hotspots: [
          { id: 'hs_go_street_real', label: '直达【阴雾长街】', actionType: 'scene_entity', targetId: 'street', description: '直接传送至宽阔的阴雾大街主干道，步行探索各处入口。' },
          { id: 'hs_enter_street', label: '查看【街巷三区图】', actionType: 'teleport_layer', targetId: 'street', description: '放大查看主要大街、阴暗小巷与家门口的连通关系。' },
        ],
      },
      {
        id: 'macro_temple',
        numberBadge: '②',
        name: '② 古寺',
        shortName: '古寺',
        subtitle: '过石桥 · 古寺四区',
        theme: 'amber',
        rx: 0.68,
        ry: 0.14,
        rw: 0.24,
        rh: 0.31,
        pinX: 0.81,
        pinY: 0.27,
        zoomToLayer: 'temple',
        gameSceneId: 'alley',
        hotspots: [
          { id: 'hs_enter_temple', label: '展开【古寺内部四区图】', actionType: 'teleport_layer', targetId: 'temple', description: '查看古寺外、内院、佛像前与后院血封。' },
        ],
      },
      {
        id: 'macro_school',
        numberBadge: '③',
        name: '③ 古镇学校',
        shortName: '古镇学校',
        subtitle: '操场 · 教学楼 · 神秘旧宅',
        theme: 'purple',
        rx: 0.06,
        ry: 0.33,
        rw: 0.23,
        rh: 0.24,
        pinX: 0.18,
        pinY: 0.25,
        zoomToLayer: 'school',
        gameSceneId: 'school_yard',
        hotspots: [
          { id: 'hs_enter_school', label: '展开【学校内部三区图】', actionType: 'teleport_layer', targetId: 'school', description: '查看学校操场、教学楼走廊与校园深处神秘房子。' },
        ],
      },
      {
        id: 'macro_lin_home',
        numberBadge: '④',
        name: '④ 林家',
        shortName: '林家',
        subtitle: '林家老宅 · 堂屋卧室',
        theme: 'teal',
        rx: 0.08,
        ry: 0.66,
        rw: 0.21,
        rh: 0.21,
        pinX: 0.17,
        pinY: 0.67,
        zoomToLayer: 'home_shop',
        gameSceneId: 'home_house',
        hotspots: [
          { id: 'hs_enter_home', label: '展开【林家与纸扎铺图】', actionType: 'teleport_layer', targetId: 'home_shop', description: '查看家门口、林家老宅与纸扎铺室内分布。' },
        ],
      },
      {
        id: 'macro_paper_shop',
        numberBadge: '⑤',
        name: '⑤ 纸扎铺',
        shortName: '纸扎铺',
        subtitle: '邻街铺面 · 后堂工作台',
        theme: 'crimson',
        rx: 0.33,
        ry: 0.66,
        rw: 0.21,
        rh: 0.21,
        pinX: 0.45,
        pinY: 0.69,
        zoomToLayer: 'home_shop',
        gameSceneId: 'home_shop',
        hotspots: [
          { id: 'hs_enter_shop', label: '展开【林家与纸扎铺图】', actionType: 'teleport_layer', targetId: 'home_shop', description: '进入林家紧邻的纸扎铺前店与后堂。' },
        ],
      },
    ],
    connections: [
      { id: 'ow_school_street', fromZoneId: 'macro_school', toZoneId: 'macro_street', doorLabel: '校门小径' },
      { id: 'ow_street_temple', fromZoneId: 'macro_street', toZoneId: 'macro_temple', doorLabel: '青雾石桥' },
      { id: 'ow_street_alley_home', fromZoneId: 'macro_street', toZoneId: 'macro_paper_shop', doorLabel: '小巷' },
      { id: 'ow_home_shop', fromZoneId: 'macro_lin_home', toZoneId: 'macro_paper_shop', doorLabel: '家门口' },
    ],
    exits: [],
  },

  street: {
    id: 'street',
    tabLabel: '街巷三区',
    title: '阴雾大街 · 街巷三区图',
    subtitle: '① 主要大街 ⇄ ② 阴暗小巷 ⇄ ③ 家门口（林家 / 纸扎铺）',
    hintText: '提示：点击任意地标即可直达对应实景；也可在大街上自由步行进入学校、古寺与小巷。',
    bgImage: '/assets/aistudio/image_550f68b0.png',
    bgCrop: { sx: 0.0, sy: 0.08, sw: 1.0, sh: 0.83 },
    legendTitle: '阴雾大街 · 街巷导览',
    legendLines: [
      '↖ 校门通古镇学校   ↗ 石街通阴雾古寺',
      '南折入阴暗小巷，直抵林家大门与纸扎铺门面',
    ],
    zones: [
      {
        id: 'street_main',
        numberBadge: '①',
        name: '① 主要大街',
        shortName: '主要大街',
        subtitle: '阴雾长街 · 药铺灯笼',
        theme: 'blue',
        rx: 0.36,
        ry: 0.24,
        rw: 0.28,
        rh: 0.24,
        pinX: 0.56,
        pinY: 0.31,
        gameSceneId: 'street',
        spawnOverride: { x: 1120, y: 585, facing: 1 },
        overworldMacroId: 'macro_street',
        hotspots: [
          { id: 'hs_apothecary', label: '百草堂药铺', actionType: 'scene_entity', targetId: 'street_apothecary', description: '主街中段药铺，可饮热药汤回复气血与阳火。' },
          { id: 'hs_street_to_school', label: '↖ 校门 · 古镇学校', actionType: 'teleport_layer', targetId: 'school', description: '沿北侧石阶前往阴雾古镇学校。' },
          { id: 'hs_street_to_temple', label: '↗ 石街 · 阴雾古寺', actionType: 'teleport_layer', targetId: 'temple', description: '沿东侧石街跨过运河前往阴雾古寺。' },
        ],
      },
      {
        id: 'street_alley',
        numberBadge: '②',
        name: '② 阴暗小巷',
        shortName: '阴暗小巷',
        subtitle: '大街西口 · 牌坊窄巷',
        theme: 'teal',
        rx: 0.36,
        ry: 0.62,
        rw: 0.28,
        rh: 0.23,
        pinX: 0.49,
        pinY: 0.58,
        gameSceneId: 'street',
        spawnOverride: { x: 270, y: 585, facing: -1 },
        overworldMacroId: 'macro_street',
        hotspots: [
          { id: 'hs_alley_arch', label: '阴雾大街巷口', actionType: 'inspect', description: '主街西端通往家门口与林家的青石窄巷。' },
        ],
      },
      {
        id: 'street_doorstep',
        numberBadge: '③',
        name: '③ 家门口（林家 / 纸扎铺）',
        shortName: '家门口',
        subtitle: '青石阶 · 林家大门与纸扎铺面',
        theme: 'amber',
        rx: 0.05,
        ry: 0.62,
        rw: 0.24,
        rh: 0.23,
        pinX: 0.22,
        pinY: 0.78,
        gameSceneId: 'home_doorstep',
        overworldMacroId: 'macro_lin_home',
        hotspots: [
          { id: 'hs_door_lin', label: '查看林家与纸扎铺详图', actionType: 'teleport_layer', targetId: 'home_shop', description: '展开林家老宅与纸扎铺内部三区图。' },
        ],
      },
    ],
    connections: [
      { id: 'st_main_alley', fromZoneId: 'street_main', toZoneId: 'street_alley', doorLabel: '巷口坊' },
      { id: 'st_alley_door', fromZoneId: 'street_alley', toZoneId: 'street_doorstep', doorLabel: '青石道' },
    ],
    exits: [
      {
        id: 'exit_street_school',
        label: '↖ 校门 · 古镇学校',
        fromZoneId: 'street_main',
        targetLayer: 'school',
        targetZoneId: 'school_yard',
        targetGameScene: 'school_yard',
        x: 0.17,
        y: 0.29,
        w: 0.24,
        h: 0.10,
        pinX: 0.42,
        pinY: 0.11,
      },
      {
        id: 'exit_street_temple',
        label: '↗ 石街 · 阴雾古寺',
        fromZoneId: 'street_main',
        targetLayer: 'temple',
        targetZoneId: 'temple_outer',
        targetGameScene: 'alley',
        x: 0.83,
        y: 0.29,
        w: 0.24,
        h: 0.10,
        pinX: 0.86,
        pinY: 0.19,
      },
      {
        id: 'exit_street_home',
        label: '进入 林家 / 纸扎铺详图',
        fromZoneId: 'street_doorstep',
        targetLayer: 'home_shop',
        targetZoneId: 'home_doorstep',
        x: 0.17,
        y: 0.47,
        w: 0.24,
        h: 0.10,
        pinX: 0.17,
        pinY: 0.56,
      },
    ],
  },

  home_shop: {
    id: 'home_shop',
    tabLabel: '林家/纸扎铺',
    title: '林家与纸扎铺 · 内部三区图',
    subtitle: '① 家门口 ⇄ (林家大门) ⇄ ② 林家老宅 / ① 家门口 ⇄ (铺门) ⇄ ③ 纸扎铺',
    hintText: '提示：点击家门口、林家老宅或纸扎铺即可直达实景；点击左上角【↩】返回全镇小地图。',
    bgImage: '/assets/aistudio/image_5db0d974.png',
    bgCrop: { sx: 0.0, sy: 0.13, sw: 1.0, sh: 0.76 },
    legendTitle: '林家与纸扎铺 · 室内详图',
    legendLines: [
      '左翼：林家老宅（堂屋牌位 · 林小盏卧室）',
      '右翼：纸扎铺（扎纸铺面 · 后堂工作台）',
    ],
    zones: [
      {
        id: 'home_doorstep',
        numberBadge: '①',
        name: '① 家门口',
        shortName: '家门口',
        subtitle: '青石阶 · 邻街门前',
        theme: 'teal',
        rx: 0.36,
        ry: 0.61,
        rw: 0.28,
        rh: 0.24,
        pinX: 0.48,
        pinY: 0.81,
        gameSceneId: 'home_doorstep',
        overworldMacroId: 'macro_lin_home',
        hotspots: [
          { id: 'hs_home_gate', label: '林家大门', actionType: 'inspect', description: '挂着红灯笼的朱红木门，推门即入林家堂屋。' },
          { id: 'hs_shop_gate', label: '纸扎铺门面', actionType: 'inspect', description: '挂着幽绿纸灯笼的纸扎铺木门。' },
          { id: 'hs_back_street', label: '← 小巷 · 返回大街', actionType: 'teleport_layer', targetId: 'street', description: '穿出小巷返回阴雾主要大街。' },
        ],
      },
      {
        id: 'home_house',
        numberBadge: '②',
        name: '② 林家老宅',
        shortName: '林家老宅',
        subtitle: '堂屋 / 林小盏卧室',
        theme: 'amber',
        rx: 0.06,
        ry: 0.22,
        rw: 0.30,
        rh: 0.30,
        pinX: 0.32,
        pinY: 0.38,
        gameSceneId: 'home_house',
        overworldMacroId: 'macro_lin_home',
        hotspots: [
          { id: 'hs_lin_hall', label: '林氏堂屋供桌', actionType: 'scene_entity', targetId: 'lin_ancestral_altar_spot', description: '供奉祖先牌位与长明烛火的林家正堂。' },
          { id: 'hs_lin_bedroom', label: '林小盏卧室书案', actionType: 'scene_entity', targetId: 'lin_bedroom_desk', description: '可休憩回复满血与阳火。' },
        ],
      },
      {
        id: 'home_shop',
        numberBadge: '③',
        name: '③ 纸扎铺',
        shortName: '纸扎铺',
        subtitle: '扎纸铺面 · 后堂工作台',
        theme: 'crimson',
        rx: 0.64,
        ry: 0.22,
        rw: 0.30,
        rh: 0.30,
        pinX: 0.77,
        pinY: 0.36,
        gameSceneId: 'home_shop',
        overworldMacroId: 'macro_paper_shop',
        hotspots: [
          { id: 'hs_paper_workbench', label: '扎纸工作台', actionType: 'scene_entity', targetId: 'paper_workbench_spot', description: '补给镇魂黄符与竹篾纸材。' },
          { id: 'hs_paper_dolls', label: '后堂纸人架', actionType: 'scene_entity', targetId: 'paper_dolls_rack', description: '幽绿灯笼照映下整齐排列的纸人。' },
        ],
      },
    ],
    connections: [
      { id: 'hs_door_to_house', fromZoneId: 'home_doorstep', toZoneId: 'home_house', doorLabel: '林家大门' },
      { id: 'hs_door_to_shop', fromZoneId: 'home_doorstep', toZoneId: 'home_shop', doorLabel: '铺门' },
    ],
    exits: [
      {
        id: 'exit_home_street',
        label: '← 小巷 · 返回大街',
        fromZoneId: 'home_doorstep',
        targetLayer: 'street',
        targetZoneId: 'street_alley',
        targetGameScene: 'street',
        x: 0.16,
        y: 0.74,
        w: 0.20,
        h: 0.11,
        pinX: 0.62,
        pinY: 0.71,
      },
    ],
  },

  school: {
    id: 'school',
    tabLabel: '学校内部',
    title: '阴雾学校 · 内部三区图',
    subtitle: '① 学校操场 ⇄ (教学楼门) ⇄ ② 教学楼走廊 ⇄ (封锁铁门) ⇄ ③ 神秘房子（封锁旧宅）',
    hintText: '提示：点击学校三区可直达实景；在走廊解除【封锁铁门】后即可进入校园深处【神秘房子】！',
    bgImage: '/assets/aistudio/image_b728ad27.png',
    bgCrop: { sx: 0.0, sy: 0.11, sw: 1.0, sh: 0.89 },
    legendTitle: '阴雾学校 · 校园三区',
    legendLines: [
      '路线：锈铁校门 → 操场 → 教学楼走廊 → 神秘旧宅',
      '⚠ 封锁铁门：可在走廊交互或点击地图铁门解除封锁',
    ],
    zones: [
      {
        id: 'school_yard',
        numberBadge: '①',
        name: '① 学校操场',
        shortName: '学校操场',
        subtitle: '荒废操场 · 旗杆 · 锈蚀篮架',
        theme: 'blue',
        rx: 0.05,
        ry: 0.34,
        rw: 0.24,
        rh: 0.28,
        pinX: 0.18,
        pinY: 0.34,
        gameSceneId: 'school_yard',
        overworldMacroId: 'macro_school',
        hotspots: [
          { id: 'hs_flagpole', label: '操场旗杆', actionType: 'scene_entity', targetId: 'school_flagpole_spot', description: '底座泛着诡异青光的旧旗杆。' },
          { id: 'hs_school_gate', label: '↓ 校门 · 返回大街', actionType: 'teleport_layer', targetId: 'street', description: '穿过锈铁校门返回阴雾主要大街。' },
        ],
      },
      {
        id: 'school_corridor',
        numberBadge: '②',
        name: '② 教学楼走廊',
        shortName: '教学楼走廊',
        subtitle: '废弃教室 · 应急绿灯',
        theme: 'teal',
        rx: 0.38,
        ry: 0.34,
        rw: 0.24,
        rh: 0.28,
        pinX: 0.45,
        pinY: 0.38,
        gameSceneId: 'school_corridor',
        overworldMacroId: 'macro_school',
        hotspots: [
          { id: 'hs_classroom', label: '废弃教室（应急绿灯）', actionType: 'scene_entity', targetId: 'school_classroom_spot', description: '课桌倾倒的旧教室，头顶应急绿灯忽明忽暗。' },
          { id: 'hs_iron_gate', label: '封锁铁门', actionType: 'unlock_door', targetId: 'iron_gate', description: '点击解除或恢复【封锁铁门】，解除后可直达神秘房子！' },
        ],
      },
      {
        id: 'school_mystery',
        numberBadge: '③',
        name: '③ 神秘房子（封锁旧宅）',
        shortName: '神秘房子',
        subtitle: '校园深处 · 替魂旧宅',
        theme: 'purple',
        rx: 0.71,
        ry: 0.34,
        rw: 0.24,
        rh: 0.28,
        pinX: 0.85,
        pinY: 0.46,
        gameSceneId: 'house',
        overworldMacroId: 'macro_school',
        lockedByDoorId: 'iron_gate',
        hotspots: [
          { id: 'hs_red_door', label: '旧宅红光正门', actionType: 'inspect', description: '老宅门缝透出不祥暗红微光。' },
          { id: 'hs_iron_gate_back', label: '封锁铁门', actionType: 'unlock_door', targetId: 'iron_gate', description: '切换封锁铁门状态。' },
        ],
      },
    ],
    connections: [
      { id: 'sc_yard_corridor', fromZoneId: 'school_yard', toZoneId: 'school_corridor', doorLabel: '教学楼门', pinPos: [0.36, 0.70] },
      { id: 'sc_corridor_mystery', fromZoneId: 'school_corridor', toZoneId: 'school_mystery', doorLabel: '封锁铁门', doorId: 'iron_gate', pinPos: [0.66, 0.77] },
    ],
    exits: [
      {
        id: 'exit_school_street',
        label: '↓ 校门 · 返回大街',
        fromZoneId: 'school_yard',
        targetLayer: 'street',
        targetZoneId: 'street_main',
        targetGameScene: 'street',
        x: 0.17,
        y: 0.79,
        w: 0.22,
        h: 0.11,
        pinX: 0.23,
        pinY: 0.84,
      },
    ],
  },

  temple: {
    id: 'temple',
    tabLabel: '古寺内部',
    title: '阴雾古寺 · 内部四区图',
    subtitle: '① 古寺外 ⇄ (山门) ⇄ ② 古寺内院 ⇄ (殿门) ⇄ ③ 佛像前 / ② 古寺内院 ⇄ (月洞门) ⇄ ④ 古寺后院',
    hintText: '提示：点击寺中任意四区即可直达对应实景；点击左侧【← 石街 · 主要大街】或左上角【↩】返回古镇。',
    bgImage: '/assets/aistudio/image_23e6dd4d.png',
    bgCrop: { sx: 0.0, sy: 0.13, sw: 1.0, sh: 0.76 },
    hasCanal: true,
    precinctBox: { rx: 0.34, ry: 0.06, rw: 0.62, rh: 0.80, label: '古寺围墙' },
    legendTitle: '阴雾古寺 · 四区格局',
    legendLines: [
      '中轴：古寺外 → 内院 → 佛像前',
      '东偏：内院 → 月洞门 → 后院血封',
      '〜 青雾水巷运河   ┅ 古寺围墙',
    ],
    zones: [
      {
        id: 'temple_outer',
        numberBadge: '①',
        name: '① 古寺外（子时水巷）',
        shortName: '古寺外',
        subtitle: '子时水巷 · 山门外',
        theme: 'teal',
        rx: 0.37,
        ry: 0.64,
        rw: 0.27,
        rh: 0.22,
        pinX: 0.35,
        pinY: 0.77,
        gameSceneId: 'alley',
        overworldMacroId: 'macro_temple',
        hotspots: [
          { id: 'hs_cat_alley', label: '橘猫·阿柑', actionType: 'scene_entity', targetId: 'cat_alley', description: '守在古寺外水巷的灵猫阿柑。' },
          { id: 'hs_alley_seal', label: '隐墨壁铭', actionType: 'scene_entity', targetId: 'alley_spirit_seal', description: '需开启灵视才能看清的古寺外墙墨铭。' },
          { id: 'hs_temple_to_street', label: '← 石街 · 返回大街', actionType: 'teleport_layer', targetId: 'street', description: '沿石街西行返回阴雾大街。' },
        ],
      },
      {
        id: 'temple_inner',
        numberBadge: '②',
        name: '② 古寺内院（青铜香炉 · 中庭）',
        shortName: '古寺内院',
        subtitle: '青铜香炉 · 中庭',
        theme: 'orange',
        rx: 0.37,
        ry: 0.35,
        rw: 0.27,
        rh: 0.22,
        pinX: 0.43,
        pinY: 0.45,
        gameSceneId: 'inner_courtyard',
        overworldMacroId: 'macro_temple',
        hotspots: [
          { id: 'hs_bronze_censer', label: '青铜香炉', actionType: 'inspect', description: '中庭正中燃着长香的青铜大鼎香炉。' },
          { id: 'hs_hall_gate', label: '推开殿门 → 佛像前', actionType: 'scene_entity', targetId: 'inner_to_buddha', description: '步入大雄宝殿正殿。' },
        ],
      },
      {
        id: 'temple_buddha',
        numberBadge: '③',
        name: '③ 佛像前（大雄宝殿 · 供台）',
        shortName: '佛像前',
        subtitle: '大雄宝殿 · 供台',
        theme: 'amber',
        rx: 0.37,
        ry: 0.06,
        rw: 0.27,
        rh: 0.22,
        pinX: 0.66,
        pinY: 0.24,
        gameSceneId: 'buddha_hall',
        overworldMacroId: 'macro_temple',
        hotspots: [
          { id: 'hs_buddha_altar', label: '佛前供台', actionType: 'inspect', description: '大殿中央石制供台，金身佛像随异变阶段变化。' },
          { id: 'hs_hall_censer', label: '殿中香炉', actionType: 'inspect', description: '供台正前方的青铜香炉。' },
        ],
      },
      {
        id: 'temple_backyard',
        numberBadge: '④',
        name: '④ 古寺后院（荒祠 · 古井 · 血封）',
        shortName: '古寺后院',
        subtitle: '荒祠 · 古井 · 血封',
        theme: 'crimson',
        rx: 0.72,
        ry: 0.31,
        rw: 0.22,
        rh: 0.30,
        pinX: 0.85,
        pinY: 0.56,
        gameSceneId: 'courtyard',
        overworldMacroId: 'macro_temple',
        hotspots: [
          { id: 'hs_old_well', label: '古井', actionType: 'inspect', description: '后院东南角阴气翻涌的枯石古井。' },
          { id: 'hs_blood_seal', label: '血封', actionType: 'inspect', description: '贴在荒祠残墙上的猩红血符封印。' },
        ],
      },
    ],
    connections: [
      { id: 'tp_outer_inner', fromZoneId: 'temple_outer', toZoneId: 'temple_inner', doorLabel: '山门' },
      { id: 'tp_inner_buddha', fromZoneId: 'temple_inner', toZoneId: 'temple_buddha', doorLabel: '殿门' },
      { id: 'tp_inner_backyard', fromZoneId: 'temple_inner', toZoneId: 'temple_backyard', doorLabel: '月洞门' },
    ],
    exits: [
      {
        id: 'exit_temple_street',
        label: '← 石街 · 主要大街',
        fromZoneId: 'temple_outer',
        targetLayer: 'street',
        targetZoneId: 'street_main',
        targetGameScene: 'street',
        x: 0.16,
        y: 0.74,
        w: 0.21,
        h: 0.11,
        pinX: 0.11,
        pinY: 0.85,
      },
    ],
  },
};

/** Maps a playable game scene to its canonical interior zone ID */
export function mapGameSceneToZoneId(sceneId: string): string {
  switch (sceneId) {
    case 'street':
      return 'street_main';
    case 'home_doorstep':
      return 'home_doorstep';
    case 'home_house':
      return 'home_house';
    case 'home_shop':
      return 'home_shop';
    case 'school_yard':
      return 'school_yard';
    case 'school_corridor':
      return 'school_corridor';
    case 'house':
      return 'school_mystery';
    case 'alley':
      return 'temple_outer';
    case 'inner_courtyard':
      return 'temple_inner';
    case 'buddha_hall':
      return 'temple_buddha';
    case 'courtyard':
      return 'temple_backyard';
    default:
      return 'street_main';
  }
}

/**
 * Context-sensitive auto-switching:
 * Entering Temple auto-switches map & minimap to `temple`;
 * Entering School auto-switches to `school`;
 * Entering Home/Shop auto-switches to `home_shop`;
 * Exploring Main Street shows the town `overworld` overview!
 */
export function getDefaultMapLayerForScene(sceneId: string): MapLayerId {
  switch (sceneId) {
    case 'alley':
    case 'inner_courtyard':
    case 'buddha_hall':
    case 'courtyard':
      return 'temple';
    case 'school_yard':
    case 'school_corridor':
    case 'house':
      return 'school';
    case 'home_doorstep':
    case 'home_house':
    case 'home_shop':
      return 'home_shop';
    case 'street':
    default:
      return 'overworld';
  }
}

export function createInitialMapState(initialScene = 'alley'): MapState {
  return {
    activeLayer: getDefaultMapLayerForScene(initialScene),
    playerZoneId: mapGameSceneToZoneId(initialScene),
    unlockedDoors: {
      iron_gate: false, // 封锁铁门 locked by default
    },
    showIllustratedBg: true, // Default to Nano Banana illustrated map textures
  };
}

export function findZoneById(zoneId: string): { layer: MapLayerConfig; zone: MapZone } | null {
  for (const layerId of MAP_LAYER_ORDER) {
    const layer = MAP_DATA[layerId];
    const zone = layer.zones.find((z) => z.id === zoneId);
    if (zone) return { layer, zone };
  }
  return null;
}

export function resolvePlayerMarkerZoneInLayer(
  viewLayer: MapLayerId,
  playerZoneId: string,
): MapZone | null {
  const layer = MAP_DATA[viewLayer];
  const direct = layer.zones.find((z) => z.id === playerZoneId);
  if (direct) return direct;

  if (viewLayer === 'world') {
    return layer.zones.find((z) => z.id === 'world_yinwu_town') ?? null;
  }

  if (viewLayer === 'overworld') {
    const found = findZoneById(playerZoneId);
    if (found?.zone.overworldMacroId) {
      return layer.zones.find((z) => z.id === found.zone.overworldMacroId) ?? null;
    }
  }
  return null;
}

export function isZoneLocked(zone: MapZone, unlockedDoors: Record<string, boolean>): boolean {
  if (!zone.lockedByDoorId) return false;
  return !unlockedDoors[zone.lockedByDoorId];
}

export function isDoorLocked(doorId: string | undefined, unlockedDoors: Record<string, boolean>): boolean {
  if (!doorId) return false;
  return !unlockedDoors[doorId];
}

export function setDoorUnlocked(
  state: MapState,
  doorId: string,
  unlocked: boolean,
): MapState {
  return {
    ...state,
    unlockedDoors: {
      ...state.unlockedDoors,
      [doorId]: unlocked,
    },
  };
}

export interface MapTravelResult {
  allowed: boolean;
  reason?: string;
  nextState: MapState;
  navigatedLayer?: MapLayerId;
  travelGameScene?: PlayableGameSceneId;
  spawnOverride?: { x: number; y: number; facing?: number };
  traveledZone?: MapZone;
}

export function handleZoneInteraction(
  state: MapState,
  zoneId: string,
  options?: { forceTravel?: boolean },
): MapTravelResult {
  const found = findZoneById(zoneId);
  if (!found) return { allowed: false, reason: '未知区域', nextState: state };

  const { layer, zone } = found;

  // World preview -> clicking Yinwu Town returns to overworld; fogged regions stay locked
  if (layer.id === 'world') {
    if (isZoneLocked(zone, state.unlockedDoors)) {
      return {
        allowed: false,
        reason: '该域尚笼罩于子时迷雾之中，当前请先探索【阴雾古镇】！',
        nextState: state,
      };
    }
    if (zone.zoomToLayer) {
      return {
        allowed: true,
        nextState: { ...state, activeLayer: zone.zoomToLayer },
        navigatedLayer: zone.zoomToLayer,
        traveledZone: zone,
      };
    }
  }

  // Overworld macro zone -> zoom into its detail layer (or travel directly when forceTravel)
  if (layer.id === 'overworld' && zone.zoomToLayer && !options?.forceTravel) {
    return {
      allowed: true,
      nextState: {
        ...state,
        activeLayer: zone.zoomToLayer,
      },
      navigatedLayer: zone.zoomToLayer,
      traveledZone: zone,
    };
  }

  // Lock gate check (e.g. 封锁铁门 guarding ③ 神秘房子)
  if (isZoneLocked(zone, state.unlockedDoors)) {
    return {
      allowed: false,
      reason: '【封锁铁门】尚未解锁，请先在走廊交互或点击地图上的“封锁铁门”解除封锁！',
      nextState: state,
    };
  }

  return {
    allowed: true,
    nextState: {
      ...state,
      activeLayer: layer.id,
      playerZoneId: zone.id,
    },
    travelGameScene: zone.gameSceneId,
    spawnOverride: zone.spawnOverride,
    traveledZone: zone,
  };
}

export type MapCanvasHit =
  | { kind: 'zone'; zone: MapZone }
  | { kind: 'exit'; exit: MapExitPortal }
  | { kind: 'door'; connection: MapConnection }
  | null;

export function getConnectionBadgeCenter(
  layer: MapLayerConfig,
  conn: MapConnection,
  illustratedMode = false,
): [number, number] | null {
  if (illustratedMode && conn.pinPos) return conn.pinPos;
  if (!illustratedMode && conn.badgePos) return conn.badgePos;
  const a = layer.zones.find((z) => z.id === conn.fromZoneId);
  const b = layer.zones.find((z) => z.id === conn.toZoneId);
  if (!a || !b) return null;
  if (illustratedMode) {
    return [(a.pinX + b.pinX) * 0.5, (a.pinY + b.pinY) * 0.5];
  }
  const ax = a.rx + a.rw * 0.5;
  const ay = a.ry + a.rh * 0.5;
  const bx = b.rx + b.rw * 0.5;
  const by = b.ry + b.rh * 0.5;
  return [(ax + bx) * 0.5, (ay + by) * 0.5];
}

export function hitTestMapLayer(
  layer: MapLayerConfig,
  u: number,
  v: number,
  illustratedMode = false,
): MapCanvasHit {
  // 1. Lockable/interactive door badges have highest priority
  for (const conn of layer.connections) {
    if (!conn.doorId) continue;
    const center = getConnectionBadgeCenter(layer, conn, illustratedMode);
    if (!center) continue;
    if (Math.abs(u - center[0]) <= 0.07 && Math.abs(v - center[1]) <= 0.055) {
      return { kind: 'door', connection: conn };
    }
  }

  // 2. Cross-layer exit portals
  for (const ex of layer.exits) {
    const cx = illustratedMode ? ex.pinX : ex.x;
    const cy = illustratedMode ? ex.pinY : ex.y;
    const hw = illustratedMode ? 0.115 : ex.w * 0.5;
    const hh = illustratedMode ? 0.055 : ex.h * 0.5;
    if (u >= cx - hw && u <= cx + hw && v >= cy - hh && v <= cy + hh) {
      return { kind: 'exit', exit: ex };
    }
  }

  // 3. Zone cards / illustrated landmark medallions
  for (const zone of layer.zones) {
    if (illustratedMode) {
      if (Math.abs(u - zone.pinX) <= 0.105 && Math.abs(v - zone.pinY) <= 0.085) {
        return { kind: 'zone', zone };
      }
    } else if (u >= zone.rx && u <= zone.rx + zone.rw && v >= zone.ry && v <= zone.ry + zone.rh) {
      return { kind: 'zone', zone };
    }
  }

  return null;
}
