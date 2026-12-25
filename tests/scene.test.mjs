import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { processes } from '../src/data.mjs';

const load = file => { const m = { exports: {} }; new Function('module', 'exports', readFileSync(file, 'utf8'))(m, m.exports); return m.exports; };
const { gsap } = load('assets/vendor/gsap/gsap.min.js');
// Node can't read the page's import map, so the copies point at each other by file name
const dir = mkdtempSync(join(tmpdir(), 'scene-')), copy = f => { const to = join(dir, f + '.mjs'); writeFileSync(to, readFileSync(`assets/js/${f}.js`, 'utf8').replace("from 'scene-kit'", "from './scene-kit.mjs'")); return to; };
const { viewpoint } = await import(copy('scene-kit'));
const jobs = { ...await import(copy('build-scene')), ...await import(copy('gym-scene')) };

for (const { name, job, steps, id } of processes) {
  const { start, board, steps: STEPS, stops: STOPS } = jobs[job], S = start(), el = () => ({ querySelector: el });
  const tl = board(gsap, S, { stage: el(), stamp: el(), real: el(), sheets: [] });

  test(`${name}: the camera never goes near the ground, on any shape of screen`, () => {
    const low = id === 'indoor' ? 1.4 : 2.4; // a gym floor is flat, a field has things standing on it
    for (let t = 0; t <= tl.duration(); t += .02) {
      tl.time(t);
      for (const a of [.4, .46, .5, .56, .7, .75, 1, 1.1, 1.33, 1.6, 1.78, 2.2, 3]) { const { py } = viewpoint(S, a); assert.ok(py > low, `height ${py.toFixed(2)} at ${t.toFixed(2)}, screen ${a}`); }
    }
  });

  test(`${name}: every headline arrives before the scroll it belongs to comes to rest`, () => {
    assert.equal(STEPS.length, steps.length); assert.equal(STOPS.length, steps.length); assert.ok(STOPS.at(-1) <= tl.duration() + .02);
    STOPS.forEach((stop, i) => assert.ok(STEPS[i] < stop && STEPS[i] > (i ? STOPS[i - 1] : 0), `step ${i + 1}`));
  });
}
