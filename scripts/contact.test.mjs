import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequest } from '../functions/api/contact.ts';

const env = { CLOUDFLARE_ACCOUNT_ID: 'acct', EMAIL_API_TOKEN: 'test' };
const valid = { name: 'Ana', email: 'ana@example.com', message: 'Hello' };

function memoryCache() {
  const store = new Map();
  return {
    async match(key) {
      return store.get(key)?.clone();
    },
    async put(key, res) {
      store.set(key, res);
    },
  };
}

function stubCaches(t, cache) {
  const prev = globalThis.caches;
  globalThis.caches = { default: cache };
  t.after(() => {
    if (prev === undefined) delete globalThis.caches;
    else globalThis.caches = prev;
  });
}

const post = (body, e = env, type = 'application/json', ip = '203.0.113.10') =>
  onRequest({
    env: e,
    request: new Request('https://x.test/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': type, 'CF-Connecting-IP': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  });

test('contact: rejects bad requests and never sends them', async (t) => {
  const cache = memoryCache();
  stubCaches(t, cache);
  const send = t.mock.method(globalThis, 'fetch', async () => assert.fail('must not send'));
  t.mock.method(console, 'warn', () => {});
  let ipSeq = 1;
  const ip = () => `198.51.100.${ipSeq++}`;
  assert.equal((await onRequest({ env, request: new Request('https://x.test/api/contact') })).status, 405);
  assert.equal((await post(valid, env, 'text/plain')).status, 415);
  assert.equal((await post('null', env, 'application/json', ip())).status, 400);
  assert.equal((await post('{', env, 'application/json', ip())).status, 400);
  assert.equal((await post({ ...valid, email: 'a@b.co, c@d.co' }, env, 'application/json', ip())).status, 400);
  assert.equal((await post({ ...valid, message: ' ' }, env, 'application/json', ip())).status, 400);
  assert.equal((await post({ ...valid, name: 'x'.repeat(101) }, env, 'application/json', ip())).status, 400);
  assert.equal((await post({ ...valid, message: 'x'.repeat(11_000) }, env, 'application/json', ip())).status, 413);
  assert.equal((await post({ ...valid, hp_check: 'spam' }, env, 'application/json', ip())).status, 200);
  assert.equal((await post(valid, {}, 'application/json', ip())).status, 503);
  assert.equal(send.mock.callCount(), 0);
});

test('contact: sends to hello@flutics.com and reports failures', async (t) => {
  const cache = memoryCache();
  stubCaches(t, cache);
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

test('contact: rate limit blocks the 6th post and Retry-After', async (t) => {
  const cache = memoryCache();
  stubCaches(t, cache);
  const send = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: true, result: { permanent_bounces: [] } }),
  );
  t.mock.method(console, 'warn', () => {});

  for (let i = 0; i < 5; i++) assert.equal((await post({ ...valid, message: `m${i}` })).status, 200);
  assert.equal(send.mock.callCount(), 5);

  const blocked = await post(valid);
  assert.equal(blocked.status, 429);
  assert.match(blocked.headers.get('Retry-After') ?? '', /^\d+$/);
  const err = await blocked.json();
  assert.equal(err.error, 'Too many messages, try again later');
  assert.equal(send.mock.callCount(), 5);
});

test('contact: rate limit is per IP', async (t) => {
  const cache = memoryCache();
  stubCaches(t, cache);
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: true, result: { permanent_bounces: [] } }),
  );
  t.mock.method(console, 'warn', () => {});

  for (let i = 0; i < 5; i++) assert.equal((await post(valid, env, 'application/json', '203.0.113.10')).status, 200);
  assert.equal((await post(valid, env, 'application/json', '203.0.113.11')).status, 200);
});

test('contact: rate limit window ends after ten minutes and does not slide', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000_000 });
  stubCaches(t, memoryCache());
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: true, result: { permanent_bounces: [] } }),
  );
  t.mock.method(console, 'warn', () => {});

  for (let i = 0; i < 5; i++) {
    assert.equal((await post(valid)).status, 200);
    t.mock.timers.tick(60_000);
  }
  assert.equal((await post(valid)).headers.get('Retry-After'), '300');
  t.mock.timers.tick(300_000);
  assert.equal((await post(valid)).status, 200);
});

test('contact: cache errors do not block sending', async (t) => {
  stubCaches(t, {
    match: async () => {
      throw new Error('cache down');
    },
    put: async () => {},
  });
  const send = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: true, result: { permanent_bounces: [] } }),
  );
  t.mock.method(console, 'warn', () => {});

  assert.equal((await post(valid)).status, 200);
  assert.equal(send.mock.callCount(), 1);
});
