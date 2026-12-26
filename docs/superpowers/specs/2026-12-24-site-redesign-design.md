# DHA Contracting site redesign: design

Approved direction: 2026-12-24. Items marked **(my call)** were filled in afterwards and can be changed.

## Why

The site hasn't been meaningfully updated in a long time. It should look, read and work like the company behind the job photos, and make it easy to call or ask for a quote. I take the main audience to be schools, towns and organizations deciding whether to trust DHA with a job **(my call)**.

## Goals

- Job photos lead. No washed-out hero.
- Calling or asking for a quote is always one tap away on a phone.
- The best projects are easy to find.
- Form leads are counted in Google Ads.
- Every page shares one look, header and footer.

## Not in scope

- Changing hosts, adding a CMS, online payments, new form fields.
- Changing how `contact.php` validates, limits or emails submissions.

## What would make this a failure

- Losing Google ranking because page addresses changed.
- Publishing a claim, number or quote that isn't true.
- Breaking the contact form.

## Look

- Charcoal `#1a1f24`, orange `#f97233`, white, light gray `#f3f4f5`. Existing logo.
- Orange is for buttons and small accents only. Button text is charcoal, because white on this orange is too hard to read **(my call)**.
- Headings: Barlow Condensed 700. Body: Open Sans, as today **(my call)**.
- No fade-in animation, preloader or auto-playing sliders.

## Pages

**Header:** logo, Services, Projects, About, (845) 826-5862, Get a quote. Blog moves to the footer.
**Phones:** a bar fixed to the bottom with Call and Get a quote.

**Home**, in order:
1. Full-strength scoreboard photo. "Scoreboards & videoboards, installed right." Buttons: Get a quote, See our work.
2. Proof line: years in business, states, installs. Hidden until real numbers are supplied.
3. Six service cards with large photos.
4. Three featured projects: Union, Mt. Olive, Cape May / Lewes Ferry **(my call)**.
5. How it works: Quote, Permits, Install, Service.
6. Quote form with the same fields as today, beside a tap-to-call number, email and address.

**Services (8 pages):** one layout: photo, intro, what's included, photo grid, related projects, quote button that preselects the service. Rentals stays online but out of the menu, as today.
**Projects (`portfolio.html`):** the 9 project pages as large cards first, then the 120-photo archive with type filters.
**Project pages:** facts, description, photo grid, quote button.
**About (new, `about.html`):** published only once its text is supplied.
**Blog:** same look. Invented-looking comment and category counts removed.

## Content rules

- Service area reads "all 50 states" everywhere; the "throughout the northeast" line goes **(my call, matching the homepage)**.
- Nothing is published from a guess. Missing facts are left off the page.

## Problems found that this fixes

- Form errors show a technical code instead of the friendly messages `contact.php` sends, including the new "too many submissions" ones.
- The Google Ads lead conversion never fires.
- The Harrisville page shows the Cape May Ferry client, date and text.
- `portfolio_JOBNAME.html` is a public duplicate of the Mt. Olive page.
- The blog pages have broken images.
- The sitemap lists a page that doesn't exist (`health.html`), the duplicate page and Google's verification file.
- `.htaccess` still holds a reCAPTCHA secret that nothing uses.

## Constraints

- Every current address keeps working. The two retired pages redirect: `portfolio_JOBNAME.html` to the Mt. Olive page, and the Mount St. Mary case study to `blog.html` until it is confirmed.
- Stays plain HTML, CSS, JS and PHP on Hostinger. Nothing to install on the server.
- Work happens on a `redesign` branch. Nothing goes live until Greg says so.

## Approaches

1. **Small build script, plain pages out (chosen, my call).** One shared header, footer and layout; a script writes the finished HTML files to their current addresses. The catch: after an edit, someone runs one command.
2. **Edit all 24 pages by hand.** No tooling, but the header and footer are copied 24 times, which is how the pages drifted apart.
3. **Move to WordPress.** Easy to edit in a browser, but it changes the hosting setup, needs constant updates and puts the addresses at risk.

## Needed from Greg

None of these stop the build. Each just keeps its item off the site until answered.

1. Years in business, number of states worked in, rough number of installs.
2. A few sentences for About: who runs DHA, how it started, licenses or certifications.
3. **Is the Mount St. Mary case study real?** It has a customer quote and figures such as "95% fewer failures". It stays off the new site until confirmed.
4. Harrisville: client name, date and what was installed.
5. How changes reach Hostinger: automatically from GitHub, or uploaded by hand.
6. Whether the old reCAPTCHA key can be deleted in Google's console. It is in the GitHub history, so removing it from the file isn't enough.
7. The original, full-size photo of the DHA truck and crane setting the Union scoreboard. It would make the best homepage photo, but the site's copy is only 800 pixels wide. Until then the homepage uses the large photo of the finished Union scoreboard.

## Update, 2026-12-24

- **Priority (Greg):** updating the look and feel matters more than anything else.
- **Formed:** 11/25/2019, DHA CONTRACTING LLC, Mahwah (NJ Business Name Search). The site says "since 2019".
- **About:** draft text from Greg's account is in `mockups/home.html`. Greg will supply the final version.
- **Look to match, once Greg approves it:** `mockups/home.html`. It adds a Mt. Olive "from the ground up" section, moves the family story onto the homepage, and puts the hero text above the photo instead of over it.
- **Second public copy:** search engines also list this site at `gkilgore.github.io/DHA`. Decide whether to turn it off.

## Direction change, 2026-12-24 (replaces the Look section and anything above that conflicts)

- Greg rejected `mockups/home.html` as basic and blocky. He wants brutalist architecture, GSAP animation, and real transitions between sections.
- Working mockup: `mockups/brutalist.html`, awaiting Greg's reaction. The build plan still describes the old look and must be revised once the new one is approved.
- Keep in the real build: reduced-motion version, readable page if scripts fail, GSAP hosted on the site, web-sized photos.

## Built, 2026-12-24

- Greg approved the brutalist mockup and asked for the rest. All 22 pages are built in that look. Where the plan describes the old look (colors, fonts, hero headline, GLightbox), the approved mockup wins.
- About lives on the homepage, so there is no separate about.html.
- Greg confirmed the Mount St. Mary case study was not a real job, so it is deleted. Its address redirects to `blog.html`.
- `portfolio_JOBNAME.html` is not linked and redirects in `.htaccess`. Its file, and the old theme files, are still in the repo until Greg says to delete them.
- "Organization" is a required field, because `contact.php` rejects requests without it.
- Stadium lights has no photo gallery: the old page's photos are stock photos, not DHA jobs.

## Changes after launch, 2026-12-24

- DHA does not install lighting. The service page, form option and every mention are gone; the old address redirects to the services section.
- The opening shows the DHA logo as the lit sign, a welcome and an invitation to scroll.
- Photos in the homepage animation carry no job names.
- The quote form fits one screen on desktop and phones, errors included.
- The About section describes the company, not the people.
- The welcome wall opens straight onto the job site; there is no silent photo stop, and the last photo keeps its caption.
- The 3D scene does not react to the mouse.
- The job site is now a school field: grass, track, stands, fence, trees and school. No light poles, because DHA does not install lighting.
- DHA's digger truck, modelled on photos of the real one, backs in, drills, sets the rebar and posts, hangs the board and drives off. It does not pour: a hired concrete truck backs in and does that. A flatbed brings the board. A crew of three stands by.
- On narrow screens the camera moves back to fit the work, but never lower. `tests/scene.test.mjs` checks its height through the whole animation on 13 screen shapes.
- Site & Permits shows a sheet of engineering drawings and a building permit, both generic: letters for dimensions, no town, job or engineer named.
- On phones Services is a one-screen menu (a tap opens a row, a second tap follows it), and Our work is swiped sideways with All projects as a bar along its bottom. The homepage scrolls normally on a phone: the page follows the finger, nothing snaps, and no photo waits behind a cover. One scroll, one section is for wide screens and the process pages.
- Search: titles say what people type and where DHA works. Service pages name the four licensed states; never "nationwide", "design" or "fabrication". Every address goes to www (`.htaccess`; form posts, the Google ownership file and `.well-known` are left alone). No page per town. `new-jersey-shot-clocks.html` covers the NJSIAA rule for 2027-28, checked December 2026 against news reports and the NFHS guidelines: check it again if the NJSIAA publishes its own equipment rules.
- Each step of the animation comes to rest before the next one starts. A flick while a step is still playing finishes that step quickly; the next flick moves on.
- The job animation is no longer on the homepage. The homepage opens on the logo wall, which lights up once, and one scroll goes to Services.
- "Our process" in the menu holds three pages, each a job played out one scroll per step: `process.html` (new construction, the original animation), `process-outdoor.html` (an old board swapped for a new one on the same posts) and `process-indoor.html` (the same in a gym). Their words and pictures are in `processes` in `src/data.mjs`. The steps of the two swap-outs are a draft for DHA to correct.
- `assets/js/pager.js` is the one-scroll-one-step engine, shared by the homepage and the process pages. `assets/js/scene-kit.js` is what the 3D scenes share; `build-scene.js` is the field and `gym-scene.js` the gym. The old and new boards are generic: HOME and GUEST, no school and no maker.
- Without WebGL or scripts, or with reduced motion, a process page is a title, the steps and a picture of each. The swap-out pictures in `assets/img/process` are frames of the 3D scenes.
- The concrete is now a smooth, light architectural finish with faint clouding and pinhead air bubbles, in place of plank marks and pits. Where no words sit on it (the welcome wall on desktop, the panels that slide off a photo) it shows hairline joints and tie holes. `scripts/make-concrete.mjs` draws both.
- Photos have a clean edge and a soft shadow, not a cast frame. Headings are flat, and services are divided by a thin dark line instead of a concrete bar.
- What the site may claim, from DHA: they install, they do not engineer. Electrical work is basic hookup only, no new wire runs or subpanels, so an electrician brings power to a new board. The search descriptions and the Power steps say no more than that. DHA does not want a safety or insurance section for now.
- Six photos of crew without hard hats, or up in a lift with no harness visible, are off the site. Their originals are still in `assets/img`; do not put them back.
- "All 50 states" is gone. DHA is licensed and insured in NY, NJ, CT and PA and works with partners in Florida and other states; the About section says so.
