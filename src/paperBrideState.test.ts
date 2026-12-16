import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  APOTHECARY_DIAL_SOLUTION,
  BACKYARD_WELL_SEQUENCE,
  BUDDHA_BREAK_SEQUENCE,
  LIN_TABLET_SOLUTION,
  PAPER_SHOP_RITUAL_SEQUENCE,
  breakFirstBloodSeal,
  canTriggerBuddhaFinale,
  checkRoomAccess,
  createInitialInvestigationState,
  findRoomByEntityId,
  getCodexProgress,
  getCurrentAct,
  grantPuzzleItem,
  lightInnerCourtyardIncense,
  solveApothecaryDial,
  solveBackyardWellSeal,
  solveBuddhaObsession,
  solveLinTablets,
  solvePaperShopRitual,
  unlockSchoolIronGate,
} from './paperBrideState';

describe('《明灯传 · 极乐之梦》（灵佛镇）五幕解谜与血封状态机', () => {
  it('completes the full 5-act interlocking chain from Act 1 Wish Page to Blood Seal 3/3 Finale', () => {
    const state = createInitialInvestigationState();
    assert.equal(getCurrentAct(state), 1);
    assert.equal(state.bloodSealsBroken, 0);
    assert.equal(state.templeStage, 0);

    // Locked gates before progression
    assert.equal(checkRoomAccess(state, 'mystery_house').allowed, false);
    assert.equal(checkRoomAccess(state, 'temple_backyard').allowed, false);
    assert.equal(checkRoomAccess(state, 'temple_buddha').allowed, false);

    // Act 1: Solve Apothecary dial -> grants 《民国许愿残页》
    state.spiritUnlocked = true;
    assert.equal(solveApothecaryDial(state, ['壹', '壹', '壹']).ok, false);
    const apothRes = solveApothecaryDial(state, APOTHECARY_DIAL_SOLUTION);
    assert.equal(apothRes.ok, true);
    assert.ok(state.inventory.includes('wish_page'));
    assert.equal(getCurrentAct(state), 2);

    // Act 2: Lin residence tablets -> 【裂纹牌位】; Paper Shop ritual -> 【生锈铁钥匙】 + 【朱砂黄符】
    assert.equal(solveLinTablets(state, ['太公', '长房', '外姓', '次房', '无名']).ok, false);
    assert.equal(solveLinTablets(state, LIN_TABLET_SOLUTION).ok, true);
    assert.ok(state.inventory.includes('cracked_tablet'));

    assert.equal(solvePaperShopRitual(state, ['spirit_eye', 'red_thread', 'cinnabar_seal']).ok, false);
    const paperRes = solvePaperShopRitual(state, PAPER_SHOP_RITUAL_SEQUENCE);
    assert.equal(paperRes.ok, true);
    assert.ok(state.inventory.includes('rusty_iron_key'));
    assert.ok(state.inventory.includes('cinnabar_talisman'));
    assert.equal(getCurrentAct(state), 3);

    // Act 3: Unlock School Iron Gate -> collect 3 monk clues -> break Blood Seal 1/3 (Stage 1)
    assert.equal(unlockSchoolIronGate(state).ok, true);
    assert.equal(checkRoomAccess(state, 'mystery_house').allowed, true);
    assert.equal(breakFirstBloodSeal(state).ok, false); // missing clues

    grantPuzzleItem(state, 'annotated_sutra');
    grantPuzzleItem(state, 'monk_diary');
    grantPuzzleItem(state, 'temple_guide_incense');

    const seal1 = breakFirstBloodSeal(state);
    assert.equal(seal1.ok, true);
    assert.equal(seal1.justBroken, true);
    assert.equal(state.bloodSealsBroken, 1);
    assert.equal(state.templeStage, 1);
    assert.equal(getCurrentAct(state), 4);

    // Act 4: Light Inner Courtyard Incense -> Moon Gate -> Backyard Well Seal -> Blood Seal 2/3 (Stage 2)
    assert.equal(lightInnerCourtyardIncense(state).ok, true);
    assert.equal(checkRoomAccess(state, 'temple_backyard').allowed, true);

    assert.equal(solveBackyardWellSeal(state, ['醒', '执', '渡']).ok, false);
    const seal2 = solveBackyardWellSeal(state, BACKYARD_WELL_SEQUENCE);
    assert.equal(seal2.ok, true);
    assert.equal(state.bloodSealsBroken, 2);
    assert.equal(state.templeStage, 2);
    assert.equal(state.buddhaDoorUnlocked, true);
    assert.equal(checkRoomAccess(state, 'temple_buddha').allowed, true);
    assert.equal(getCurrentAct(state), 5);

    // Act 5: Buddha Hall obsession finale requires Spirit Vision ON
    state.spiritActive = false;
    assert.equal(canTriggerBuddhaFinale(state).ready, false);

    state.spiritActive = true;
    assert.equal(canTriggerBuddhaFinale(state).ready, true);
    assert.equal(solveBuddhaObsession(state, ['归', '执', '灯']).ok, false);
    const finale = solveBuddhaObsession(state, BUDDHA_BREAK_SEQUENCE);
    assert.equal(finale.ok, true);
    assert.equal(state.bloodSealsBroken, 3);
    assert.equal(state.templeStage, 3);
    assert.equal(state.finaleCompleted, true);
    assert.ok(state.inventory.includes('bright_lantern_heart'));

    const codex = getCodexProgress(state);
    assert.equal(codex.sceneTotal, 12);
    assert.equal(codex.charTotal, 10);
    assert.ok(codex.unlocked >= 8);
  });

  it('maps every major Lingfo Town building entity to its Paper Bride close-up room', () => {
    assert.equal(findRoomByEntityId('street_to_gate'), 'gate_arch');
    assert.equal(findRoomByEntityId('street_apothecary'), 'apothecary_tea');
    assert.equal(findRoomByEntityId('noodle'), 'noodle_stall');
    assert.equal(findRoomByEntityId('vending'), 'vending_alley');
    assert.equal(findRoomByEntityId('home_inner_room'), 'lin_inner_room');
    assert.equal(findRoomByEntityId('lin_ancestral_altar_spot'), 'lin_residence');
    assert.equal(findRoomByEntityId('grave_stone_1'), 'graveyard_tomb');
    assert.equal(findRoomByEntityId('grave_stone_2'), 'graveyard_tomb');
    assert.equal(findRoomByEntityId('street_to_paper_shop'), 'paper_shop');
    assert.equal(findRoomByEntityId('street_to_school'), 'school_classroom');
    assert.equal(findRoomByEntityId('street_to_mansion'), 'mystery_house');
    assert.equal(findRoomByEntityId('street_to_temple_gate'), 'temple_inner');
    assert.equal(findRoomByEntityId('inner_to_courtyard'), 'temple_backyard');
    assert.equal(findRoomByEntityId('inner_to_buddha'), 'temple_buddha');
  });
});
