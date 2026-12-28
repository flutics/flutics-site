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
  assert.equal(call(db, 'GET', '/w/alder/apps').data.length, 6);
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

test('quotes convert to orders and mark onboarding', () => {
  const db = seed();
  const before = rt(db, 'sales-crm', 'queries', 'list_orders').data.row_count;
  const order = rt(db, 'sales-crm', 'actions', 'convert_quote', { id: 'q-1' }).data.rows[0];
  assert.match(order.number, /^SO-2026-/);
  assert.equal(order.total, 14680);
  assert.equal(rt(db, 'sales-crm', 'queries', 'list_orders').data.row_count, before + 1);
  const quote = rt(db, 'sales-crm', 'queries', 'list_quotes').data.rows.find((q: any) => q.id === 'q-1');
  assert.deepEqual([quote.status, quote.order_number], ['accepted', order.number]);
  assert.equal(rt(db, 'sales-crm', 'actions', 'convert_quote', { id: 'q-1' }).status, 400);
  assert.equal(db.onboarding_tasks.find((s) => s.id === 'step-quote')!.done, true);
});

test('three-way match flags a price variance and can approve it', () => {
  const db = seed();
  const rows = rt(db, 'inventory', 'queries', 'three_way_match').data.rows;
  assert.ok(rows.some((r: any) => r.po_number === 'PO-26-0029' && r.status === 'matched'));
  const variance = rows.find((r: any) => r.status === 'price_variance');
  assert.deepEqual([variance.bill_number, variance.line_no], ['BILL-HG-1044', 2]);
  assert.equal(rt(db, 'inventory', 'queries', 'three_way_summary').data.rows[0].exceptions, 1);
  assert.equal(rt(db, 'inventory', 'actions', 'approve_supplier_bill', { id: 'b-2' }).status, 200);
  assert.equal(rt(db, 'inventory', 'queries', 'three_way_summary').data.rows[0].exceptions, 0);
  assert.equal(
    rt(db, 'inventory', 'queries', 'three_way_match').data.rows.find((r: any) => r.bill_number === 'BILL-HG-1044' && r.line_no === 2).status,
    'approved',
  );
  assert.equal(rt(db, 'inventory', 'actions', 'approve_supplier_bill', { id: 'b-1' }).status, 400);
});

test('credit notes reduce receivables and settle invoices', () => {
  const db = seed();
  const before = rt(db, 'billing', 'queries', 'get_invoice', { id: 'v-220' }).data.rows[0];
  assert.equal(before.outstanding, 11250);
  assert.equal(rt(db, 'billing', 'actions', 'issue_credit_note', { invoice_id: 'v-220', amount: 250, reason: 'Goodwill' }).status, 200);
  const after = rt(db, 'billing', 'queries', 'get_invoice', { id: 'v-220' }).data.rows[0];
  assert.deepEqual([after.credits, after.outstanding], [1500, 11000]);
  assert.equal(rt(db, 'billing', 'actions', 'issue_credit_note', { invoice_id: 'v-220', amount: 999999 }).status, 400);
  assert.equal(rt(db, 'billing', 'actions', 'issue_credit_note', { invoice_id: 'v-220', amount: 11000 }).status, 200);
  assert.equal(rt(db, 'billing', 'queries', 'get_invoice', { id: 'v-220' }).data.rows[0].status, 'paid');
  const summary = rt(db, 'billing', 'queries', 'receivable_summary').data.rows[0];
  assert.ok(summary.outstanding > 0 && summary.open_invoices > 0);
});

test('bank statement matches record a payment once', () => {
  const db = seed();
  const rows = rt(db, 'billing', 'queries', 'list_bank_transactions').data.rows;
  const txn = rows.find((r: any) => r.id === 't-2');
  assert.equal(txn.suggestion.installment_id, 'n-4');
  assert.equal(rt(db, 'billing', 'actions', 'match_bank_transaction', { id: 't-2' }).status, 200);
  assert.equal(rt(db, 'billing', 'actions', 'match_bank_transaction', { id: 't-2' }).status, 409);
  const invoice = rt(db, 'billing', 'queries', 'get_invoice', { id: 'v-214' }).data.rows[0];
  assert.deepEqual([invoice.paid, invoice.outstanding], [28295, 28295]);
  assert.equal(rt(db, 'billing', 'actions', 'match_bank_transaction', { id: 't-4' }).status, 400);
  assert.equal(db.onboarding_tasks.find((s) => s.id === 'step-reconcile')!.done, true);
});

test('imported bank rows are validated and deduplicated', () => {
  const db = seed();
  const batch = [
    { date: '2026-12-22', description: 'ACH NORTH LIGHT', amount: 410.5, reference: 'R-1' },
    { date: '2026-12-22', description: 'ACH NORTH LIGHT', amount: 410.5, reference: 'R-1' },
  ];
  assert.equal(rt(db, 'billing', 'actions', 'import_bank_transactions', { transactions: batch }).data.row_count, 1);
  assert.equal(rt(db, 'billing', 'actions', 'import_bank_transactions', { transactions: batch }).data.row_count, 0);
  assert.equal(
    rt(db, 'billing', 'actions', 'import_bank_transactions', { transactions: [{ date: '2026-02-30', description: 'Bad', amount: 5 }] }).status,
    400,
  );
});

test('command center summary and onboarding toggle', () => {
  const db = seed();
  const summary = rt(db, 'command-center', 'queries', 'dashboard_summary').data.rows[0];
  assert.ok(summary.open_pipeline > 0 && summary.open_receivables > 0 && summary.stock_alerts > 0);
  rt(db, 'command-center', 'actions', 'set_onboarding_step', { id: 'step-import', done: true });
  assert.equal(rt(db, 'command-center', 'queries', 'list_onboarding').data.rows.find((s: any) => s.id === 'step-import').done, true);
  rt(db, 'command-center', 'actions', 'set_onboarding_step', { id: 'step-import', done: false });
  assert.equal(rt(db, 'command-center', 'queries', 'list_onboarding').data.rows.find((s: any) => s.id === 'step-import').done, false);
});

test('Dolibarr preview maps nine entities', () => {
  const db = seed();
  const entities = rt(db, 'dolibarr-import', 'queries', 'list_import_entities').data.rows;
  assert.deepEqual(
    entities.map((e: any) => e.key),
    ['customers', 'contacts', 'products', 'suppliers', 'quotes', 'orders', 'invoices', 'payments', 'supplierBills'],
  );
  assert.ok(entities.every((e: any) => e.mapping.length > 0 && e.source_rows > 0 && e.new_rows >= 0));
  assert.equal(rt(db, 'dolibarr-import', 'queries', 'list_import_runs').data.row_count, 2);
  assert.equal(rt(db, 'dolibarr-import', 'actions', 'record_import_preview').status, 200);
  assert.equal(db.onboarding_tasks.find((s) => s.id === 'step-import')!.done, true);
});

test('manifest preview returns deals and records edits', () => {
  const db = seed();
  assert.ok(rt(db, 'manifest-studio', 'queries', 'preview_deals').data.row_count > 0);
  assert.equal(rt(db, 'manifest-studio', 'actions', 'record_manifest_edit', { summary: 'Add priority' }).status, 200);
  assert.equal(db.onboarding_tasks.find((s) => s.id === 'step-manifest')!.done, true);
});

test('seed data carries no personal names or old branding', () => {
  assert.doesNotMatch(JSON.stringify([seed(), apps]), /meadow|elena|walsh|diego|alvarez|livia|pratt/i);
});

test('home folders, shared links and audit activity', () => {
  const db = seed();
  const top = call(db, 'GET', '/workspaces/alder/folders').data as { id: string; name: string; apps: number }[];
  assert.equal(top.length, 3);
  assert.deepEqual(
    top.map((f) => f.name).sort(),
    ['Order-to-cash', 'Platform', 'Procure-to-pay'],
  );
  assert.ok(top.every((f) => f.apps > 0));
  const o2c = top.find((f) => f.id === 'f-o2c')!;
  const inFolder = call(db, 'GET', '/w/alder/apps').data.filter((a: any) => a.folder_id === o2c.id);
  assert.equal(inFolder.length, 3);
  const flat = call(db, 'GET', '/workspaces/alder/folders?flat=1').data as { id: string; label: string }[];
  assert.equal(flat.length, 3);
  assert.ok(flat.every((f) => f.label.length > 0));
  const shared = call(db, 'GET', '/me/shared').data as { level: string; via_name: string }[];
  assert.equal(shared.length, 1);
  assert.equal(shared[0].level, 'viewer');
  assert.equal(shared[0].via_name, 'North Pier Trading');
  const audit = call(db, 'GET', '/workspaces/alder/audit').data as { action: string; target: string }[];
  assert.ok(audit.length >= 4);
  assert.ok(audit.every((r) => r.action.includes('.')));
  assert.ok(audit.some((r) => r.action === 'app.publish' && r.target === 'Billing'));
});

test('reset restores workspace folders and shared list', () => {
  const db = seed();
  db.folders.pop();
  db.shared = [];
  db.audit = [];
  assert.equal(call(db, 'GET', '/workspaces/alder/folders').data.length, 2);
  assert.equal(call(db, 'GET', '/me/shared').data.length, 0);
  const fresh = seed();
  assert.equal(call(fresh, 'GET', '/workspaces/alder/folders').data.length, 3);
  assert.equal(call(fresh, 'GET', '/me/shared').data.length, 1);
  assert.equal(call(fresh, 'GET', '/workspaces/alder/audit').data.length, 6);
});
