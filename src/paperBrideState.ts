import { CODEX_ENTRIES, PAPER_BRIDE_ROOMS, PUZZLE_ITEMS } from './paperBrideStory';

export const PAPER_BRIDE_SAVE_KEY = 'mingdeng_lingfo_save_v2';

export interface InvestigationState {
  introSeen: boolean;
  spiritUnlocked: boolean;
  spiritActive: boolean;
  /** Blood seals broken across Acts 3, 4, 5 (0..3), synced with host story.sealsBroken */
  bloodSealsBroken: 0 | 1 | 2 | 3;
  /** Main Buddha Hall & world mutation stage (0..3), synced with host templeState.stage */
  templeStage: 0 | 1 | 2 | 3;
  /** School corridor locked iron gate -> Mystery House */
  ironGateUnlocked: boolean;
  /** Inner courtyard bronze censer incense -> Moon Gate to Backyard */
  moonGateUnlocked: boolean;
  /** Main Buddha Hall door unlocked after Blood Seal 2/3 */
  buddhaDoorUnlocked: boolean;
  inventory: string[];
  selectedItemId: string | null;
  flags: Record<string, boolean>;
  codexUnlocked: Record<string, boolean>;
  finaleCompleted: boolean;
}

export function createInitialInvestigationState(): InvestigationState {
  const codexUnlocked: Record<string, boolean> = {};
  for (const entry of CODEX_ENTRIES) {
    if (entry.defaultUnlocked) codexUnlocked[entry.id] = true;
  }
  return {
    introSeen: false,
    spiritUnlocked: false,
    spiritActive: false,
    bloodSealsBroken: 0,
    templeStage: 0,
    ironGateUnlocked: false,
    moonGateUnlocked: false,
    buddhaDoorUnlocked: false,
    inventory: [],
    selectedItemId: null,
    flags: {},
    codexUnlocked,
    finaleCompleted: false,
  };
}

export function getCurrentAct(state: InvestigationState): 1 | 2 | 3 | 4 | 5 {
  if (state.finaleCompleted || state.buddhaDoorUnlocked || state.bloodSealsBroken >= 2) return 5;
  if (state.bloodSealsBroken >= 1) return 4;
  if (state.inventory.includes('rusty_iron_key') || state.ironGateUnlocked) return 3;
  if (state.inventory.includes('wish_page') || state.flags.solved_apothecary_dial || state.flags.found_alley_wish_page) {
    return 2;
  }
  return 1;
}

export function unlockCodexEntry(state: InvestigationState, codexId?: string): boolean {
  if (!codexId) return false;
  if (state.codexUnlocked[codexId]) return false;
  state.codexUnlocked[codexId] = true;
  return true;
}

export function grantPuzzleItem(
  state: InvestigationState,
  itemId: string
): { added: boolean; unlockedCodex: string[] } {
  const unlockedCodex: string[] = [];
  const def = PUZZLE_ITEMS[itemId];
  if (!def) return { added: false, unlockedCodex };

  let added = false;
  if (!state.inventory.includes(itemId)) {
    state.inventory.push(itemId);
    added = true;
  }
  if (unlockCodexEntry(state, def.codexId)) {
    unlockedCodex.push(def.codexId);
  }
  return { added, unlockedCodex };
}

export const APOTHECARY_DIAL_SOLUTION = ['贰', '叁', '柒'] as const;
export const LIN_TABLET_SOLUTION = ['外姓', '长房', '太公', '次房', '无名'] as const;
export const PAPER_SHOP_RITUAL_SEQUENCE = ['cinnabar_seal', 'red_thread', 'spirit_eye'] as const;
export const BACKYARD_WELL_SEQUENCE = ['渡', '执', '醒'] as const;
export const BUDDHA_BREAK_SEQUENCE = ['灯', '执', '归'] as const;

/** Act 1: Apothecary 3-dial lock -> grants 《民国许愿残页》 */
export function solveApothecaryDial(
  state: InvestigationState,
  dials: readonly string[]
): { ok: boolean; message: string; granted: string[] } {
  const match =
    dials.length === APOTHECARY_DIAL_SOLUTION.length &&
    APOTHECARY_DIAL_SOLUTION.every((char, idx) => dials[idx] === char);
  if (!match) {
    return {
      ok: false,
      message: '铜锁纹丝不动……去西边【灵佛镇牌坊】开灵视看民国旧碑，或询问孙大夫（贰 · 叁 · 柒）。',
      granted: [],
    };
  }
  state.flags.solved_apothecary_dial = true;
  const granted: string[] = [];
  if (grantPuzzleItem(state, 'wish_page').added) granted.push('wish_page');
  return {
    ok: true,
    message: '喀哒一声！百草堂旧药柜弹开，取得【《民国许愿残页》】——线索指向家门口旁的林家老宅与纸扎铺！',
    granted,
  };
}

/** Act 2A: Lin Ancestral Hall 5 tablets -> grants 【裂纹牌位】 */
export function solveLinTablets(
  state: InvestigationState,
  order: readonly string[]
): { ok: boolean; message: string } {
  const match =
    order.length === LIN_TABLET_SOLUTION.length &&
    LIN_TABLET_SOLUTION.every((name, idx) => order[idx] === name);
  if (!match) {
    return {
      ok: false,
      message: '牌位木榫尚未落位……在老宅供桌铜镜开启灵视 [Q]，即可看清家训顺序（外姓 → 长房 → 太公 → 次房 → 无名）。',
    };
  }
  state.flags.solved_lin_tablets = true;
  grantPuzzleItem(state, 'cracked_tablet');
  return {
    ok: true,
    message: '五尊牌位归正，供桌暗格弹开！你取得了关键任务道具【裂纹牌位】。',
  };
}

/** Act 2B: Paper Shop depth/spirit inversion ritual -> grants 【生锈铁钥匙】 + 【朱砂黄符】 */
export function solvePaperShopRitual(
  state: InvestigationState,
  steps: readonly string[]
): { ok: boolean; message: string; granted: string[] } {
  const match =
    steps.length === PAPER_SHOP_RITUAL_SEQUENCE.length &&
    PAPER_SHOP_RITUAL_SEQUENCE.every((s, idx) => steps[idx] === s);
  if (!match) {
    return {
      ok: false,
      message: '红线松脱了……灵视下看清纸扎铺破虚顺序：「① 落朱砂印 → ② 系定魂红线 → ③ 照见纸人活目」。',
      granted: [],
    };
  }
  state.flags.solved_paper_ritual = true;
  const granted: string[] = [];
  if (grantPuzzleItem(state, 'rusty_iron_key').added) granted.push('rusty_iron_key');
  if (grantPuzzleItem(state, 'cinnabar_talisman').added) granted.push('cinnabar_talisman');
  return {
    ok: true,
    message: '活体纸人猛然睁眼惊魂倒地！袖中跌落【生锈铁钥匙】（开学校封锁铁门）与【朱砂黄符】！',
    granted,
  };
}

/** Act 3A: Unlock School Corridor Iron Gate using 【生锈铁钥匙】 */
export function unlockSchoolIronGate(state: InvestigationState): { ok: boolean; message: string } {
  if (state.ironGateUnlocked) {
    return { ok: true, message: '【封锁铁门】已经打开，可以直接进入校园深处的【神秘房子】。' };
  }
  if (!state.inventory.includes('rusty_iron_key')) {
    return {
      ok: false,
      message: '【封锁铁门】锈锁紧闭！请先前往家门口旁的【纸扎铺】解开虚实机关取得【生锈铁钥匙】。',
    };
  }
  state.ironGateUnlocked = true;
  state.flags.iron_gate_opened = true;
  return {
    ok: true,
    message: '咔哒——【生锈铁钥匙】拧开封锁铁门！和尚当年藏匿真相的【神秘房子】已向你敞开。',
  };
}

/** Act 3B: Break Blood Seal 1/3 inside Mystery House once all 3 monk clues are collected */
export function breakFirstBloodSeal(state: InvestigationState): {
  ok: boolean;
  message: string;
  justBroken: boolean;
} {
  if (state.bloodSealsBroken >= 1) {
    return {
      ok: true,
      justBroken: false,
      message: '【血封 1/3】已破！全镇飘落黑灰，请携【破封残香】前往东边【灵佛古寺】。',
    };
  }
  const missing: string[] = [];
  if (!state.inventory.includes('annotated_sutra')) missing.push('带批注的残破佛经');
  if (!state.inventory.includes('monk_diary')) missing.push('和尚悔恨手记');
  if (!state.inventory.includes('temple_guide_incense')) missing.push('古寺破封指引与残香');
  if (missing.length > 0) {
    return {
      ok: false,
      justBroken: false,
      message: `血封尚未松动——请先在神秘房子内集齐和尚留下的三大线索（尚缺：${missing.join('、')}）。`,
    };
  }
  state.flags.blood_seal_1_broken = true;
  state.bloodSealsBroken = Math.max(state.bloodSealsBroken, 1) as 0 | 1 | 2 | 3;
  state.templeStage = Math.max(state.templeStage, 1) as 0 | 1 | 2 | 3;
  unlockCodexEntry(state, 'scene_mystery_house');
  return {
    ok: true,
    justBroken: true,
    message: '轰——第一道【血封 1/3】轰然碎裂！灵佛镇开始飘落黑灰，大雄宝殿演化至 Stage 1（荒芜落灰）！',
  };
}

/** Act 4A: Light 【残香】 at Temple Inner Courtyard bronze censer to unlock Moon Gate */
export function lightInnerCourtyardIncense(state: InvestigationState): {
  ok: boolean;
  message: string;
} {
  if (state.moonGateUnlocked) {
    return { ok: true, message: '青铜香炉青烟袅袅，月洞门通往【古寺后院】的暗路已经敞开。' };
  }
  if (!state.inventory.includes('temple_guide_incense')) {
    return {
      ok: false,
      message: '香炉冰冷无火……请先在【神秘房子】取得【古寺破封指引与残香】并选中点燃。',
    };
  }
  state.moonGateUnlocked = true;
  state.flags.inner_incense_lit = true;
  unlockCodexEntry(state, 'scene_temple_inner');
  return {
    ok: true,
    message: '残香燃起！灵视下青烟化作引魂线直指月洞门暗纹，通往【古寺后院】的通路已彻底开启！',
  };
}

/** Act 4B: Purify Backyard Old Well Blood Talisman -> breaks Blood Seal 2/3, Stage 2, opens Main Buddha Hall */
export function solveBackyardWellSeal(
  state: InvestigationState,
  strikes: readonly string[]
): { ok: boolean; message: string; justBroken: boolean } {
  if (!state.inventory.includes('cinnabar_talisman')) {
    return {
      ok: false,
      justBroken: false,
      message: '缺少【朱砂黄符】压阵，请先于【纸扎铺】取得朱砂黄符。',
    };
  }
  const match =
    strikes.length === BACKYARD_WELL_SEQUENCE.length &&
    BACKYARD_WELL_SEQUENCE.every((c, idx) => strikes[idx] === c);
  if (!match) {
    return {
      ok: false,
      justBroken: false,
      message: '古井血符反震！请对照【和尚悔恨手记】与荒祠壁铭，依「渡 → 执 → 醒」镇符破封。',
    };
  }
  const justBroken = state.bloodSealsBroken < 2;
  state.flags.blood_seal_2_broken = true;
  state.bloodSealsBroken = Math.max(state.bloodSealsBroken, 2) as 0 | 1 | 2 | 3;
  state.templeStage = Math.max(state.templeStage, 2) as 0 | 1 | 2 | 3;
  state.buddhaDoorUnlocked = true;
  grantPuzzleItem(state, 'backyard_seal_token');
  unlockCodexEntry(state, 'scene_temple_backyard');
  return {
    ok: true,
    justBroken,
    message: '古井血符尽碎，【血封 2/3】已破！大雄宝殿演化 Stage 2（渗血裂肉），正殿大门彻底开启！',
  };
}

/** Act 5: Check readiness for Main Buddha Hall obsession-breaking finale */
export function canTriggerBuddhaFinale(state: InvestigationState): {
  ready: boolean;
  reason: string;
} {
  if (state.bloodSealsBroken < 2 || !state.buddhaDoorUnlocked) {
    return { ready: false, reason: '请先破除【神秘房子】与【古寺后院古井】的前两道血封（当前需血封 2/3）。' };
  }
  const missing: string[] = [];
  if (!state.inventory.includes('cracked_tablet')) missing.push('裂纹牌位（林家老宅）');
  if (!state.inventory.includes('cinnabar_talisman')) missing.push('朱砂黄符（纸扎铺）');
  if (!state.inventory.includes('annotated_sutra')) missing.push('带批注的残破佛经（神秘房子）');
  if (missing.length > 0) {
    return {
      ready: false,
      reason: `破执证物未齐！尚缺：${missing.join('、')}。`,
    };
  }
  if (!state.spiritActive) {
    return {
      ready: false,
      reason: '金身假象蒙蔽双目——请先按 [Q] 开启黑猫【灵视】，直面 Stage 3 血肉骨塔与千手肉佛的执念破绽！',
    };
  }
  return { ready: true, reason: '' };
}

/** Act 5: Final obsession-breaking ritual -> breaks Blood Seal 3/3, Stage 3 -> 明灯破梦结局 */
export function solveBuddhaObsession(
  state: InvestigationState,
  steps: readonly string[]
): { ok: boolean; message: string } {
  const ready = canTriggerBuddhaFinale(state);
  if (!ready.ready) {
    return { ok: false, message: ready.reason };
  }
  const match =
    steps.length === BUDDHA_BREAK_SEQUENCE.length &&
    BUDDHA_BREAK_SEQUENCE.every((s, idx) => steps[idx] === s);
  if (!match) {
    return {
      ok: false,
      message: '执念迷雾再次合拢……请依【明灯破执】三境依次点破：「灯（燃灯照暗）→ 执（照见偏执）→ 归（还众生归途）」。',
    };
  }
  state.flags.blood_seal_3_broken = true;
  state.bloodSealsBroken = 3;
  state.templeStage = 3;
  state.finaleCompleted = true;
  grantPuzzleItem(state, 'bright_lantern_heart');
  unlockCodexEntry(state, 'scene_temple_buddha');
  unlockCodexEntry(state, 'char_monk_zhijing');
  return {
    ok: true,
    message: '【血封 3/3】尽破！极乐牢笼崩散，怪物放下偏执，智净法师得以释怀——《明灯传》第一盏希望之灯点亮！',
  };
}

export function checkRoomAccess(
  state: InvestigationState,
  roomId: string
): { allowed: boolean; reason: string } {
  const room = PAPER_BRIDE_ROOMS[roomId];
  if (!room) return { allowed: false, reason: '未知建筑区域' };
  if (room.requiresIronGate && !state.ironGateUnlocked) {
    if (state.inventory.includes('rusty_iron_key')) {
      unlockSchoolIronGate(state);
      return { allowed: true, reason: '' };
    }
    return {
      allowed: false,
      reason: '【神秘房子】被【封锁铁门】拦住——请先在纸扎铺取得【生锈铁钥匙】，再到灵佛学堂走廊开锁！',
    };
  }
  if (room.requiresMoonGate && !state.moonGateUnlocked) {
    return {
      allowed: false,
      reason: '通往【古寺后院】的月洞门尚隐于雾中——请先在【古寺内院】青铜香炉点燃【残香】引路！',
    };
  }
  if (room.requiresBuddhaDoor && !state.buddhaDoorUnlocked) {
    return {
      allowed: false,
      reason: '【大雄宝殿】正门紧闭——需先破除神秘房子与后院古井两道血封（当前血封 ' + state.bloodSealsBroken + '/3）！',
    };
  }
  return { allowed: true, reason: '' };
}

export function getCurrentObjective(state: InvestigationState): string {
  if (state.finaleCompleted) {
    return '【极乐梦醒 · 明灯初燃】已破除全部血封 3/3 · 可继续漫游补全全镇场景与角色图鉴';
  }
  if (!state.spiritUnlocked) {
    return '第 1 幕 · 点击大街上的【黑猫】，借其灵视 [Q] 看穿灵佛镇的网红假象';
  }
  if (!state.inventory.includes('wish_page')) {
    return '第 1 幕 · 探查【百草堂药铺】或【阴暗小巷】，寻找《民国许愿残页》线索';
  }
  if (!state.inventory.includes('cracked_tablet')) {
    return '第 2 幕 · 前往南边【林家老宅】，归正堂屋五尊牌位取得【裂纹牌位】';
  }
  if (!state.inventory.includes('rusty_iron_key')) {
    return '第 2 幕 · 进入【纸扎铺】灵视识破孙掌柜虚实倒错，取得【生锈铁钥匙】与【朱砂黄符】';
  }
  if (!state.ironGateUnlocked) {
    return '第 3 幕 · 持【生锈铁钥匙】前往【灵佛学堂走廊】，开启【封锁铁门】步入神秘房子';
  }
  if (state.bloodSealsBroken < 1) {
    return '第 3 幕 · 在【神秘房子】集齐和尚三大线索，破除第一道封印【血封 1/3】';
  }
  if (!state.moonGateUnlocked) {
    return '第 4 幕 · 赴东边【灵佛古寺内院】对话智净法师，在青铜香炉点燃【残香】开启月洞门';
  }
  if (state.bloodSealsBroken < 2) {
    return '第 4 幕 · 进入【古寺后院】结合悔恨手记与【朱砂黄符】解古井血符，破除【血封 2/3】';
  }
  return '第 5 幕 · 推开【大雄宝殿】正门，开灵视 [Q] 结合三件证物破除【血封 3/3】并化解执念';
}

export function getCodexProgress(state: InvestigationState): {
  unlocked: number;
  total: number;
  sceneUnlocked: number;
  sceneTotal: number;
  charUnlocked: number;
  charTotal: number;
} {
  const scenes = CODEX_ENTRIES.filter((e) => e.category === 'scene');
  const chars = CODEX_ENTRIES.filter((e) => e.category === 'character');
  const sceneUnlocked = scenes.filter((e) => !!state.codexUnlocked[e.id]).length;
  const charUnlocked = chars.filter((e) => !!state.codexUnlocked[e.id]).length;
  return {
    unlocked: sceneUnlocked + charUnlocked,
    total: CODEX_ENTRIES.length,
    sceneUnlocked,
    sceneTotal: scenes.length,
    charUnlocked,
    charTotal: chars.length,
  };
}

export function findRoomByEntityId(entityId: string): string | null {
  for (const room of Object.values(PAPER_BRIDE_ROOMS)) {
    if (room.buildingEntityIds.includes(entityId)) return room.id;
  }
  return null;
}

export function saveInvestigationState(state: InvestigationState): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PAPER_BRIDE_SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadInvestigationState(): InvestigationState {
  const fresh = createInitialInvestigationState();
  try {
    if (typeof localStorage === 'undefined') return fresh;
    const raw = localStorage.getItem(PAPER_BRIDE_SAVE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<InvestigationState>;
    if (!parsed || typeof parsed !== 'object') return fresh;
    const seals = Math.max(0, Math.min(3, Number(parsed.bloodSealsBroken) || 0)) as 0 | 1 | 2 | 3;
    const stage = Math.max(0, Math.min(3, Number(parsed.templeStage) || seals)) as 0 | 1 | 2 | 3;
    return {
      introSeen: !!parsed.introSeen,
      spiritUnlocked: !!parsed.spiritUnlocked,
      spiritActive: false, // Always open in Phase 1 surface town before toggling Spirit Vision
      bloodSealsBroken: seals,
      templeStage: stage,
      ironGateUnlocked: !!parsed.ironGateUnlocked,
      moonGateUnlocked: !!parsed.moonGateUnlocked,
      buddhaDoorUnlocked: !!parsed.buddhaDoorUnlocked || seals >= 2,
      inventory: Array.isArray(parsed.inventory)
        ? parsed.inventory.filter((x): x is string => typeof x === 'string' && !!PUZZLE_ITEMS[x])
        : [],
      selectedItemId: null,
      flags: parsed.flags && typeof parsed.flags === 'object' ? { ...parsed.flags } : {},
      codexUnlocked: {
        ...fresh.codexUnlocked,
        ...(parsed.codexUnlocked && typeof parsed.codexUnlocked === 'object'
          ? parsed.codexUnlocked
          : {}),
      },
      finaleCompleted: !!parsed.finaleCompleted,
    };
  } catch {
    return fresh;
  }
}
