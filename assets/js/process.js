// A process page: a job that plays out in 3D, one step per scroll. Needs GSAP, ScrollTrigger and SplitText.
// Without them, without WebGL, or with reduced motion, the page is a title, the steps and their pictures.
import * as jobs from 'job-scene';
import { pager, remember } from 'pager';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const back = remember(), site = $('.build'), job = jobs[site.dataset.job];

document.fonts.ready.then(() => {
  if (!window.gsap || !document.createElement('canvas').getContext('webgl2')) { scrollTo(0, back * (document.documentElement.scrollHeight - innerHeight)); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  scrollTo(0, 0);
  const clamp = gsap.utils.clamp, mm = gsap.matchMedia();

  mm.add({ big: '(min-width:801px) and (prefers-reduced-motion:no-preference)', small: '(max-width:800px) and (prefers-reduced-motion:no-preference)' }, ctx => {
    const off = [], S = job.start(), { steps: STEPS, stops: STOPS, push: PUSH = Infinity, covered = Infinity } = job;
    let gone = false, failed = false, scene3d, dirty = true, now = -1, run = null;
    site.classList.add('live');
    const { deck, clock } = pager({ big: ctx.conditions.big, off, frame: site, stops: ['.others'] });

    const steps = $$('.step'), segs = $$('.rail i'), intro = $('.intro'), cue = $('.cue'), label = $('span', cue), says = label.textContent; cue.href = '#build';
    const words = steps.map(s => SplitText.create($('h3', s), { type: 'words,chars', mask: 'chars' }).chars);
    const rest = steps.map(s => [$('p', s), $('.recess:not(.still)', s)].filter(Boolean)), say = steps.map(s => $('.say', s));
    const show = i => {
      if (i === now) return; const old = now; now = i;
      if (steps[old]) { gsap.to(say[old], { yPercent: 101, y: 0, duration: .3, ease: 'power3.in', overwrite: true }); gsap.to(rest[old], { autoAlpha: 0, duration: .2, overwrite: true }); gsap.set(steps[old], { autoAlpha: 0, delay: .5 }); }
      if (steps[i]) {
        gsap.killTweensOf(steps[i]); gsap.set(steps[i], { autoAlpha: 1 });
        gsap.fromTo(say[i], { yPercent: 101, y: 0 }, { yPercent: 0, duration: .55, ease: 'expo.out', delay: .16, overwrite: true });
        gsap.fromTo(words[i], { yPercent: 115 }, { yPercent: 0, duration: .75, ease: 'expo.out', stagger: .025, delay: .26, overwrite: true });
        gsap.fromTo(rest[i], { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out', delay: .4, stagger: .1, overwrite: true });
      }
    };
    const title = up => gsap.to(intro, { yPercent: up ? 0 : 101, autoAlpha: up ? 1 : 0, duration: up ? .6 : .4, ease: up ? 'expo.out' : 'power3.in', delay: up ? .35 : 0, overwrite: true });

    const story = job.board(gsap, S, { stage: site, stamp: $('.stamp', site), real: $('.real', site), sheets: $$('.sheet', site) });
    const draw = () => {
      const t = story.time(); dirty = true;
      let i = STEPS.length - 1; while (i >= 0 && t < STEPS[i]) i--;
      show(i); segs.forEach((g, k) => g.style.setProperty('--f', clamp(0, 1, (t - STEPS[k]) / (Math.min(STOPS[k], PUSH) - STEPS[k]))));
    };
    // stop 0 is the title; after that every stop is a step of the job. A scroll made before the scene has loaded is kept until it has
    const play = (k, jump) => {
      title(!k); if (!scene3d && !failed) { title(true); label.textContent = k ? 'Loading' : says; return; }
      const to = k ? STOPS[k - 1] : 0, far = to - story.time(), duration = jump ? .01 : far > 0 ? clamp(.8, 6.2, far * (k > 1 ? 2 : 2.5)) : clamp(.6, 1.5, -far * .8);
      run = gsap.to(story, { time: to, duration, ease: 'sine.inOut', overwrite: true, onUpdate: draw });
    };
    const d = deck('.build', STEPS.length + 1, { tail: .5, play: k => play(k) });
    d.hurry = () => {
      if (!scene3d && !failed) return d.i > 0;
      const left = run && run.isActive() ? (run.duration() - run.time()) / run.timeScale() : 0; if (left < .6 || !d.i) return false;
      run.timeScale(run.timeScale() * left / .55); return true;
    };

    let prev = 0, avg = 16, seen = 0, calmAt = 0, before = 0, settled = false;
    const tick = () => {
      const r = scene3d && (dirty || scene3d.soft) && site.getBoundingClientRect(); if (!r || r.bottom < 0 || r.top > innerHeight || story.time() > covered) { prev = 0; return; }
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
    const ready = () => { label.textContent = says; if (d.i) play(d.i, back > 0); };
    (job.scene || jobs.createScene)($('canvas', site), S, { photo: job.photo, logo: 'assets/img/dha/DHA_Logo.png', concrete: 'assets/img/site/concrete-smooth.jpg', calm: null })
      .then(x => { if (gone) return x.dispose(); scene3d = x; dirty = true; $('canvas', site).classList.add('ready'); ready(); })
      .catch(e => { console.error('3D scene unavailable', e); if (gone) return; failed = true; ready(); });

    return () => { gone = true; off.forEach(f => f()); if (scene3d) scene3d.dispose(); label.textContent = says; cue.href = '#steps'; site.classList.remove('live'); $('canvas', site).classList.remove('ready'); gsap.set([intro, ...steps, ...say, ...rest.flat()], { clearProps: 'all' }); };
  });

  ScrollTrigger.refresh();
  if (back) scrollTo(0, back * ScrollTrigger.maxScroll(window));

  let last = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== last) { last = innerWidth; clearTimeout(window._r); window._r = setTimeout(() => location.reload(), 400); } });
});
