import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STREET_W,
  STREET_H,
  STREET_ENTITIES,
  STREET_CAT_WAYPOINTS,
  STREET_SPAWNS,
  STREET_ECHO_STOP,
  STREET_ECHO_CORNERS,
  getStreetZone,
  clampStreetCamera,
  getStreetSpawn,
  checkStreetBoundaryExit,
  shouldPlayTempleDoorAnim,
  projectStreetToTownMap,
} from './streetTownLayout';

function isLineClear(ax: number, ay: number, bx: number, by: number): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
  for (let i = 0; i <= steps; i++) {
    const x = ax + ((bx - ax) * i) / steps;
    const y = ay + ((by - ay) * i) / steps;
    if (!getStreetZone(x, y).walkable) return false;
  }
  return true;
}

test('every spawn point, fused outer-temple entity, and cat waypoint lies on walkable ground', () => {
  for (const [prev, sp] of Object.entries(STREET_SPAWNS)) {
    assert.equal(
      getStreetZone(sp.x, sp.y).walkable,
      true,
      `Spawn from "${prev}" (${sp.x}, ${sp.y}) must be walkable`
    );
  }
  for (const ent of STREET_ENTITIES) {
    assert.equal(
      getStreetZone(ent.x, ent.y).walkable,
      true,
      `Entity "${ent.id}" (${ent.x}, ${ent.y}) must be walkable`
    );
  }
  for (const wp of STREET_CAT_WAYPOINTS) {
    assert.equal(
      getStreetZone(wp.x, wp.y).walkable,
      true,
      `Cat waypoint (${wp.x}, ${wp.y}) must be walkable`
    );
  }
  assert.equal(getStreetZone(STREET_ECHO_STOP[0], STREET_ECHO_STOP[1]).walkable, true);
  for (const [cx, cy] of STREET_ECHO_CORNERS) {
    assert.equal(getStreetZone(cx, cy).walkable, true, `Echo corner (${cx}, ${cy}) must be walkable`);
  }
});

test('outer-temple elements and Main Street shops are cleanly separated with zero overlapping radii', () => {
  const apoth = STREET_ENTITIES.find((e) => e.id === 'street_apothecary');
  const vending = STREET_ENTITIES.find((e) => e.id === 'vending');
  const cat = STREET_ENTITIES.find((e) => e.id === 'cat_alley');
  const seal = STREET_ENTITIES.find((e) => e.id === 'alley_spirit_seal');
  const noodle = STREET_ENTITIES.find((e) => e.id === 'noodle');
  const templeEast = STREET_ENTITIES.find((e) => e.id === 'street_to_alley');

  assert.ok(apoth && vending && cat && seal && noodle && templeEast, 'All Main Street shops & landmarks must exist');
  assert.ok(vending.x > noodle.x && vending.x < templeEast.x, 'Aquarium vending machine sits between noodle stall and temple stairs');
  assert.ok(cat.x > noodle.x && cat.x < templeEast.x, 'Black cat sits in the fused outer-temple plaza');
  assert.equal(seal.spiritOnly, true, 'Hidden masonry inscription stays Spirit-Vision-only');

  // Verify Main Street shops do NOT overlap each other's interaction circles
  assert.ok(Math.hypot(noodle.x - apoth.x, noodle.y - apoth.y) > noodle.radius + apoth.radius, 'Apothecary and Noodle Stall radii must not overlap');
  assert.ok(Math.hypot(vending.x - noodle.x, vending.y - noodle.y) > vending.radius + noodle.radius, 'Noodle Stall and Vending Machine radii must not overlap');
});

test('entering Ancient Temple from Main Street triggers door-opening animation into inner_courtyard', () => {
  // Both east stairs & south Mountain Gate trigger temple door-opening animation
  assert.equal(checkStreetBoundaryExit(1735, 460), 'temple_door_anim');
  assert.equal(checkStreetBoundaryExit(1988, 720), 'temple_door_anim');

  // Door-opening animation ONLY plays when entering from Main Street ('street')
  assert.equal(shouldPlayTempleDoorAnim('street', 'inner_courtyard'), true);
  assert.equal(shouldPlayTempleDoorAnim('street', 'temple_door_anim'), true);
  assert.equal(shouldPlayTempleDoorAnim('inner_courtyard', 'street'), false);
  assert.equal(shouldPlayTempleDoorAnim('buddha_hall', 'inner_courtyard'), false);
  assert.equal(shouldPlayTempleDoorAnim('courtyard', 'inner_courtyard'), false);
});

test('continuous walkable paths connect Main Street south through alleys, Pier, all 3 Bridges, and expanded Graveyard', () => {
  const start = getStreetSpawn('default');

  assert.equal(isLineClear(start.x, start.y, 120, 454), true, 'West to Gate archway');
  assert.equal(isLineClear(310, 455, 310, 310), true, 'North to School gate');
  assert.equal(isLineClear(846, 455, 846, 295), true, 'North to Mysterious Mansion');
  assert.equal(isLineClear(start.x, start.y, 1735, 460), true, 'East to Temple steps');

  assert.equal(isLineClear(1120, 455, 1120, 1020), true, 'Down West Alley');
  assert.equal(isLineClear(1480, 455, 1480, 1175), true, 'Straight down East Alley onto wooden Pier');

  // All 3 bridges connect seamlessly south into the expanded Graveyard!
  assert.equal(isLineClear(1192, 1065, 1192, 1520), true, 'Cross West Bridge straight into Graveyard');
  assert.equal(isLineClear(1485, 1170, 1485, 1520), true, 'Cross Center Grand Bridge straight into Graveyard');
  assert.equal(isLineClear(1808, 1065, 1808, 1520), true, 'Cross East Bridge straight into Graveyard');
  assert.equal(getStreetZone(1485, 1300).region, 'bridge');
  assert.equal(getStreetZone(1265, 1665).region, 'graveyard');

  assert.equal(isLineClear(1120, 1020, 276, 1020), true, 'Lower lane west to Lin Family');
  assert.equal(isLineClear(276, 1020, 276, 950), true, 'Up into Lin Family doorway');
  assert.equal(isLineClear(684, 1020, 684, 950), true, 'Up into Paper Effigy Shop doorway');
  assert.equal(isLineClear(1480, 1020, 1988, 1020), true, 'Lower lane east to Temple south steps');
  assert.equal(isLineClear(1988, 1020, 1988, 720), true, 'Up south Mountain Gate steps');

  assert.equal(checkStreetBoundaryExit(1485, 1176), null, 'Bottom pier stays continuous on street with zero scene cut');
  assert.equal(checkStreetBoundaryExit(1485, 1620), null, 'Expanded graveyard stays continuous on street with zero scene cut');
  assert.equal(checkStreetBoundaryExit(68, 450), null, 'West Paifang stays continuous on street with in-place interaction');
  assert.equal(checkStreetBoundaryExit(276, 948), 'home', 'Lin Family doorway enters multi-zone manor directly');
  assert.equal(checkStreetBoundaryExit(684, 948), 'paper_shop', 'Paper Shop doorway enters paper_shop interior directly');
});

test('buildings, roofs, walls, and open canal water between bridges are solid (no clipping)', () => {
  assert.equal(getStreetZone(450, 740).walkable, false);
  assert.equal(getStreetZone(850, 740).walkable, false);
  assert.equal(getStreetZone(1300, 740).walkable, false);
  assert.equal(getStreetZone(1680, 740).walkable, false);
  assert.equal(getStreetZone(400, 1160).walkable, false);
  assert.equal(getStreetZone(2000, 1160).walkable, false);
  // Open canal water between bridges must remain non-walkable
  assert.equal(getStreetZone(1320, 1300).walkable, false);
  assert.equal(getStreetZone(1650, 1300).walkable, false);
  assert.equal(getStreetZone(1980, 350).walkable, false);
});

test('2D street camera clamping and town map projection stay within valid bounds', () => {
  assert.equal(STREET_H, 2040);
  assert.deepEqual(clampStreetCamera(0, 0), { x: 0, y: 0 });
  assert.deepEqual(clampStreetCamera(STREET_W, STREET_H), { x: STREET_W - 1280, y: STREET_H - 720 });
  const tl = projectStreetToTownMap(0, 0);
  const br = projectStreetToTownMap(STREET_W, STREET_H);
  assert.ok(tl.u >= 0 && tl.u <= 1 && tl.v >= 0 && tl.v <= 1);
  assert.ok(br.u > tl.u && br.v > tl.v && br.u <= 1 && br.v <= 1);
});
