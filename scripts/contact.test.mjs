import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequest } from '../functions/api/contact.ts';

const env = { CLOUDFLARE_ACCOUNT_ID: 'acct', EMAIL_API_TOKEN: 'test' };
const valid = { name: 'Ana', email: 'ana@example.com', message: 'Hello' };
const post = (body, e = env, type = 'application/json') =>
  onRequest({
    env: e,
    request: new Request('https://x.test/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': type },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  });

test('contact: rejects bad requests and never sends them', async (t) => {
  const send = t.mock.method(globalThis, 'fetch', async () => assert.fail('must not send'));
  t.mock.method(console, 'warn', () => {});
  assert.equal((await onRequest({ env, request: new Request('https://x.test/api/contact') })).status, 405);
  assert.equal((await post(valid, env, 'text/plain')).status, 415);
  assert.equal((await post('null')).status, 400);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ ...valid, email: 'a@b.co, c@d.co' })).status, 400);
  assert.equal((await post({ ...valid, message: ' ' })).status, 400);
  assert.equal((await post({ ...valid, name: 'x'.repeat(101) })).status, 400);
  assert.equal((await post({ ...valid, message: 'x'.repeat(11_000) })).status, 413);
  assert.equal((await post({ ...valid, hp_check: 'spam' })).status, 200);
  assert.equal((await post(valid, {})).status, 503);
  assert.equal(send.mock.callCount(), 0);
});

test('contact: sends to hello@flutics.com and reports failures', async (t) => {
  let answer = { success: true, result: { permanent_bounces: [] } };
  const send = t.mock.method(globalThis, 'fetch', async () => Response.json(answer));
  t.mock.method(console, 'error', () => {});
  assert.equal((await post({ ...valid, name: 'Ana\nBcc: x' })).status, 200);
  const sent = JSON.parse(send.mock.calls[0].arguments[1].body);
  assert.deepEqual(sent.to, ['hello@flutics.com']);
  assert.equal(sent.reply_to, 'ana@example.com');
  assert.ok(!sent.subject.includes('\n'));
  answer = { success: true, result: { permanent_bounces: ['hello@flutics.com'] } };
  assert.equal((await post(valid)).status, 502);
  answer = { success: false, errors: [{ code: 10208 }] };
  assert.equal((await post(valid)).status, 502);
});
