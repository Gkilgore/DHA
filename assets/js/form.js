// The quote form. contact.php decides what is accepted; the checks here say the same things sooner and more plainly.
export const FAILED = 'Something went wrong and your request was not sent. Please call (845) 826-5862.';
export const SENT = "Thanks, we got it. We'll get back to you.";

export function problem(field, value) {
  const v = (value ?? '').trim();
  if (!v) return true;
  if (field === 'email') return !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v);
  if (field === 'message') return new TextEncoder().encode(v).length < 10;
  return false;
}

// Sends the form. A lead is counted only when the server says the email went out.
export async function submitQuote(url, data, { fetch, track }) {
  let res, text;
  try { res = await fetch(url, { method: 'POST', body: data, headers: { 'X-Requested-With': 'XMLHttpRequest' } }); text = (await res.text()).trim(); } catch { return { ok: false, message: FAILED }; }
  if (res.ok && text === 'OK') { try { track(); } catch { /* an ad blocker must not look like a failed request */ } return { ok: true, message: SENT }; }
  const plain = res.status >= 400 && res.status < 500 && text && text.length < 200 && !text.includes('<');
  return { ok: false, message: plain && [422, 429].includes(res.status) ? text : FAILED };
}

const KEY = 'dhaQuote';
export function setUpForm(form) {
  const $ = (s, r = form) => r.querySelector(s), needs = [...form.querySelectorAll('[data-need]')], note = $('#note'), button = $('.go button');
  const store = { get: () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } }, set: v => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } } };
  form.noValidate = true;
  const check = box => { const f = $('[required]', box), bad = problem(f.name, new FormData(form).get(f.name)); box.classList.toggle('bad', bad); f.toggleAttribute('aria-invalid', bad); if (bad) f.setAttribute('aria-invalid', 'true'); return !bad; };
  needs.forEach((box, i) => {
    const p = document.createElement('p'); p.className = 'err'; p.id = 'err' + i; p.textContent = box.dataset.need; box.append(p);
    $('[required]', box).setAttribute('aria-describedby', p.id);
    box.addEventListener('input', () => box.classList.contains('bad') && check(box));
  });

  // what was typed survives a page reload; a link from a service page picks that service
  const pick = v => { const r = [...form.elements.project_type].find(x => x.value === v); if (r) { r.checked = true; r.closest('label').hidden = false; } };
  const draft = store.get(); for (const n of ['name', 'email', 'organization', 'message']) if (draft[n]) form.elements[n].value = draft[n];
  pick(draft.project_type); pick(new URLSearchParams(location.search).get('selection'));
  form.addEventListener('input', () => { const d = Object.fromEntries(new FormData(form)); delete d.website; store.set(d); if (!form.dataset.busy) { note.textContent = ''; delete form.dataset.sent; } });

  form.addEventListener('submit', async e => {
    e.preventDefault(); if (form.dataset.busy) return;
    const bad = needs.filter(b => !check(b)); if (bad[0]) { note.textContent = ''; $('[required]', bad[0]).focus(); return; }
    form.dataset.busy = '1'; button.setAttribute('aria-disabled', 'true'); note.textContent = 'Sending…';
    const r = await submitQuote(form.action, new FormData(form), { fetch: (...a) => window.fetch(...a), track: () => window.gtag('event', 'conversion', { send_to: 'AW-11479996666/el-5CNndjowZEPqxi-Iq' }) });
    delete form.dataset.busy; button.removeAttribute('aria-disabled');
    if (r.ok) { form.reset(); store.set(null); form.dataset.sent = '1'; }
    note.textContent = r.message;
  });
}
