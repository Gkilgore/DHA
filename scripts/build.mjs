// Writes every page and the sitemap from src/. Run: npm run build
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { site, services, projects, posts, processes, shotClocks } from '../src/data.mjs';
import { slug, OUT } from './images.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sizes = JSON.parse(read('src/image-sizes.json')), archive = JSON.parse(read('src/archive.json'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// a changed file gets a new address, so returning visitors never see old styles with new pages
const ver = f => `${f}?v=${crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8)}`;

const file = (src, w) => `${OUT}/${slug(src)}-${w}.webp`;
const full = src => { const s = sizes[src]; if (!s) throw new Error(`No web copy of ${src}. Run: npm run images`); return file(src, s.widths.at(-1)); };
function img([src, alt], { sizes: at = '100vw', eager = false, root: r = '' } = {}) {
  const top = full(src), s = sizes[src], w = s.widths.at(-1), h = Math.round(w * s.h / s.w);
  return `<img src="${r}${top}" srcset="${s.widths.map(x => `${r}${file(src, x)} ${x}w`).join(', ')}" sizes="${at}" width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}

const TAG = `<script async src="https://www.googletagmanager.com/gtag/js?id=AW-11479996666"></script>
<script>window.dataLayer = window.dataLayer || []; function gtag() { dataLayer.push(arguments); } gtag('js', new Date()); gtag('config', 'AW-11479996666');</script>`;
const listed = services.filter(s => !s.unlisted);
const quote = (r, s) => `${r}index.html${s ? `?selection=${encodeURIComponent(s.select)}` : ''}#contact`;
const url = f => `${site.origin}/${f === 'index.html' ? '' : f}`;

// where a page sits, for search engines: [name, file] from the homepage down
const trail = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', 'index.html'], ...list].map(([name, f], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(f) })) });
const states = site.states.map(name => ({ '@type': 'State', name }));

function layout({ file: f, title, desc, body, ld, head = '', scripts = '', share, home = false }) {
  const r = f.includes('/') ? '../' : '', h = home ? '' : `${r}index.html`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url(f)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="DHA Contracting">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url(f)}">
<meta property="og:image" content="${site.origin}/${home ? ver(share) : full(share)}">${home ? '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">' : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${r}assets/img/dha/DHA_Logo.png">
<link rel="apple-touch-icon" href="${r}assets/img/dha/DHA_Logo.png">
<link rel="preload" href="${r}assets/vendor/archivo/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}${ver('assets/css/site.css')}">
${head}${[ld ?? []].flat().map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>\n`).join('')}${TAG}
</head>
<body>
<a class="skip" href="#top">Skip to content</a>
<header class="bar">
  <a class="logo" href="${home ? '#top' : h}"><img src="${r}assets/img/dha/DHA_Logo.png" alt="DHA Contracting home"></a>
  <nav class="links" aria-label="Main">
    <a href="${h}#services">Services</a><div class="drop"><a href="${r}process.html">Our process</a><div class="under">${processes.map(p => `<a href="${r}${p.file}"${p.file === f ? ' aria-current="page"' : ''}>${p.name}</a>`).join('')}</div></div><a href="${r}portfolio.html">Projects</a><a href="${h}#family">About</a><a href="${site.tel}">${site.phone}</a><a class="hot" href="${h}#contact">Get a quote</a>
  </nav>
  <details class="menu"><summary><span class="o">Menu</span><span class="x">Close</span></summary><nav class="smooth" aria-label="Menu">
    ${listed.map(s => `<a href="${r}${s.file}">${esc(s.name)}</a>`).join('')}
    <a class="sm" href="${r}process.html">Our process</a><a class="sm" href="${r}portfolio.html">Projects</a><a class="sm" href="${h}#family">About</a><a class="sm" href="${r}blog.html">Blog</a>
  </nav></details>
</header>

${body}

<footer>
  <div><a class="big" href="${site.tel}">${site.phone}</a><br><a href="mailto:${site.email}">${site.email}</a><p>${site.street}<br>${site.town}</p></div>
  <div><h2>Services</h2><ul>${listed.map(s => `<li><a href="${r}${s.file}">${esc(s.name)}</a></li>`).join('')}</ul></div>
  <div><h2>DHA Contracting</h2><ul><li><a href="${r}process.html">Our process</a></li><li><a href="${r}portfolio.html">Projects</a></li><li><a href="${r}${shotClocks.file}">NJ shot clocks</a></li><li><a href="${h}#family">About</a></li><li><a href="${r}blog.html">Blog</a></li><li><a href="${site.instagram}">Instagram</a></li><li><a href="${site.facebook}">Facebook</a></li></ul></div>
  <p class="legal">&copy; DHA Contracting LLC</p>
</footer>
<div class="callbar"><a class="btn dark" href="${site.tel}">Call</a><a class="btn hot" href="${h}#contact">Get a quote</a></div>
<script type="module" src="${r}${ver('assets/js/site.js')}"></script>
${scripts}</body>
</html>
`;
}

/* ---- parts ---- */
const longest = s => Math.max(...s.split(/\s+/).map(w => w.length));
const top = ({ r, crumb, name, lede, photo, tag, ask }) => `<section class="top">
  <div class="name smooth">
    <nav class="crumb" aria-label="Breadcrumb">${crumb}</nav>
    <h1 class="cast" style="--n:${longest(name)};--w:${name.split(/\s+/).length}">${esc(name)}</h1>
    <div class="lede"><p>${esc(lede)}</p></div>
    <div class="go2">${ask}</div>
  </div>
  <div class="view">${img(photo, { sizes: '(max-width:800px) 100vw, 60vw', eager: true, root: r })}${tag ? `<b class="tag">${esc(tag)}</b>` : ''}<i class="panels"></i><i class="panels"></i><i class="panels"></i></div>
</section>`;
const buttons = (r, s) => `<a class="btn dark" href="${site.tel}">${site.phone}</a><a class="btn hot" href="${quote(r, s)}">Get a quote</a>`;
// rows are always full: 6 or 9 photos get one large lead photo, other counts start with one or two rows of half-width photos
const shots = (list, r) => {
  const half = list.length % 3 === 0 ? 0 : list.length % 3 === 2 ? 2 : 4, vw = i => half ? (i < half ? 48 : 32) : i ? 32 : 62;
  return `<div class="shots ${half ? `half h${half}` : 'lead'}">${list.map((p, i) => `<a data-photo href="${r}${full(p[0])}"><span class="photo">${img(p, { sizes: `(max-width:800px) ${i ? 50 : 100}vw, ${vw(i)}vw`, root: r })}</span></a>`).join('\n    ')}</div>`;
};
const card = (p, r, at) => `<a class="job" href="${r}${p.file}"><span class="photo">${img([p.photos[0][0], ''], { sizes: `(max-width:800px) 100vw, ${at}`, root: r })}</span><strong class="xl">${esc(p.name)}</strong><span class="d">${esc(p.line)}</span></a>`;
const ask = (r, s) => `<section class="ask" aria-label="Contact"><a class="hot" href="${quote(r, s)}">Get a quote</a><a href="${site.tel}">${site.phone}</a></section>`;
const business = { '@type': 'LocalBusiness', '@id': `${site.origin}/#business`, name: 'DHA Contracting' };

// where the scripts find each other
const imports = map => `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(Object.entries(map).map(([k, f]) => [k, './' + ver(`assets/js/${f}.js`)])) })}</script>\n`;
const gsapFor = page => `${['gsap', 'ScrollTrigger', 'SplitText'].map(x => `<script defer src="${ver(`assets/vendor/gsap/${x}.min.js`)}"></script>\n`).join('')}<script type="module" src="${ver(`assets/js/${page}.js`)}"></script>\n`;
const fill = html => html.trim().replace(/\{\{img ([^|}]+)\|([^|}]*)\|([^|}]+)\|(\w+)\}\}/g, (_, src, alt, at, how) => img([src, alt.replace(/&amp;/g, '&')], { sizes: at, eager: how === 'eager' }));

/* ---- pages ---- */
function homePage() {
  const body = fill(read('src/home.html'));
  return layout({ file: 'index.html', home: true, share: 'assets/img/site/share.jpg', body, // the picture on the card when someone texts the link, 1200 x 630
    title: 'Scoreboard & Videoboard Installers in New Jersey | DHA Contracting',
    desc: 'DHA Contracting installs scoreboards, videoboards, message centers and steel structures. Based in Mahwah, NJ. Licensed and insured in NY, NJ, CT and PA.',
    head: `<link rel="stylesheet" href="${ver('assets/css/home.css')}">\n${imports({ 'quote-form': 'form', gesture: 'gesture', pager: 'pager' })}`,
    scripts: gsapFor('home'),
    ld: { '@context': 'https://schema.org', ...business, image: `${site.origin}/assets/img/dha/DHA_Logo.png`, url: `${site.origin}/`, telephone: '+1-845-826-5862', email: site.email, foundingDate: '2019',
      address: { '@type': 'PostalAddress', streetAddress: site.street, addressLocality: 'Mahwah', addressRegion: 'NJ', postalCode: '07430', addressCountry: 'US' },
      areaServed: states, sameAs: [site.instagram, site.facebook] } });
}

const service = (s, areaServed) => ({ '@context': 'https://schema.org', '@type': 'Service', '@id': `${url(s.file)}#service`, name: s.type, serviceType: s.type, description: s.desc, provider: business, areaServed, url: url(s.file) });

function servicePage(s) {
  const head = s.heading ?? s.name, rel = s.related.map(id => projects.find(p => p.id === id));
  return layout({ file: s.file, title: s.title, desc: s.desc, share: s.hero[0],
    ld: [service(s, states), trail([[head, s.file]])],
    body: `<main id="top">
${top({ r: '', crumb: '<a href="index.html#services">Services</a>', name: head, lede: s.intro, photo: s.hero, ask: buttons('', s) })}
<section class="lines" aria-label="What we do"><ul>
  ${s.lines.map(([a, b]) => `<li><strong class="xl">${esc(a)}</strong><span>${esc(b)}</span></li>`).join('\n  ')}
</ul>${s.name === shotClocks.service ? `
<p class="also">${esc(shotClocks.call)} <a href="${shotClocks.file}">${esc(shotClocks.more)}</a></p>` : ''}</section>
${s.photos.length ? `<section class="set smooth">
  <h2 class="cast">Photos</h2>
  ${shots(s.photos, '')}
  ${s.filter ? `<a class="btn dark" href="portfolio.html?filter=${s.filter}">See more photos</a>` : ''}
</section>` : ''}
${rel.length ? `<section class="set smooth">
  <h2 class="cast">Projects</h2>
  <div class="jobs${rel.length === 3 ? ' three' : ''}">${rel.map(p => card(p, '', rel.length === 3 ? '32vw' : '48vw')).join('\n  ')}</div>
</section>` : ''}
${ask('', s)}
</main>` });
}

function projectPage(p, i) {
  const s = services.find(x => x.name === p.service), next = projects[(i + 1) % projects.length], r = '../';
  return layout({ file: p.file, title: p.title, desc: `${p.name}: ${p.line}. Installed by DHA Contracting.`, share: p.photos[0][0], ld: trail([['Projects', 'portfolio.html'], [p.name, p.file]]), body: `<main id="top">
${top({ r, crumb: '<a href="../portfolio.html">Projects</a>', name: p.name, lede: p.line + '.', photo: p.photos[0], ask: buttons(r, s) })}
<section class="facts">
  <dl>${p.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  <div class="txt">${p.text.map(t => `<p>${esc(t)}</p>`).join('')}<p><a href="${r}${s.file}">More about ${esc(({ 'Shot clocks': 'shot clocks and other displays' })[s.name] ?? s.name.toLowerCase())}</a></p></div>
</section>
<section class="set smooth">
  <h2 class="cast">Photos</h2>
  ${shots(p.photos, r)}
</section>
<section class="set smooth">
  <h2 class="cast">Next project</h2>
  <div class="jobs">${card(next, r, '48vw')}</div>
</section>
${ask(r, s)}
</main>` });
}

function shotClockPage(p) {
  const s = services.find(x => x.name === p.service), job = projects.find(x => x.id === p.related);
  return layout({ file: p.file, title: p.title, desc: p.desc, share: p.photo[0],
    ld: [service(p, states[0]), trail([[s.name, s.file], [p.name, p.file]])],
    body: `<main id="top">
${top({ r: '', crumb: `<a href="index.html#services">Services</a> / <a href="${s.file}">${esc(s.name)}</a>`, name: p.name, lede: p.intro, photo: p.photo, tag: 'Wagner College, 2022', ask: buttons('', s) })}
<article class="read">
${read('src/shot-clocks-nj.html').trim()}
</article>
<section class="set smooth">
  <h2 class="cast">Photos</h2>
  ${shots(p.photos, '')}
</section>
<section class="set smooth">
  <h2 class="cast">Project</h2>
  <div class="jobs">${card(job, '', '48vw')}</div>
</section>
${ask('', s)}
</main>` });
}

/* the title and the job share one screen; without the 3D scene they are a picture, a title and the steps with their pictures */
function processPage(p) {
  const others = processes.filter(x => x !== p), at = '(max-width:800px) 100vw, 360px';
  return layout({ file: p.file, title: p.title, desc: p.desc, share: p.still,
    head: `<link rel="stylesheet" href="${ver('assets/css/process.css')}">\n${imports({ 'job-scene': p.scene, 'scene-kit': 'scene-kit', gesture: 'gesture', pager: 'pager' })}`,
    scripts: gsapFor('process'),
    body: `<main id="top">
<section class="build smooth" id="build" data-job="${p.job}" aria-label="${p.name}">
  <div class="poster"><picture><source media="(max-width:800px) and (prefers-reduced-motion:no-preference)" srcset="${full(p.tall)}">${img([p.wide, ''], { eager: true })}</picture></div>
  <div class="night"></div><canvas aria-hidden="true"></canvas>
  <div class="intro">
    <nav class="tabs" aria-label="Our process">${processes.map(x => `<a href="${x.file}"${x === p ? ' aria-current="page"' : ''}>${x.name.replace('swap-out', '<span class="nb">swap-out</span>')}</a>`).join('')}</nav>
    <div class="lead"><div><h1>${p.name}</h1><p>${esc(p.intro)}</p></div><a class="cue" href="#steps"><span>Scroll to start</span><i aria-hidden="true"></i></a></div>
  </div>
  <h2 class="vh">The steps</h2>
  <ol class="steps" id="steps">
    ${p.steps.map(([name, text, src, alt, still]) => `<li class="step"><div class="say"><h3>${esc(name)}</h3><p>${esc(text)}</p></div>${src ? `<span class="photo${still ? ' still' : ''}">${img([src, alt], { sizes: at })}</span>` : ''}</li>`).join('\n    ')}
  </ol>
  ${p.extra ? fill(read(p.extra)) : ''}
  <div class="rail" aria-hidden="true">${'<i></i>'.repeat(p.steps.length)}</div>
</section>
<section class="set smooth others">
  <h2 class="cast">Other jobs</h2>
  <div class="jobs">${others.map(x => `<a class="job" href="${x.file}"><span class="photo" style="aspect-ratio:16/9">${img([x.still, ''], { sizes: '(max-width:800px) 100vw, 48vw' })}</span><strong class="xl">${x.name}</strong><span class="d">${esc(x.line)}</span></a>`).join('\n  ')}</div>
</section>
${ask('')}
</main>` });
}

const KINDS = [['', 'All'], ['filter-score', 'Scoreboards'], ['filter-video', 'Videoboards'], ['filter-msg', 'Message centers'], ['filter-structure', 'Structures'], ['filter-other', 'Other']];
const projectsPage = () => layout({ file: 'portfolio.html', title: 'Scoreboard & Videoboard Projects | DHA Contracting', share: 'assets/img/site/cape-may.jpg',
  desc: 'Scoreboards, videoboards, message centers and steel structures installed by DHA Contracting for schools, towns and organizations.',
  body: `<main id="top">
${top({ r: '', crumb: '<a href="index.html">Home</a>', name: 'Projects', lede: 'Schools, towns, colleges and a ferry terminal. Pick a project for the details, or scroll down to the photo archive.', photo: ['assets/img/portfolio/Union_SB/1.jpg', 'DHA crane truck lifting the Union scoreboard into place'], tag: 'Union High School, 2021', ask: buttons('') })}
<section class="set smooth" aria-label="Projects">
  <div class="jobs wide">${projects.map(p => card(p, '', '56vw')).join('\n  ')}</div>
</section>
<section class="archive" id="archive">
  <h2>Photo archive</h2>
  <div class="filters" role="group" aria-label="Filter photos">${KINDS.map(([k, n]) => `<button type="button" data-filter="${k}" aria-pressed="${!k}">${n}</button>`).join('')}</div>
  <div class="tiles">${archive.map(a => `<a data-photo data-type="${a.type}" href="${full(a.img)}">${img([a.img, a.alt], { sizes: '(max-width:800px) 50vw, 25vw' })}</a>`).join('\n  ')}</div>
  <button type="button" class="btn more" hidden>Show more photos</button>
</section>
${ask('')}
</main>` });

const blogPage = () => layout({ file: 'blog.html', title: 'Scoreboard & Videoboard Blog | DHA Contracting', desc: 'Notes from DHA Contracting on buying a scoreboard and taking care of a videoboard.', share: posts[0].photo[0], body: `<main id="top">
${top({ r: '', crumb: '<a href="index.html">Home</a>', name: 'Blog', lede: 'Notes on buying scoreboards and taking care of them.', photo: posts[0].photo, ask: buttons('') })}
<section class="set smooth" aria-label="Posts">
  <div class="jobs">${posts.map(p => `<a class="job" href="${p.file}"><span class="photo" style="aspect-ratio:4/3">${img([p.photo[0], ''], { sizes: '(max-width:800px) 100vw, 48vw' })}</span><strong class="xl">${esc(p.name)}</strong><span class="d">${p.when}</span></a>`).join('\n  ')}</div>
</section>
${ask('')}
</main>` });

const postPage = p => layout({ file: p.file, title: p.title, desc: p.desc, share: p.photo[0],
  ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.name, datePublished: p.date, image: `${site.origin}/${full(p.photo[0])}`, author: { '@type': 'Organization', name: 'DHA Contracting' }, mainEntityOfPage: url(p.file) },
  body: `<main id="top">
${top({ r: '../', crumb: `<a href="../blog.html">Blog</a> / <time datetime="${p.date}">${p.when}</time>`, name: p.name, lede: p.intro, photo: p.photo, ask: buttons('../') })}
<article class="read">
${read(`src/${p.body}`).trim()}
</article>
${ask('../')}
</main>` });

export function pages() {
  return new Map([['index.html', homePage()], ...services.map(s => [s.file, servicePage(s)]), [shotClocks.file, shotClockPage(shotClocks)], ...processes.map(p => [p.file, processPage(p)]), ['portfolio.html', projectsPage()], ...projects.map((p, i) => [p.file, projectPage(p, i)]), ['blog.html', blogPage()], ...posts.map(p => [p.file, postPage(p)])]);
}
export const sitemap = files => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map(f => `  <url><loc>${url(f)}</loc></url>`).join('\n')}\n</urlset>\n`;

if (process.argv[1] === import.meta.filename) {
  const all = pages();
  for (const [f, html] of all) fs.writeFileSync(path.join(root, f), html.replace(/\n{3,}/g, '\n\n'));
  fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap([...all.keys()]));
  console.log(`${all.size} pages written`);
}
