// The homepage. Needs GSAP, ScrollTrigger and SplitText; without them the page is still readable.
import { setUpForm } from 'quote-form';
import { pager, remember } from 'pager';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const back = remember();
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
const NUMBER = [...'845-826-5862'], dotsWide = ch => ch === '-' ? 3 : 5; // a dash is narrower than a digit, so the digits can be bigger
function drawLed() {
  const c = $('.led canvas'), W = c.clientWidth, cols = NUMBER.reduce((n, ch) => n + dotsWide(ch) + 1, -1), s = W / cols, H = s * 7, d = Math.min(devicePixelRatio || 1, 3);
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); c.style.height = H + 'px'; }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  let left = 0;
  NUMBER.forEach((real, i) => {
    const w = dotsWide(real); let ch = real;
    if (real !== '-' && led.p * NUMBER.length < i + 1) ch = led.p === 0 ? null : String(Math.floor(Math.random() * 10));
    for (let y = 0; y < 7; y++) for (let x = 0; x < w; x++) {
      const on = ch && GLYPH[ch][y * 5 + x] === '1', cx = (left + x + .5) * s, cy = (y + .5) * s;
      if (on) { g.fillStyle = 'rgba(249,114,51,.2)'; g.beginPath(); g.arc(cx, cy, s * .72, 0, 7); g.fill(); }
      g.fillStyle = on ? '#ff8a4c' : '#282420'; g.beginPath(); g.arc(cx, cy, s * .37, 0, 7); g.fill();
    }
    left += w + 1;
  });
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
  // some phone browsers change the screen height as their address bar comes and goes, so the tall sections keep the height they start with
  if (!wide.matches) { document.documentElement.style.setProperty('--vh', innerHeight / 100 + 'px'); for (const q of ['.hero-stage', '.services']) $(q).style.height = $(q).offsetHeight + 'px'; form.style.minHeight = getComputedStyle(form).minHeight; }
  fit(); drawLed();
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  scrollTo(0, 0);
  openFin(fins[0], 0);
  const mm = gsap.matchMedia();

  mm.add({ big: '(min-width:801px) and (prefers-reduced-motion:no-preference)', small: '(max-width:800px) and (prefers-reduced-motion:no-preference)' }, ctx => {
    const { big } = ctx.conditions, off = [];
    fit();
    // one scroll, one section on a wide screen. A phone scrolls as phones do: the page follows the finger and nothing is held back or covered up
    const deck = big && pager({ big, off, frame: $('.hero-stage'), stops: ['.hero-stage', '.services', '.family', '.contact'] }).deck;

    /* WELCOME: the letters on the wall light up once, and that is all that moves */
    const lit = document.createElement('div'); lit.className = 'in'; lit.setAttribute('aria-hidden', 'true');
    lit.innerHTML = `<div class="rake"></div>${$('.wall').innerHTML.replace(/<(\/?)h1/g, '<$1div')}`; $('.cast', lit).classList.add('glow'); $('.wall').append(lit);
    gsap.to([$('.rake', lit), $('.glow', lit)], { opacity: 1, duration: 1.3, delay: .35, ease: 'power1.inOut' });
    // the big logo is on the wall, so the small one in the bar waits until the wall has gone by
    ScrollTrigger.create({ trigger: '.hero-stage', start: 'top top', end: 'bottom 45%', onUpdate: t => document.body.classList.toggle('opening', t.progress < 1) });
    document.body.classList.add('opening');

    /* SKYLINES: columns stand up in front of the next section, then settle flat */
    const heights = [.34, .82, .5, 1, .28, .68, .42, .9];
    const sky = (el, flat) => { for (let i = 0; i < 8; i++) el.append(document.createElement('i')); el.classList.add('on'); gsap.fromTo(el.children, { scaleY: i => flat ? 0 : heights[i] }, { ...(flat ? { keyframes: { scaleY: i => [0, heights[i], 0] } } : { scaleY: 0 }), ease: 'none', scrollTrigger: { trigger: el.parentNode, start: () => flat ? 'top bottom' : 'top bottom+=' + el.offsetHeight, end: 'top 6%', scrub: true } }); };
    if (big) sky($('.services > .sky'), true); // they stay down until the scroll, or they would cover the welcome

    /* HEADINGS: lines rise out of the slab */
    $$('.split').forEach(h => { const s = SplitText.create(h, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: h, start: big ? 'top 82%' : 'top 92%' } }); });

    /* SERVICES: louvres swing open */
    if (big) gsap.from(fins, { rotationY: -88, duration: 1.3, ease: 'expo.out', stagger: .09, clearProps: 'transform', scrollTrigger: { trigger: '.fins', start: 'top 78%' } });
    else gsap.from(fins, { rotationX: -88, duration: 1, ease: 'expo.out', stagger: .07, clearProps: 'transform', scrollTrigger: { trigger: '.fins', start: 'top 94%' } });

    /* WORK: each scroll glides to the next windows in the wall */
    if (big) {
      const track = $('.track'), imgs = $$('.work .photo img'), left = s => $(s).getBoundingClientRect().left - track.getBoundingClientRect().left;
      const spots = [0, -(left('.w2') - innerWidth * .08), -(track.scrollWidth - document.documentElement.clientWidth)];
      gsap.set('.gallery', { overflow: 'hidden' });
      gsap.set(imgs, { xPercent: 5 });
      const work = deck('.gallery', 3, { tail: .5, play: (k, from) => {
        gsap.to(track, { x: spots[k], duration: 1.25, ease: 'power3.inOut', overwrite: 'auto' });
        gsap.to(track, { keyframes: { skewX: [0, k > from ? 3 : -3, 0] }, duration: 1.25, ease: 'none', overwrite: 'auto' });
        gsap.to(imgs, { xPercent: 5 - k * 5, duration: 1.45, ease: 'power3.inOut', overwrite: 'auto' });
      } });
      $$('.work,.track .btn').forEach((a, i) => a.addEventListener('focus', () => { $('.gallery').scrollLeft = 0; if (a.matches(':focus-visible')) work.step([0, 1, 1, 2, 2][i]); }));
    }

    /* FAMILY: hoist the slab off the photo, then pan from the truck to the scoreboard */
    if (big) sky($('.family > .sky'));
    const box = $('.hoist'), photo = $('img', box); box.classList.add('pan');
    const show = gsap.timeline({ scrollTrigger: { trigger: box, start: big ? 'top 45%' : 'top 40%' } });
    if (big) show.to('.lid', { yPercent: -106, duration: 1.5, ease: 'power3.inOut' });
    show.to(photo, { x: () => box.offsetWidth - photo.offsetWidth, duration: 3, ease: 'power2.inOut' }, big ? .7 : 0);
    gsap.from('.story p', { y: 50, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.story p', start: big ? 'top 85%' : 'top 94%' } });

    /* CONTACT: roll the digits */
    led.p = 0; drawLed();
    ScrollTrigger.create({ trigger: '.led', start: 'top 72%', once: true, onEnter: rollLed });
    $('.led').addEventListener('mouseenter', rollLed);
    gsap.fromTo('.pick label', { color: '#a8a297' }, { keyframes: { color: ['#a8a297', '#ffb58a', '#a8a297'] }, duration: .7, ease: 'none', stagger: .07, clearProps: 'color', scrollTrigger: { trigger: '.pick', start: 'top 80%' } });

    return () => { off.forEach(f => f()); lit.remove(); $$('.sky').forEach(s => { s.replaceChildren(); s.classList.remove('on'); }); document.body.classList.remove('opening'); box.classList.remove('pan'); led.p = 1; $('.led').removeEventListener('mouseenter', rollLed); drawLed(); };
  });

  ScrollTrigger.refresh();
  const mark = location.hash.length > 1 && $(location.hash);
  if (back) scrollTo(0, back * ScrollTrigger.maxScroll(window)); else if (mark) (window.dhaLand || (t => t.scrollIntoView()))(mark);

  let last = innerWidth;
  addEventListener('resize', () => { drawLed(); if (innerWidth !== last) { last = innerWidth; clearTimeout(window._r); window._r = setTimeout(() => { if (!form.dataset.busy && !form.dataset.sent) location.reload(); }, 400); } });
});
