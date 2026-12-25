// The homepage. Needs GSAP, ScrollTrigger and SplitText; without them the page is still readable.
import { createScene, storyboard, startState, STEPS, PUSH, PHOTO, STOPS } from 'build-scene';
import { setUpForm } from 'quote-form';
import { gestures } from 'gesture';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
history.scrollRestoration = 'manual';
const spot = { get: () => { try { return +sessionStorage.dhaSpot || 0; } catch { return 0; } }, set: v => { try { sessionStorage.dhaSpot = v; } catch { /* private mode */ } } };
const nav = performance.getEntriesByType('navigation')[0], back = nav && nav.type !== 'navigate' ? spot.get() : 0;
addEventListener('pagehide', () => { spot.set(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); });
const form = $('form'); setUpForm(form);
// the phone's Call / Get a quote bar steps aside while the form is on screen
new IntersectionObserver(([e]) => $('.callbar').classList.toggle('away', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe($('.contact'));

/* The logo is as big as the space above the welcome allows; the line under it runs the full width */
function fit() {
  const h = $('.wall > .cast'), stage = $('.hero-stage'), mark = $('.mark', h), sub = $('.sub', h), phone = matchMedia('(max-width:800px)').matches;
  const left = parseFloat(getComputedStyle(h).left), w = stage.clientWidth - 2 * left, room = stage.offsetHeight - parseFloat(getComputedStyle(h).top) - $('.foot').offsetHeight - 24;
  sub.style.fontSize = '100px'; sub.style.fontSize = Math.min(100 * w / sub.getBoundingClientRect().width, room * (phone ? .16 : .2)) + 'px';
  mark.style.width = Math.max(120, Math.min(w, (room - sub.offsetHeight - parseFloat(getComputedStyle(sub).marginTop)) * mark.viewBox.baseVal.width / mark.viewBox.baseVal.height)) + 'px';
}

/* LED phone number, drawn dot by dot like a real board */
const GLYPH = {0:'0111010001100111010111001100010111 0',1:'00100011000010000100001000010001110',2:'01110100010000100010001000100011111',3:'11111000100010000010000011000101110',4:'00010001100101010010111110001000010',5:'11111100001111000001000011000101110',6:'00110010001000011110100011000101110',7:'11111000010001000100010000100001000',8:'01110100011000101110100011000101110',9:'01110100011000101111000010001001100','-':'00000000000000011111000000000000000'};
for (const k in GLYPH) GLYPH[k] = GLYPH[k].replace(' ', '');
const led = { p: 1 };
function drawLed() {
  const c = $('.led canvas'), W = c.clientWidth, narrow = W < 700;
  const rows = narrow ? ['845-', '826-5862'] : ['845-826-5862'];
  const cols = Math.max(...rows.map(r => r.length)) * 6 - 1, s = W / cols, H = s * (rows.length * 9 - 2), d = Math.min(devicePixelRatio || 1, 2);
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); c.style.height = H + 'px'; }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  const total = rows.join('').length; let n = 0;
  rows.forEach((row, ry) => { for (let i = 0; i < cols / 6; i++) {
    const real = row[i], idx = real ? n++ : -1; let ch = real;
    if (real && real !== '-' && led.p * total < idx + 1) ch = led.p === 0 ? null : String(Math.floor(Math.random() * 10));
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
      const on = ch && GLYPH[ch][y * 5 + x] === '1', cx = (i * 6 + x + .5) * s, cy = (ry * 9 + y + .5) * s;
      if (on) { g.fillStyle = 'rgba(249,114,51,.2)'; g.beginPath(); g.arc(cx, cy, s * .72, 0, 7); g.fill(); }
      g.fillStyle = on ? '#ff8a4c' : '#282420'; g.beginPath(); g.arc(cx, cy, s * .37, 0, 7); g.fill();
    }
  } });
}
const rollLed = () => gsap.fromTo(led, { p: 0 }, { p: 1, duration: 1.7, ease: 'none', overwrite: true, onUpdate: drawLed });

/* Services: hover or focus opens a fin; on a phone a tap opens it and a second tap follows the link */
const fins = $$('.fin');
const wide = matchMedia('(min-width:801px)');
function openFin(f, t = .8) {
  fins.forEach(x => x.classList.toggle('on', x === f));
  if (window.gsap) gsap.to(fins, { flexGrow: (i, x) => x === f ? (wide.matches ? 5.2 : 4.2) : 1, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : t, ease: 'expo.out', overwrite: 'auto' });
}
fins.forEach(f => {
  let shut = false; f.addEventListener('pointerdown', () => { shut = !f.classList.contains('on'); });
  f.addEventListener('mouseenter', () => wide.matches && openFin(f)); f.addEventListener('focusin', () => openFin(f));
  f.addEventListener('click', e => { if (shut && !wide.matches) { e.preventDefault(); openFin(f); } shut = false; });
});

document.fonts.ready.then(() => {
  fit(); drawLed();
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  scrollTo(0, 0);
  const webgl = !!document.createElement('canvas').getContext('webgl2');
  openFin(fins[0], 0);
  const mm = gsap.matchMedia();

  mm.add({ big: '(min-width:801px) and (prefers-reduced-motion:no-preference)', small: '(max-width:800px) and (prefers-reduced-motion:no-preference)' }, ctx => {
    const { big } = ctx.conditions, off = [], clamp = gsap.utils.clamp;
    const on = (type, fn, o) => { addEventListener(type, fn, o); off.push(() => removeEventListener(type, fn, o)); };
    fit();

    /* ONE SCROLL, ONE STEP. The page is a list of places: every step of a "deck" (a pinned section with stops) and
       the top of every other section. A wheel flick, swipe or arrow key goes to the next place. Sections taller than
       the screen scroll normally until their edge. Dragging the scrollbar works too: every place has a real position. */
    const decks = []; let gone = false, locked = 0, lastT = 0, coast = 180, ride = null;
    const clock = () => performance.now(), tall = () => site.offsetHeight || innerHeight; // the stage's height, which stays put when a phone's address bar comes and goes
    let beat = clock(), frozen = 0, seen = 0; const pulse = n => { if (n - beat > 50) frozen += n - beat; beat = n; raf = requestAnimationFrame(pulse); }; let raf = requestAnimationFrame(pulse); off.push(() => cancelAnimationFrame(raf));
    const busy = () => { const now = frozen + Math.max(0, clock() - beat - 50), b = now - seen; seen = now; return b; };
    function deck(trigger, n, { gap = .35, tail = 0, play }) {
      const d = { n, i: 0, el: $(trigger), pos: k => d.st.start + 2 + k * gap * tall(),
        go(k, hold = 900) { if (k === d.i) return; const from = d.i; d.i = k; locked = clock() + hold; play(k, from); },
        step(k) { d.go(k); scrollTo(0, d.pos(d.i)); } };
      d.st = ScrollTrigger.create({ trigger, start: 'top top', end: () => '+=' + (((n - 1) * gap + tail) * tall() + 4), pin: true,
        onEnter: () => { if (!ride) locked = Math.max(locked, clock() + 500); },
        onUpdate: t => {
          const y = t.scroll(), k = clamp(0, n - 1, Math.round((y - t.start - 2) / (gap * tall())));
          if (k === d.i) return;
          if (!ride && clock() - lastT < coast) { if (coast > 1000) lastT = clock(); if (y < d.pos(n - 1) + 4) scrollTo(0, d.pos(d.i)); } else d.go(k);
        },
        onLeave: () => d.go(n - 1, 0), onLeaveBack: () => d.go(0, 0) });
      decks.push(d); return d;
    }
    const here = () => decks.find(d => scrollY >= d.st.start - 1 && scrollY <= d.pos(d.n - 1) + 4);

    let places = [];
    const chart = () => {
      const flat = [...(webgl ? [] : ['.hero-stage', '.build']), '.services', ...(big ? [] : ['.gallery']), '.family', '.contact'].map(q => {
        const r = $(q).getBoundingClientRect(), y = Math.round(r.top + scrollY), over = r.height - innerHeight;
        return { y, last: q === '.contact', end: over > 24 ? y + over : y };
      });
      places = decks.flatMap(d => Array.from({ length: d.n }, (_, k) => ({ y: d.pos(k), end: d.pos(k), d, k }))).concat(flat).sort((a, b) => a.y - b.y);
    };
    ScrollTrigger.addEventListener('refresh', chart); off.push(() => ScrollTrigger.removeEventListener('refresh', chart));
    const endOf = p => p.last ? ScrollTrigger.maxScroll(window) : p.end;
    // what one flick should do from here: a place to go to, { room } to scroll normally, or nothing at the ends of the page
    function ahead(way) {
      const y = scrollY, d = here(); let i = d ? places.findIndex(p => p.d === d && p.k === d.i) : places.findIndex(p => y >= p.y - 3 && y <= endOf(p) + 3);
      if (i < 0) return way > 0 ? places.find(p => p.y > y) : places.findLast(p => endOf(p) < y);
      const room = d ? 0 : way > 0 ? endOf(places[i]) - y : y - places[i].y;
      return room > 3 ? { room } : places[i + way];
    }
    function travel(p, way) {
      const d = here(); if (way > 0 && d && d.hurry && d.hurry()) { locked = clock() + 750; return; } // still playing: finish this step first, so two steps never run together
      if (d && p.d === d) return d.step(p.k);
      const at = { y: scrollY }, to = way > 0 ? p.y : endOf(p);
      ride = gsap.to(at, { y: to, duration: clamp(.75, 1.45, .45 + Math.abs(to - at.y) / innerHeight * .6), ease: 'power2.inOut',
        onUpdate: () => { scrollTo(0, at.y); ScrollTrigger.update(); }, onComplete: () => { ride = null; locked = clock() + 250; } });
    }
    off.push(() => ride && ride.kill());

    // spent: this scroll action has already moved the page a step. Its glide can be long, and must not move it again
    const isNew = gestures(); let spent = '';
    on('wheel', e => {
      if (e.ctrlKey || !e.deltaY) return;
      const delta = e.deltaY * (e.deltaMode ? 30 : 1), size = Math.abs(delta), way = Math.sign(delta), t = clock();
      if (isNew(e.timeStamp, delta, busy())) spent = '';
      lastT = t; coast = 300;
      const stop = () => { if (e.cancelable) e.preventDefault(); };
      if (ride) { spent = 'step'; return stop(); }
      const p = ahead(way); if (!p) return;
      if (p.room) {
        if (spent === 'step') return stop(); // what is left of the flick that brought us here
        spent = 'scroll'; if (size >= p.room) { stop(); scrollTo(0, scrollY + way * p.room); }
        return;
      }
      stop(); const d = here();
      if (!spent && t > locked) { spent = 'step'; travel(p, way); return; }
      spent ||= 'step'; if (d && Math.abs(scrollY - d.pos(d.i)) > 1) scrollTo(0, d.pos(d.i));
    }, { passive: false });

    let tx = 0, ty = 0, used = false, free = false;
    on('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; used = free = false; }, { passive: true });
    on('touchmove', e => {
      lastT = clock(); coast = 1500; const stop = () => { if (e.cancelable) e.preventDefault(); };
      if (ride || used) return stop();
      if (free || e.touches.length > 1 || document.activeElement.closest('form')) return;
      const dy = ty - e.touches[0].clientY, way = Math.sign(dy);
      if (!big && !here() && e.target.closest('.track') && Math.abs(tx - e.touches[0].clientX) > Math.abs(dy)) { free = true; return; } // sideways through the photos
      if (!way) { if (here()) stop(); return; } // a swipe that starts out sideways
      const p = ahead(way); if (!p || p.room) { free = true; return; }
      stop(); if (Math.abs(dy) > 24 && clock() > locked - 500) { used = true; travel(p, way); }
    }, { passive: false });

    const KEYS = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
    on('keydown', e => {
      let way = KEYS[e.key]; if (!way || e.repeat && here() && (e.preventDefault(), true) || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,textarea,select' + (e.key === ' ' ? ',a,button' : ''))) return;
      if (e.shiftKey) way = -way;
      const p = ride ? null : ahead(way); if (!ride && (!p || p.room)) return;
      e.preventDefault(); if (p && clock() > locked - 400) travel(p, way);
    });

    const land = t => { const d = decks.find(x => x.el === t); if (ride) { ride.kill(); ride = null; } scrollTo(0, t.id === 'top' ? 0 : d ? d.pos(1) : t.getBoundingClientRect().top + scrollY); };
    window.dhaLand = land;
    on('click', e => { const a = e.target.closest('a[href^="#"]'), t = a && $(a.getAttribute('href')); if (t) { e.preventDefault(); land(t); } });

    /* HERO: cut the wall into slabs, slam them in, switch the letters on. One scroll splits it open. */
    const stage = $('.hero-stage'), wall = $('.wall'), count = big ? 5 : 3, W = stage.clientWidth;
    const slabs = Array.from({ length: count }, (_, i) => {
      const s = document.createElement('div'); s.className = 'slab'; s.setAttribute('aria-hidden', 'true');
      s.style.cssText = `left:${i * 100 / count}%;width:${100 / count + .05}%`;
      s.innerHTML = `<div class="face"><div class="in boards" style="left:-${i * W / count}px;width:${W}px"><div class="rake"></div>${wall.innerHTML.replace(/<(\/?)h1/g, '<$1div')}</div></div>`;
      const t = $('.in .cast', s); t.style.cssText = 'position:absolute;left:var(--pad);top:' + getComputedStyle($('.cast', wall)).top;
      const lit = t.cloneNode(true); lit.classList.add('glow'); t.after(lit);
      [0, 1].forEach(low => { const h = document.createElement('i'); h.className = 'tie'; h.style.left = 'calc(50% - 10px)'; h.style[low ? 'bottom' : 'top'] = low ? '24vh' : (big ? '96px' : '74px'); $('.face', s).append(h); });
      stage.insertBefore(s, $('.foot')); return s;
    });
    wall.classList.add('vh'); document.body.classList.add('opening');
    const faces = slabs.map(s => $('.face', s)), lights = $$('.rake,.glow', stage);
    const intro = gsap.timeline()
      .set(lights, { willChange: 'opacity' })
      .from(faces, { yPercent: i => i % 2 ? 101 : -101, duration: .85, ease: 'power3.in', stagger: { each: .1, from: 'center' } })
      .fromTo(stage, { y: 12 }, { y: 0, duration: .7, ease: 'elastic.out(1.4,.22)', clearProps: 'transform', immediateRender: false }, '>-.05')
      .from('.foot', { yPercent: 100, duration: .7, ease: 'expo.out' }, '<')
      .to(lights, { keyframes: { opacity: [0, .9, .15, .8, .3, 1] }, duration: .75, ease: 'none' }, '<.25')
      .set(lights, { willChange: 'auto' });

    // the wall splits straight open onto the job site. Once it is out of the way its links can't be tabbed to
    const split = gsap.timeline({ paused: true, onComplete: () => gsap.set(stage, { autoAlpha: 0 }), onReverseComplete: () => closed() })
      .fromTo('.foot', { y: 0 }, { y: () => $('.foot').offsetHeight + 20, duration: .3, ease: 'power2.in' }, 0)
      .to(slabs, { yPercent: i => i % 2 ? 108 : -108, duration: 1.15, ease: 'power3.inOut', stagger: { each: .07, from: 'center' } }, .08);
    let closed = () => {};
    const wallOpen = open => { document.body.classList.toggle('opening', !open); intro.progress(1); if (open) split.timeScale(1).play(); else { gsap.set(stage, { autoAlpha: 1 }); split.timeScale(1.5).reverse(); } };
    // the 3D set-up is heavy, so it waits for a moment when nothing on screen is moving
    const calm = new Promise(done => { const look = () => { if (gone) return; intro.isActive() || split.isActive() ? gsap.delayedCall(.15, look) : done(); }; gsap.delayedCall(.3, look); });

    /* THE BUILD: a 3D job site that assembles itself, one step per scroll */
    const S = startState(), site = $('.build'), steps = $$('.step'), segs = $$('.rail i'); let scene3d, dirty = true;
    let now = -2;
    if (webgl) {
      site.classList.add('live'); site.append(stage);
      const words = steps.map(s => SplitText.create($('h3', s), { type: 'words,chars', mask: 'chars' }).chars);
      const rest = steps.map(s => [$('p', s), $('.recess', s)].filter(Boolean)), say = steps.map(s => $('.say', s));
      const show = i => {
        i = Math.min(i, steps.length - 1); // the last step's words stay up over the finished photo
        if (i === now) return; const old = now; now = i;
        if (steps[old]) { gsap.to(say[old], { yPercent: 101, y: 0, duration: .3, ease: 'power3.in', overwrite: true }); gsap.to(rest[old], { autoAlpha: 0, duration: .2, overwrite: true }); gsap.set(steps[old], { autoAlpha: 0, delay: .5 }); }
        if (steps[i]) {
          gsap.killTweensOf(steps[i]); gsap.set(steps[i], { autoAlpha: 1 });
          gsap.fromTo(say[i], { yPercent: 101, y: 0 }, { yPercent: 0, duration: .55, ease: 'expo.out', delay: .16, overwrite: true });
          gsap.fromTo(words[i], { yPercent: 115 }, { yPercent: 0, duration: .75, ease: 'expo.out', stagger: .025, delay: .26, overwrite: true });
          gsap.fromTo(rest[i], { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out', delay: .4, stagger: .1, overwrite: true });
        }
      };
      const story = storyboard(gsap, S, site, $('.stamp'), $('.real'), $$('.sheet'));
      const draw = () => {
        const t = story.time(); dirty = true;
        let i = STEPS.length - 1; while (i > 0 && t < STEPS[i]) i--;
        show(i); segs.forEach((g, k) => g.style.setProperty('--f', clamp(0, 1, (t - STEPS[k]) / (Math.min(STOPS[k], PUSH) - STEPS[k]))));
      };
      let run; const play = (k, wait) => { const far = STOPS[k] - story.time(), duration = far > 0 ? clamp(.8, 6.2, far * (k ? 2 : 3.2)) : clamp(.6, 1.5, -far * .8); run = gsap.to(story, { time: STOPS[k], duration, delay: wait, ease: 'sine.inOut', overwrite: true, onUpdate: draw }); };
      // stop 0 is the welcome wall; stops 1 to 6 are the steps of the job
      closed = () => { gsap.killTweensOf(story); story.time(0); draw(); show(-1); };
      const job = deck('.build', 7, { tail: .5, play: (k, from) => { if (!k) { if (run) run.kill(); run = null; return wallOpen(false); } if (!from) wallOpen(true); play(k - 1, from ? 0 : .45); } });
      job.hurry = () => { const left = run && run.isActive() ? (run.duration() - run.time()) / run.timeScale() : 0; if (left < .6) return false; run.timeScale(run.timeScale() * left / .55); return true; };

      let prev = 0, avg = 16, seen = 0, calmAt = 0, before = 0, settled = false;
      const tick = () => {
        const r = scene3d && (dirty || scene3d.soft) && site.getBoundingClientRect(); if (!r || r.bottom < 0 || r.top > innerHeight || story.time() > PHOTO) { prev = 0; return; }
        const t = clock();
        if (!dirty) { prev = 0; if (t > calmAt) scene3d.apply(true); return; }
        dirty = false; calmAt = t + 110;
        if (prev && t - prev < 120) { avg += (t - prev - avg) * .12;
          // too slow: draw a little softer. If that doesn't help, the browser is holding the frame rate down (battery saver), so go back to sharp
          if (!settled && ++seen > 24 && avg > 21) { if (before && avg > before * .9) { scene3d.restore(); settled = true; } else { before = avg; scene3d.slower(); } seen = 0; }
        }
        prev = t; dirty = scene3d.apply();
      };
      gsap.ticker.add(tick); off.push(() => gsap.ticker.remove(tick));
      createScene($('canvas', site), S, { photo: 'assets/img/site/flag.jpg', logo: 'assets/img/dha/DHA_Logo.png', concrete: 'assets/img/site/concrete-smooth.jpg', calm })
        .then(x => { if (gone) return x.dispose(); scene3d = x; dirty = true; $('canvas', site).classList.add('ready'); }).catch(e => console.error('3D scene unavailable', e));
    }

    /* SKYLINES: columns stand up in front of the next section, then settle flat */
    const heights = [.34, .82, .5, 1, .28, .68, .42, .9];
    const sky = (el, flat) => { for (let i = 0; i < (big ? 8 : 5); i++) el.append(document.createElement('i')); el.classList.add('on'); gsap.fromTo(el.children, { scaleY: i => flat ? 0 : heights[i] }, { ...(flat ? { keyframes: { scaleY: i => [0, heights[i], 0] } } : { scaleY: 0 }), ease: 'none', scrollTrigger: { trigger: el.parentNode, start: () => flat ? 'top bottom' : 'top bottom+=' + el.offsetHeight, end: 'top 6%', scrub: true } }); };
    sky($('.services > .sky'));

    /* HEADINGS: lines rise out of the slab */
    $$('.split').forEach(h => { const s = SplitText.create(h, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: h, start: 'top 82%' } }); });

    /* SERVICES: louvres swing open */
    if (big) gsap.from(fins, { rotationY: -88, duration: 1.3, ease: 'expo.out', stagger: .09, clearProps: 'transform', scrollTrigger: { trigger: '.fins', start: 'top 78%' } });
    else gsap.from(fins, { rotationX: -88, duration: 1, ease: 'expo.out', stagger: .07, clearProps: 'transform', scrollTrigger: { trigger: '.fins', start: 'top 70%' } });

    /* WORK: each scroll glides to the next windows in the wall */
    if (big) {
      const track = $('.track'), imgs = $$('.work .recess img'), left = s => $(s).getBoundingClientRect().left - track.getBoundingClientRect().left;
      const spots = [0, -(left('.w2') - innerWidth * .08), -(track.scrollWidth - document.documentElement.clientWidth)];
      gsap.set('.gallery', { overflow: 'hidden' });
      gsap.set(imgs, { xPercent: 5 });
      const work = deck('.gallery', 3, { tail: .5, play: (k, from) => {
        gsap.to(track, { x: spots[k], duration: 1.25, ease: 'power3.inOut', overwrite: 'auto' });
        gsap.to(track, { keyframes: { skewX: [0, k > from ? 3 : -3, 0] }, duration: 1.25, ease: 'none', overwrite: 'auto' });
        gsap.to(imgs, { xPercent: 5 - k * 5, duration: 1.45, ease: 'power3.inOut', overwrite: 'auto' });
      } });
      $$('.work,.track .btn').forEach((a, i) => a.addEventListener('focus', () => { $('.gallery').scrollLeft = 0; if (a.matches(':focus-visible')) work.step([0, 1, 1, 2, 2][i]); }));
    } else gsap.from('.work .recess', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut', stagger: .12, scrollTrigger: { trigger: '.gallery', start: 'top 45%' } });

    /* FAMILY: hoist the slab off the photo, then pan from the truck to the scoreboard */
    sky($('.family > .sky'), !big); // on a phone they stay down until the swipe, or they would cover the All projects button
    const box = $('.hoist'), photo = $('img', box); box.classList.add('pan');
    gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 45%' } })
      .to('.lid', { yPercent: -106, duration: 1.5, ease: 'power3.inOut' })
      .to(photo, { x: () => box.offsetWidth - photo.offsetWidth, duration: 3, ease: 'power2.inOut' }, .7);
    gsap.from('.story p', { y: 50, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.story p', start: 'top 85%' } });

    /* CONTACT: roll the digits */
    led.p = 0; drawLed();
    ScrollTrigger.create({ trigger: '.led', start: 'top 72%', once: true, onEnter: rollLed });
    $('.led').addEventListener('mouseenter', rollLed);
    gsap.fromTo('.pick label', { color: '#a8a297' }, { keyframes: { color: ['#a8a297', '#ffb58a', '#a8a297'] }, duration: .7, ease: 'none', stagger: .07, clearProps: 'color', scrollTrigger: { trigger: '.pick', start: 'top 80%' } });

    return () => { gone = true; off.forEach(f => f()); if (scene3d) scene3d.dispose(); slabs.forEach(s => s.remove()); $$('.sky').forEach(s => { s.replaceChildren(); s.classList.remove('on'); }); wall.classList.remove('vh'); document.body.classList.remove('opening'); site.classList.remove('live'); $('.hero').append(stage); gsap.set(stage, { clearProps: 'all' }); box.classList.remove('pan'); led.p = 1; $('.led').removeEventListener('mouseenter', rollLed); drawLed(); };
  });

  ScrollTrigger.refresh();
  const mark = location.hash.length > 1 && $(location.hash);
  if (back) scrollTo(0, back * ScrollTrigger.maxScroll(window)); else if (mark) (window.dhaLand || (t => t.scrollIntoView()))(mark);

  let last = innerWidth;
  addEventListener('resize', () => { drawLed(); if (innerWidth !== last) { last = innerWidth; clearTimeout(window._r); window._r = setTimeout(() => { if (!form.dataset.busy && !form.dataset.sent) location.reload(); }, 400); } });
});
