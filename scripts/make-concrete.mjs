// Generates seamless concrete textures: board-formed (wood plank marks) and smooth-cast.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// node scripts/make-concrete.mjs [size] [output folder]
const N = +process.argv[2] || 1024, Q = N / 1024, OUT = process.argv[3] || "assets/img/site";
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function noise(fx, fy) { // tileable value noise
  const g = Array.from({ length: fx * fy }, rnd);
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = (x / N) * fx, v = (y / N) * fy;
    const x0 = Math.floor(u) % fx, y0 = Math.floor(v) % fy;
    const x1 = (x0 + 1) % fx, y1 = (y0 + 1) % fy;
    const a = s(u - Math.floor(u)), b = s(v - Math.floor(v));
    return (g[y0 * fx + x0] * (1 - a) + g[y0 * fx + x1] * a) * (1 - b) +
           (g[y1 * fx + x0] * (1 - a) + g[y1 * fx + x1] * a) * b - 0.5;
  };
}

function pits(img, count, maxR) {
  for (let i = 0; i < count; i++) {
    const cx = rnd() * N, cy = rnd() * N, r = (0.7 + rnd() ** 4 * maxR) * Q;
    for (let y = -Math.ceil(r) - 1; y <= r + 2; y++) for (let x = -Math.ceil(r) - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y) / r;
      const k = ((Math.round(cy + y) + N) % N) * N + ((Math.round(cx + x) + N) % N);
      if (d < 1) img[k] -= 58 * (1 - d * 0.5);
      else if (d < 1.5 && y > 0) img[k] += 12;
    }
  }
}

function png(img, file) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(N, 0); head.writeUInt32BE(N, 4); head[8] = 8; head[9] = 3;
  const pal = Buffer.alloc(768); // slightly warm grays
  for (let i = 0; i < 256; i++) { pal[i * 3] = Math.min(255, i + 2); pal[i * 3 + 1] = i; pal[i * 3 + 2] = Math.max(0, i - 6); }
  const raw = Buffer.alloc(N * (N + 1));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) raw[y * (N + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(img[y * N + x] / 3) * 3));
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', pal), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

const stain = noise(4, 3), stain2 = noise(11, 9), mid = noise(48, 48), fine = noise(256, 256);

const smooth = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
  smooth[y * N + x] = 168 + stain(x, y) * 34 + stain2(x, y) * 20 + mid(x, y) * 10 + fine(x, y) * 12 + (rnd() - 0.5) * 10;
pits(smooth, 520, 5);

const planks = 8, W = N / planks;
const tone = Array.from({ length: planks }, () => (rnd() - 0.5) * 26);
const grain = noise(170, 5), grain2 = noise(341, 14), drip = noise(24, 2);
const boards = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const p = Math.floor(x / W), e = x - p * W;
  let v = 160 + tone[p] + grain(x, y) * 13 + grain2(x, y) * 10 + drip(x, y) * 16 + stain(x, y) * 26 + stain2(x, y) * 18 + mid(x, y) * 9 + fine(x, y) * 11 + (rnd() - 0.5) * 9;
  if (e < 2 * Q) v -= 62; else if (e < 5 * Q) v += 20; else if (e > W - 4 * Q) v -= 16;
  boards[y * N + x] = v;
}
pits(boards, 260, 4);

png(smooth, path.join(OUT, 'concrete-smooth.png'));
png(boards, path.join(OUT, 'concrete-boards.png'));
