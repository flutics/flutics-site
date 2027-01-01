import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actions, handle, queries } from '../backend/api.ts';
import { APP_IDS, seed } from '../backend/seed.ts';
import { SLUGS, loadApp } from '../scripts/apps.mjs';

const apps = SLUGS.map(loadApp);
const origin = 'http://demo.test';
const call = (db: ReturnType<typeof seed>, method: string, url: string, body?: unknown) => handle(db, apps, origin, method, `/api/v1${url}`, body);
const rt = (db: ReturnType<typeof seed>, slug: string, kind: string, id: string, args = {}) => call(db, 'POST', `/rt/apps/${APP_IDS[slug]}/${kind}/${id}`, { args });

test('every manifest query and action has a handler', () => {
  for (const app of apps) {
    assert.deepEqual(Object.keys(queries[app.slug]).sort(), app.manifest.queries.map((q: { id: string }) => q.id).sort());
    assert.deepEqual(Object.keys(actions[app.slug]).sort(), app.manifest.actions.map((a: { id: string }) => a.id).sort());
  }
});

test('shell boot endpoints answer', () => {
  const db = seed();
  for (const url of ['/me', '/workspaces/lumina', '/workspaces/lumina/layout', '/w/lumina/apps', '/w/lumina/apps/billing', '/me/pins', '/permissions']) {
    assert.equal(call(db, 'GET', url).status, 200, url);
  }
  assert.equal(call(db, 'GET', '/w/lumina/apps').data.length, 9);
  assert.equal(call(db, 'GET', '/me').data.prefs.locale, 'en');
  assert.equal(call(db, 'GET', '/w/other/apps').status, 404);
});

test('fixture queries return at least one row', () => {
  const db = seed();
  for (const app of apps) {
    for (const { id } of app.manifest.queries) {
      assert.ok(rt(db, app.slug, 'queries', id).data.row_count > 0, `${app.slug}/${id}`);
    }
  }
});

test('locale preference can switch to English', () => {
  const db = seed();
  call(db, 'PUT', '/me/prefs', { locale: 'en' });
  assert.equal(db.locale, 'en');
});

test('approvals list and decide persist in state', () => {
  const db = seed();
  const pending = rt(db, 'approvals', 'queries', 'list_requests', { status: 'pending' }).data.rows as { id: string; title: string }[];
  const pick = pending.find((r) => r.title.includes('monitor'));
  assert.ok(pick);
  rt(db, 'approvals', 'actions', 'decide_request', { request_id: pick!.id, decision: 'approved' });
  const rows = rt(db, 'approvals', 'queries', 'list_requests').data.rows as { id: string; status: string }[];
  assert.equal(rows.find((r) => r.id === pick!.id)?.status, 'approved');
});

test('shipping and production lists include Lumina demo rows', () => {
  const db = seed();
  const ship = rt(db, 'shipping', 'queries', 'shipments_list').data.rows;
  assert.ok(ship.some((r: { customer?: string }) => String(r.customer).includes('Aurora') || String(r.customer).includes('Brisa')));
  const wo = rt(db, 'production', 'queries', 'work_orders_list').data.rows;
  assert.ok(wo.length >= 2);
});