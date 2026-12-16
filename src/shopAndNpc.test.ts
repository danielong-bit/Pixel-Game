import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PAPER_BRIDE_ASSETS,
  SPOTLIGHT_DIALOGUES,
  resolveStreetNeighbourDialogueId,
} from './paperBrideStory';
import { TOWN_SHOPS, findShopByEntityId, findShopByRoomId } from './shopCatalog';
import { STREET_ENTITIES, getStreetZone } from './streetTownLayout';
import { getSceneObstacles, getSceneOccluders, isFootprintClear } from './zeroClipNav';

const ALL_STREET_RESIDENTS: readonly { id: string; costume: string }[] = [
  { id: 'courier', costume: 'merchant' },
  { id: 'plums', costume: 'maiden' },
  { id: 'porter', costume: 'worker' },
  { id: 'teacher', costume: 'scholar' },
  { id: 'herbalist', costume: 'robe' },
  { id: 'potter', costume: 'merchant' },
  { id: 'tea', costume: 'elder' },
  { id: 'kites', costume: 'maiden' },
  { id: 'scribe', costume: 'scholar' },
  { id: 'silk', costume: 'maiden' },
  { id: 'fruit', costume: 'worker' },
  { id: 'letter', costume: 'scholar' },
  { id: 'teaBoat', costume: 'boatman' },
];

test('every street resident resolves to a valid, diverse character dialogue and portrait (no single-NPC fallback)', () => {
  const resolvedDialogueIds = new Set<string>();
  const resolvedPortraitKeys = new Set<string>();

  for (const resident of ALL_STREET_RESIDENTS) {
    const dlgId = resolveStreetNeighbourDialogueId(resident.id, resident.costume);
    const dlg = SPOTLIGHT_DIALOGUES[dlgId];
    assert.ok(dlg, `Resident "${resident.id}" resolved to missing dialogue "${dlgId}"`);
    assert.ok(dlg.npcPortraitKey, `Dialogue "${dlgId}" must specify an npcPortraitKey`);
    assert.ok(
      DEFAULT_PAPER_BRIDE_ASSETS[dlg.npcPortraitKey],
      `Portrait key "${dlg.npcPortraitKey}" for "${dlgId}" must exist in DEFAULT_PAPER_BRIDE_ASSETS`
    );
    resolvedDialogueIds.add(dlgId);
    resolvedPortraitKeys.add(dlg.npcPortraitKey);
  }

  assert.ok(
    resolvedDialogueIds.size >= 10,
    `Expected >= 10 distinct dialogues across 13 street residents, got ${resolvedDialogueIds.size}`
  );
  assert.ok(
    resolvedPortraitKeys.size >= 10,
    `Expected >= 10 distinct portraits across 13 street residents, got ${resolvedPortraitKeys.size}`
  );
});

test('all 7 town shops exist with unique bosses, unique boss portraits, and 28 unique goods', () => {
  const requiredShopIds = [
    'shop_apothecary',
    'shop_noodle',
    'shop_baozi',
    'shop_paper',
    'shop_fortune',
    'shop_news',
    'shop_flower',
  ];

  assert.equal(Object.keys(TOWN_SHOPS).length, 7, 'Must define exactly 7 distinct town shops');

  const bossNames = new Set<string>();
  const bossPortraits = new Set<string>();
  const goodIds = new Set<string>();
  const goodNames = new Set<string>();

  for (const shopId of requiredShopIds) {
    const shop = TOWN_SHOPS[shopId];
    assert.ok(shop, `Missing required shop "${shopId}"`);
    assert.equal(bossNames.has(shop.bossName), false, `Duplicate boss name "${shop.bossName}"`);
    assert.equal(
      bossPortraits.has(shop.bossPortraitKey),
      false,
      `Duplicate boss portrait "${shop.bossPortraitKey}"`
    );
    bossNames.add(shop.bossName);
    bossPortraits.add(shop.bossPortraitKey);

    assert.ok(
      DEFAULT_PAPER_BRIDE_ASSETS[shop.bossPortraitKey],
      `Missing asset for shop boss portrait "${shop.bossPortraitKey}"`
    );
    assert.ok(
      SPOTLIGHT_DIALOGUES[shop.bossDialogueId],
      `Missing spotlight dialogue "${shop.bossDialogueId}" for shop "${shopId}"`
    );

    assert.equal(shop.goods.length, 4, `Shop "${shopId}" must offer 4 unique goods`);
    for (const good of shop.goods) {
      assert.equal(goodIds.has(good.id), false, `Duplicate good id "${good.id}"`);
      assert.equal(goodNames.has(good.name), false, `Duplicate good name "${good.name}"`);
      assert.ok(good.price >= 1, `Good "${good.id}" must have positive price`);
      goodIds.add(good.id);
      goodNames.add(good.name);
    }

    for (const entId of shop.entityIds) {
      assert.equal(findShopByEntityId(entId)?.id, shopId, `Entity "${entId}" must map back to "${shopId}"`);
    }
    if (shop.linkedRoomId) {
      assert.equal(
        findShopByRoomId(shop.linkedRoomId)?.id,
        shopId,
        `Linked room "${shop.linkedRoomId}" must map back to "${shopId}"`
      );
    }
  }

  assert.equal(goodIds.size, 28, 'All 7 shops together must offer 28 distinct goods');
});

test('all 7 street shop entities stand on clear walkable ground with zero overlapping interaction circles', () => {
  const shopEntityIds = [
    'street_apothecary',
    'noodle',
    'street_baozi_shop',
    'street_to_paper_shop',
    'street_fortune_stall',
    'street_news_stand',
    'street_flower_stall',
  ];

  const streetObstacles = getSceneObstacles('street');
  const shopEntities = shopEntityIds.map((id) => {
    const ent = STREET_ENTITIES.find((e) => e.id === id);
    assert.ok(ent, `Street entity "${id}" must exist in STREET_ENTITIES`);
    assert.equal(getStreetZone(ent.x, ent.y).walkable, true, `Shop "${id}" must be walkable`);
    assert.equal(
      isFootprintClear(ent.x, ent.y, getStreetZone, streetObstacles).walkable,
      true,
      `Shop "${id}" footprint must be obstacle-free`
    );
    return ent;
  });

  for (let i = 0; i < shopEntities.length; i++) {
    for (let j = i + 1; j < shopEntities.length; j++) {
      const a = shopEntities[i];
      const b = shopEntities[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(
        dist > a.radius + b.radius,
        `Shops "${a.id}" and "${b.id}" overlap (dist=${dist.toFixed(1)}, sumRadii=${a.radius + b.radius})`
      );
    }
  }
});

test('Jiangnan covered bridge pavilion occluder and new bespoke art assets exist', () => {
  const streetOccluders = getSceneOccluders('street');
  const pavilion = streetOccluders.find((o) => o.id === 'br_c_pavilion');
  assert.ok(pavilion, 'Center Jiangnan covered bridge roof occluder must exist');
  assert.equal(pavilion.kind, 'bridge_pavilion');

  const expectedAssets = [
    'boss_baozi_wang.jpg',
    'boss_fortune_yuan.jpg',
    'boss_newsboy_aming.jpg',
    'boss_flower_lian.jpg',
    'shop_apothecary_closeup.jpg',
    'jiangnan_graveyard_terrain.jpg',
    'black_cat_spirit.jpg',
  ];
  for (const filename of expectedAssets) {
    const fullPath = path.join(process.cwd(), 'public', 'assets', 'mingdeng', filename);
    assert.equal(fs.existsSync(fullPath), true, `Expected asset file to exist: ${fullPath}`);
  }
});
