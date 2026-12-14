import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLE_LAYER_SPECS,
  buildObjectDepthAndNormal,
  buildTempleRoomDepthAndNormal,
  computeLayerEffectiveSpatial,
  createInitialLayerStates,
  encodeMetricDepthColor,
  encodeSurfaceNormalRGB,
  evaluateTempleWalkable,
  getTempleLayerColliders,
  hitTestTempleLayer,
  resolveTempleMovement,
  resolveTempleWalkablePosition,
  sampleTempleRoomPerspective,
} from './templeSpatialEngine';

test('metric depth palette maps near foreground to black and far sanctuary to purple', () => {
  const [nr, ng, nb] = encodeMetricDepthColor(0.0);
  assert.ok(nr < 16 && ng < 16 && nb < 20, `near should be black, got [${nr},${ng},${nb}]`);

  const [mr, mg, mb] = encodeMetricDepthColor(0.5);
  assert.ok(mb > mg && mb > 90, `mid should be indigo/violet, got [${mr},${mg},${mb}]`);

  const [fr, fg, fb] = encodeMetricDepthColor(1.0);
  assert.ok(fb >= 240 && fr >= 180 && fb > fg, `far should be purple, got [${fr},${fg},${fb}]`);
});

test('architectural perspective fold lines assign distinct normals & monotonic depth', () => {
  const nearFloor = sampleTempleRoomPerspective(0.5, 0.96);
  const midFloor = sampleTempleRoomPerspective(0.5, 0.75);
  const backWall = sampleTempleRoomPerspective(0.5, 0.35);
  const leftWall = sampleTempleRoomPerspective(0.08, 0.45);
  const rightWall = sampleTempleRoomPerspective(0.92, 0.45);
  const ceiling = sampleTempleRoomPerspective(0.5, 0.08);

  assert.equal(nearFloor.plane, 'floor');
  assert.equal(backWall.plane, 'back_wall');
  assert.equal(leftWall.plane, 'left_wall');
  assert.equal(rightWall.plane, 'right_wall');
  assert.equal(ceiling.plane, 'ceiling');

  // Depth increases from foreground floor -> mid floor -> far back wall
  assert.ok(nearFloor.depth < midFloor.depth);
  assert.ok(midFloor.depth < backWall.depth);

  // Surface normal orientations: floor faces +Y (green), left wall faces +X (red),
  // right wall faces -X (cyan), back wall faces +Z (blue)
  const [, floorG] = encodeSurfaceNormalRGB(nearFloor.nx, nearFloor.ny, nearFloor.nz);
  const [leftR] = encodeSurfaceNormalRGB(leftWall.nx, leftWall.ny, leftWall.nz);
  const [rightR] = encodeSurfaceNormalRGB(rightWall.nx, rightWall.ny, rightWall.nz);
  const [, , backB] = encodeSurfaceNormalRGB(backWall.nx, backWall.ny, backWall.nz);

  assert.ok(floorG > 220, `floor normal should be green (+Y), got G=${floorG}`);
  assert.ok(leftR > 220, `left wall normal should be red (+X), got R=${leftR}`);
  assert.ok(rightR < 35, `right wall normal should be cyan (-X), got R=${rightR}`);
  assert.ok(backB > 240, `back wall normal should be blue (+Z), got B=${backB}`);
});

test('room depth & normal synthesis injects fine-carving Sobel detail into normals', () => {
  const w = 32;
  const h = 18;
  const flat = new Uint8ClampedArray(w * h * 4);
  const carved = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      flat[o] = flat[o + 1] = flat[o + 2] = 128;
      flat[o + 3] = 255;
      const stripe = x < w / 2 ? 40 : 220;
      carved[o] = carved[o + 1] = carved[o + 2] = stripe;
      carved[o + 3] = 255;
    }
  }
  const flatRes = buildTempleRoomDepthAndNormal(flat, w, h);
  const carvedRes = buildTempleRoomDepthAndNormal(carved, w, h);

  // Sample a pixel right on the carved ridge on the back wall: normal X must deviate strongly from flat
  const centerIdx = (Math.floor(h * 0.4) * w + Math.floor(w * 0.5)) * 4;
  assert.notEqual(carvedRes.normalRgba[centerIdx], flatRes.normalRgba[centerIdx]);
});

test('per-object depth & normal respects sprite alpha and shapes pillars/tables/statues', () => {
  const w = 32;
  const h = 32;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 4; y < 28; y++) {
    for (let x = 6; x < 26; x++) {
      const o = (y * w + x) * 4;
      rgba[o] = 160;
      rgba[o + 1] = 120;
      rgba[o + 2] = 90;
      rgba[o + 3] = 255;
    }
  }

  const pillar = buildObjectDepthAndNormal(rgba, w, h, 'pillar', 0.25);
  // Transparent corner stays alpha=0 in both depth and normal maps
  assert.equal(pillar.depthVisRgba[3], 0);
  assert.equal(pillar.normalRgba[3], 0);
  // Cylindrical pillar: left side X-normal < right side X-normal
  const leftPx = (16 * w + 8) * 4;
  const rightPx = (16 * w + 24) * 4;
  assert.ok(pillar.normalRgba[leftPx] < pillar.normalRgba[rightPx]);

  const table = buildObjectDepthAndNormal(rgba, w, h, 'table', 0.48);
  const topPx = (6 * w + 16) * 4;
  const frontPx = (22 * w + 16) * 4;
  // Tabletop faces up (+Y, high G) while front apron faces viewer (+Z, high B)
  assert.ok(table.normalRgba[topPx + 1] > table.normalRgba[frontPx + 1]);
  assert.ok(table.normalRgba[frontPx + 2] > table.normalRgba[topPx + 2]);
});

test('layer decomposition hit-tests props and updates sortY & metric depth when moved', () => {
  const states = createInitialLayerStates();
  assert.ok(TEMPLE_LAYER_SPECS.length >= 12);

  // Hit-test bronze censer center
  const censerHit = hitTestTempleLayer(640, 510, states);
  assert.equal(censerHit?.id, 'censer');

  // Hit-test central Buddha statue
  const buddhaHit = hitTestTempleLayer(640, 260, states);
  assert.equal(buddhaHit?.id, 'buddha');

  // Move censer downward (closer to viewer): sortY increases, metricDepth decreases (closer/darker)
  const before = computeLayerEffectiveSpatial(censerHit!, states.censer);
  states.censer.offsetY = 90;
  states.censer.offsetX = -80;
  const after = computeLayerEffectiveSpatial(censerHit!, states.censer);
  assert.ok(after.sortY > before.sortY);
  assert.ok(after.metricDepth < before.metricDepth);
  // Hit-testing at new location finds the moved censer
  const movedHit = hitTestTempleLayer(640 - 80, 510 + 90, states);
  assert.equal(movedHit?.id, 'censer');
});

test('2.5D temple collision blocks altar, offering table, censer, pillars, side tables, and walls', () => {
  const states = createInitialLayerStates();
  const colliders = getTempleLayerColliders(states);
  assert.ok(colliders.length >= 8, 'should include altar, offering table, censer, 4 pillars, and 2 side tables');

  // Spawn center aisle in front of censer is cleanly walkable
  assert.equal(evaluateTempleWalkable(640, 628, states).walkable, true);
  assert.equal(evaluateTempleWalkable(520, 600, states).walkable, true);

  // Walking straight onto stone altar / offering table / bronze censer is blocked
  assert.equal(evaluateTempleWalkable(640, 440, states).walkable, false);
  assert.equal(evaluateTempleWalkable(640, 502, states).walkable, false);
  assert.equal(evaluateTempleWalkable(640, 540, states).walkable, false);
  assert.equal(evaluateTempleWalkable(640, 540, states).blockedBy, 'censer');

  // All 4 red pillars block clipping
  assert.equal(evaluateTempleWalkable(214, 590, states).blockedBy, 'pillar_front_l');
  assert.equal(evaluateTempleWalkable(1066, 590, states).blockedBy, 'pillar_front_r');
  assert.equal(evaluateTempleWalkable(325, 530, states).blockedBy, 'pillar_mid_l');
  assert.equal(evaluateTempleWalkable(955, 530, states).blockedBy, 'pillar_mid_r');

  // Side tables & outside side walls block clipping
  assert.equal(evaluateTempleWalkable(120, 542, states).walkable, false);
  assert.equal(evaluateTempleWalkable(1160, 542, states).walkable, false);
  assert.equal(evaluateTempleWalkable(150, 480, states).blockedBy, 'side_wall');

  // Sub-stepped movement solver prevents dashing straight through bronze censer
  const dash = resolveTempleMovement(640, 628, 640, 480, states);
  assert.equal(dash.blocked, true);
  assert.equal(dash.blockedBy, 'censer');
  assert.ok(dash.y >= 560, `player must stop in front of censer, got y=${dash.y}`);
});

test('moving a decomposed layer moves its solid collider and pushes out overlapped players', () => {
  const states = createInitialLayerStates();
  // Move bronze censer far left (-180, +60): center spot (640, 540) becomes walkable, new spot (460, 598) becomes blocked!
  states.censer.offsetX = -180;
  states.censer.offsetY = 60;

  assert.equal(evaluateTempleWalkable(640, 540, states).walkable, true);
  assert.equal(evaluateTempleWalkable(460, 598, states).blockedBy, 'censer');

  // If player was standing at (460, 598) when censer was dropped on them, push-out finds nearby valid floor
  const safe = resolveTempleWalkablePosition(460, 598, states);
  assert.equal(evaluateTempleWalkable(safe.x, safe.y, states).walkable, true);
});

