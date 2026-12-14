import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYABLE_SCENE_SPECS,
  SPATIAL_SCENE_IDS,
  computeHorizontalCameraX,
  createInitialSceneLayerOffsets,
  evaluateSceneWalkable,
  getLayerLiveBounds,
  getSceneCharacterScale,
  hitTestDecomposedLayer,
  resolveSceneMovement,
  synthesizeDecomposedObjectMaps,
  synthesizeSceneDepthAndNormal,
} from './sceneSpatialSystem';

describe('2.5D Spatial Scene System (Separated HD Scenes + Layer Decomposition + Depth/Normal + Collision)', () => {
  it('defines all 6 walkable scenes with clean HD backgrounds, fold lines, decomposed layers, and valid spawns', () => {
    assert.deepEqual([...SPATIAL_SCENE_IDS], [
      'street',
      'home_doorstep',
      'home_house',
      'home_shop',
      'school_yard',
      'school_corridor',
    ]);
    for (const id of SPATIAL_SCENE_IDS) {
      const spec = PLAYABLE_SCENE_SPECS[id];
      assert.match(spec.bgUrl, /^\/assets\/scenes\/.+\.jpg$/);
      assert.ok(spec.decomposedLayers.length >= 5, `${id} must have >=5 decomposed layers`);
      const spawnCheck = evaluateSceneWalkable(id, spec.spawn.x, spec.spawn.y, {});
      assert.equal(
        spawnCheck.walkable,
        true,
        `Spawn for ${id} (${spec.spawn.x}, ${spec.spawn.y}) must be walkable, got blockedBy=${spawnCheck.blockedBy}`,
      );
    }

    // Confirm all user-requested prop categories exist across the world: lantern, rack, table, doll (玩偶), stairs (楼梯)
    const allCats = new Set(
      SPATIAL_SCENE_IDS.flatMap((id) => PLAYABLE_SCENE_SPECS[id].decomposedLayers.map((l) => l.category)),
    );
    for (const cat of ['lantern', 'rack', 'table', 'doll', 'stairs', 'pillar'] as const) {
      assert.ok(allCats.has(cat), `World decomposed layers must include category '${cat}'`);
    }
  });

  it('expands Main Street into a wide scrollable avenue with portals to Doorstep, School, Apothecary, and Temple', () => {
    const street = PLAYABLE_SCENE_SPECS.street;
    assert.ok(street.worldW >= 2000, 'Street must be wider than a single 1280px screen');
    const entityIds = street.entities.map((e) => e.id);
    assert.ok(entityIds.includes('street_to_doorstep'));
    assert.ok(entityIds.includes('street_to_school'));
    assert.ok(entityIds.includes('street_apothecary'));
    assert.ok(entityIds.includes('street_to_alley'));

    assert.equal(computeHorizontalCameraX(200, 1280, street.worldW), 0);
    assert.equal(computeHorizontalCameraX(1100, 1280, street.worldW), 460);
    assert.equal(computeHorizontalCameraX(2100, 1280, street.worldW), street.worldW - 1280);
  });

  it('calibrates character-to-architecture scale consistently (matches doorways/furniture, never tiny or giant)', () => {
    for (const id of SPATIAL_SCENE_IDS) {
      const spec = PLAYABLE_SCENE_SPECS[id];
      const topScale = getSceneCharacterScale(id, spec.walk.minY);
      const botScale = getSceneCharacterScale(id, spec.walk.maxY);
      assert.ok(topScale >= 0.88 && topScale <= 1.45, `${id} back scale ${topScale} must match doorway height naturally`);
      assert.ok(botScale > topScale && botScale <= 1.85, `${id} foreground scale ${botScale} must scale smoothly`);
    }
  });

  it('prevents clipping into school_corridor wainscot wall and dynamically blocks/unblocks 封锁铁门', () => {
    const wallHit = evaluateSceneWalkable('school_corridor', 300, 480, { iron_gate: false });
    assert.equal(wallHit.walkable, false);

    const lockedAttempt = resolveSceneMovement('school_corridor', 920, 540, 1080, 540, { iron_gate: false });
    assert.equal(lockedAttempt.collided, true);
    assert.equal(lockedAttempt.blockedBy, 'corridor_iron_gate_barrier');
    assert.ok(lockedAttempt.x < 988);

    const unlockedAttempt = resolveSceneMovement('school_corridor', 920, 540, 1080, 540, { iron_gate: true });
    assert.equal(unlockedAttempt.collided, false);
    assert.equal(unlockedAttempt.x, 1080);
  });

  it('prevents clipping through solid pillars/altar in home_house, workbench in home_shop, and flagpole in school_yard', () => {
    assert.equal(evaluateSceneWalkable('home_house', 500, 525, {}).walkable, false);
    assert.equal(evaluateSceneWalkable('home_house', 820, 505, {}).walkable, false);
    assert.equal(evaluateSceneWalkable('home_shop', 900, 550, {}).walkable, false);
    assert.equal(evaluateSceneWalkable('school_yard', 385, 400, {}).walkable, false);
  });

  it('synthesizes architectural fold-line Metric Depth (near=black, far=purple) and directional Surface Normals', () => {
    const w = 40;
    const h = 24;
    const src = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      src[i * 4] = 120;
      src[i * 4 + 1] = 128;
      src[i * 4 + 2] = 135;
      src[i * 4 + 3] = 255;
    }
    const maps = synthesizeSceneDepthAndNormal(src, w, h, 0.45, PLAYABLE_SCENE_SPECS.home_house.foldLines);
    assert.equal(maps.depthRgba.length, w * h * 4);
    assert.equal(maps.normalRgba.length, w * h * 4);

    // Bottom center foreground must be near (dark/black: low B channel)
    const nearIdx = ((h - 1) * w + Math.floor(w / 2)) * 4;
    // Back wall center must be far (purple: high B and R > G)
    const farIdx = (Math.floor(h * 0.45) * w + Math.floor(w * 0.58)) * 4;
    assert.ok(maps.depthRgba[nearIdx + 2] < 60, 'Near foreground depth should be dark/black');
    assert.ok(maps.depthRgba[farIdx + 2] > 180, 'Far back wall depth should be vivid purple/violet');
    assert.ok(maps.depthRgba[farIdx] > maps.depthRgba[farIdx + 1], 'Far depth hue should be purple (R > G)');

    // Directional plane normals: floor (+Y green), left wall (+X red), right wall (-X low red)
    const leftWallIdx = (Math.floor(h * 0.45) * w + 2) * 4;
    const rightWallIdx = (Math.floor(h * 0.45) * w + (w - 3)) * 4;
    assert.ok(maps.normalRgba[nearIdx + 1] > 190, 'Floor normal should face upward (+Y)');
    assert.ok(maps.normalRgba[leftWallIdx] > 180, 'Left wall normal should face right (+X)');
    assert.ok(maps.normalRgba[rightWallIdx] < 80, 'Right wall normal should face left (-X)');
  });

  it('synthesizes individual per-object Metric Depth & Surface Normal maps and supports layer pick-up/move', () => {
    const w = 24;
    const h = 24;
    const src = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      src[i * 4] = 180;
      src[i * 4 + 1] = 180;
      src[i * 4 + 2] = 180;
      src[i * 4 + 3] = 255;
    }
    for (const cat of ['lantern', 'rack', 'table', 'doll', 'stairs', 'pillar'] as const) {
      const res = synthesizeDecomposedObjectMaps(src, w, h, cat, 0.45);
      assert.equal(res.colorRgba.length, w * h * 4);
      assert.equal(res.depthRgba.length, w * h * 4);
      assert.equal(res.normalRgba.length, w * h * 4);
      const centerIdx = (Math.floor(h / 2) * w + Math.floor(w / 2)) * 4;
      assert.ok(res.colorRgba[centerIdx + 3] > 200, `${cat} center should be opaque`);
    }

    // Hit-test & move the paper doll / workbench in home_shop
    const offsets = createInitialSceneLayerOffsets('home_shop');
    const hit = hitTestDecomposedLayer('home_shop', 910, 420, offsets);
    assert.ok(hit && hit.spec.id === 'ps_doll_boy', 'Should hit paper doll (案头纸扎玩偶)');

    offsets.ps_workbench = { id: 'ps_workbench', offsetX: -220, offsetY: 20 };
    const wbSpec = PLAYABLE_SCENE_SPECS.home_shop.decomposedLayers.find((l) => l.id === 'ps_workbench')!;
    const moved = getLayerLiveBounds('home_shop', wbSpec, offsets);
    assert.equal(moved.sortY, wbSpec.sortY + 20);
    assert.ok(moved.metricDepth < wbSpec.baseDepth, 'Moving forward (+Y) makes metric depth closer (darker)');

    // Moved workbench dynamically updates solid collision at its new location
    const movedCx = wbSpec.x + wbSpec.w * 0.5 - 220;
    const movedCy = wbSpec.sortY + 20;
    const blockedAtNewPos = evaluateSceneWalkable('home_shop', movedCx, movedCy, {}, 18, offsets);
    assert.equal(blockedAtNewPos.walkable, false);
    assert.equal(blockedAtNewPos.blockedBy, 'ps_workbench');
  });
});
