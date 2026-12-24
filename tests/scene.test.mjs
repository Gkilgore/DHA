import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, mkdtempSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const load = file => { const m = { exports: {} }; new Function('module', 'exports', readFileSync(file, 'utf8'))(m, m.exports); return m.exports; };
const { gsap } = load('assets/vendor/gsap/gsap.min.js');
const copy = join(mkdtempSync(join(tmpdir(), 'scene-')), 'scene.mjs'); copyFileSync('assets/js/build-scene.js', copy);
const { startState, storyboard, viewpoint, STEPS, STOPS } = await import(copy);

test('the camera never goes near the ground, on any shape of screen', () => {
  const S = startState(), el = () => ({ querySelector: el }), tl = storyboard(gsap, S, el(), el(), el());
  for (let t = 0; t <= tl.duration(); t += .02) {
    tl.time(t);
    for (const a of [.4, .46, .5, .56, .7, .75, 1, 1.1, 1.33, 1.6, 1.78, 2.2, 3]) { const { py } = viewpoint(S, a); assert.ok(py > 2.4, `height ${py.toFixed(2)} at ${t.toFixed(2)}, screen ${a}`); }
  }
});

test('every headline arrives before the scroll it belongs to comes to rest', () => {
  STOPS.forEach((stop, i) => assert.ok(STEPS[i] < stop && (!i || STEPS[i] > STOPS[i - 1]), `step ${i + 1}`));
});
