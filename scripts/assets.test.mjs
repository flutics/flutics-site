import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequest } from '../functions/assets/[[path]].ts';

const serve = (type) =>
  onRequest({ next: async () => new Response('body', { headers: { 'Content-Type': type, 'Cache-Control': 'immutable' } }) });

test('a missing asset is an uncached 404, not the fallback page', async () => {
  const res = await serve('text/html; charset=utf-8');
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
});

test('an existing asset is served as it is', async () => {
  const res = await serve('application/javascript');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'immutable');
});
