// Makes web-sized copies of every photo the site uses. Originals are never changed.
// Run after adding or replacing a photo: npm run images
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { services, projects, posts, processes } from '../src/data.mjs';

const root = path.resolve(import.meta.dirname, '..');
export const OUT = 'assets/img/opt';
const WIDTHS = [480, 960, 1600];

export const slug = f => f.replace(/^assets\/img\//, '').replace(/\.\w+$/, '').replace(/[^\w]+/g, '-').replace(/-+$/, '');

export function usedImages() {
  const home = [...['src/home.html', 'src/process-new.html'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('').matchAll(/\{\{img ([^|]+)\|/g)].map(m => m[1].trim());
  const archive = JSON.parse(fs.readFileSync(path.join(root, 'src/archive.json'), 'utf8')).map(x => x.img);
  return [...new Set([...home, ...archive, ...services.flatMap(s => [s.hero, ...s.photos]).map(x => x[0]), ...projects.flatMap(p => p.photos.map(x => x[0])), ...posts.map(p => p.photo[0]), ...processes.flatMap(p => [p.wide, p.tall, p.still, ...p.steps.map(s => s[2]).filter(Boolean)])])];
}

if (process.argv[1] === import.meta.filename) {
  fs.mkdirSync(path.join(root, OUT), { recursive: true });
  const sizes = {}, files = usedImages();
  const one = async src => {
    const m = await sharp(path.join(root, src)).metadata(), turned = (m.orientation ?? 1) > 4;
    const w = turned ? m.height : m.width, h = turned ? m.width : m.height;
    const widths = [...new Set([...WIDTHS.filter(x => x < w), Math.min(w, 1600)])].sort((a, b) => a - b);
    for (const x of widths) {
      const to = path.join(root, OUT, `${slug(src)}-${x}.webp`);
      if (!fs.existsSync(to) || fs.statSync(to).mtimeMs < fs.statSync(path.join(root, src)).mtimeMs) await sharp(path.join(root, src)).rotate().resize(x).webp({ quality: 78 }).toFile(to);
    }
    sizes[src] = { w, h, widths };
  };
  const queue = [...files];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.pop()); }));
  fs.writeFileSync(path.join(root, 'src/image-sizes.json'), JSON.stringify(Object.fromEntries(files.map(f => [f, sizes[f]])), null, 1) + '\n');
  console.log(`${files.length} photos ready`);
}
