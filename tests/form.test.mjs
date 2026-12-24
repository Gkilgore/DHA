import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { problem, submitQuote, FAILED, SENT } from '../assets/js/form.js';

const send = async (status, body) => { let leads = 0; const r = await submitQuote('x', null, { fetch: async () => { if (status === 0) throw new Error('offline'); return new Response(body, { status }); }, track: () => { leads++; } }); return { ...r, leads }; };

test('a sent request counts one lead', async () => assert.deepEqual(await send(200, 'OK'), { ok: true, message: SENT, leads: 1 }));
test('limits show the message from the server and count nothing', async () => {
  for (const [s, m] of [[429, 'Too many submissions. Please try again later.'], [422, 'Please provide a valid email address.']]) assert.deepEqual(await send(s, m), { ok: false, message: m, leads: 0 });
});
test('any other failure says to call', async () => {
  for (const [s, b] of [[500, '<h1>Error</h1>'], [404, 'Not found'], [403, '<html>'], [200, 'Could not instantiate mail function.'], [0, '']]) assert.deepEqual(await send(s, b), { ok: false, message: FAILED, leads: 0 });
});
test('a blocked tracker does not turn a sent request into a failure', async () => {
  const r = await submitQuote('x', null, { fetch: async () => new Response('OK'), track: () => { throw new Error('blocked'); } }); assert.equal(r.ok, true);
});
test('checks agree with contact.php', () => {
  assert.ok(problem('organization', ' ')); assert.ok(problem('message', 'too short')); assert.ok(!problem('message', '0123456789'));
  assert.ok(problem('email', 'a@b')); assert.ok(!problem('email', 'ad@school.k12.nj.us'));
  const php = fs.readFileSync(new URL('../contact.php', import.meta.url), 'utf8'), html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const m of html.matchAll(/name="project_type" value="([^"]+)"/g)) assert.ok(php.includes(`'${m[1]}'`), m[1]);
  for (const n of ['name', 'email', 'organization', 'project_type', 'message', 'website']) assert.match(html, new RegExp(`name="${n}"`));
});
