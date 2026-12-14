import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_DATA,
  MAP_LAYER_ORDER,
  createInitialMapState,
  getDefaultMapLayerForScene,
  handleZoneInteraction,
  hitTestMapLayer,
  isZoneLocked,
  mapGameSceneToZoneId,
  resolvePlayerMarkerZoneInLayer,
  setDoorUnlocked,
} from './yinwuMapData';

describe('Yinwu Ancient Town Illustrated Texture 5-Layer + World Preview Map System', () => {
  it('defines all 5 illustrated town layers plus regional world preview', () => {
    assert.deepEqual([...MAP_LAYER_ORDER], [
      'overworld',
      'street',
      'home_shop',
      'school',
      'temple',
      'world',
    ]);
    assert.equal(MAP_DATA.overworld.zones.length, 5);
    assert.equal(MAP_DATA.street.zones.length, 3);
    assert.equal(MAP_DATA.home_shop.zones.length, 3);
    assert.equal(MAP_DATA.school.zones.length, 3);
    assert.equal(MAP_DATA.temple.zones.length, 4);
  });

  it('defaults to illustrated map texture mode and auto-switches layers by active game scene', () => {
    const templeState = createInitialMapState('buddha_hall');
    assert.equal(templeState.showIllustratedBg, true);
    assert.equal(templeState.activeLayer, 'temple');

    assert.equal(getDefaultMapLayerForScene('alley'), 'temple');
    assert.equal(getDefaultMapLayerForScene('school_yard'), 'school');
    assert.equal(getDefaultMapLayerForScene('school_corridor'), 'school');
    assert.equal(getDefaultMapLayerForScene('house'), 'school');
    assert.equal(getDefaultMapLayerForScene('home_doorstep'), 'home_shop');
    assert.equal(getDefaultMapLayerForScene('home_house'), 'home_shop');
    assert.equal(getDefaultMapLayerForScene('home_shop'), 'home_shop');
    assert.equal(getDefaultMapLayerForScene('street'), 'overworld');
  });

  it('binds every interior zone to a real playable game scene', () => {
    const interiorLayers = ['street', 'home_shop', 'school', 'temple'] as const;
    for (const lid of interiorLayers) {
      for (const zone of MAP_DATA[lid].zones) {
        assert.ok(zone.gameSceneId, `Zone ${zone.id} must bind to a real playable gameSceneId`);
      }
    }
    assert.equal(mapGameSceneToZoneId('school_corridor'), 'school_corridor');
    assert.equal(mapGameSceneToZoneId('home_house'), 'home_house');
    assert.equal(mapGameSceneToZoneId('home_shop'), 'home_shop');
    assert.equal(mapGameSceneToZoneId('house'), 'school_mystery');
  });

  it('keeps 神秘房子 hidden from overworld and guarded by 封锁铁门 until unlocked', () => {
    const overworldIds = MAP_DATA.overworld.zones.map((z) => z.id);
    assert.equal(overworldIds.includes('school_mystery'), false);

    const state = createInitialMapState('school_corridor');
    const mysteryZone = MAP_DATA.school.zones.find((z) => z.id === 'school_mystery')!;
    assert.equal(isZoneLocked(mysteryZone, state.unlockedDoors), true);

    const blocked = handleZoneInteraction(state, 'school_mystery');
    assert.equal(blocked.allowed, false);

    const unlocked = setDoorUnlocked(state, 'iron_gate', true);
    const allowed = handleZoneInteraction(unlocked, 'school_mystery');
    assert.equal(allowed.allowed, true);
    assert.equal(allowed.travelGameScene, 'house');
  });

  it('supports illustrated-mode hit testing on landmark pins and lockable iron gate', () => {
    const templeHit = hitTestMapLayer(MAP_DATA.temple, 0.66, 0.24, true);
    assert.equal(templeHit?.kind, 'zone');
    if (templeHit?.kind === 'zone') {
      assert.equal(templeHit.zone.id, 'temple_buddha');
    }

    const gateHit = hitTestMapLayer(MAP_DATA.school, 0.66, 0.77, true);
    assert.equal(gateHit?.kind, 'door');
    if (gateHit?.kind === 'door') {
      assert.equal(gateHit.connection.doorId, 'iron_gate');
    }

    const worldMarker = resolvePlayerMarkerZoneInLayer('world', 'school_corridor');
    assert.equal(worldMarker?.id, 'world_yinwu_town');
  });
});
