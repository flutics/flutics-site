import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actions, handle, queries } from '../backend/api.ts';
import { APP_IDS, seed } from '../backend/seed.ts';
import { SLUGS, loadApp } from '../scripts/apps.mjs';

const apps = SLUGS.map(loadApp);
const origin = 'http://demo.test';
const call = (db: ReturnType<typeof seed>, method: string, url: string, body?: unknown) => handle(db, apps, origin, method, `/api/v1${url}`, body);
const rt = (db: ReturnType<typeof seed>, slug: string, kind: string, id: string, args = {}) => call(db, 'POST', `/rt/apps/${APP_IDS[slug]}/${kind}/${id}`, { args });

test('every manifest query and action has a handler, and nothing else does', () => {
  for (const app of apps) {
    assert.deepEqual(Object.keys(queries[app.slug]).sort(), app.manifest.queries.map((q: any) => q.id).sort());
    assert.deepEqual(Object.keys(actions[app.slug]).sort(), app.manifest.actions.map((a: any) => a.id).sort());
  }
});

test('shell boot endpoints answer', () => {
  const db = seed();
  for (const url of ['/me', '/workspaces/alder', '/workspaces/alder/layout', '/w/alder/apps', '/w/alder/apps/billing', '/me/pins', '/permissions']) {
    assert.equal(call(db, 'GET', url).status, 200, url);
  }
  assert.equal(call(db, 'GET', '/w/alder/apps').data.length, 3);
  assert.equal(call(db, 'GET', '/w/other/apps').status, 404);
  assert.equal(call(db, 'GET', '/admin/anything').status, 404);
  assert.equal(call(db, 'POST', '/me/tokens', {}).status, 403);
});

test('every query returns seeded rows', () => {
  const db = seed();
  const ids: Record<string, string> = { get_purchase_order: 'p-31', list_purchase_order_lines: 'p-31', get_invoice: 'v-218', list_invoice_lines: 'v-218', list_installments: 'v-218' };
  for (const app of apps) {
    for (const { id } of app.manifest.queries) assert.ok(rt(db, app.slug, 'queries', id, { id: ids[id] }).data.row_count > 0, id);
  }
});

test('deals can be created, filtered, moved and deleted', () => {
  const db = seed();
  const made = rt(db, 'sales-crm', 'actions', 'create_deal', { company_id: 'c-fig', title: 'Terrace lanterns', amount: 1200 }).data.rows[0];
  rt(db, 'sales-crm', 'actions', 'update_deal', { id: made.id, stage: 'won' });
  const found = rt(db, 'sales-crm', 'queries', 'list_deals', { stage: 'won', search: 'terrace' }).data.rows;
  assert.deepEqual([found.length, found[0].company, found[0].total], [1, 'The Old Fig Restaurant', 1]);
  rt(db, 'sales-crm', 'actions', 'delete_deal', { id: made.id });
  assert.equal(rt(db, 'sales-crm', 'queries', 'list_deals', { search: 'terrace' }).data.row_count, 0);
});

test('bad input is rejected', () => {
  const db = seed();
  assert.equal(rt(db, 'sales-crm', 'actions', 'create_deal', { company_id: 'nope', title: 'x' }).status, 404);
  assert.equal(rt(db, 'sales-crm', 'actions', 'create_deal', { company_id: 'c-fig', title: ' ' }).status, 400);
  assert.equal(rt(db, 'sales-crm', 'actions', 'update_deal', { id: 'd-1', amount: -1 }).status, 400);
  for (const close_date of ['2026-13-45', '2026-02-30']) assert.equal(rt(db, 'sales-crm', 'actions', 'update_deal', { id: 'd-1', close_date }).status, 400);
  assert.equal(rt(db, 'sales-crm', 'actions', 'toString').status, 404);
});

test('incoming stock matches the open purchase orders', () => {
  const db = seed();
  const open = new Set(db.purchase_orders.filter((p) => p.status !== 'received').map((p) => p.id));
  for (const item of db.items) {
    const ordered = db.purchase_order_lines.filter((l) => l.item_id === item.id && open.has(l.purchase_order_id)).reduce((n, l) => n + l.qty, 0);
    assert.equal(item.incoming, ordered, item.sku);
  }
});

test('receiving a purchase order moves stock once', () => {
  const db = seed();
  const ingot = () => rt(db, 'inventory', 'queries', 'list_stock').data.rows.find((r: any) => r.id === 'i-ingot');
  rt(db, 'inventory', 'actions', 'receive_purchase_order', { id: 'p-32' });
  rt(db, 'inventory', 'actions', 'receive_purchase_order', { id: 'p-32' });
  assert.deepEqual([ingot().on_hand, ingot().incoming, ingot().situation], [662, 0, 'ok']);
});

test('recording payments settles the invoice', () => {
  const db = seed();
  for (const id of ['n-4', 'n-5', 'n-5']) rt(db, 'billing', 'actions', 'record_payment', { id });
  const invoice = rt(db, 'billing', 'queries', 'get_invoice', { id: 'v-214' }).data.rows[0];
  assert.deepEqual([invoice.paid, invoice.outstanding, invoice.status], [56590, 0, 'paid']);
});

test('layout and theme persist on the state', () => {
  const db = seed();
  call(db, 'PUT', '/workspaces/alder/layout', { tabs: ['billing'] });
  call(db, 'PUT', '/me/prefs', { theme: 'dark' });
  assert.deepEqual([call(db, 'GET', '/workspaces/alder/layout').data.tabs, call(db, 'GET', '/me').data.prefs.theme], [['billing'], 'dark']);
});

test('seed data carries no personal names or old branding', () => {
  assert.doesNotMatch(JSON.stringify([seed(), apps]), /meadow|flutics|elena|walsh|diego|alvarez|livia|pratt/i);
});
