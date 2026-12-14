import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RPG_UI_ASSETS,
  assignHotbarSlotPure,
  cycleRpgPanelTab,
  filterBagItems,
  getPaintedItemIconUrl,
  resolveSelectedBagItemId,
} from './rpgUiLogic';

test('cycles RPG panel tabs cleanly forward and backward with wrap-around', () => {
  assert.equal(cycleRpgPanelTab('character', 1), 'bag');
  assert.equal(cycleRpgPanelTab('codex', 1), 'character');
  assert.equal(cycleRpgPanelTab('character', -1), 'codex');
  assert.equal(cycleRpgPanelTab('bag', -1), 'character');
});

test('filters backpack items by tab and preserves valid selection', () => {
  const items = [
    { id: 'yang_incense', category: 'consumable' as const, name: '阳火安神香', count: 3 },
    { id: 'talisman', category: 'consumable' as const, name: '朱砂镇魂符', count: 2 },
    { id: 'q_broken_bell', category: 'quest' as const, name: '半截断铃', count: 1 },
  ];

  const consumables = filterBagItems(items, 'consumable');
  const quests = filterBagItems(items, 'quest');
  assert.equal(consumables.length, 2);
  assert.equal(quests.length, 1);

  assert.equal(resolveSelectedBagItemId(consumables, 'talisman'), 'talisman');
  assert.equal(resolveSelectedBagItemId(quests, 'talisman'), 'q_broken_bell');
  assert.equal(resolveSelectedBagItemId([], 'talisman'), null);
});

test('hotbar slot assignment binds and swaps without duplicating items', () => {
  const init = ['yang_incense', 'treats', 'talisman', 'antidote', 'jade'];
  const swapped = assignHotbarSlotPure(init, 'talisman', 0);
  assert.deepEqual(swapped, ['talisman', 'treats', 'yang_incense', 'antidote', 'jade']);

  const outOfRange = assignHotbarSlotPure(init, 'jade', 9);
  assert.deepEqual(outOfRange, init);
});

test('exposes Nano Banana UI asset URLs for panels, slots, portrait, and painted item icons', () => {
  assert.ok(RPG_UI_ASSETS.panelBg.endsWith('lacquer_panel_bg.jpg'));
  assert.ok(RPG_UI_ASSETS.slotTile.endsWith('slot_frame_tile.jpg'));
  assert.ok(RPG_UI_ASSETS.characterPortrait.endsWith('character_lin_portrait.jpg'));
  assert.equal(getPaintedItemIconUrl('yang_incense'), '/assets/ui/icon_incense.jpg');
  assert.equal(getPaintedItemIconUrl('talisman'), '/assets/ui/icon_talisman.jpg');
  assert.equal(getPaintedItemIconUrl('jade'), '/assets/ui/icon_jade.jpg');
  assert.equal(getPaintedItemIconUrl('unknown_item'), null);
});
