# DHA Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild every page of dhacontracting.com around DHA's job photos, with easy calling, a working quote form and counted leads, at the same addresses.

**Architecture:** Content lives in `src/` as JSON and HTML fragments. A Node script wraps it in one shared layout and writes finished HTML to the repo root, at today's addresses. The server still gets plain HTML, CSS, JS and PHP.

**Tech Stack:** Node 25 (built-in `node:test`), `sharp` (dev only, for photos), plain CSS and JS, existing GLightbox and Bootstrap Icons, existing PHP form handler.

**Spec:** `docs/superpowers/specs/2026-12-24-site-redesign-design.md`

## Global Constraints

- Colors: charcoal `#1a1f24`, orange `#f97233`, white, light gray `#f3f4f5`. Text on orange is charcoal.
- Fonts: Barlow Condensed 700 for headings, Open Sans for body.
- No Bootstrap CSS/JS, AOS, Isotope, Swiper, Vue, preloader or autoplay on generated pages.
- Phone text `(845) 826-5862`; link `tel:+18458265862`. Email `Dylan@dhacontracting.com`.
- Hero headline, verbatim: `Scoreboards & videoboards, installed right.`
- Service area wording: `all 50 states`. The word `northeast` appears nowhere.
- Do not edit `contact.php` or `php-email-form.php`.
- Every current page address keeps working, by page or by 301.
- Keep each existing page's `<title>`, meta description, canonical URL, JSON-LD and Google tag `AW-11479996666`, except Harrisville's incorrect details.
- Missing facts are omitted. Never publish placeholder text or invented facts.
- Never print the `.htaccess` secret in output, commits or messages.
- Work on branch `redesign`. Do not push, merge or deploy without Greg's go-ahead.

## Review Focus

1. A visitor hits the submission limit: they see "Too many submissions. Please try again later.", not a status code (Task 3).
2. The form fails or the connection drops: what they typed stays, and no lead is counted (Task 3).
3. An old link such as `index.html?selection=Stadium Lights#contact` or `portfolio.html?filter=filter-video` still preselects (Tasks 3 and 5).
4. JavaScript is off or fails: menu links, phone, photos and page text still work (Tasks 2 and 5).
5. A photo filename has spaces or parentheses, like `scoreboard (50).jpg`: it still loads (Task 1).

## File Structure

| File | Responsibility |
|---|---|
| `src/data/site.json` | phone, email, address, social links, `proof` list, `about` text |
| `src/data/services.json`, `projects.json`, `posts.json` | page content |
| `src/data/archive.json` | the 120 archive photos, moved from `assets/js/portfolio.json` |
| `src/templates/*.mjs` | layout, home, service, project, projects, about, blog |
| `scripts/build.mjs` | writes pages and sitemap |
| `scripts/images.mjs` | makes web-sized photos |
| `assets/css/site.css`, `assets/js/site.js`, `form.js`, `archive.js` | styles and behavior |
| `tests/*.test.mjs` | checks on generated output and form behavior |

---

### Task 1: Build script and photo sizes

**Files:** Create `package.json`, `.gitignore`, `scripts/build.mjs`, `scripts/images.mjs`, `src/data/site.json`, `src/data/archive.json`, `tests/images.test.mjs`

**Interfaces (produces):**
- `npm run images`, `npm run build`, `npm test`
- `slug(srcPath: string): string`: `assets/img/job_archive_photos/scoreboard (50).jpg` becomes `job_archive_photos-scoreboard-50`
- `picture({src, alt, sizes, eager = false, root = ''}): string`, an `<img>` with `srcset`, `width` and `height`
- `buildSite(outDir: string): Promise<string[]>`, the paths written

- [ ] **Step 1:** Create branch `redesign`. Add `package.json` (`"type": "module"`, the three scripts, dev dependency `sharp`) and `.gitignore` containing `node_modules/`. Run `npm install`.
- [ ] **Step 2:** Write failing tests:

```js
assert.equal(slug('assets/img/job_archive_photos/scoreboard (50).jpg'), 'job_archive_photos-scoreboard-50');
const slugs = allUsedImages().map(slug);
assert.equal(new Set(slugs).size, slugs.length);
const html = picture({ src: 'assets/img/portfolio/Union_SB/1.jpg', alt: 'Union', sizes: '100vw' });
assert.match(html, /srcset="[^"]+480w/);
assert.match(html, /width="\d+" height="\d+"/);
assert.match(html, /loading="lazy"/);
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, missing exports.
- [ ] **Step 4:** Implement. `images.mjs` exports `slug` and `allUsedImages()`, and writes WebP at 480, 960 and 1600 px wide (quality 75, never enlarged, auto-rotated from EXIF) to `assets/img/opt/<slug>-<width>.webp`, plus `src/data/image-sizes.json`. Originals are untouched. `eager` images get `fetchpriority="high"` and no lazy loading.
- [ ] **Step 5:** Run `npm run images` and `npm test`. Expected: PASS, and no file in `assets/img/opt` over 500 KB.
- [ ] **Step 6:** Commit `Add static build and photo sizing`.

### Task 2: Shared layout and look

**Files:** Create `src/templates/layout.mjs`, `assets/css/site.css`, `assets/js/site.js`, `tests/layout.test.mjs`

**Interfaces:**
- Consumes: `site.json`
- Produces: `layout({title, description, canonical, root, body, jsonLd, scripts = []}): string`, where `root` is `''` or `'../'`. CSS classes `.btn`, `.btn-primary`, `.section`, `.card`, `.photo-grid`, `.call-bar`.

- [ ] **Step 1:** Write failing tests on `layout()` output:

```js
assert.equal((html.match(/<h1/g) ?? []).length, 1);
assert.ok(html.includes('href="tel:+18458265862"'));
assert.match(html, /class="call-bar"/);
assert.ok(html.includes('AW-11479996666'));
assert.doesNotMatch(html, /bootstrap\.min|aos|isotope|swiper|unpkg|preloader/);
assert.ok(!html.includes('about.html')); // while site.json about is empty
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. The page body supplies the only `<h1>`; the logo is `DHA_Logo.svg` with alt text. Header and footer follow the spec. The Services menu and phone menu use `<details>`, so they work without JavaScript; `site.js` only adds close on Escape, close on outside click, and GLightbox startup. Add a skip link and visible focus outlines. `.call-bar` shows below 768 px, and the body gets matching bottom padding so it never covers content.
- [ ] **Step 4:** Run tests. Expected: PASS. Commit `Add shared layout and styles`.

### Task 3: Quote form

**Files:** Create `src/templates/form.mjs`, `assets/js/form.js`, `tests/form.test.mjs`

**Interfaces (produces):**
- `quoteForm(): string`
- `submitQuote(formData, {fetch, track}): Promise<{ok: boolean, message: string}>`, exported from `form.js`

- [ ] **Step 1:** Write failing tests with a fake `fetch`:

```js
// 200 "OK"
assert.equal(result.ok, true); assert.equal(trackCalls, 1);
// 429 "Too many submissions. Please try again later."
assert.deepEqual(result, { ok: false, message: 'Too many submissions. Please try again later.' });
assert.equal(trackCalls, 0);
// 500 with an HTML body, and a rejected fetch
assert.equal(result.message, 'Something went wrong. Please call (845) 826-5862.');
assert.equal(trackCalls, 0);
// fields
for (const n of ['name', 'email', 'organization', 'project_type', 'message', 'website'])
  assert.match(quoteForm(), new RegExp(`name="${n}"`));
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Post to `contact.php` with header `X-Requested-With: XMLHttpRequest`. Show server text only for 4xx plain-text replies, using `textContent`. `track` calls `gtag('event', 'conversion', {send_to: 'AW-11479996666/el-5CNndjowZEPqxi-Iq'})` and success doesn't depend on it. Reset only on success; disable the button while sending. Every field has a visible label. Project types are the seven radios on the current homepage, with unchanged values. Hide `website` in `site.css`. Preselect from `?selection=`, ignoring unknown values.
- [ ] **Step 4:** Run tests. Expected: PASS. Commit `Add quote form with friendly errors and lead tracking`.

### Task 4: Home page

**Files:** Create `src/templates/home.mjs`, `tests/home.test.mjs`; generates `index.html`

**Interfaces:** Consumes `layout`, `picture`, `quoteForm`. Produces `home(data): string`, with section ids `services` and `contact`.

- [ ] **Step 1:** Write failing tests:

```js
assert.ok(html.includes('Scoreboards &amp; videoboards, installed right.'));
assert.ok(html.includes('id="services"') && html.includes('id="contact"'));
assert.ok(!home({ ...data, proof: [] }).includes('class="proof"'));
for (const p of ['portfolio_Union_SB', 'portfolio_MtOliveVB', 'portfolio_CapeMayFerry'])
  assert.ok(html.includes(`portfolio_Sites/${p}.html`));
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the six sections in the spec's order. Hero photo: `assets/img/portfolio/Union_SB/2.jpg` (4032 px wide), loaded eagerly; switch to the crane photo `Union_SB/1.jpg` only if Greg supplies a copy at least 1600 px wide, since the current one is 800, with a dark gradient only behind the text. The service cards are the six on the current homepage. How it works, verbatim: `Quote: we get pricing from multiple manufacturers.` `Permits: we help with the paperwork.` `Install: footings, steel, displays and wiring.` `Service: troubleshooting, parts and warranty work.`
- [ ] **Step 4:** Run tests. Expected: PASS. Commit `Rebuild home page`.

### Task 5: Service and project pages

**Files:** Create `src/data/services.json`, `src/data/projects.json`, `src/templates/service.mjs`, `project.mjs`, `projects.mjs`, `assets/js/archive.js`, `tests/pages.test.mjs`; generates 8 `Service-details_*.html`, `portfolio.html` and 9 `portfolio_Sites/*.html`

**Interfaces:** Consumes `layout`, `picture`. Produces service entries `{file, name, selection, intro, includes[], photos[], related[], menu}` and project entries `{file, name, client, category, date, summary, photos[], service}`.

- [ ] **Step 1:** Write failing tests:

```js
assert.equal(services.length, 8); assert.equal(projects.length, 9);
for (const p of projects) assert.ok(portfolioHtml.includes(p.file));
assert.equal((portfolioHtml.match(/data-type="filter-/g) ?? []).length, 120);
assert.ok(!harrisvilleHtml.includes('Cape May'));
assert.ok(!allHtml.toLowerCase().includes('northeast'));
assert.ok(lightsHtml.includes('index.html?selection=Stadium%20Lights#contact'));
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Move the facts from the current pages into the JSON files, trimming filler and fixing typos (`NJl`, `Brunsiwck`, `BAsketball`). Leave out empty facts; Princeton Day has no date. Harrisville keeps only its name, `Videoboard Installation`, its two photos and that it is in the main gymnasium. On Stadium Lights, replace the pasted message-center closing with a lighting one. Rentals has `menu: false` and selection `Other Installation`.
- [ ] **Step 4:** Build the templates. All 120 archive photos are in the HTML and lazy-loaded, 24 shown at first, with a Show more button. `archive.js` hides and filters them, so without JavaScript all of them show. It honors `?filter=filter-video` and uses `aria-pressed` on the filter buttons. This removes the "divisible by 12" rule.
- [ ] **Step 5:** Run tests. Expected: PASS. Commit `Rebuild service and project pages`.

### Task 6: Blog and About

**Files:** Create `src/data/posts.json`, `src/content/*.html`, `src/templates/blog.mjs`, `about.mjs`, `tests/blog.test.mjs`; generates `blog.html`, 2 blog posts, and `about.html` once its text exists

**Interfaces:** Consumes `layout`, `picture`. Post entries are `{file, title, date, summary, photo, content, published}`.

- [ ] **Step 1:** Write failing tests:

```js
assert.doesNotMatch(blogHtml, /\d+ Comments/);
assert.ok(!blogHtml.includes('case-study-mount-st-mary'));  // published: false
assert.ok(!written.includes('about.html'));                 // site.json about is empty
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Copy the two article bodies into `src/content/`. Set the Mount St. Mary post to `published: false`; the build skips it. Use existing project photos in place of the broken image paths. No search box, category counts or tags.
- [ ] **Step 4:** Run tests. Expected: PASS. Commit `Rebuild blog and add About template`.

### Task 7: Addresses, sitemap and cleanup

**Files:** Modify `scripts/build.mjs`, `.htaccess`, `robots.txt`, `Readme.txt`; create `tests/site.test.mjs`; delete the files in Step 4

**Interfaces:** Consumes the `buildSite` output.

- [ ] **Step 1:** Write failing tests that walk every generated page:

```js
assert.deepEqual(brokenLocalLinks, []);   // href, src and srcset, URL-decoded
assert.deepEqual(imagesWithoutAlt, []);
assert.equal(new Set(titles).size, titles.length);
assert.doesNotMatch(sitemap, /health|JOBNAME|google1168|mount-st-mary/);
assert.doesNotMatch(htaccess, /RECAPTCHA/);
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Have the build write `sitemap.xml` from its own page list. Rewrite `.htaccess` without the reCAPTCHA lines and with:

```apache
Redirect 301 /portfolio_Sites/portfolio_JOBNAME.html /portfolio_Sites/portfolio_MtOliveVB.html
Redirect 301 /blog/case-study-mount-st-mary.html /blog.html
RedirectMatch 404 ^/(src|scripts|tests|docs|node_modules)(/|$)
RedirectMatch 404 ^/(package(-lock)?\.json|Readme\.txt|.*\.md)$
```

- [ ] **Step 4:** Delete `portfolio_JOBNAME.html`, the old case study page, `scripts/generate_sitemap.py`, the replaced CSS/JS (`main*`, `variables.css`, `ngu.css`, `app.js`, `filter-autoselect.js`, `portfolio.json`), `assets/scss`, and unused vendor folders. Search for references first. Keep GLightbox, Bootstrap Icons, all original photos and the Google verification file.
- [ ] **Step 5:** Update `Readme.txt`: edit `src/`, then run `npm run build`; run `npm run images` first after adding photos.
- [ ] **Step 6:** Run `npm run build` and `npm test`. Expected: all PASS. Commit `Fix addresses and remove unused files`.

### Task 8: Check it in a browser

**Files:** Create `.claude/launch.json` (local preview server); fix whatever this turns up

- [ ] **Step 1:** Open every page at 375, 768 and 1280 px. Expected: no console errors, no sideways scrolling, nothing hidden behind the call bar.
- [ ] **Step 2:** Use the menu, filters, photo viewer and form with only the keyboard. Expected: all reachable, focus always visible.
- [ ] **Step 3:** Run Lighthouse on Home, Projects and one service page in mobile mode. Expected: Performance at least 85, Accessibility at least 95, SEO at least 95.
- [ ] **Step 4:** Commit fixes. Show Greg the preview and list any missing facts.
- [ ] **Step 5:** After Greg approves and it is live, check both redirects, that `/src/data/site.json` returns 404, and that Greg can send one real test inquiry and see it arrive by email. PHP isn't installed on this computer, so the real form can only be tested on Hostinger.
