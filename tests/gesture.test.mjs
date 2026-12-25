import test from 'node:test';
import assert from 'node:assert/strict';
import { gestures } from '../assets/js/gesture.js';

let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const glide = (at, ms, noise) => { const a = []; for (let t = 0; t < ms; t += 16) { const v = t < 90 ? 8 + t * .9 : 88 * Math.exp(-(t - 90) / (ms / 4.5)); a.push([at + t, Math.max(1, Math.round(v * (1 + (rnd() - .5) * noise)))]); } return a; };
const count = list => { const g = gestures(); return list.filter(([t, d]) => g(t, d)).length; };

test('one trackpad flick is one gesture, however long or noisy its glide', () => { for (let i = 0; i < 400; i++) assert.equal(count(glide(0, 800 + rnd() * 2200, rnd() * .5)), 1); });
test('events lost to a slow page do not split a flick', () => { for (let i = 0; i < 100; i++) { const cut = 300 + rnd() * 900; assert.equal(count(glide(0, 2000, .2).filter(([t]) => t < cut || t > cut + 220)), 1); } });
test('a second flick counts, during the glide or after it', () => { for (const at of [600, 800, 1100, 2500]) assert.equal(count([...glide(0, 2000, .2).filter(([t]) => t < at), ...glide(at, 1500, .2)]), 2, `at ${at}`); });
test('turning a mouse wheel is one gesture until it pauses', () => {
  const spin = (at, n, gap) => Array.from({ length: n }, (_, i) => [at + i * gap, 100]);
  for (const gap of [15, 40, 90, 140, 220]) assert.equal(count(spin(0, 12, gap)), 1, `gap ${gap}`);
  assert.equal(count([...spin(0, 3, 60), ...spin(700, 3, 60)]), 2);
});
test('turning back is a new gesture at once', () => assert.equal(count([[0, 100], [100, 100], [180, -100]]), 2));
test('a page that freezes in the middle of a flick does not split it', () => {
  for (const freeze of [300, 450, 600]) { const g = gestures(), list = glide(0, 2000, .2), from = 700, to = from + freeze; let n = 0, sum = 0;
    for (const [t, d] of list) { if (t > from && t < to) { sum += d; continue; } n += g(t, d + sum, sum ? freeze : 0) ? 1 : 0; sum = 0; }
    assert.equal(n, 1, `frozen for ${freeze}`); }
});
test('on a page that is always slow, a pause still ends a gesture', () => { const g = gestures(); let n = 0; for (const t of [0, 1200, 2400]) n += g(t, 100, 1200) ? 1 : 0; assert.equal(n, 3); });
