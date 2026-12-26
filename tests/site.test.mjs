import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pages, sitemap } from '../scripts/build.mjs';
import { services, projects } from '../src/data.mjs';
import { slug, usedImages } from '../scripts/images.mjs';

const root = path.resolve(import.meta.dirname, '..'), all = pages();
const each = fn => { for (const [f, html] of all) fn(html, f); };

test('every current address is still a page', () => {
  assert.equal(services.length, 7); assert.equal(projects.length, 9);
  const old = fs.readdirSync(path.join(root, 'portfolio_Sites')).filter(f => !f.includes('JOBNAME'));
  for (const f of old) assert.ok(all.has(`portfolio_Sites/${f}`), f);
});
test('committed pages match the source', () => each((html, f) => assert.equal(fs.readFileSync(path.join(root, f), 'utf8'), html.replace(/\n{3,}/g, '\n\n'), `${f}: run npm run build`)));
test('every local link, photo and script exists', () => each((html, f) => {
  const refs = [...html.matchAll(/(?:href|src|action)="([^"]+)"/g)].map(m => m[1]).concat([...html.matchAll(/srcset="([^"]+)"/g)].flatMap(m => m[1].split(', ').map(x => x.split(' ')[0])));
  for (const r of refs) {
    if (/^(https?:|tel:|mailto:)/.test(r)) continue;
    const u = new URL(r.replace(/&amp;/g, '&'), `http://x/${f}`), to = decodeURIComponent(u.pathname).slice(1);
    assert.ok(fs.existsSync(path.join(root, to)), `${f} -> ${r}`);
    if (u.hash && to.endsWith('.html')) assert.ok(all.get(to).includes(`id="${u.hash.slice(1)}"`), `${f} -> ${r}`);
  }
}));
test('one h1, a title, a description, an address and the ads tag on every page', () => {
  each((html, f) => { assert.equal(html.match(/<h1/g).length, 1, f); assert.match(html, /<meta name="description" content="[^"]{40,}"/, f); assert.match(html, /rel="canonical" href="https:\/\/www\.dhacontracting\.com\//, f); assert.ok(html.includes('AW-11479996666'), f); assert.doesNotMatch(html, /noindex/, f); });
  const t = [...all.values()].map(h => h.match(/<title>(.*?)<\/title>/)[1]); assert.equal(new Set(t).size, t.length);
});
test('wording the site should never use again', () => each((html, f) => assert.doesNotMatch(html, /northeast|vision|to life|seamless|state-of-the-art|elevate|cutting-edge|thrilled|solutions|decades|still standing|installed right|nationwide|50 states|fabrication|DHA project details/i, f)));
test('the site never offers lighting: DHA does not install it', () => each((html, f) => assert.doesNotMatch(html, /lighting|stadium lights|floodlight|NGU|Service-details_Lights/i, f)));
test('every service page names the states DHA is licensed in', () => { for (const s of services.filter(s => !s.unlisted)) for (const x of ['New Jersey', 'New York', 'Connecticut', 'Pennsylvania']) assert.ok(all.get(s.file).split('<main')[1].includes(x), `${s.file} ${x}`); });
test('facts stay with the right project', () => { const h = all.get('portfolio_Sites/portfolio_Harrisville_VB.html'); assert.doesNotMatch(h, /Cape May|2023/); });
test('all 116 archive photos are on the projects page', () => assert.equal(all.get('portfolio.html').match(/data-type="filter-/g).length, 116));
test('photo names never collide', () => { const s = usedImages().map(slug); assert.equal(new Set(s).size, s.length); });
test('sitemap lists real pages only', () => { const x = sitemap([...all.keys()]); assert.doesNotMatch(x, /health|JOBNAME|google1168|mount-st-mary/); assert.equal(x.match(/<loc>/g).length, all.size); });
