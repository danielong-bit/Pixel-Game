/**
 * Unified 2.5D Spatial Scene Architecture for 《阴雾古镇》
 *
 * Implements the complete spatial pipeline across ALL 6 HD walkable scenes:
 * 1. Architectural perspective fold-line (折线) Metric Depth (near=black, far=purple)
 *    + Surface Normal (directional RGB planes + Sobel fine carving) room synthesis.
 * 2. True Per-Object Layer Decomposition (`decomposedLayers`) covering lanterns (灯笼),
 *    racks (架子), tables (桌子), dolls (玩偶), stairs (楼梯), pillars (柱子), chairs, and gates —
 *    each with its OWN extracted sprite, OWN Metric Depth canvas, OWN Surface Normal canvas,
 *    2.5D Y-sorted walk-behind occlusion, dynamic movable collider, and interactive pick-up & move!
 * 3. Realistic architectural character scaling so Lin Xiaozhan matches doorways, tables,
 *    chairs, racks, and stairs naturally (never tiny, never oversized).
 */

export type SpatialSceneId =
  | 'street'
  | 'home_doorstep'
  | 'home_house'
  | 'home_shop'
  | 'school_yard'
  | 'school_corridor';

export type SpatialViewMode = 'lit' | 'depth' | 'normal' | 'decompose';

export type DecomposedLayerCategory =
  | 'lantern'
  | 'rack'
  | 'table'
  | 'doll'
  | 'stairs'
  | 'pillar'
  | 'chair'
  | 'gate';

export const LAYER_CATEGORY_LABELS: Record<DecomposedLayerCategory, string> = {
  lantern: '灯笼光源层',
  rack: '货架器物层',
  table: '案桌家具层',
  doll: '纸偶玩偶层',
  stairs: '石阶楼梯层',
  pillar: '建筑立柱层',
  chair: '座椅陈设层',
  gate: '门禁机关层',
};

export interface SceneFoldLines {
  backLeft: number;
  backRight: number;
  backTop: number;
  backBottom: number;
  vanishingX: number;
  vanishingY: number;
}

export interface SceneDecomposedLayerSpec {
  id: string;
  nameZh: string;
  category: DecomposedLayerCategory;
  /** Bounding box in scene world coordinates (1280x720 or 2200x720 for street) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ground-contact 2.5D sortY used for painter's-order occlusion against Lin Xiaozhan */
  sortY: number;
  /** Normalized metric depth: 0 = closest foreground (black), 1 = farthest background (purple) */
  baseDepth: number;
  /** Optional solid obstacle footprint that moves with this layer when picked up & dragged */
  solidFootprint?: {
    rx: number;
    ry: number;
    offsetY?: number;
  };
  /** Optional linked door id (e.g., iron_gate) */
  doorId?: string;
}

export interface SceneLayerRuntimeOffset {
  id: string;
  offsetX: number;
  offsetY: number;
}

export interface SceneColliderRect {
  kind: 'rect';
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lockedByDoorId?: string;
}

export interface SceneColliderEllipse {
  kind: 'ellipse';
  id: string;
  label: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  lockedByDoorId?: string;
}

export type SceneObstacleCollider = SceneColliderRect | SceneColliderEllipse;

export interface SceneLightEmitter {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: [number, number, number];
  intensity: number;
  flickerSpeed: number;
  flickerAmount: number;
}

export interface ScenePropOverlay {
  id: string;
  kind: 'lantern_glow' | 'iron_gate_bars' | 'street_divider_pillar' | 'sign_plaque' | 'candle_flame' | 'mist_band';
  x: number;
  y: number;
  w: number;
  h: number;
  depthY: number;
  label?: string;
  color?: string;
  doorId?: string;
}

export interface SceneEntitySpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  dialogueId: string;
  isPortal?: boolean;
  targetScene?: string;
  targetSpawn?: { x: number; y: number; facing?: number };
  lockedByDoorId?: string;
  glowColor?: string;
}

export interface SceneWalkProfile {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  topWallCurve?: Array<[number, number]>;
  leftWallCurve?: Array<[number, number]>;
  rightWallCurve?: Array<[number, number]>;
}

export interface SpatialSceneSpec {
  id: SpatialSceneId;
  title: string;
  subtitle: string;
  bgUrl: string;
  worldW: number;
  worldH: number;
  horizonY: number;
  foldLines: SceneFoldLines;
  panoramicStreet?: boolean;
  spawn: { x: number; y: number; facing: number };
  walk: SceneWalkProfile;
  characterScale: {
    yTop: number;
    yBottom: number;
    scaleTop: number;
    scaleBottom: number;
  };
  ambientTint: string;
  rainIntensity: number;
  fogColor: string;
  obstacles: SceneObstacleCollider[];
  lights: SceneLightEmitter[];
  decomposedLayers: SceneDecomposedLayerSpec[];
  props: ScenePropOverlay[];
  entities: SceneEntitySpec[];
}

export const SPATIAL_SCENE_IDS: readonly SpatialSceneId[] = [
  'street',
  'home_doorstep',
  'home_house',
  'home_shop',
  'school_yard',
  'school_corridor',
];

export const PLAYABLE_SCENE_SPECS: Record<SpatialSceneId, SpatialSceneSpec> = {
  /**
   * 1. Expanded Scrollable Main Street (阴雾大街, 2200x720 seamless feathered panorama)
   */
  street: {
    id: 'street',
    title: '阴雾大街 · 长街',
    subtitle: '西通小巷家门口 · 北往古镇学校 · 东跨青雾石桥抵古寺',
    bgUrl: '/assets/scenes/street_hd.jpg',
    worldW: 2200,
    worldH: 720,
    horizonY: 340,
    foldLines: {
      backLeft: 0.12,
      backRight: 0.88,
      backTop: 0.18,
      backBottom: 0.72,
      vanishingX: 0.62,
      vanishingY: 0.44,
    },
    panoramicStreet: true,
    spawn: { x: 640, y: 585, facing: 1 },
    walk: {
      minX: 84,
      maxX: 2105,
      minY: 506,
      maxY: 676,
      topWallCurve: [
        [0, 560],
        [205, 550],
        [265, 508],
        [330, 550],
        [540, 540],
        [1035, 520],
        [1190, 506],
        [1270, 535],
        [1920, 515],
        [2060, 508],
        [2200, 518],
      ],
    },
    // Shop doors ~195px tall, 2-story facades ~440px -> character ~102..136px tall (natural street scale)
    characterScale: {
      yTop: 506,
      yBottom: 676,
      scaleTop: 1.08,
      scaleBottom: 1.44,
    },
    ambientTint: 'rgba(10, 22, 36, 0.14)',
    rainIntensity: 1.0,
    fogColor: 'rgba(62, 114, 134, 0.18)',
    obstacles: [
      { kind: 'rect', id: 'west_herb_counter', label: '街口药柜', x1: 0, y1: 480, x2: 145, y2: 615 },
      { kind: 'rect', id: 'alley_pillar_left', label: '牌坊左柱', x1: 155, y1: 500, x2: 196, y2: 562 },
      { kind: 'rect', id: 'alley_pillar_right', label: '牌坊右柱', x1: 345, y1: 500, x2: 418, y2: 562 },
      { kind: 'rect', id: 'canal_railing_right', label: '运河石栏', x1: 1940, y1: 600, x2: 2200, y2: 720 },
    ],
    lights: [
      { id: 'st_l1', x: 195, y: 365, radius: 170, color: [255, 110, 48], intensity: 0.68, flickerSpeed: 2.3, flickerAmount: 0.08 },
      { id: 'st_l2', x: 482, y: 360, radius: 195, color: [255, 128, 56], intensity: 0.74, flickerSpeed: 1.9, flickerAmount: 0.07 },
      { id: 'st_l3', x: 685, y: 375, radius: 165, color: [255, 112, 48], intensity: 0.64, flickerSpeed: 2.6, flickerAmount: 0.09 },
      { id: 'st_l4', x: 1138, y: 345, radius: 185, color: [255, 118, 52], intensity: 0.68, flickerSpeed: 2.1, flickerAmount: 0.08 },
      { id: 'st_l5', x: 1445, y: 358, radius: 190, color: [255, 126, 56], intensity: 0.70, flickerSpeed: 2.4, flickerAmount: 0.08 },
      { id: 'st_l6', x: 1665, y: 372, radius: 165, color: [255, 110, 48], intensity: 0.64, flickerSpeed: 1.8, flickerAmount: 0.07 },
      { id: 'st_l7', x: 2055, y: 425, radius: 220, color: [90, 210, 218], intensity: 0.45, flickerSpeed: 1.2, flickerAmount: 0.06 },
    ],
    decomposedLayers: [
      { id: 'st_herb_rack', nameZh: '街口药柜货架', category: 'rack', x: 12, y: 432, w: 126, h: 176, sortY: 604, baseDepth: 0.20, solidFootprint: { rx: 52, ry: 22 } },
      { id: 'st_lantern_west', nameZh: '西街牌坊红灯笼', category: 'lantern', x: 174, y: 312, w: 54, h: 90, sortY: 562, baseDepth: 0.34 },
      { id: 'st_pillar_alley_r', nameZh: '巷口牌坊木柱', category: 'pillar', x: 364, y: 248, w: 58, h: 316, sortY: 558, baseDepth: 0.35, solidFootprint: { rx: 24, ry: 16 } },
      { id: 'st_lantern_shop', nameZh: '百草堂红灯笼', category: 'lantern', x: 462, y: 304, w: 54, h: 88, sortY: 556, baseDepth: 0.36 },
      { id: 'st_apothecary_table', nameZh: '百草堂茶案桌', category: 'table', x: 486, y: 446, w: 102, h: 96, sortY: 538, baseDepth: 0.44 },
      { id: 'st_lantern_mid', nameZh: '校门街口红灯笼', category: 'lantern', x: 1112, y: 306, w: 54, h: 88, sortY: 556, baseDepth: 0.36 },
      { id: 'st_school_rack', nameZh: '东街竹篾货架', category: 'rack', x: 1718, y: 430, w: 116, h: 112, sortY: 534, baseDepth: 0.48 },
      { id: 'st_bridge_stairs', nameZh: '青雾石桥楼梯', category: 'stairs', x: 1966, y: 392, w: 176, h: 168, sortY: 524, baseDepth: 0.56 },
      { id: 'st_bridge_railing', nameZh: '前景运河石栏', category: 'pillar', x: 1942, y: 568, w: 254, h: 150, sortY: 690, baseDepth: 0.12 },
    ],
    props: [
      { id: 'plaque_alley', kind: 'sign_plaque', x: 262, y: 416, w: 128, h: 28, depthY: 495, label: '↙ 阴暗小巷 · 家门口', color: '#fde68a' },
      { id: 'plaque_apothecary', kind: 'sign_plaque', x: 560, y: 422, w: 112, h: 28, depthY: 500, label: '百草堂药铺', color: '#86efac' },
      { id: 'plaque_school', kind: 'sign_plaque', x: 1185, y: 416, w: 140, h: 28, depthY: 495, label: '↖ 校门 · 古镇学校', color: '#c4b5fd' },
      { id: 'plaque_temple', kind: 'sign_plaque', x: 2045, y: 410, w: 146, h: 28, depthY: 495, label: '↗ 青雾石桥 · 古寺', color: '#5eead4' },
      { id: 'st_mist', kind: 'mist_band', x: 0, y: 540, w: 2200, h: 170, depthY: 710 },
    ],
    entities: [
      {
        id: 'street_to_doorstep',
        x: 262,
        y: 538,
        w: 96,
        h: 96,
        name: '穿入【阴暗小巷 → 家门口】',
        dialogueId: 'portal_street_to_doorstep',
        isPortal: true,
        targetScene: 'home_doorstep',
        targetSpawn: { x: 1060, y: 585, facing: -1 },
        glowColor: '#fde68a',
      },
      {
        id: 'street_apothecary',
        x: 560,
        y: 556,
        w: 110,
        h: 96,
        name: '百草堂药铺（热汤回血）',
        dialogueId: 'street_apothecary',
        glowColor: '#86efac',
      },
      {
        id: 'street_to_school',
        x: 1185,
        y: 536,
        w: 108,
        h: 96,
        name: '北行【锈铁校门 → 古镇学校】',
        dialogueId: 'portal_street_to_school',
        isPortal: true,
        targetScene: 'school_yard',
        targetSpawn: { x: 195, y: 565, facing: 1 },
        glowColor: '#c4b5fd',
      },
      {
        id: 'street_to_alley',
        x: 2048,
        y: 536,
        w: 115,
        h: 104,
        name: '过【青雾石桥 → 阴雾古寺外】',
        dialogueId: 'street_to_alley',
        isPortal: true,
        targetScene: 'alley',
        targetSpawn: { x: 175, y: 590, facing: 1 },
        glowColor: '#5eead4',
      },
    ],
  },

  /**
   * 2. Home Doorstep & Dark Alley (家门口 · 林家大门 / 纸扎铺门面)
   */
  home_doorstep: {
    id: 'home_doorstep',
    title: '家门口 · 阴暗小巷',
    subtitle: '左入林家老宅 · 右进纸扎铺 · 东返阴雾大街',
    bgUrl: '/assets/scenes/home_doorstep_hd.jpg',
    worldW: 1280,
    worldH: 720,
    horizonY: 360,
    foldLines: {
      backLeft: 0.14,
      backRight: 0.86,
      backTop: 0.22,
      backBottom: 0.70,
      vanishingX: 0.84,
      vanishingY: 0.45,
    },
    spawn: { x: 620, y: 575, facing: 1 },
    walk: {
      minX: 145,
      maxX: 1175,
      minY: 500,
      maxY: 668,
      topWallCurve: [
        [0, 540],
        [240, 512],
        [490, 506],
        [690, 502],
        [980, 500],
        [1080, 506],
        [1280, 520],
      ],
    },
    // Mansion red gate ~245px, paper shop door ~210px -> character ~110..146px tall
    characterScale: {
      yTop: 500,
      yBottom: 668,
      scaleTop: 1.16,
      scaleBottom: 1.54,
    },
    ambientTint: 'rgba(10, 16, 28, 0.14)',
    rainIntensity: 0.9,
    fogColor: 'rgba(46, 86, 108, 0.16)',
    obstacles: [
      { kind: 'rect', id: 'lin_wall_left', label: '左院墙', x1: 0, y1: 480, x2: 140, y2: 720 },
      { kind: 'rect', id: 'middle_wall_divider', label: '院墙隔垛', x1: 525, y1: 470, x2: 675, y2: 528 },
      { kind: 'rect', id: 'right_alley_curb', label: '右巷石墙', x1: 1190, y1: 470, x2: 1280, y2: 720 },
    ],
    lights: [
      { id: 'hd_red_l', x: 252, y: 240, radius: 190, color: [255, 86, 44], intensity: 0.78, flickerSpeed: 2.2, flickerAmount: 0.08 },
      { id: 'hd_red_r', x: 502, y: 256, radius: 180, color: [255, 86, 44], intensity: 0.74, flickerSpeed: 2.5, flickerAmount: 0.09 },
      { id: 'hd_jade_l', x: 785, y: 262, radius: 195, color: [110, 245, 200], intensity: 0.72, flickerSpeed: 1.7, flickerAmount: 0.07 },
      { id: 'hd_jade_r', x: 992, y: 286, radius: 170, color: [110, 245, 200], intensity: 0.64, flickerSpeed: 2.1, flickerAmount: 0.08 },
    ],
    decomposedLayers: [
      { id: 'hd_red_lantern_l', nameZh: '林家左红灯笼', category: 'lantern', x: 218, y: 192, w: 66, h: 108, sortY: 548, baseDepth: 0.34 },
      { id: 'hd_red_lantern_r', nameZh: '林家右红灯笼', category: 'lantern', x: 470, y: 212, w: 62, h: 100, sortY: 544, baseDepth: 0.36 },
      { id: 'hd_jade_lantern_l', nameZh: '纸扎铺青灯笼', category: 'lantern', x: 754, y: 216, w: 60, h: 98, sortY: 540, baseDepth: 0.38 },
      { id: 'hd_jade_lantern_r', nameZh: '铺檐远青灯笼', category: 'lantern', x: 966, y: 252, w: 54, h: 86, sortY: 530, baseDepth: 0.44 },
      { id: 'hd_lin_stairs', nameZh: '林家门前石阶楼梯', category: 'stairs', x: 204, y: 448, w: 342, h: 84, sortY: 514, baseDepth: 0.46 },
      { id: 'hd_shop_stairs', nameZh: '纸扎铺石阶楼梯', category: 'stairs', x: 794, y: 446, w: 208, h: 82, sortY: 512, baseDepth: 0.48 },
      { id: 'hd_fg_stairs', nameZh: '前景巷口石阶楼梯', category: 'stairs', x: 628, y: 588, w: 268, h: 128, sortY: 686, baseDepth: 0.14 },
    ],
    props: [
      { id: 'plaque_lin_gate', kind: 'sign_plaque', x: 355, y: 432, w: 112, h: 26, depthY: 495, label: '林家大门', color: '#fca5a5' },
      { id: 'plaque_shop_gate', kind: 'sign_plaque', x: 878, y: 428, w: 112, h: 26, depthY: 495, label: '纸扎铺门面', color: '#6ee7b7' },
      { id: 'plaque_back_street', kind: 'sign_plaque', x: 1138, y: 468, w: 122, h: 26, depthY: 495, label: '→ 小巷 · 阴雾大街', color: '#93c5fd' },
    ],
    entities: [
      {
        id: 'doorstep_to_lin_home',
        x: 356,
        y: 522,
        w: 120,
        h: 96,
        name: '推开【林家大门 → 林家老宅】',
        dialogueId: 'portal_doorstep_to_lin_home',
        isPortal: true,
        targetScene: 'home_house',
        targetSpawn: { x: 640, y: 588, facing: -1 },
        glowColor: '#fca5a5',
      },
      {
        id: 'doorstep_to_paper_shop',
        x: 882,
        y: 518,
        w: 118,
        h: 96,
        name: '步入【铺门 → 纸扎铺】',
        dialogueId: 'portal_doorstep_to_paper_shop',
        isPortal: true,
        targetScene: 'home_shop',
        targetSpawn: { x: 615, y: 594, facing: 1 },
        glowColor: '#6ee7b7',
      },
      {
        id: 'doorstep_to_street',
        x: 1125,
        y: 565,
        w: 96,
        h: 104,
        name: '穿出【阴暗小巷 → 阴雾大街】',
        dialogueId: 'portal_doorstep_to_street',
        isPortal: true,
        targetScene: 'street',
        targetSpawn: { x: 280, y: 585, facing: 1 },
        glowColor: '#93c5fd',
      },
    ],
  },

  /**
   * 3. Lin Family Residence (林家老宅 · 堂屋与林小盏卧室)
   */
  home_house: {
    id: 'home_house',
    title: '林家老宅 · 堂屋',
    subtitle: '林氏祖先供桌 · 林小盏卧室书案',
    bgUrl: '/assets/scenes/lin_home_hd.jpg',
    worldW: 1280,
    worldH: 720,
    horizonY: 365,
    foldLines: {
      backLeft: 0.34,
      backRight: 0.80,
      backTop: 0.24,
      backBottom: 0.69,
      vanishingX: 0.63,
      vanishingY: 0.44,
    },
    spawn: { x: 640, y: 588, facing: -1 },
    walk: {
      minX: 120,
      maxX: 1135,
      minY: 498,
      maxY: 682,
      topWallCurve: [
        [0, 565],
        [240, 530],
        [450, 512],
        [640, 498],
        [1020, 518],
        [1280, 575],
      ],
    },
    // Bedroom doorway ~295px tall, offering table ~120px, chairs ~115px -> character ~130..168px tall!
    characterScale: {
      yTop: 498,
      yBottom: 682,
      scaleTop: 1.38,
      scaleBottom: 1.78,
    },
    ambientTint: 'rgba(22, 14, 10, 0.10)',
    rainIntensity: 0,
    fogColor: 'rgba(120, 74, 34, 0.08)',
    obstacles: [
      { kind: 'ellipse', id: 'lin_pillar_front_left', label: '堂屋左朱柱', cx: 500, cy: 525, rx: 34, ry: 22 },
      { kind: 'ellipse', id: 'lin_pillar_back_left', label: '堂屋后左柱', cx: 614, cy: 492, rx: 28, ry: 18 },
      { kind: 'ellipse', id: 'lin_pillar_front_right', label: '堂屋右朱柱', cx: 1028, cy: 545, rx: 36, ry: 24 },
      { kind: 'rect', id: 'lin_ancestral_altar', label: '林氏供桌', x1: 680, y1: 455, x2: 960, y2: 528 },
      { kind: 'rect', id: 'lin_right_chairs', label: '太师椅茶几', x1: 1135, y1: 520, x2: 1280, y2: 720 },
      { kind: 'rect', id: 'lin_left_chair', label: '西厢木椅', x1: 0, y1: 540, x2: 105, y2: 720 },
    ],
    lights: [
      { id: 'lh_candle_l', x: 735, y: 332, radius: 175, color: [255, 146, 58], intensity: 0.80, flickerSpeed: 3.1, flickerAmount: 0.11 },
      { id: 'lh_candle_r', x: 900, y: 332, radius: 175, color: [255, 146, 58], intensity: 0.80, flickerSpeed: 2.7, flickerAmount: 0.11 },
      { id: 'lh_bed_lamp', x: 270, y: 392, radius: 155, color: [255, 178, 92], intensity: 0.56, flickerSpeed: 1.5, flickerAmount: 0.05 },
    ],
    decomposedLayers: [
      { id: 'lh_pillar_fl', nameZh: '堂屋左前景朱柱', category: 'pillar', x: 462, y: 16, w: 80, h: 526, sortY: 534, baseDepth: 0.34, solidFootprint: { rx: 34, ry: 20 } },
      { id: 'lh_pillar_fr', nameZh: '堂屋右前景朱柱', category: 'pillar', x: 988, y: 16, w: 84, h: 546, sortY: 554, baseDepth: 0.28, solidFootprint: { rx: 36, ry: 22 } },
      { id: 'lh_altar_table', nameZh: '林氏堂屋供桌', category: 'table', x: 676, y: 360, w: 288, h: 176, sortY: 524, baseDepth: 0.52, solidFootprint: { rx: 120, ry: 28 } },
      { id: 'lh_lantern_hall', nameZh: '堂屋前檐吊灯', category: 'lantern', x: 184, y: 24, w: 80, h: 124, sortY: 586, baseDepth: 0.24 },
      { id: 'lh_lantern_courtyard', nameZh: '天井廊下灯笼', category: 'lantern', x: 1084, y: 194, w: 56, h: 94, sortY: 484, baseDepth: 0.62 },
      { id: 'lh_chair_west', nameZh: '西墙雕花太师椅', category: 'chair', x: 366, y: 382, w: 112, h: 138, sortY: 514, baseDepth: 0.48 },
      { id: 'lh_chair_fg_r', nameZh: '前景右茶几太师椅', category: 'table', x: 1146, y: 490, w: 132, h: 226, sortY: 684, baseDepth: 0.10 },
    ],
    props: [
      { id: 'lh_flame_l', kind: 'candle_flame', x: 735, y: 325, w: 12, h: 20, depthY: 485 },
      { id: 'lh_flame_r', kind: 'candle_flame', x: 900, y: 325, w: 12, h: 20, depthY: 485 },
      { id: 'plaque_bedroom', kind: 'sign_plaque', x: 222, y: 480, w: 118, h: 26, depthY: 515, label: '林小盏卧室', color: '#fde68a' },
      { id: 'plaque_altar', kind: 'sign_plaque', x: 818, y: 455, w: 118, h: 26, depthY: 495, label: '林氏堂屋供桌', color: '#fdba74' },
    ],
    entities: [
      {
        id: 'lin_bedroom_desk',
        x: 225,
        y: 558,
        w: 112,
        h: 96,
        name: '林小盏卧室（休憩回满气血）',
        dialogueId: 'lin_bedroom_rest',
        glowColor: '#fde68a',
      },
      {
        id: 'lin_ancestral_altar_spot',
        x: 818,
        y: 552,
        w: 132,
        h: 88,
        name: '林氏堂屋供桌（上香祈愿）',
        dialogueId: 'lin_altar_inspect',
        glowColor: '#fdba74',
      },
      {
        id: 'lin_home_to_doorstep',
        x: 640,
        y: 668,
        w: 145,
        h: 64,
        name: '走出【林家大门 → 家门口】',
        dialogueId: 'portal_lin_home_to_doorstep',
        isPortal: true,
        targetScene: 'home_doorstep',
        targetSpawn: { x: 365, y: 555, facing: 1 },
        glowColor: '#93c5fd',
      },
    ],
  },

  /**
   * 4. Paper Effigy Shop (纸扎铺 · 扎纸铺面与后堂工作台)
   */
  home_shop: {
    id: 'home_shop',
    title: '纸扎铺 · 后堂',
    subtitle: '幽绿灯笼 · 纸人玩偶架 · 扎纸工作台',
    bgUrl: '/assets/scenes/paper_shop_hd.jpg',
    worldW: 1280,
    worldH: 720,
    horizonY: 360,
    foldLines: {
      backLeft: 0.24,
      backRight: 0.78,
      backTop: 0.24,
      backBottom: 0.72,
      vanishingX: 0.50,
      vanishingY: 0.44,
    },
    spawn: { x: 615, y: 594, facing: 1 },
    walk: {
      minX: 152,
      maxX: 1110,
      minY: 530,
      maxY: 684,
      topWallCurve: [
        [0, 535],
        [480, 530],
        [750, 535],
        [1280, 545],
      ],
    },
    // Workbench ~130px tall, shelves ~270px -> character ~130..166px tall!
    characterScale: {
      yTop: 530,
      yBottom: 684,
      scaleTop: 1.38,
      scaleBottom: 1.76,
    },
    ambientTint: 'rgba(10, 26, 24, 0.12)',
    rainIntensity: 0,
    fogColor: 'rgba(64, 178, 148, 0.09)',
    obstacles: [
      { kind: 'ellipse', id: 'shop_pillar_left', label: '左木柱', cx: 132, cy: 615, rx: 32, ry: 24 },
      { kind: 'ellipse', id: 'shop_pillar_right', label: '右木柱', cx: 1122, cy: 615, rx: 32, ry: 24 },
      { kind: 'rect', id: 'shop_center_shelves', label: '竹篾纸架', x1: 515, y1: 470, x2: 760, y2: 540 },
      { kind: 'rect', id: 'shop_workbench', label: '扎纸工作台', x1: 762, y1: 492, x2: 1072, y2: 612 },
    ],
    lights: [
      { id: 'ps_jade_1', x: 500, y: 112, radius: 220, color: [110, 242, 198], intensity: 0.62, flickerSpeed: 1.4, flickerAmount: 0.06 },
      { id: 'ps_jade_2', x: 765, y: 106, radius: 220, color: [110, 242, 198], intensity: 0.62, flickerSpeed: 1.8, flickerAmount: 0.07 },
      { id: 'ps_jade_3', x: 1044, y: 224, radius: 190, color: [106, 238, 192], intensity: 0.58, flickerSpeed: 2.0, flickerAmount: 0.06 },
      { id: 'ps_candle', x: 868, y: 454, radius: 195, color: [255, 166, 68], intensity: 0.85, flickerSpeed: 3.4, flickerAmount: 0.12 },
    ],
    decomposedLayers: [
      { id: 'ps_pillar_l', nameZh: '铺内左木柱', category: 'pillar', x: 96, y: 24, w: 76, h: 604, sortY: 622, baseDepth: 0.18, solidFootprint: { rx: 32, ry: 22 } },
      { id: 'ps_pillar_r', nameZh: '铺内右木柱', category: 'pillar', x: 1084, y: 24, w: 80, h: 606, sortY: 624, baseDepth: 0.18, solidFootprint: { rx: 32, ry: 22 } },
      { id: 'ps_doll_rack', nameZh: '后堂纸人玩偶架', category: 'rack', x: 146, y: 274, w: 150, h: 214, sortY: 518, baseDepth: 0.50 },
      { id: 'ps_shelf_center', nameZh: '中堂竹篾货架', category: 'rack', x: 516, y: 240, w: 244, h: 300, sortY: 534, baseDepth: 0.56, solidFootprint: { rx: 112, ry: 26 } },
      { id: 'ps_workbench', nameZh: '扎纸工作台', category: 'table', x: 754, y: 446, w: 324, h: 168, sortY: 604, baseDepth: 0.32, solidFootprint: { rx: 146, ry: 44 } },
      { id: 'ps_doll_boy', nameZh: '案头纸扎玩偶', category: 'doll', x: 882, y: 392, w: 76, h: 90, sortY: 608, baseDepth: 0.30 },
      { id: 'ps_lantern_left', nameZh: '幽绿中堂纸灯笼', category: 'lantern', x: 468, y: 74, w: 68, h: 112, sortY: 616, baseDepth: 0.24 },
      { id: 'ps_lantern_right', nameZh: '幽绿右檐纸灯笼', category: 'lantern', x: 1012, y: 172, w: 72, h: 116, sortY: 628, baseDepth: 0.20 },
    ],
    props: [
      { id: 'ps_flame', kind: 'candle_flame', x: 868, y: 446, w: 12, h: 20, depthY: 545 },
      { id: 'plaque_dolls', kind: 'sign_plaque', x: 358, y: 486, w: 112, h: 26, depthY: 525, label: '后堂纸人架', color: '#6ee7b7' },
      { id: 'plaque_bench', kind: 'sign_plaque', x: 912, y: 468, w: 112, h: 26, depthY: 545, label: '扎纸工作台', color: '#fde68a' },
    ],
    entities: [
      {
        id: 'paper_dolls_rack',
        x: 365,
        y: 562,
        w: 116,
        h: 92,
        name: '后堂纸人架（查探线索）',
        dialogueId: 'paper_dolls_inspect',
        glowColor: '#6ee7b7',
      },
      {
        id: 'paper_workbench_spot',
        x: 845,
        y: 626,
        w: 132,
        h: 82,
        name: '扎纸工作台（补给符纸）',
        dialogueId: 'paper_workbench_craft',
        glowColor: '#fde68a',
      },
      {
        id: 'paper_shop_to_doorstep',
        x: 615,
        y: 672,
        w: 145,
        h: 62,
        name: '走出【铺门 → 家门口】',
        dialogueId: 'portal_paper_shop_to_doorstep',
        isPortal: true,
        targetScene: 'home_doorstep',
        targetSpawn: { x: 882, y: 556, facing: -1 },
        glowColor: '#93c5fd',
      },
    ],
  },

  /**
   * 5. Abandoned School Courtyard (阴雾学校 · 学校操场)
   */
  school_yard: {
    id: 'school_yard',
    title: '阴雾学校 · 学校操场',
    subtitle: '锈铁校门 · 荒废旗杆 · 前方教学楼门',
    bgUrl: '/assets/scenes/school_yard_hd.jpg',
    worldW: 1280,
    worldH: 720,
    horizonY: 345,
    foldLines: {
      backLeft: 0.16,
      backRight: 0.84,
      backTop: 0.14,
      backBottom: 0.54,
      vanishingX: 0.54,
      vanishingY: 0.42,
    },
    spawn: { x: 245, y: 565, facing: 1 },
    walk: {
      minX: 118,
      maxX: 1188,
      minY: 382,
      maxY: 674,
      topWallCurve: [
        [0, 412],
        [300, 396],
        [590, 382],
        [700, 382],
        [920, 388],
        [1280, 398],
      ],
      leftWallCurve: [
        [382, 168],
        [520, 142],
        [674, 108],
      ],
    },
    // Distant doorway ~148px, 2-story building ~315px -> character ~85px far to ~134px near (never bigger than building!)
    characterScale: {
      yTop: 382,
      yBottom: 674,
      scaleTop: 0.90,
      scaleBottom: 1.42,
    },
    ambientTint: 'rgba(12, 24, 34, 0.14)',
    rainIntensity: 0.85,
    fogColor: 'rgba(66, 128, 124, 0.18)',
    obstacles: [
      { kind: 'rect', id: 'school_flagpole_plinth', label: '旗杆石座', x1: 318, y1: 368, x2: 458, y2: 428 },
      { kind: 'ellipse', id: 'school_hoop_post', label: '锈蚀篮架柱', cx: 1118, cy: 385, rx: 32, ry: 20 },
      { kind: 'rect', id: 'school_building_left', label: '教学楼左墙', x1: 230, y1: 320, x2: 572, y2: 388 },
      { kind: 'rect', id: 'school_building_right', label: '教学楼右墙', x1: 710, y1: 320, x2: 915, y2: 388 },
    ],
    lights: [
      { id: 'sy_green_door', x: 638, y: 318, radius: 240, color: [86, 232, 174], intensity: 0.82, flickerSpeed: 3.6, flickerAmount: 0.18 },
      { id: 'sy_flag_glow', x: 388, y: 388, radius: 135, color: [100, 214, 210], intensity: 0.36, flickerSpeed: 1.5, flickerAmount: 0.08 },
    ],
    decomposedLayers: [
      { id: 'sy_iron_gate', nameZh: '前景锈铁校门', category: 'gate', x: 2, y: 108, w: 144, h: 468, sortY: 572, baseDepth: 0.18 },
      { id: 'sy_flagpole', nameZh: '操场旗杆石座', category: 'pillar', x: 322, y: 58, w: 136, h: 372, sortY: 426, baseDepth: 0.56, solidFootprint: { rx: 56, ry: 22 } },
      { id: 'sy_door_stairs', nameZh: '教学楼入口石阶楼梯', category: 'stairs', x: 564, y: 350, w: 160, h: 56, sortY: 388, baseDepth: 0.72 },
      { id: 'sy_lantern_door', nameZh: '教学楼应急绿灯', category: 'lantern', x: 614, y: 256, w: 54, h: 62, sortY: 384, baseDepth: 0.74 },
      { id: 'sy_hoop_rack', nameZh: '锈蚀篮球架', category: 'rack', x: 1030, y: 176, w: 114, h: 220, sortY: 394, baseDepth: 0.66, solidFootprint: { rx: 28, ry: 18 } },
    ],
    props: [
      { id: 'plaque_school_gate', kind: 'sign_plaque', x: 175, y: 472, w: 124, h: 26, depthY: 490, label: '← 锈铁校门 · 大街', color: '#93c5fd' },
      { id: 'plaque_teaching_door', kind: 'sign_plaque', x: 640, y: 202, w: 126, h: 26, depthY: 375, label: '教学楼门 → 走廊', color: '#6ee7b7' },
      { id: 'sy_mist', kind: 'mist_band', x: 0, y: 490, w: 1280, h: 200, depthY: 705 },
    ],
    entities: [
      {
        id: 'school_yard_to_street',
        x: 158,
        y: 558,
        w: 96,
        h: 118,
        name: '离开【锈铁校门 → 阴雾大街】',
        dialogueId: 'portal_school_yard_to_street',
        isPortal: true,
        targetScene: 'street',
        targetSpawn: { x: 1185, y: 578, facing: -1 },
        glowColor: '#93c5fd',
      },
      {
        id: 'school_flagpole_spot',
        x: 392,
        y: 446,
        w: 112,
        h: 72,
        name: '操场旗杆（查探异光）',
        dialogueId: 'school_flagpole_inspect',
        glowColor: '#5eead4',
      },
      {
        id: 'school_yard_to_corridor',
        x: 640,
        y: 398,
        w: 116,
        h: 88,
        name: '推开【教学楼门 → 教学楼走廊】',
        dialogueId: 'portal_school_yard_to_corridor',
        isPortal: true,
        targetScene: 'school_corridor',
        targetSpawn: { x: 215, y: 635, facing: 1 },
        glowColor: '#6ee7b7',
      },
    ],
  },

  /**
   * 6. School Corridor (教学楼走廊 · 废弃教室 · 应急绿灯 · 封锁铁门 → 神秘房子)
   */
  school_corridor: {
    id: 'school_corridor',
    title: '教学楼走廊 · 废弃教室',
    subtitle: '应急绿灯闪烁 · 尽头【封锁铁门】通往校园深处神秘房子',
    bgUrl: '/assets/scenes/school_corridor_hd.jpg',
    worldW: 1280,
    worldH: 720,
    horizonY: 360,
    foldLines: {
      backLeft: 0.72,
      backRight: 0.98,
      backTop: 0.28,
      backBottom: 0.67,
      vanishingX: 0.86,
      vanishingY: 0.45,
    },
    spawn: { x: 225, y: 632, facing: 1 },
    walk: {
      minX: 86,
      maxX: 1185,
      minY: 468,
      maxY: 682,
      topWallCurve: [
        [0, 622],
        [240, 594],
        [490, 558],
        [740, 514],
        [990, 474],
        [1280, 474],
      ],
    },
    // Foreground arched doorway ~385px, far iron gate ~256px -> character ~111px far to ~156px near!
    characterScale: {
      yTop: 468,
      yBottom: 682,
      scaleTop: 1.18,
      scaleBottom: 1.66,
    },
    ambientTint: 'rgba(8, 22, 18, 0.12)',
    rainIntensity: 0,
    fogColor: 'rgba(54, 186, 134, 0.12)',
    obstacles: [
      { kind: 'rect', id: 'corridor_pillar_1', label: '前廊柱', x1: 448, y1: 500, x2: 530, y2: 572 },
      { kind: 'rect', id: 'corridor_right_debris', label: '残破木框', x1: 1178, y1: 605, x2: 1280, y2: 720 },
      {
        kind: 'rect',
        id: 'corridor_iron_gate_barrier',
        label: '封锁铁门',
        x1: 988,
        y1: 440,
        x2: 1280,
        y2: 620,
        lockedByDoorId: 'iron_gate',
      },
    ],
    lights: [
      { id: 'sc_emerg_lamp', x: 690, y: 110, radius: 290, color: [52, 245, 168], intensity: 0.90, flickerSpeed: 6.4, flickerAmount: 0.28 },
      { id: 'sc_floor_bounce', x: 745, y: 565, radius: 220, color: [52, 225, 156], intensity: 0.45, flickerSpeed: 6.4, flickerAmount: 0.24 },
      { id: 'sc_crimson_yard', x: 1192, y: 372, radius: 235, color: [236, 48, 72], intensity: 0.78, flickerSpeed: 1.9, flickerAmount: 0.16 },
    ],
    decomposedLayers: [
      { id: 'sc_pillar_front', nameZh: '走廊前廊柱', category: 'pillar', x: 448, y: 44, w: 94, h: 524, sortY: 566, baseDepth: 0.34, solidFootprint: { rx: 36, ry: 22 } },
      { id: 'sc_classroom_table', nameZh: '废弃教室木课桌', category: 'table', x: 206, y: 382, w: 122, h: 108, sortY: 532, baseDepth: 0.44 },
      { id: 'sc_emerg_lantern', nameZh: '走廊应急绿灯', category: 'lantern', x: 662, y: 62, w: 56, h: 108, sortY: 548, baseDepth: 0.40 },
      { id: 'sc_classroom_doll', nameZh: '教室遗落玩偶', category: 'doll', x: 624, y: 438, w: 58, h: 72, sortY: 522, baseDepth: 0.54 },
      { id: 'sc_iron_gate_layer', nameZh: '尽头封锁铁门', category: 'gate', x: 1024, y: 230, w: 218, h: 264, sortY: 488, baseDepth: 0.70, doorId: 'iron_gate' },
      { id: 'sc_debris_rack', nameZh: '前景残破木架', category: 'rack', x: 1158, y: 576, w: 120, h: 138, sortY: 684, baseDepth: 0.12 },
    ],
    props: [
      {
        id: 'corridor_iron_gate_visual',
        kind: 'iron_gate_bars',
        x: 1028,
        y: 234,
        w: 210,
        h: 256,
        depthY: 486,
        doorId: 'iron_gate',
        label: '封锁铁门',
      },
      { id: 'plaque_back_yard', kind: 'sign_plaque', x: 145, y: 545, w: 126, h: 26, depthY: 590, label: '← 返回 · 学校操场', color: '#93c5fd' },
      { id: 'plaque_classroom', kind: 'sign_plaque', x: 660, y: 452, w: 118, h: 26, depthY: 515, label: '废弃教室 · 绿灯', color: '#6ee7b7' },
      { id: 'plaque_mystery_gate', kind: 'sign_plaque', x: 1133, y: 215, w: 136, h: 26, depthY: 480, label: '封锁铁门 → 神秘房子', color: '#fda4af' },
    ],
    entities: [
      {
        id: 'school_corridor_to_yard',
        x: 128,
        y: 638,
        w: 104,
        h: 92,
        name: '离开走廊 →【学校操场】',
        dialogueId: 'portal_school_corridor_to_yard',
        isPortal: true,
        targetScene: 'school_yard',
        targetSpawn: { x: 640, y: 432, facing: -1 },
        glowColor: '#93c5fd',
      },
      {
        id: 'school_classroom_spot',
        x: 652,
        y: 556,
        w: 118,
        h: 88,
        name: '废弃教室（查探应急绿灯）',
        dialogueId: 'school_classroom_inspect',
        glowColor: '#6ee7b7',
      },
      {
        id: 'school_iron_gate_portal',
        x: 985,
        y: 525,
        w: 158,
        h: 114,
        name: '封锁铁门 →【神秘房子】',
        dialogueId: 'school_iron_gate_interact',
        isPortal: true,
        targetScene: 'house',
        targetSpawn: { x: 240, y: 590, facing: 1 },
        lockedByDoorId: 'iron_gate',
        glowColor: '#fda4af',
      },
    ],
  },
};

export function isSpatialScene(sceneId: string): sceneId is SpatialSceneId {
  return Object.prototype.hasOwnProperty.call(PLAYABLE_SCENE_SPECS, sceneId);
}

/** Piecewise linear interpolation for slanted architectural walls */
function sampleCurve(curve: Array<[number, number]>, input: number): number {
  if (curve.length === 0) return 0;
  if (input <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x0, y0] = curve[i - 1];
    const [x1, y1] = curve[i];
    if (input <= x1) {
      const span = Math.max(1e-5, x1 - x0);
      const t = (input - x0) / span;
      return y0 + (y1 - y0) * t;
    }
  }
  return curve[curve.length - 1][1];
}

export function createInitialSceneLayerOffsets(
  sceneId: SpatialSceneId,
): Record<string, SceneLayerRuntimeOffset> {
  const out: Record<string, SceneLayerRuntimeOffset> = {};
  for (const layer of PLAYABLE_SCENE_SPECS[sceneId].decomposedLayers) {
    out[layer.id] = { id: layer.id, offsetX: 0, offsetY: 0 };
  }
  return out;
}

export interface ComputedLayerBounds {
  spec: SceneDecomposedLayerSpec;
  x: number;
  y: number;
  w: number;
  h: number;
  sortY: number;
  metricDepth: number;
}

/** Computes live moved bounds, sortY, and metricDepth for any decomposed layer */
export function getLayerLiveBounds(
  sceneId: SpatialSceneId,
  layer: SceneDecomposedLayerSpec,
  offsets?: Record<string, SceneLayerRuntimeOffset>,
): ComputedLayerBounds {
  const off = offsets?.[layer.id];
  const ox = off ? off.offsetX : 0;
  const oy = off ? off.offsetY : 0;
  const spec = PLAYABLE_SCENE_SPECS[sceneId];
  const sortY = layer.sortY + oy;
  const depthShift = -oy / Math.max(200, spec.worldH * 0.55);
  const metricDepth = Math.max(0.05, Math.min(0.95, layer.baseDepth + depthShift));
  return {
    spec: layer,
    x: layer.x + ox,
    y: layer.y + oy,
    w: layer.w,
    h: layer.h,
    sortY,
    metricDepth,
  };
}

/** Hit-tests decomposed layers in front-to-back order for interactive pick-up & move */
export function hitTestDecomposedLayer(
  sceneId: SpatialSceneId,
  worldX: number,
  worldY: number,
  offsets?: Record<string, SceneLayerRuntimeOffset>,
): ComputedLayerBounds | null {
  const layers = PLAYABLE_SCENE_SPECS[sceneId].decomposedLayers
    .map((l) => getLayerLiveBounds(sceneId, l, offsets))
    .sort((a, b) => b.sortY - a.sortY);

  for (const lb of layers) {
    if (
      worldX >= lb.x &&
      worldX <= lb.x + lb.w &&
      worldY >= lb.y &&
      worldY <= lb.y + lb.h
    ) {
      return lb;
    }
  }
  return null;
}

/** Maps normalized metric depth (0 = closest foreground -> black, 1 = farthest -> purple) to RGB */
export function metricDepthToRgb(depth01: number): [number, number, number] {
  const d = Math.max(0, Math.min(1, depth01));
  return [
    Math.round(6 + Math.pow(d, 1.04) * 156),
    Math.round(5 + Math.pow(d, 1.72) * 44),
    Math.round(10 + Math.pow(d, 0.86) * 234),
  ];
}

export interface WalkableEvaluation {
  walkable: boolean;
  blockedBy: string | null;
}

/**
 * Evaluates whether foot position `(x, y)` is inside the valid walkable floor polygon
 * AND clear of all active architectural obstacles, locked door barriers, AND moved decomposed layer colliders!
 */
export function evaluateSceneWalkable(
  sceneId: SpatialSceneId,
  x: number,
  y: number,
  unlockedDoors: Record<string, boolean> = {},
  footRadius = 18,
  layerOffsets?: Record<string, SceneLayerRuntimeOffset>,
): WalkableEvaluation {
  const spec = PLAYABLE_SCENE_SPECS[sceneId];
  const w = spec.walk;

  const minX = w.leftWallCurve
    ? Math.max(w.minX, sampleCurve(w.leftWallCurve, y))
    : w.minX;
  const maxX = w.rightWallCurve
    ? Math.min(w.maxX, sampleCurve(w.rightWallCurve, y))
    : w.maxX;
  const minY = w.topWallCurve
    ? Math.max(w.minY, sampleCurve(w.topWallCurve, x))
    : w.minY;
  const maxY = w.maxY;

  if (x < minX || x > maxX || y < minY || y > maxY) {
    return { walkable: false, blockedBy: 'boundary' };
  }

  for (const obs of spec.obstacles) {
    if (obs.lockedByDoorId && unlockedDoors[obs.lockedByDoorId]) {
      continue;
    }
    if (obs.kind === 'rect') {
      if (
        x >= obs.x1 - footRadius &&
        x <= obs.x2 + footRadius &&
        y >= obs.y1 - footRadius * 0.45 &&
        y <= obs.y2 + footRadius * 0.45
      ) {
        return { walkable: false, blockedBy: obs.id };
      }
    } else {
      const dx = (x - obs.cx) / (obs.rx + footRadius);
      const dy = (y - obs.cy) / (obs.ry + footRadius * 0.55);
      if (dx * dx + dy * dy <= 1) {
        return { walkable: false, blockedBy: obs.id };
      }
    }
  }

  // Dynamic colliders for decomposed layers that have been moved in Layer Decompose mode
  if (layerOffsets) {
    for (const layer of spec.decomposedLayers) {
      if (!layer.solidFootprint) continue;
      const off = layerOffsets[layer.id];
      if (!off || (Math.abs(off.offsetX) < 4 && Math.abs(off.offsetY) < 4)) continue;
      const cx = layer.x + layer.w * 0.5 + off.offsetX;
      const cy = layer.sortY + (layer.solidFootprint.offsetY || 0) + off.offsetY;
      const dx = (x - cx) / (layer.solidFootprint.rx + footRadius);
      const dy = (y - cy) / (layer.solidFootprint.ry + footRadius * 0.55);
      if (dx * dx + dy * dy <= 1) {
        return { walkable: false, blockedBy: layer.id };
      }
    }
  }

  return { walkable: true, blockedBy: null };
}

export interface ResolvedMovement {
  x: number;
  y: number;
  collided: boolean;
  blockedBy: string | null;
}

/**
 * Strict 2.5D anti-clipping movement solver with smooth wall sliding along X/Y axes.
 */
export function resolveSceneMovement(
  sceneId: SpatialSceneId,
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  unlockedDoors: Record<string, boolean> = {},
  footRadius = 18,
  layerOffsets?: Record<string, SceneLayerRuntimeOffset>,
): ResolvedMovement {
  const full = evaluateSceneWalkable(sceneId, nextX, nextY, unlockedDoors, footRadius, layerOffsets);
  if (full.walkable) {
    return { x: nextX, y: nextY, collided: false, blockedBy: null };
  }

  const slideX = evaluateSceneWalkable(sceneId, nextX, prevY, unlockedDoors, footRadius, layerOffsets);
  if (slideX.walkable) {
    return { x: nextX, y: prevY, collided: true, blockedBy: full.blockedBy };
  }

  const slideY = evaluateSceneWalkable(sceneId, prevX, nextY, unlockedDoors, footRadius, layerOffsets);
  if (slideY.walkable) {
    return { x: prevX, y: nextY, collided: true, blockedBy: full.blockedBy };
  }

  const spec = PLAYABLE_SCENE_SPECS[sceneId];
  if (spec.walk.topWallCurve) {
    const wallY = Math.max(spec.walk.minY, sampleCurve(spec.walk.topWallCurve, nextX)) + 1;
    const clampedY = Math.min(spec.walk.maxY, Math.max(wallY, nextY));
    const slideSlope = evaluateSceneWalkable(sceneId, nextX, clampedY, unlockedDoors, footRadius, layerOffsets);
    if (slideSlope.walkable) {
      return { x: nextX, y: clampedY, collided: true, blockedBy: full.blockedBy };
    }
  }

  return { x: prevX, y: prevY, collided: true, blockedBy: full.blockedBy };
}

/**
 * Computes realistic architectural character scale for a given Y foot position.
 * Calibrated to each scene's real doorway, chair, workbench, and building pixel heights.
 */
export function getSceneCharacterScale(sceneId: SpatialSceneId, y: number): number {
  const { yTop, yBottom, scaleTop, scaleBottom } = PLAYABLE_SCENE_SPECS[sceneId].characterScale;
  const span = Math.max(1, yBottom - yTop);
  const t = Math.max(0, Math.min(1, (y - yTop) / span));
  return scaleTop + (scaleBottom - scaleTop) * t;
}

/**
 * Smoothly clamps horizontal camera offset for scrollable wide scenes (e.g. 2200px Main Street).
 */
export function computeHorizontalCameraX(
  playerX: number,
  viewportW = 1280,
  worldW = 2200,
): number {
  if (worldW <= viewportW) return 0;
  return Math.max(0, Math.min(worldW - viewportW, playerX - viewportW * 0.5));
}

export interface SynthesizedSpatialMaps {
  width: number;
  height: number;
  depthRgba: Uint8ClampedArray;
  normalRgba: Uint8ClampedArray;
}

/**
 * Pure architectural fold-line (折线) Metric Depth (near=black, far=purple)
 * + Surface Normal (macro room faces + Sobel fine carving) room synthesizer.
 */
export function synthesizeSceneDepthAndNormal(
  sourceRgba: Uint8ClampedArray,
  width: number,
  height: number,
  horizonNorm = 0.48,
  foldLines?: SceneFoldLines,
): SynthesizedSpatialMaps {
  const fl: SceneFoldLines = foldLines || {
    backLeft: 0.24,
    backRight: 0.76,
    backTop: 0.22,
    backBottom: Math.max(0.55, Math.min(0.75, horizonNorm + 0.16)),
    vanishingX: 0.5,
    vanishingY: horizonNorm,
  };

  const count = width * height;
  const luma = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    luma[i] = (sourceRgba[o] * 0.299 + sourceRgba[o + 1] * 0.587 + sourceRgba[o + 2] * 0.114) / 255;
  }

  const depthRgba = new Uint8ClampedArray(count * 4);
  const normalRgba = new Uint8ClampedArray(count * 4);

  for (let y = 0; y < height; y++) {
    const v = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / Math.max(1, width - 1);
      const idx = y * width + x;
      const o = idx * 4;

      // Determine architectural room plane from perspective fold lines
      let baseDepth = 0.85;
      let mx = 0;
      let my = 0;
      let mz = 1;

      const inBackX = u >= fl.backLeft && u <= fl.backRight;
      const inBackY = v >= fl.backTop && v <= fl.backBottom;

      if (inBackX && inBackY) {
        // Back facade / sanctuary wall faces camera (+Z)
        baseDepth = 0.86 + (1 - Math.abs(u - fl.vanishingX) * 1.2) * 0.10;
        mx = 0;
        my = 0;
        mz = 1;
      } else {
        // Check diagonal perspective fold rays from corners to back box
        const tLeft = fl.backLeft > 0.01 ? u / fl.backLeft : 1;
        const tRight = fl.backRight < 0.99 ? (1 - u) / (1 - fl.backRight) : 1;
        const tTop = fl.backTop > 0.01 ? v / fl.backTop : 1;
        const tBottom = fl.backBottom < 0.99 ? (1 - v) / (1 - fl.backBottom) : 1;
        const minT = Math.min(tLeft, tRight, tTop, tBottom);

        if (minT === tBottom) {
          // Floor plane: near bottom (tBottom=0) -> black (0.04), meets back wall (tBottom=1) -> 0.82
          baseDepth = 0.04 + Math.pow(Math.max(0, Math.min(1, tBottom)), 0.88) * 0.78;
          mx = 0;
          my = 0.92; // Faces UP
          mz = 0.39;
        } else if (minT === tTop) {
          // Ceiling / roof beams: faces DOWN
          baseDepth = 0.14 + Math.max(0, Math.min(1, tTop)) * 0.72;
          mx = 0;
          my = -0.88;
          mz = 0.47;
        } else if (minT === tLeft) {
          // Left wall: faces RIGHT (+X)
          baseDepth = 0.10 + Math.max(0, Math.min(1, tLeft)) * 0.74;
          mx = 0.88;
          my = 0.06;
          mz = 0.46;
        } else {
          // Right wall: faces LEFT (-X)
          baseDepth = 0.10 + Math.max(0, Math.min(1, tRight)) * 0.74;
          mx = -0.88;
          my = 0.06;
          mz = 0.46;
        }
      }

      const relief = (luma[idx] - 0.5) * 0.10;
      const d = Math.max(0, Math.min(1, baseDepth + relief));
      const [dr, dg, db] = metricDepthToRgb(d);
      depthRgba[o] = dr;
      depthRgba[o + 1] = dg;
      depthRgba[o + 2] = db;
      depthRgba[o + 3] = 255;

      // Sobel fine carving gradient injected into macro room normal
      const xm = Math.max(0, x - 1);
      const xp = Math.min(width - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(height - 1, y + 1);

      const gx =
        (luma[ym * width + xp] + 2 * luma[y * width + xp] + luma[yp * width + xp]) -
        (luma[ym * width + xm] + 2 * luma[y * width + xm] + luma[yp * width + xm]);
      const gy =
        (luma[yp * width + xm] + 2 * luma[yp * width + x] + luma[yp * width + xp]) -
        (luma[ym * width + xm] + 2 * luma[ym * width + x] + luma[ym * width + xp]);

      const vx = mx - gx * 1.95;
      const vy = my - gy * 1.95;
      const vz = Math.max(0.22, mz);
      const len = Math.hypot(vx, vy, vz) || 1;
      normalRgba[o] = Math.round(((vx / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 1] = Math.round(((vy / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 2] = Math.round(((vz / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 3] = 255;
    }
  }

  return { width, height, depthRgba, normalRgba };
}

/**
 * Pure per-object Metric Depth & Surface Normal pixel synthesizer for any decomposed layer
 * (lantern, rack, table, doll/玩偶, stairs/楼梯, pillar, chair, gate).
 * Gives every single object its own 3D silhouette alpha mask, its own sculptural Surface Normal
 * (curved cylinder for pillars, glowing sphere for lanterns, stepped risers/treads for stairs,
 * tabletop + front face for tables, figure silhouette for dolls, slatted frame for racks),
 * and its own Metric Depth map!
 */
export function synthesizeDecomposedObjectMaps(
  sourceRgba: Uint8ClampedArray,
  width: number,
  height: number,
  category: DecomposedLayerCategory,
  baseDepth: number,
): {
  colorRgba: Uint8ClampedArray;
  depthRgba: Uint8ClampedArray;
  normalRgba: Uint8ClampedArray;
} {
  const count = width * height;
  const colorRgba = new Uint8ClampedArray(count * 4);
  const depthRgba = new Uint8ClampedArray(count * 4);
  const normalRgba = new Uint8ClampedArray(count * 4);
  const luma = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const o = i * 4;
    luma[i] = (sourceRgba[o] * 0.299 + sourceRgba[o + 1] * 0.587 + sourceRgba[o + 2] * 0.114) / 255;
  }

  for (let y = 0; y < height; y++) {
    const ny = (y / Math.max(1, height - 1)) * 2 - 1; // -1..1
    const v = y / Math.max(1, height - 1);           // 0..1
    for (let x = 0; x < width; x++) {
      const nx = (x / Math.max(1, width - 1)) * 2 - 1; // -1..1
      const u = x / Math.max(1, width - 1);            // 0..1
      const idx = y * width + x;
      const o = idx * 4;

      // Sculptural silhouette mask + 3D macro normal per category
      let alpha = 1;
      let mx = 0;
      let my = 0;
      let mz = 1;
      let localDepthOffset = 0;

      if (category === 'pillar') {
        // Cylindrical column with smooth feathered edges
        const edge = Math.abs(nx);
        alpha = edge > 0.88 ? Math.max(0, (1 - edge) / 0.12) : 1;
        mx = nx * 0.92;
        my = 0.04;
        mz = Math.sqrt(Math.max(0.08, 1 - mx * mx));
        localDepthOffset = (1 - mz) * 0.06;
      } else if (category === 'lantern') {
        // Ellipsoidal hanging lantern + top/bottom caps
        const r = Math.hypot(nx * 1.05, (ny - 0.04) * 1.08);
        alpha = r > 0.94 ? Math.max(0, (1.06 - r) / 0.12) : 1;
        mx = nx * 0.82;
        my = -ny * 0.62;
        mz = Math.sqrt(Math.max(0.12, 1 - mx * mx * 0.7 - my * my * 0.5));
        localDepthOffset = (1 - mz) * 0.05;
      } else if (category === 'doll') {
        // Paper effigy / cloth doll silhouette: rounded head (top 36%) + tapered robe torso
        const headR = Math.hypot(nx * 1.55, (v - 0.24) * 4.4);
        const bodyR = Math.hypot(nx * 1.15, (v - 0.66) * 2.5);
        const minR = Math.min(headR, bodyR);
        alpha = minR > 0.96 ? Math.max(0, (1.12 - minR) / 0.16) : 1;
        mx = nx * 0.72;
        my = v < 0.42 ? -(v - 0.24) * 1.4 : 0.12;
        mz = Math.sqrt(Math.max(0.16, 1 - mx * mx * 0.65));
        localDepthOffset = (1 - mz) * 0.05;
      } else if (category === 'stairs') {
        // Stepped stone staircase: alternating horizontal treads (face UP) & vertical risers (face camera)
        const edgeFade = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9);
        alpha = edgeFade;
        const stepPhase = (v * 6) % 1;
        if (stepPhase < 0.48) {
          // Tread faces UP
          mx = 0;
          my = 0.88;
          mz = 0.46;
        } else {
          // Riser faces camera (+Z)
          mx = 0;
          my = 0.08;
          mz = 0.99;
        }
        // Higher stairs sit farther back (higher depth -> more purple)
        localDepthOffset = (1 - v) * 0.14 - 0.07;
      } else if (category === 'table') {
        // Tabletop (top 30% faces UP) + front apron/legs (faces camera)
        const edgeFade = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 10);
        alpha = edgeFade;
        if (v < 0.30) {
          mx = nx * 0.18;
          my = 0.88;
          mz = 0.44;
          localDepthOffset = (0.30 - v) * 0.12;
        } else {
          mx = nx * 0.28;
          my = 0.04;
          mz = 0.94;
          localDepthOffset = 0;
        }
      } else if (category === 'rack') {
        // Shelved bamboo / apothecary rack: periodic horizontal shelf ledges + side uprights
        const edgeFade = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 10);
        alpha = edgeFade;
        const shelfBand = (v * 4) % 1;
        if (shelfBand < 0.18) {
          mx = 0;
          my = 0.82;
          mz = 0.56;
        } else {
          mx = nx * 0.42;
          my = 0.05;
          mz = 0.88;
        }
        localDepthOffset = Math.abs(nx) * 0.04;
      } else if (category === 'chair') {
        const edgeFade = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9);
        alpha = edgeFade;
        mx = nx * 0.48;
        my = v > 0.48 && v < 0.68 ? 0.82 : 0.12;
        mz = 0.78;
        localDepthOffset = (1 - v) * 0.05;
      } else {
        // Gate: iron bars / archway frame
        const edgeFade = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 12);
        alpha = edgeFade;
        mx = Math.sin(u * Math.PI * 16) * 0.55;
        my = 0.04;
        mz = 0.82;
      }

      const finalAlpha = Math.round(Math.max(0, Math.min(1, alpha)) * (sourceRgba[o + 3] || 255));
      colorRgba[o] = sourceRgba[o];
      colorRgba[o + 1] = sourceRgba[o + 1];
      colorRgba[o + 2] = sourceRgba[o + 2];
      colorRgba[o + 3] = finalAlpha;

      // Per-object Metric Depth (modulated by fine luminance relief)
      const objDepth = Math.max(
        0.02,
        Math.min(0.98, baseDepth + localDepthOffset + (luma[idx] - 0.5) * 0.06),
      );
      const [dr, dg, db] = metricDepthToRgb(objDepth);
      depthRgba[o] = dr;
      depthRgba[o + 1] = dg;
      depthRgba[o + 2] = db;
      depthRgba[o + 3] = finalAlpha;

      // Per-object Surface Normal (macro 3D form + Sobel fine carving)
      const xm = Math.max(0, x - 1);
      const xp = Math.min(width - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(height - 1, y + 1);
      const gx =
        (luma[ym * width + xp] + 2 * luma[y * width + xp] + luma[yp * width + xp]) -
        (luma[ym * width + xm] + 2 * luma[y * width + xm] + luma[yp * width + xm]);
      const gy =
        (luma[yp * width + xm] + 2 * luma[yp * width + x] + luma[yp * width + xp]) -
        (luma[ym * width + xm] + 2 * luma[ym * width + x] + luma[ym * width + xp]);

      const vx = mx - gx * 2.0;
      const vy = my - gy * 2.0;
      const vz = Math.max(0.24, mz);
      const len = Math.hypot(vx, vy, vz) || 1;
      normalRgba[o] = Math.round(((vx / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 1] = Math.round(((vy / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 2] = Math.round(((vz / len) * 0.5 + 0.5) * 255);
      normalRgba[o + 3] = finalAlpha;
    }
  }

  return { colorRgba, depthRgba, normalRgba };
}

export interface DecomposedLayerCanvasBundle {
  id: string;
  colorCanvas: HTMLCanvasElement;
  depthCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
}

export interface SpatialRenderCacheEntry {
  bgImg: HTMLImageElement;
  ready: boolean;
  depthCanvas: HTMLCanvasElement | null;
  normalCanvas: HTMLCanvasElement | null;
  panoLitCanvas: HTMLCanvasElement | null;
  layerBundles: Record<string, DecomposedLayerCanvasBundle>;
}

const spatialCache = new Map<SpatialSceneId, SpatialRenderCacheEntry>();

function buildSeamlessStreetPanoCanvas(bgImg: HTMLImageElement): HTMLCanvasElement {
  const pano = document.createElement('canvas');
  pano.width = 2200;
  pano.height = 720;
  const pctx = pano.getContext('2d');
  if (!pctx) return pano;
  pctx.imageSmoothingEnabled = true;
  const srcW = bgImg.naturalWidth || bgImg.width || 1280;
  const srcH = bgImg.naturalHeight || bgImg.height || 720;

  // Panel A (West stretch 0..1200)
  pctx.drawImage(bgImg, 0, 0, srcW * (1100 / 1280), srcH, 0, 0, 1200, 720);

  // Panel B (East stretch 980..2200) with smooth 175px horizontal feather
  const panelB = document.createElement('canvas');
  panelB.width = 1220;
  panelB.height = 720;
  const bctx = panelB.getContext('2d');
  if (bctx) {
    bctx.imageSmoothingEnabled = true;
    bctx.drawImage(bgImg, srcW * (60 / 1280), 0, srcW * (1220 / 1280), srcH, 0, 0, 1220, 720);
    bctx.globalCompositeOperation = 'destination-in';
    const maskGrad = bctx.createLinearGradient(0, 0, 175, 0);
    maskGrad.addColorStop(0, 'rgba(0,0,0,0)');
    maskGrad.addColorStop(0.45, 'rgba(0,0,0,0.48)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,1)');
    bctx.fillStyle = maskGrad;
    bctx.fillRect(0, 0, 1220, 720);
    bctx.globalCompositeOperation = 'source-over';
    pctx.drawImage(panelB, 980, 0);
  }
  const mistGrad = pctx.createLinearGradient(960, 0, 1180, 0);
  mistGrad.addColorStop(0, 'rgba(20, 42, 54, 0)');
  mistGrad.addColorStop(0.5, 'rgba(22, 48, 60, 0.22)');
  mistGrad.addColorStop(1, 'rgba(20, 42, 54, 0)');
  pctx.fillStyle = mistGrad;
  pctx.fillRect(960, 0, 220, 720);
  return pano;
}

/**
 * Lazily loads a scene's clean HD background image and synthesizes:
 * 1. Architectural Fold-Line Room Metric Depth + Surface Normal canvases (zero-lag cached)
 * 2. Per-Object Decomposed Layer bundles (color + depth + normal canvas for EVERY lantern, rack, table, doll, stair, pillar!)
 */
export function getSpatialSceneAsset(sceneId: SpatialSceneId): SpatialRenderCacheEntry | null {
  if (typeof Image === 'undefined') return null;
  const existing = spatialCache.get(sceneId);
  if (existing) return existing;

  const spec = PLAYABLE_SCENE_SPECS[sceneId];
  const img = new Image();
  img.crossOrigin = 'anonymous';
  const entry: SpatialRenderCacheEntry = {
    bgImg: img,
    ready: false,
    depthCanvas: null,
    normalCanvas: null,
    panoLitCanvas: null,
    layerBundles: {},
  };
  spatialCache.set(sceneId, entry);

  img.onload = () => {
    entry.ready = true;
    try {
      // Build seamless 2200x720 source for panoramic street, or use HD image directly
      const sourceForCut: CanvasImageSource = spec.panoramicStreet
        ? (entry.panoLitCanvas = buildSeamlessStreetPanoCanvas(img))
        : img;

      const sw = spec.panoramicStreet ? 360 : 256;
      const sh = 144;
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = sw;
      sampleCanvas.height = sh;
      const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      if (sctx) {
        sctx.drawImage(sourceForCut, 0, 0, sw, sh);
        const pixels = sctx.getImageData(0, 0, sw, sh).data;
        const maps = synthesizeSceneDepthAndNormal(
          pixels,
          sw,
          sh,
          spec.horizonY / spec.worldH,
          spec.foldLines,
        );

        const dCanvas = document.createElement('canvas');
        dCanvas.width = sw;
        dCanvas.height = sh;
        const dCtx = dCanvas.getContext('2d');
        if (dCtx) {
          dCtx.putImageData(new ImageData(new Uint8ClampedArray(maps.depthRgba), sw, sh), 0, 0);
          entry.depthCanvas = dCanvas;
        }

        const nCanvas = document.createElement('canvas');
        nCanvas.width = sw;
        nCanvas.height = sh;
        const nCtx = nCanvas.getContext('2d');
        if (nCtx) {
          nCtx.putImageData(new ImageData(new Uint8ClampedArray(maps.normalRgba), sw, sh), 0, 0);
          entry.normalCanvas = nCanvas;
        }
      }

      // Extract EVERY decomposed layer (lantern, rack, table, 玩偶, 楼梯, pillar, chair, gate)
      // with its OWN color cutout, Metric Depth map, and Surface Normal map!
      const srcNaturalW = spec.panoramicStreet ? 2200 : (img.naturalWidth || img.width || spec.worldW);
      const srcNaturalH = spec.panoramicStreet ? 720 : (img.naturalHeight || img.height || spec.worldH);
      const sxRatio = srcNaturalW / spec.worldW;
      const syRatio = srcNaturalH / spec.worldH;

      for (const layer of spec.decomposedLayers) {
        const lw = Math.max(32, Math.min(180, Math.round(layer.w * 0.65)));
        const lh = Math.max(32, Math.min(220, Math.round(layer.h * 0.65)));
        const tmp = document.createElement('canvas');
        tmp.width = lw;
        tmp.height = lh;
        const tctx = tmp.getContext('2d', { willReadFrequently: true });
        if (!tctx) continue;

        tctx.drawImage(
          sourceForCut,
          layer.x * sxRatio,
          layer.y * syRatio,
          layer.w * sxRatio,
          layer.h * syRatio,
          0,
          0,
          lw,
          lh,
        );
        const raw = tctx.getImageData(0, 0, lw, lh).data;
        const objMaps = synthesizeDecomposedObjectMaps(raw, lw, lh, layer.category, layer.baseDepth);

        const cCan = document.createElement('canvas');
        cCan.width = lw;
        cCan.height = lh;
        cCan.getContext('2d')?.putImageData(
          new ImageData(new Uint8ClampedArray(objMaps.colorRgba), lw, lh),
          0,
          0,
        );

        const dCan = document.createElement('canvas');
        dCan.width = lw;
        dCan.height = lh;
        dCan.getContext('2d')?.putImageData(
          new ImageData(new Uint8ClampedArray(objMaps.depthRgba), lw, lh),
          0,
          0,
        );

        const nCan = document.createElement('canvas');
        nCan.width = lw;
        nCan.height = lh;
        nCan.getContext('2d')?.putImageData(
          new ImageData(new Uint8ClampedArray(objMaps.normalRgba), lw, lh),
          0,
          0,
        );

        entry.layerBundles[layer.id] = {
          id: layer.id,
          colorCanvas: cCan,
          depthCanvas: dCan,
          normalCanvas: nCan,
        };
      }
    } catch {
      // Gracefully keep clean HD background if canvas pixel read is blocked
    }
  };
  img.src = spec.bgUrl;
  return entry;
}

/**
 * Draws a separated architectural prop overlay (iron gate bars, sign plaques, candle flames, mist bands).
 */
export function drawSpatialProp(
  ctx: CanvasRenderingContext2D,
  prop: ScenePropOverlay,
  timeSec: number,
  unlockedDoors: Record<string, boolean>,
): void {
  ctx.save();
  if (prop.kind === 'iron_gate_bars') {
    const isUnlocked = Boolean(prop.doorId && unlockedDoors[prop.doorId]);
    if (!isUnlocked) {
      const x0 = prop.x;
      const y0 = prop.y;
      const w = prop.w;
      const h = prop.h;
      ctx.fillStyle = 'rgba(10, 14, 18, 0.44)';
      ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x0 - 4, y0, 10, h + 4);
      ctx.fillRect(x0 + w - 6, y0, 10, h + 4);
      ctx.fillRect(x0 - 4, y0, w + 8, 10);

      const bars = 9;
      for (let i = 1; i < bars; i++) {
        const bx = x0 + (w * i) / bars;
        ctx.fillStyle = i % 2 === 0 ? '#27272a' : '#3f2e28';
        ctx.fillRect(bx - 3, y0 + 6, 6, h - 6);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.26)';
        ctx.fillRect(bx - 3, y0 + 6, 1.5, h - 6);
      }
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x0, y0 + 30, w, 10);
      ctx.fillRect(x0, y0 + h * 0.52, w, 12);
      ctx.fillRect(x0 - 4, y0 + h - 8, w + 8, 10);

      ctx.strokeStyle = 'rgba(120, 82, 68, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x0 + 18, y0 + h * 0.34);
      ctx.lineTo(x0 + w - 18, y0 + h * 0.72);
      ctx.moveTo(x0 + w - 18, y0 + h * 0.34);
      ctx.lineTo(x0 + 18, y0 + h * 0.72);
      ctx.stroke();
      ctx.setLineDash([]);

      const pulse = 0.72 + Math.sin(timeSec * 3.8) * 0.24;
      const cx = x0 + w * 0.5;
      const cy = y0 + h * 0.54;
      const lockHalo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
      lockHalo.addColorStop(0, `rgba(244, 63, 94, ${0.58 * pulse})`);
      lockHalo.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = lockHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(69, 10, 26, 0.94)';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.fillRect(cx - 46, cy - 16, 92, 32);
      ctx.strokeRect(cx - 46, cy - 16, 92, 32);
      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 12px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒 封锁铁门', cx, cy + 1);
    } else {
      const x0 = prop.x;
      const y0 = prop.y;
      ctx.fillStyle = '#27272a';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(x0 + i * 9, y0 + 4, 4, prop.h - 8);
      }
      const cx = prop.x + prop.w * 0.55;
      const cy = prop.y + prop.h * 0.78;
      const openGlow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 85);
      openGlow.addColorStop(0, 'rgba(244, 63, 94, 0.36)');
      openGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = openGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 85, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'sign_plaque' && prop.label) {
    ctx.font = 'bold 11.5px "Noto Serif SC", serif';
    const textW = ctx.measureText(prop.label).width;
    const bw = Math.max(prop.w, textW + 22);
    const bh = prop.h;
    const x0 = prop.x - bw * 0.5;
    const y0 = prop.y - bh * 0.5;

    ctx.fillStyle = 'rgba(9, 15, 26, 0.84)';
    ctx.strokeStyle = 'rgba(200, 164, 93, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x0, y0, bw, bh);
    ctx.strokeRect(x0, y0, bw, bh);

    ctx.fillStyle = prop.color || '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(prop.label, prop.x, prop.y + 0.5);
  } else if (prop.kind === 'candle_flame') {
    const f = Math.sin(timeSec * 8.5 + prop.x) * 1.4;
    const glow = ctx.createRadialGradient(prop.x, prop.y, 2, prop.x, prop.y, 44);
    glow.addColorStop(0, 'rgba(255, 210, 110, 0.70)');
    glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(prop.x, prop.y, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(prop.x + f * 0.4, prop.y, 3.5, 7 + f * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'mist_band') {
    const shift = Math.sin(timeSec * 0.45) * 40;
    const grad = ctx.createLinearGradient(0, prop.y, 0, prop.y + prop.h);
    grad.addColorStop(0, 'rgba(90, 140, 155, 0)');
    grad.addColorStop(0.55, 'rgba(72, 124, 140, 0.14)');
    grad.addColorStop(1, 'rgba(12, 22, 34, 0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(prop.x + shift - 40, prop.y, prop.w + 80, prop.h);
  }
  ctx.restore();
}
