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
      const args = id === 'request_events' ? { request_id: db.approval_requests[0]!.id } : {};
      assert.ok(rt(db, app.slug, 'queries', id, args).data.row_count > 0, `${app.slug}/${id}`);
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

const sampleArgs = { title: 'Sample laptop', amount: 1200, category: 'equipment', cost_center: 'SMP-1', needed_by: '2027-06-01', submitted_at: '2020-01-02T10:00:00Z', requester_name: 'Sam Lee' };

test('approvals sample data can be added and removed without touching other rows', () => {
  const db = seed();
  const before = db.approval_requests.map((r) => r.id);
  const added = rt(db, 'approvals', 'actions', 'add_sample_request', sampleArgs);
  assert.equal(added.status, 200);
  const row = added.data.rows[0];
  assert.equal(row.requester_id, null);
  assert.equal(row.requester, 'Sam Lee');
  const events = rt(db, 'approvals', 'queries', 'request_events', { request_id: row.id }).data.rows;
  assert.deepEqual(events.map((e: { request_id: string; kind: string }) => [e.request_id, e.kind]), [[row.id, 'submitted']]);
  assert.equal(rt(db, 'approvals', 'queries', 'queue_summary').data.rows[0].has_sample, true);
  assert.equal(rt(db, 'approvals', 'actions', 'remove_sample_data').status, 200);
  assert.deepEqual(db.approval_requests.map((r) => r.id), before);
  assert.equal(db.approval_events.some((e) => e.request_id === row.id), false);
});

test('approvals rejects bad dates and a missing request id', () => {
  const db = seed();
  for (const needed_by of ['', 'soon', '2027-02-30', '01/02/2027']) {
    for (const id of ['create_request', 'add_sample_request']) {
      assert.equal(rt(db, 'approvals', 'actions', id, { ...sampleArgs, needed_by }).status, 400, `${id} ${needed_by}`);
    }
  }
  assert.equal(rt(db, 'approvals', 'actions', 'add_sample_request', { ...sampleArgs, submitted_at: 'yesterday' }).status, 400);
  assert.equal(rt(db, 'approvals', 'queries', 'request_events').status, 400);
});

test('approvals summary follows the search, and the list follows sort and filter', () => {
  const db = seed();
  type R = { amount: number; currency: string; needed_by: string; submitted_at: string; status: string; category: string };
  const list = (args: object) => rt(db, 'approvals', 'queries', 'list_requests', args).data.rows as R[];
  for (const args of [{}, { q: 'sales team' }, { category: 'travel' }, { q: 'no such text' }]) {
    const s = rt(db, 'approvals', 'queries', 'queue_summary', args).data.rows[0];
    const waiting = list({ ...args, status: 'pending' });
    assert.equal(s.waiting_count, waiting.length);
    assert.equal(s.oldest_submitted_at, waiting[0]?.submitted_at ?? null);
    for (const { currency, total } of s.waiting_totals) {
      assert.equal(total, waiting.filter((r) => r.currency === currency).reduce((n, r) => n + r.amount, 0));
    }
  }
  assert.ok(list({ q: 'sales team' }).length > 0);
  const amounts = list({ sort: 'amount' }).map((r) => r.amount);
  assert.deepEqual(amounts, [...amounts].sort((a, b) => b - a));
  const dates = list({ sort: 'needed_by' }).map((r) => r.needed_by);
  assert.deepEqual(dates, [...dates].sort());
  assert.ok(list({ category: 'travel' }).every((r) => r.category === 'travel'));
});
