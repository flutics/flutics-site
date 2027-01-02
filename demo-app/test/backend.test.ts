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

test('locale preference can switch to Brazilian Portuguese', () => {
  const db = seed();
  assert.equal(db.locale, 'en');
  call(db, 'PUT', '/me/prefs', { locale: 'pt-BR' });
  assert.equal(db.locale, 'pt-BR');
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

test('approvals decide validation rules', () => {
  const db = seed();
  const pending = rt(db, 'approvals', 'queries', 'list_requests', { status: 'pending' }).data.rows as { id: string }[];
  assert.ok(pending.length);
  const other = pending[0]!.id;

  const ownBody = {
    title: 'Own expense',
    amount: 99,
    category: 'other',
    cost_center: 'TST-001',
    needed_by: '2027-06-01',
  };
  const own = rt(db, 'approvals', 'actions', 'create_request', ownBody);
  assert.equal(own.status, 200);
  const ownId = (own.data.rows as { id: string }[])[0]!.id;
  assert.equal(rt(db, 'approvals', 'actions', 'decide_request', { request_id: ownId, decision: 'approved' }).status, 400);

  assert.equal(rt(db, 'approvals', 'actions', 'decide_request', { request_id: other, decision: 'rejected' }).status, 400);

  assert.equal(
    rt(db, 'approvals', 'actions', 'decide_request', { request_id: other, decision: 'maybe' }).status,
    400,
  );

  rt(db, 'approvals', 'actions', 'decide_request', { request_id: other, decision: 'approved' });
  assert.equal(rt(db, 'approvals', 'actions', 'decide_request', { request_id: other, decision: 'rejected', reason: 'Late' }).status, 400);

  assert.equal(rt(db, 'approvals', 'queries', 'list_requests', { status: 'bogus' }).status, 400);

  assert.equal(rt(db, 'approvals', 'actions', 'create_request', { ...ownBody, title: 'x'.repeat(201) }).status, 400);
  assert.equal(rt(db, 'approvals', 'actions', 'create_request', { ...ownBody, title: 'Long', details: 'x'.repeat(2001) }).status, 400);
  const next = rt(db, 'approvals', 'queries', 'list_requests', { status: 'pending' }).data.rows as { id: string }[];
  const reject = { request_id: next.find((r) => r.id !== ownId)!.id, decision: 'rejected' };
  assert.equal(rt(db, 'approvals', 'actions', 'decide_request', { ...reject, reason: 'x'.repeat(501) }).status, 400);
  assert.equal(rt(db, 'approvals', 'actions', 'decide_request', { ...reject, reason: 'x'.repeat(500) }).status, 200);
});

test('shipping and production lists include Lumina demo rows', () => {
  const db = seed();
  const ship = rt(db, 'shipping', 'queries', 'shipments_list').data.rows;
  assert.ok(ship.some((r: { customer?: string }) => String(r.customer).includes('Aurora') || String(r.customer).includes('Brisa')));
  const wo = rt(db, 'production', 'queries', 'work_orders_list').data.rows;
  assert.ok(wo.length >= 2);
});

test('demo fixture rows match fields the shell apps read', () => {
  const db = seed();
  const stations = rt(db, 'production', 'queries', 'stations_status').data.rows as { name: string; status: string }[];
  assert.ok(stations.some((r) => r.name === 'Dobra' && r.status === 'running'));
  const departures = rt(db, 'shipping', 'queries', 'departures_board').data.rows as { volumes: number; destination_city: string }[];
  assert.equal(departures[0]?.volumes, 4);
  assert.equal(departures[0]?.destination_city, 'Florianópolis');
  const orders = rt(db, 'sales', 'queries', 'orders_list').data.rows as { payment_hold: boolean }[];
  assert.ok(orders.some((r) => r.payment_hold));
});
