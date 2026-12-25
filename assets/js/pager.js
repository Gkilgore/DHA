// One scroll, one step: shared by the homepage and the process pages. Needs GSAP and ScrollTrigger on the page.
import { gestures } from 'gesture';
const $ = s => document.querySelector(s);

/* Going back to a page, or reloading it, returns to the same place. Gives how far down that was, 0 to 1 */
export function remember() {
  history.scrollRestoration = 'manual';
  const key = 'dhaSpot' + location.pathname, nav = performance.getEntriesByType('navigation')[0];
  let was = 0; try { was = +sessionStorage[key] || 0; } catch { /* private mode */ }
  addEventListener('pagehide', () => { try { sessionStorage[key] = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); } catch { /* private mode */ } });
  return nav && nav.type !== 'navigate' ? was : 0;
}

/* big: a wide screen. off: a list that collects what to undo. frame: an element exactly one screen tall.
   stops: the ordinary sections a scroll lands on, in order; from the top of the last one the page scrolls freely */
export function pager({ big, off, frame, stops }) {
  const clamp = gsap.utils.clamp, on = (type, fn, o) => { addEventListener(type, fn, o); off.push(() => removeEventListener(type, fn, o)); };

  /* ONE SCROLL, ONE STEP. The page is a list of places: every step of a "deck" (a pinned section with stops) and
     the top of every other section. A wheel flick, swipe or arrow key goes to the next place. Sections taller than
     the screen scroll normally until their edge. Dragging the scrollbar works too: every place has a real position. */
  const decks = []; let locked = 0, lastT = -1e9, coast = 180, ride = null;
  const clock = () => performance.now(), tall = () => frame.offsetHeight || innerHeight; // the stage's height, which stays put when a phone's address bar comes and goes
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
    const flat = stops.map((q, i) => {
      const r = $(q).getBoundingClientRect(), y = Math.round(r.top + scrollY), over = r.height - innerHeight;
      return { y, last: i === stops.length - 1, end: over > 24 ? y + over : y };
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
  return { deck, clock };
}
