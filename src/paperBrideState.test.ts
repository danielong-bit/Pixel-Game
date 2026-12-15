import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APOTHECARY_DIAL_SOLUTION,
  BUDDHA_CHIME_SEQUENCE,
  LIN_TABLET_SOLUTION,
  PAPER_EYE_SEQUENCE,
  canTriggerBuddhaFinale,
  checkTempleGateAccess,
  completeBuddhaFinale,
  createInitialInvestigationState,
  findRoomByEntityId,
  getCodexProgress,
  getCurrentObjective,
  grantPuzzleItem,
  solveApothecaryDial,
  solveBuddhaChime,
  solveLinTablets,
  solvePaperShopEyes,
} from './paperBrideState';

test('full interlocking town puzzle chain from locked temple to Buddha finale', () => {
  const st = createInitialInvestigationState();

  // 1. Temple gate starts locked with helpful missing-relic guidance
  const gateBefore = checkTempleGateAccess(st);
  assert.equal(gateBefore.canEnter, false);
  assert.ok(gateBefore.missingNames.length >= 2);

  // 2. Black cat unlocks Spirit Vision
  assert.match(getCurrentObjective(st), /墨团/);
  st.spiritUnlocked = true;

  // 3. Apothecary 3-char dial lock rejects wrong combo, accepts 贰叁柒
  assert.equal(solveApothecaryDial(st, ['壹', '贰', '叁']).ok, false);
  const apoth = solveApothecaryDial(st, APOTHECARY_DIAL_SOLUTION);
  assert.equal(apoth.ok, true);
  assert.ok(st.inventory.includes('cinnabar_powder'));
  assert.ok(st.inventory.includes('school_copper_key'));

  // 4. School locked box grants gazetteer page
  st.flags.opened_school_box = true;
  grantPuzzleItem(st, 'gazetteer_page');
  assert.ok(st.inventory.includes('gazetteer_page'));

  // 5. Lin Residence 5 spirit tablets -> grants left temple ring
  assert.equal(solveLinTablets(st, ['太公', '长房', '次房', '外姓', '无名']).ok, false);
  const lin = solveLinTablets(st, LIN_TABLET_SOLUTION);
  assert.equal(lin.ok, true);
  assert.equal(lin.forgedTempleKey, false);
  assert.ok(st.inventory.includes('temple_ring_left'));

  // 6. Paper Effigy Shop cinnabar eye-dotting -> grants right ring + incense & auto-forges full Temple Key!
  assert.equal(solvePaperShopEyes(st, ['lips', 'left_brow', 'right_eyes']).ok, false);
  const paper = solvePaperShopEyes(st, PAPER_EYE_SEQUENCE);
  assert.equal(paper.ok, true);
  assert.equal(paper.forgedTempleKey, true);
  assert.ok(st.inventory.includes('temple_gate_key'));
  assert.ok(st.inventory.includes('temple_incense'));
  assert.equal(st.inventory.includes('temple_ring_left'), false);
  assert.equal(st.inventory.includes('temple_ring_right'), false);

  // 7. Pier lantern tally grants Buddha chime sequence
  grantPuzzleItem(st, 'pier_ferry_tally');

  // 8. Temple gate now unlocks cleanly
  const gateAfter = checkTempleGateAccess(st);
  assert.equal(gateAfter.canEnter, true);
  assert.equal(gateAfter.justUnlocked, true);
  assert.equal(st.templeGateUnlocked, true);

  // 9. Buddha finale requires incense lit + chime solved + Spirit Vision ON
  assert.equal(canTriggerBuddhaFinale(st).ready, false);
  st.flags.temple_incense_lit = true;
  assert.equal(canTriggerBuddhaFinale(st).ready, false);
  assert.equal(solveBuddhaChime(st, ['心', '生', '尘']).ok, false);
  assert.equal(solveBuddhaChime(st, BUDDHA_CHIME_SEQUENCE).ok, true);
  assert.equal(canTriggerBuddhaFinale(st).ready, false); // Spirit Vision still off
  st.spiritActive = true;
  assert.equal(canTriggerBuddhaFinale(st).ready, true);

  completeBuddhaFinale(st);
  assert.equal(st.finaleCompleted, true);
  assert.ok(st.inventory.includes('buddha_heart_relic'));
  assert.ok(getCodexProgress(st).unlocked >= 8);
});

test('all major town buildings map to Paper Bride close-up rooms', () => {
  const expected: Array<[string, string]> = [
    ['street_to_gate', 'gate_arch'],
    ['street_apothecary', 'apothecary_tea'],
    ['noodle', 'apothecary_tea'],
    ['street_to_school', 'school_classroom'],
    ['street_to_mansion', 'mansion_ruin'],
    ['street_to_lin_house', 'lin_residence'],
    ['street_to_paper_shop', 'paper_shop'],
    ['street_to_pier', 'pier_dock'],
    ['street_to_alley', 'temple_buddha'],
    ['street_to_temple_gate', 'temple_buddha'],
  ];
  for (const [entityId, roomId] of expected) {
    assert.equal(findRoomByEntityId(entityId), roomId);
  }
});
