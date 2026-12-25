// Draws the site's concrete: a smooth, even architectural finish, plain and as formwork panels with hairline joints
// and tie holes. Both tile without a seam. Run: node scripts/make-concrete.mjs [output folder]
// (concrete-smooth.jpg is older and rougher; only the footing in the 3D scenes uses it)
import path from 'node:path';
import sharp from 'sharp';

const N = 2400, OUT = process.argv[2] || 'assets/img/site'; // shown at half this size, so it stays sharp on fine screens
let seed = 11;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

// gradient noise that repeats after N pixels, about -1 to 1. fx, fy: how many waves across and down
function noise(fx, fy) {
  const g = Array.from({ length: fx * fy }, () => { const a = rnd() * 6.2832; return [Math.cos(a), Math.sin(a)]; });
  const f = t => t * t * t * (t * (t * 6 - 15) + 10), at = (i, j) => g[((j % fy + fy) % fy) * fx + (i % fx + fx) % fx];
  return (x, y) => {
    const u = x / N * fx, v = y / N * fy, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = f(a), t = f(b);
    const d = (p, q) => { const h = at(i + p, j + q); return h[0] * (a - p) + h[1] * (b - q); };
    return 1.5 * ((d(0, 0) * (1 - s) + d(1, 0) * s) * (1 - t) + (d(0, 1) * (1 - s) + d(1, 1) * s) * t);
  };
}

const warpX = noise(3, 3), warpY = noise(3, 3), cloud = [[3, 2, 5], [6, 5, 3.6], [13, 11, 2.6], [29, 27, 1.8]].map(([a, b, k]) => [noise(a, b), k]);
const flow = noise(26, 3), flow2 = noise(70, 5), skin = noise(170, 170), fine = noise(600, 600);
const wall = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const X = x + warpX(x, y) * 170, Y = y + warpY(x, y) * 170;
  let v = flow(X, Y) * 1.6 + flow2(x, y) * .9 + skin(x, y) * 1.1 + fine(x, y) * 3 + (rnd() - .5) * 7;
  for (const [n, k] of cloud) v += n(X, Y) * k;
  wall[y * N + x] = v;
}
const put = (img, x, y, d) => { img[((y % N) + N) % N * N + ((x % N) + N) % N] += d; };
// air bubbles: few, and no bigger than a pinhead
for (let i = 0; i < 420; i++) { const cx = rnd() * N, cy = rnd() * N, r = 1 + rnd() ** 3 * 2; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d < r) put(wall, Math.round(cx + x), Math.round(cy + y), -20 * (1 - d / r * .6)); } }

/* panels, two to a tile: 1200 x 600 on the page */
const panels = Float32Array.from(wall), PH = N / 2;
for (let p = 0; p < 2; p++) {
  const tone = p ? -1.6 : 1.6;
  for (let y = 0; y < PH; y++) for (let x = 0; x < N; x++) {
    const e = Math.min(x, N - 1 - x, y, PH - 1 - y), k = (y + p * PH) * N + x;
    panels[k] += tone - 5 * Math.exp(-e / 26); // cement darkens a little toward a joint
    if (e < 1.5) panels[k] -= 58; else if (y < 4 && y >= 2 || x < 4 && x >= 2) panels[k] += 14; // the joint, and light on the edge under it
  }
  for (const tx of [1 / 6, 1 / 2, 5 / 6]) for (const ty of [1 / 4, 3 / 4]) {
    const cx = Math.round(tx * N), cy = Math.round((p + ty) * PH), R = 13;
    for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) {
      const d = Math.hypot(x, y), side = (x * .5 + y * .87) / R, edge = clamp(R + .5 - d);
      put(panels, cx + x, cy + y, edge * (-46 + side * 26) + (d > R ? 10 * Math.max(0, side) * Math.exp(-(d - R) / 2.5) : 0) * (1 - edge));
    }
  }
}
function clamp(v) { return Math.max(0, Math.min(1, v)); }

async function save(img, name) {
  const raw = Buffer.alloc(N * N * 3);
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) raw[i * 3 + c] = Math.max(0, Math.min(255, Math.round(199 + [2, 0, -5][c] + img[i])));
  await sharp(raw, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 80, smartSubsample: true }).toFile(path.join(OUT, name + '.webp'));
}
await Promise.all([save(wall, 'concrete'), save(panels, 'concrete-panels')]);
