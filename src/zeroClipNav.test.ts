import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FOOT_CAPSULE,
  findGridPath,
  findNearestSafePoint,
  getSceneObstacles,
  getSceneOccluders,
  hasLineOfSight,
  isFootprintClear,
  resolveZeroClipMove,
  type ZoneCheckFn,
} from './zeroClipNav';
import { getStreetZone, STREET_H, STREET_SPAWNS, STREET_W } from './streetTownLayout';

// Mirrors getHomeZone in index.html for exact Lin Family Ancestral Manor verification
const getHomeZoneTest: ZoneCheckFn = (x, y) => {
  const outerPatio = x >= 205 && x <= 535 && y >= 550 && y <= 684;
  const courtyardGate = x >= 475 && x <= 595 && y >= 490 && y <= 595;
  const centralYard = x >= 420 && x <= 890 && y >= 375 && y <= 575;
  const seGate = x >= 855 && x <= 995 && y >= 505 && y <= 638;
  const innerSteps = x >= 465 && x <= 570 && y >= 340 && y <= 430;
  const innerRoom = x >= 165 && x <= 540 && y >= 255 && y <= 378;
  const hallSteps = x >= 720 && x <= 890 && y >= 375 && y <= 475;
  const ancestralHall = x >= 680 && x <= 1110 && y >= 265 && y <= 418;
  if (outerPatio || courtyardGate || centralYard || seGate) return { walkable: true, z: 0 };
  if (innerSteps || innerRoom) return { walkable: true, z: 8 };
  if (hallSteps || ancestralHall) return { walkable: true, z: 12 };
  return { walkable: false, z: 0 };
};

describe('zeroClipNav — 4-layer anti-clipping & A* pathfinder', () => {
  it('L1: 5-point foot capsule blocks shoulder clipping into bridge edges and tombstones', () => {
    const streetObstacles = getSceneObstacles('street');
    // Center of West Bridge is clear
    assert.equal(isFootprintClear(1193, 1280, getStreetZone, streetObstacles).walkable, true);
    // 4px from West Bridge left railing (x1=1144): center is walkable, but left foot sample (x - 13) clips water!
    assert.equal(getStreetZone(1148, 1280).walkable, true);
    assert.equal(isFootprintClear(1148, 1280, getStreetZone, streetObstacles).walkable, false);
    // Standing right in front of grave_stone_1 (620, 1705) is clear, while stepping onto stele plinth (620, 1676) is blocked
    assert.equal(isFootprintClear(620, 1705, getStreetZone, streetObstacles).walkable, true);
    assert.equal(isFootprintClear(620, 1676, getStreetZone, streetObstacles).walkable, false);
  });

  it('L1: all canonical street spawns have valid foot clearance', () => {
    const streetObstacles = getSceneObstacles('street');
    for (const [key, sp] of Object.entries(STREET_SPAWNS)) {
      const ok = isFootprintClear(sp.x, sp.y, getStreetZone, streetObstacles).walkable;
      assert.equal(ok, true, `Street spawn "${key}" (${sp.x}, ${sp.y}) should be clear of walls & obstacles`);
    }
  });

  it('L2: swept sub-stepping prevents tunneling through thin walls / canal gaps during huge displacement', () => {
    // Thin wall corridor: walkable at y in [100, 180] and y in [200, 280], solid 20px wall between y=180..200
    const splitZone: ZoneCheckFn = (x, y) => ({
      walkable: x >= 50 && x <= 400 && ((y >= 100 && y <= 180) || (y >= 200 && y <= 280)),
      z: 0,
    });
    // Massive single-frame downward dash (dy = +120) must STOP before the wall, never tunnel across to y=260!
    const moved = resolveZeroClipMove(200, 140, 0, 120, splitZone, []);
    assert.ok(moved.y <= 180 - DEFAULT_FOOT_CAPSULE.ry + 0.01, `Expected y <= 174, got ${moved.y}`);
    assert.equal(moved.blockedY, true);
  });

  it('L2: wall sliding glides smoothly along open axis and spiral push-out recovers embedded points', () => {
    const streetObstacles = getSceneObstacles('street');
    // Push diagonally north-west against a Main Street north boundary edge -> should slide cleanly westward along X
    const slid = resolveZeroClipMove(690, 355, -24, -18, getStreetZone, streetObstacles);
    assert.ok(slid.x < 675, `Expected smooth westward slide, got x=${slid.x}`);
    assert.equal(isFootprintClear(slid.x, slid.y, getStreetZone, streetObstacles).walkable, true);

    // Embedded inside Lin Family ancestral altar -> spiral push-out finds nearest valid floor point cleanly
    const homeObstacles = getSceneObstacles('home');
    const safe = findNearestSafePoint(945, 280, getHomeZoneTest, homeObstacles);
    assert.ok(safe !== null, 'Expected safe push-out point near altar');
    assert.equal(isFootprintClear(safe!.x, safe!.y, getHomeZoneTest, homeObstacles).walkable, true);
  });

  it('L3: Grid A* routes seamlessly from Main Street down East Alley across Bridges into Southern Graveyard', () => {
    const streetObstacles = getSceneObstacles('street');
    const path = findGridPath(
      { x: 1320, y: 470 },
      { x: 980, y: 1640 },
      getStreetZone,
      streetObstacles,
      { boundsW: STREET_W, boundsH: STREET_H }
    );
    assert.ok(path.length >= 2, `Expected multi-waypoint A* route around alleys & bridge, got ${path.length}`);
    const end = path[path.length - 1];
    assert.ok(Math.hypot(end.x - 980, end.y - 1640) < 36, `Expected route to reach graveyard near (980,1640), got (${end.x},${end.y})`);
    // Verify every segment of smoothed path stays clear
    let prev = { x: 1320, y: 470 };
    for (const pt of path) {
      assert.equal(
        hasLineOfSight(prev, pt, getStreetZone, streetObstacles, { rx: 10, ry: 5 }, 16),
        true,
        `Segment (${prev.x},${prev.y})->(${pt.x},${pt.y}) should stay clear`
      );
      prev = pt;
    }
  });

  it('L3: Grid A* routes cleanly inside Lin Family Ancestral Manor across Outer Courtyard, Inner Room, and Ancestral Hall', () => {
    const homeObstacles = getSceneObstacles('home');
    const assertClearPath = (start: { x: number; y: number }, path: { x: number; y: number }[]) => {
      let prev = start;
      for (const pt of path) {
        assert.equal(
          hasLineOfSight(prev, pt, getHomeZoneTest, homeObstacles, { rx: 10, ry: 5 }, 14),
          true,
          `Manor segment (${prev.x},${prev.y})->(${pt.x},${pt.y}) should stay clear`
        );
        prev = pt;
      }
    };

    // 1. Outer Courtyard -> Ancestral Hall (direct or smooth route, reaches target cleanly)
    const hallStart = { x: 410, y: 620 };
    const toHall = findGridPath(
      hallStart,
      { x: 945, y: 332 },
      getHomeZoneTest,
      homeObstacles,
      { boundsW: 1280, boundsH: 720 }
    );
    assert.ok(toHall.length >= 1, 'Expected valid path from Outer Courtyard to Ancestral Hall');
    const hallEnd = toHall[toHall.length - 1];
    assert.ok(Math.hypot(hallEnd.x - 945, hallEnd.y - 332) < 30);
    assertClearPath(hallStart, toHall);

    // 2. Outer Courtyard -> Inner Room (must detour east through courtyard gate & inner steps)
    const toInner = findGridPath(
      hallStart,
      { x: 275, y: 325 },
      getHomeZoneTest,
      homeObstacles,
      { boundsW: 1280, boundsH: 720 }
    );
    assert.ok(toInner.length >= 2, 'Expected detour path from Outer Courtyard to Inner Room');
    const innerEnd = toInner[toInner.length - 1];
    assert.ok(Math.hypot(innerEnd.x - 275, innerEnd.y - 325) < 30);
    assertClearPath(hallStart, toInner);

    // 3. Inner Room -> Ancestral Hall (must detour south into Central Courtyard and back north up Hall Steps)
    const innerStart = { x: 275, y: 325 };
    const innerToHall = findGridPath(
      innerStart,
      { x: 945, y: 332 },
      getHomeZoneTest,
      homeObstacles,
      { boundsW: 1280, boundsH: 720 }
    );
    assert.ok(innerToHall.length >= 2, 'Expected detour path from Inner Room to Ancestral Hall');
    const innerToHallEnd = innerToHall[innerToHall.length - 1];
    assert.ok(Math.hypot(innerToHallEnd.x - 945, innerToHallEnd.y - 332) < 30);
    assertClearPath(innerStart, innerToHall);
  });

  it('L4: Foreground Y-sort occluders exist for street bridges/graves and Lin Family Manor pillars', () => {
    const streetOcc = getSceneOccluders('street');
    const homeOcc = getSceneOccluders('home');
    assert.ok(streetOcc.some((o) => o.kind === 'lantern_post'), 'Expected bridge lantern post occluders');
    assert.ok(streetOcc.some((o) => o.kind === 'stele_crown'), 'Expected graveyard stele crown occluders');
    assert.ok(homeOcc.some((o) => o.kind === 'pillar'), 'Expected Lin Family Manor ancestral hall column occluders');
  });
});
