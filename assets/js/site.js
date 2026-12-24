// Shared by every page: phone menu, board lines, photo viewer, archive filters.
// Without this script the menu still opens, photos still open and every archive photo is shown.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');

const menu = $('.menu');
if (menu) {
  menu.addEventListener('click', e => { if (e.target.closest('nav a')) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  document.addEventListener('focusin', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
}

const lines = $$('.lines li');
if (lines.length && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  lines.forEach(l => l.classList.add('off'));
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.replace('off', 'lit'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -22% 0px' });
  lines.forEach(l => seen.observe(l));
  // the last line can sit too low on a tall screen to ever cross the mark
  addEventListener('scroll', () => { if (scrollY + innerHeight > document.documentElement.scrollHeight - 80) lines.forEach(l => l.classList.remove('off')); }, { passive: true });
}

const photos = $$('a[data-photo]');
if (photos.length && window.HTMLDialogElement) {
  const box = document.createElement('dialog'); box.className = 'viewer'; box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = '<img alt=""><div><p aria-live="polite"></p><button type="button">Back</button><button type="button">Next</button><button type="button">Close</button></div>';
  document.body.append(box);
  const [back, next, close] = $$('button', box), img = $('img', box); let set = [], i = 0;
  const show = k => { i = (k + set.length) % set.length; const a = set[i], alt = $('img', a).alt; img.removeAttribute('src'); img.src = a.href; img.alt = alt; $('p', box).textContent = alt; };
  photos.forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); set = $$('a[data-photo]', a.parentNode).filter(x => !x.hidden); back.hidden = next.hidden = set.length < 2; show(set.indexOf(a)); box.showModal(); next.hidden ? close.focus() : next.focus();
  }));
  back.onclick = () => show(i - 1); next.onclick = () => show(i + 1); close.onclick = () => box.close();
  box.addEventListener('click', e => { if (e.target === box || e.target === img && (e.offsetY < 0)) box.close(); });
  box.addEventListener('close', () => set[i] && set[i].focus());
  box.addEventListener('keydown', e => { if (set.length < 2) return; if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  let x0 = 0; box.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : NaN; }, { passive: true });
  box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (set.length > 1 && Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1)); });
}

const filters = $$('.filters button');
if (filters.length) {
  const tiles = $$('.tiles a'), more = $('.more'), STEP = 24; let type = '', shown = STEP;
  const draw = () => {
    const hits = tiles.filter(t => !type || t.dataset.type === type); tiles.forEach(t => { t.hidden = true; }); hits.slice(0, shown).forEach(t => { t.hidden = false; });
    filters.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === type)); more.hidden = hits.length <= shown;
  };
  filters.forEach(b => b.addEventListener('click', () => { type = b.dataset.filter; shown = STEP; draw(); }));
  more.addEventListener('click', () => { const from = shown; shown += STEP; draw(); const t = tiles.filter(x => !x.hidden)[from]; if (t) t.focus({ preventScroll: true }); });
  const want = new URLSearchParams(location.search).get('filter');
  if (filters.some(b => b.dataset.filter && b.dataset.filter === want)) { type = want; requestAnimationFrame(() => $('.archive').scrollIntoView()); }
  draw();
}
