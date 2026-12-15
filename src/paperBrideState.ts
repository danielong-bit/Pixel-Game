import { CODEX_ENTRIES, PAPER_BRIDE_ROOMS, PUZZLE_ITEMS } from './paperBrideStory';

export const PAPER_BRIDE_SAVE_KEY = 'yinwu_paperbride_save_v1';

export interface InvestigationState {
  introSeen: boolean;
  spiritUnlocked: boolean;
  spiritActive: boolean;
  inventory: string[];
  selectedItemId: string | null;
  flags: Record<string, boolean>;
  codexUnlocked: Record<string, boolean>;
  templeGateUnlocked: boolean;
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
    inventory: [],
    selectedItemId: null,
    flags: {},
    codexUnlocked,
    templeGateUnlocked: false,
    finaleCompleted: false,
  };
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
): { added: boolean; forgedTempleKey: boolean; unlockedCodex: string[] } {
  const unlockedCodex: string[] = [];
  const def = PUZZLE_ITEMS[itemId];
  if (!def) return { added: false, forgedTempleKey: false, unlockedCodex };

  let added = false;
  if (!state.inventory.includes(itemId)) {
    state.inventory.push(itemId);
    added = true;
  }
  if (unlockCodexEntry(state, def.codexId)) {
    unlockedCodex.push(def.codexId);
  }

  let forgedTempleKey = false;
  if (
    state.inventory.includes('temple_ring_left') &&
    state.inventory.includes('temple_ring_right') &&
    !state.inventory.includes('temple_gate_key')
  ) {
    state.inventory = state.inventory.filter(
      (id) => id !== 'temple_ring_left' && id !== 'temple_ring_right'
    );
    state.inventory.push('temple_gate_key');
    if (
      state.selectedItemId === 'temple_ring_left' ||
      state.selectedItemId === 'temple_ring_right'
    ) {
      state.selectedItemId = 'temple_gate_key';
    }
    forgedTempleKey = true;
    if (unlockCodexEntry(state, PUZZLE_ITEMS.temple_gate_key.codexId)) {
      unlockedCodex.push(PUZZLE_ITEMS.temple_gate_key.codexId);
    }
  }

  return { added, forgedTempleKey, unlockedCodex };
}

export function checkTempleGateAccess(state: InvestigationState): {
  canEnter: boolean;
  missingNames: string[];
  justUnlocked: boolean;
} {
  if (state.templeGateUnlocked) {
    return { canEnter: true, missingNames: [], justUnlocked: false };
  }
  const hasKey = state.inventory.includes('temple_gate_key');
  const hasIncense = state.inventory.includes('temple_incense');
  const missingNames: string[] = [];
  if (!hasKey) {
    if (state.inventory.includes('temple_ring_left')) {
      missingNames.push('山门铜环·右半（纸扎铺）');
    } else if (state.inventory.includes('temple_ring_right')) {
      missingNames.push('山门铜环·左半（林家老宅）');
    } else {
      missingNames.push('古寺山门铜环钥（林家老宅 + 纸扎铺）');
    }
  }
  if (!hasIncense) {
    missingNames.push('镇寺引魂香（纸扎铺）');
  }

  if (missingNames.length === 0) {
    state.templeGateUnlocked = true;
    return { canEnter: true, missingNames: [], justUnlocked: true };
  }
  return { canEnter: false, missingNames, justUnlocked: false };
}

export const APOTHECARY_DIAL_SOLUTION = ['贰', '叁', '柒'] as const;
export const LIN_TABLET_SOLUTION = ['外姓', '长房', '太公', '次房', '无名'] as const;
export const PAPER_EYE_SEQUENCE = ['left_brow', 'right_eyes', 'lips'] as const;
export const BUDDHA_CHIME_SEQUENCE = ['生', '尘', '心'] as const;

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
      message: '铜锁纹丝不动……试试去西边【入镇牌坊】开启灵视细看石碑上的民国年份。',
      granted: [],
    };
  }
  state.flags.solved_apothecary_dial = true;
  const granted: string[] = [];
  if (grantPuzzleItem(state, 'cinnabar_powder').added) granted.push('cinnabar_powder');
  if (grantPuzzleItem(state, 'school_copper_key').added) granted.push('school_copper_key');
  return {
    ok: true,
    message: '喀哒一声！百草药柜暗格弹开，获得【安神朱砂粉】与【民国旧铜钥】！',
    granted,
  };
}

export function solveLinTablets(
  state: InvestigationState,
  order: readonly string[]
): { ok: boolean; message: string; forgedTempleKey: boolean } {
  const match =
    order.length === LIN_TABLET_SOLUTION.length &&
    LIN_TABLET_SOLUTION.every((name, idx) => order[idx] === name);
  if (!match) {
    return {
      ok: false,
      message: '牌位底座的木榫没有落位……去【古镇学校教室】开灵视看黑板上的排位顺序吧。',
      forgedTempleKey: false,
    };
  }
  state.flags.solved_lin_tablets = true;
  state.flags.took_lin_ring = true;
  const res = grantPuzzleItem(state, 'temple_ring_left');
  return {
    ok: true,
    message: res.forgedTempleKey
      ? '五尊牌位归正，暗格弹出【山门铜环·左半】，与右半自动扣合为【古寺山门铜环钥】！'
      : '五尊牌位归正，供桌暗格弹开！你取得了【山门铜环 · 左半】。',
    forgedTempleKey: res.forgedTempleKey,
  };
}

export function solvePaperShopEyes(
  state: InvestigationState,
  steps: readonly string[]
): { ok: boolean; message: string; forgedTempleKey: boolean } {
  const match =
    steps.length === PAPER_EYE_SEQUENCE.length &&
    PAPER_EYE_SEQUENCE.every((s, idx) => steps[idx] === s);
  if (!match) {
    return {
      ok: false,
      message: '朱砂晕开了……灵视下看案台黄符的提示：「先点左阳眉心，再点右阴双目，末落朱唇定魂」。',
      forgedTempleKey: false,
    };
  }
  state.flags.solved_paper_eyes = true;
  const ringRes = grantPuzzleItem(state, 'temple_ring_right');
  grantPuzzleItem(state, 'temple_incense');
  return {
    ok: true,
    message: ringRes.forgedTempleKey
      ? '纸人点睛礼成！暗匣弹出【山门铜环·右半】与【镇寺引魂香】，双环已合成【古寺山门铜环钥】！'
      : '纸人点睛礼成！暗匣弹出【山门铜环 · 右半】与【镇寺引魂香】！',
    forgedTempleKey: ringRes.forgedTempleKey,
  };
}

export function solveBuddhaChime(
  state: InvestigationState,
  strikes: readonly string[]
): { ok: boolean; message: string } {
  const match =
    strikes.length === BUDDHA_CHIME_SEQUENCE.length &&
    BUDDHA_CHIME_SEQUENCE.every((s, idx) => strikes[idx] === s);
  if (!match) {
    return {
      ok: false,
      message: '磬声沉闷未应……请依码头【水巷渡契 · 三叩谱】按「生 → 尘 → 心」叩响铜磬。',
    };
  }
  state.flags.solved_buddha_chime = true;
  return {
    ok: true,
    message: '三声古磬涤荡殿宇！金身佛像胸口裂痕应声松动，开启灵视 [Q] 即可探明佛心真相！',
  };
}

export function canTriggerBuddhaFinale(state: InvestigationState): {
  ready: boolean;
  reason: string;
} {
  if (!state.flags.temple_incense_lit) {
    return { ready: false, reason: '请先选中【镇寺引魂香】点燃供台青铜香炉。' };
  }
  if (!state.flags.solved_buddha_chime) {
    return { ready: false, reason: '请先按码头三叩谱（生 → 尘 → 心）叩响供台铜磬。' };
  }
  if (!state.spiritActive) {
    return { ready: false, reason: '裂隙深处被幻象遮蔽——请按 [Q] 开启黑猫【灵视】再探佛心！' };
  }
  return { ready: true, reason: '' };
}

export function completeBuddhaFinale(state: InvestigationState): void {
  state.finaleCompleted = true;
  state.flags.buddha_revealed = true;
  grantPuzzleItem(state, 'buddha_heart_relic');
  unlockCodexEntry(state, 'scene_temple');
}

export function getCurrentObjective(state: InvestigationState): string {
  if (state.finaleCompleted) {
    return '已揭开民国古镇真相 · 可继续漫游补全角色与场景图鉴';
  }
  if (!state.spiritUnlocked) {
    return '点击大街上的黑猫「墨团」，借它的眼睛看清古镇异样';
  }
  if (!state.flags.solved_apothecary_dial) {
    return '查西边【入镇牌坊】灵视石碑，再解【百草堂】三字药柜锁';
  }
  if (!state.flags.opened_school_box) {
    return '持【民国旧铜钥】前往【古镇学校】开讲台铁盒并查灵视黑板';
  }
  if (!state.flags.solved_lin_tablets) {
    return '前往【林家老宅】按镇志归正五尊牌位，取【山门铜环·左半】';
  }
  if (!state.flags.solved_paper_eyes) {
    return '持【安神朱砂粉】前往【纸扎铺】为纸人点睛，合成山门铜钥';
  }
  if (!state.inventory.includes('pier_ferry_tally')) {
    return '去南边【码头渡口】开灵视查河灯柱，取得【水巷渡契·三叩谱】';
  }
  if (!state.templeGateUnlocked) {
    return '信物已齐！前往东边【阴雾古寺】开启紧锁山门';
  }
  return '进入【古寺大殿】燃引魂香、三叩铜磬，开灵视揭开佛像秘密';
}

export function getCodexProgress(state: InvestigationState): {
  unlocked: number;
  total: number;
} {
  const total = CODEX_ENTRIES.length;
  const unlocked = CODEX_ENTRIES.filter((e) => !!state.codexUnlocked[e.id]).length;
  return { unlocked, total };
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
    // Ignore storage quota errors in restricted sandboxes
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
    return {
      introSeen: !!parsed.introSeen,
      spiritUnlocked: !!parsed.spiritUnlocked,
      spiritActive: false, // Always start each session cleanly in Phase 1 normal town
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
      templeGateUnlocked: !!parsed.templeGateUnlocked,
      finaleCompleted: !!parsed.finaleCompleted,
    };
  } catch {
    return fresh;
  }
}
