import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLE_STAGES,
  TEMPLE_ALTAR_ANCHOR,
  clampTempleStage,
  getTempleStageConfig,
  createTempleTransitionState,
  beginTempleStageTransition,
  stepTempleTransition,
  getTempleTransitionWeights,
  computeTempleAtmosphere,
  computeBuddhaDrawRect,
  removeBuddhaBlackBackground,
} from './templeStageLogic';

test('maps all 4 temple stages with unique background and Buddha assets', () => {
  assert.equal(TEMPLE_STAGES.length, 4);
  const bgUrls = new Set(TEMPLE_STAGES.map((s) => s.bgUrl));
  const buddhaUrls = new Set(TEMPLE_STAGES.map((s) => s.buddhaUrl));
  assert.equal(bgUrls.size, 4);
  assert.equal(buddhaUrls.size, 4);
  assert.equal(getTempleStageConfig(0).bgKey, 'temple_stage_0');
  assert.equal(getTempleStageConfig(3).buddhaKey, 'buddha_stage_3');
});

test('clamps invalid stage indices safely into 0..3', () => {
  assert.equal(clampTempleStage(-5), 0);
  assert.equal(clampTempleStage(0), 0);
  assert.equal(clampTempleStage(2), 2);
  assert.equal(clampTempleStage(99), 3);
  assert.equal(clampTempleStage(Number.NaN), 0);
});

test('smooth transition progresses from 0 to 1 and flashes cleanly', () => {
  let st = createTempleTransitionState(0);
  const res = beginTempleStageTransition(st, 2, false, 0.6);
  assert.equal(res.changed, true);
  assert.equal(res.state.active, true);
  assert.equal(res.state.prevStage, 0);
  assert.equal(res.state.currentStage, 2);

  st = stepTempleTransition(res.state, 0.15);
  const wEarly = getTempleTransitionWeights(st);
  assert.ok(wEarly.blend > 0 && wEarly.blend < 0.5);
  assert.ok(wEarly.flashAlpha > 0.7);

  st = stepTempleTransition(st, 0.5);
  assert.equal(st.active, false);
  const wDone = getTempleTransitionWeights(st);
  assert.equal(wDone.blend, 1);
  assert.equal(wDone.flashAlpha, 0);
});

test('bottom-center anchor keeps all stages aligned with altar and breathes in Stage 2/3', () => {
  const s0 = computeTempleAtmosphere(0, 1.0);
  const s1 = computeTempleAtmosphere(1, 1.0);
  const s2 = computeTempleAtmosphere(2, 1.0);
  const s3 = computeTempleAtmosphere(3, 1.0);

  // Stages 0, 1, 2 keep the exact same bottom-center altar anchor
  assert.equal(s0.buddhaAnchorX, TEMPLE_ALTAR_ANCHOR.x);
  assert.equal(s0.buddhaAnchorY, TEMPLE_ALTAR_ANCHOR.y);
  assert.equal(s1.buddhaAnchorY, TEMPLE_ALTAR_ANCHOR.y);
  assert.equal(s2.buddhaAnchorY, TEMPLE_ALTAR_ANCHOR.y);

  // Stage 2 breathing keeps bottom edge pinned to altar anchor
  const r2 = computeBuddhaDrawRect(s2.buddhaAnchorX, s2.buddhaAnchorY, s2.buddhaScaleX, s2.buddhaScaleY);
  const baseBottom = r2.dy + r2.dh * TEMPLE_ALTAR_ANCHOR.spriteBaseYRatio;
  assert.ok(Math.abs(baseBottom - TEMPLE_ALTAR_ANCHOR.y) < 1e-6);

  // Stage 3 applies living breathing scale > 1 and elevated crimson vignette
  assert.ok(s3.bgScaleX > 1.01);
  assert.ok(s3.vignetteAlpha > s0.vignetteAlpha);
});

test('black background cutout removes exterior & halo gaps while preserving dark eyes', () => {
  const w = 100;
  const h = 100;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Fill entire image with opaque black (0, 0, 0, 255)
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4 + 3] = 255;
  }
  const paintRect = (x0: number, y0: number, x1: number, y1: number, r: number, g: number, b: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const idx = (y * w + x) * 4;
        rgba[idx] = r;
        rgba[idx + 1] = g;
        rgba[idx + 2] = b;
        rgba[idx + 3] = 255;
      }
    }
  };

  // Paint gold ring (halo) enclosing a black halo gap at x=25..34, y=20..29 (outside core)
  paintRect(20, 15, 39, 34, 180, 140, 80);
  paintRect(24, 19, 35, 30, 0, 0, 0);

  // Paint Buddha face in protected core (x=42..58, y=22..33) with a pure black eye at x=47..51, y=25..29
  paintRect(42, 22, 58, 33, 210, 190, 160);
  paintRect(47, 25, 51, 29, 0, 0, 0);

  removeBuddhaBlackBackground(rgba, w, h);

  // Exterior corner must be transparent
  assert.equal(rgba[3], 0);
  // Enclosed halo gap center (30, 24) must be transparent
  assert.equal(rgba[(24 * w + 30) * 4 + 3], 0);
  // Face black eye center (49, 27) MUST remain opaque!
  assert.equal(rgba[(27 * w + 49) * 4 + 3], 255);
  // Gold halo pixel (21, 16) MUST remain opaque!
  assert.equal(rgba[(16 * w + 21) * 4 + 3], 255);
});
