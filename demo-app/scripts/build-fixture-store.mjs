// Builds backend/fixture-store.json: static query rows per app (from test fixtures + sensible defaults).
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { pathToFileURL } from 'node:url';

const SLUGS = ['approvals', 'command-center', 'sales', 'billing', 'inventory', 'shipping', 'production', 'inbox', 'import'];

const UUID = '10000000-0000-4000-8000-000000000001';

function defaultRow(id) {
  if (id.startsWith('can_') || id === 'can_edit_rules') return { allowed: true };
  if (id === 'can_seed') return { seeded: true };
  if (id === 'get_settings') return { singleton: 'main', currency: 'BRL', locale: 'pt-BR', demo_mode: true };
  if (id === 'my_layout') return { id: UUID, widgets: {}, density: 'comfortable' };
  if (id === 'stages_list') return { id: UUID, entity: 'items', key: 'aberta', label: 'Aberta', color: '#4C8DF6', wip_limit: null, position: 0, is_done: false };
  if (id === 'custom_fields_list') return { id: UUID, entity: 'items', key: 'campo', label: 'Campo demo', field_type: 'text', position: 0 };
  if (id.startsWith('search')) return { type: 'record', id: UUID, label: 'Registro demo', sublabel: 'Lumina Bronze' };
  if (id.endsWith('_list') || id.endsWith('_summary') || id.includes('pipeline') || id.includes('overview'))
    return { id: UUID, title: 'Registro demo', name: 'Exemplo', number: 'DEMO-001', status: 'open', stage: 'aberta', label: 'Exemplo' };
  if (id.includes('report') || id.includes('kpi') || id.includes('forecast') || id.includes('revenue') || id.includes('funnel'))
    return { period: '2026-11', value_minor: 100000, count: 3, label: 'Demo' };
  return { id: UUID, ok: true };
}

function defaultActionRow(id) {
  if (id.startsWith('clear_')) return { cleared: true };
  if (id.includes('delete')) return { id: UUID };
  return { ok: true };
}

async function loadSample(slug) {
  const p = new URL(`../apps/${slug}/fixtures/sampleData.ts`, import.meta.url);
  try {
    const mod = await import(p.href);
    return mod.SAMPLE ?? mod.default ?? null;
  } catch {
    return null;
  }
}

/** Command-center rows (from app screenshot harness). */
const commandCenter = {
  area_health: [
    { slug: 'sales', visible: true, active: 14, overdue: 3, due_soon: 2, updated_at: new Date().toISOString() },
    { slug: 'billing', visible: true, active: 21, overdue: 0, due_soon: 4, updated_at: new Date().toISOString() },
    { slug: 'purchasing', visible: false, active: null, overdue: null, due_soon: null, updated_at: null },
    { slug: 'inventory', visible: true, active: 3, overdue: 1, due_soon: 2, updated_at: new Date().toISOString() },
    { slug: 'production', visible: true, active: 9, overdue: 2, due_soon: 1, updated_at: new Date().toISOString() },
    { slug: 'shipping', visible: true, active: 7, overdue: 1, due_soon: 0, updated_at: new Date().toISOString() },
  ],
  order_pipeline: [
    { id: UUID, number: 'PV-26-0004', customer: 'Casa Brisa', status: 'in_fulfillment', total_minor: 9200000, currency: 'BRL', production_visible: true, work_orders: 2, work_orders_done: 1, shipping_visible: true, shipments: 0, shipments_delivered: 0, payment_hold: false, updated_at: new Date().toISOString() },
  ],
  station_volume: [
    { station: 'negotiation', visible: true, count: 4, value_minor: '890000', leads_count: null, threads_count: null, alerts_visible: false },
    { station: 'production', visible: true, count: 9, value_minor: '2300000', leads_count: null, threads_count: null, alerts_visible: true },
    { station: 'shipping', visible: true, count: 3, value_minor: '650000', leads_count: null, threads_count: null, alerts_visible: false },
  ],
  missing_pieces_alerts: [
    { order_id: UUID, order_number: 'PV-26-0004', customer: 'Casa Brisa', item_id: UUID, sku: 'DV-LIS', item_name: 'Difusor vidro opalino Lis', uom: 'un', short_qty: 4 },
  ],
  rules: [{ id: UUID, scope: 'central', name: 'Produção', subsystem: 'production', enabled: true, warn: 1, crit: 1, version: 1 }],
  can_edit_rules: [{ admin: true }],
};

/** Expedição demo rows aligned with Lumina seed-fixture. */
const shipping = {
  stages_list: [
    { id: UUID, entity: 'shipments', key: 'separar', label: 'A separar', color: '#8B95A5', wip_limit: null, position: 0, is_done: false },
    { id: '10000000-0000-4000-8000-000000000002', entity: 'shipments', key: 'transito', label: 'Em trânsito', color: '#22A6C9', wip_limit: null, position: 3, is_done: false },
    { id: '10000000-0000-4000-8000-000000000003', entity: 'shipments', key: 'entregue', label: 'Entregue', color: '#2FBF71', wip_limit: null, position: 5, is_done: true },
  ],
  custom_fields_list: [{ id: UUID, entity: 'shipments', key: 'f_nf', label: 'Nota fiscal', field_type: 'text', position: 0 }],
  my_layout: [{ id: UUID, widgets: { board: true, kpis: true, flow: true, carriers: true, issues: true }, density: 'comfortable' }],
  shipments_list: [
    { id: '7e4a0000-0000-4000-8000-000000000005', title: 'EX-2205 · Loja Aurora', subtitle: '6 pendentes + 10 mesa', stage: 'transito', owner: null, owner_name: null, due_date: '2026-12-28', amount_minor: 3134000, progress: 80, flag: 'normal', tags: [], custom: {}, sales_order_ref: 'PV-26-0003', customer: 'Loja Aurora', carrier_id: UUID, carrier_name: 'Jadlog', carrier_mode: 'parcel', tracking_code: 'JD9920471', dock: null, pickup_at: null, weight_g: 24000, volumes: 2, freight_minor: 18500, destination_city: 'Curitiba', destination_uf: 'PR', shipped_at: '2026-12-27T10:00:00.000Z', delivered_at: null, issue: null, overdue: false },
    { id: '7e4a0000-0000-4000-8000-000000000006', title: 'EX-2206 · Casa Brisa', subtitle: '40 plafons', stage: 'coleta', owner: null, owner_name: null, due_date: '2026-12-30', amount_minor: 6720000, progress: 10, flag: 'normal', tags: [], custom: {}, sales_order_ref: 'PV-26-0004', customer: 'Casa Brisa', carrier_id: '10000000-0000-4000-8000-000000000002', carrier_name: 'Frota própria', carrier_mode: 'own_fleet', tracking_code: null, dock: 'Doca 2', pickup_at: '2026-12-30T14:00:00.000Z', weight_g: 60000, volumes: 4, freight_minor: 0, destination_city: 'Florianópolis', destination_uf: 'SC', shipped_at: null, delivered_at: null, issue: null, overdue: false },
  ],
  carriers_list: [
    { id: UUID, name: 'Jadlog', mode: 'parcel' },
    { id: '10000000-0000-4000-8000-000000000002', name: 'Frota própria', mode: 'own_fleet' },
    { id: '10000000-0000-4000-8000-000000000003', name: 'Braspress', mode: 'road' },
  ],
  departures_board: [{
    id: '7e4a0000-0000-4000-8000-000000000006',
    title: 'EX-2206 · Casa Brisa',
    pickup_at: '2026-12-30T14:00:00.000Z',
    dock: 'Doca 2',
    volumes: 4,
    destination_city: 'Florianópolis',
    destination_uf: 'SC',
    stage: 'coleta',
    carrier: 'Frota própria',
  }],
  carrier_performance: [{ name: 'Braspress', on_time_pct: 94.5, avg_days: 3.2, shipments: 12 }],
  my_deliveries: [],
  tracking_list: [],
  stage_summary: [{ stage: 'transito', count: 1 }, { stage: 'coleta', count: 1 }],
  can_seed: [{ seeded: true }],
  search_all: [{ type: 'shipment', id: '7e4a0000-0000-4000-8000-000000000005', title: 'EX-2205', subtitle: 'Loja Aurora' }],
};

const production = {
  stages_list: [
    { id: UUID, entity: 'work_orders', key: 'producao', label: 'Em produção', color: '#F2A33A', wip_limit: 5, position: 2, is_done: false },
    { id: '10000000-0000-4000-8000-000000000002', entity: 'work_orders', key: 'concluida', label: 'Concluída', color: '#2FBF71', wip_limit: null, position: 4, is_done: true },
  ],
  custom_fields_list: [{ id: UUID, entity: 'work_orders', key: 'f_lote', label: 'Lote da matéria-prima', field_type: 'text', position: 0 }],
  my_layout: [{ id: UUID, widgets: { board: true, kpis: true }, density: 'comfortable' }],
  work_orders_list: [
    { id: '6d4f0000-0000-4000-8000-000000000008', number: 'OP-26-0408', title: 'OP-AR-LIS · Arandela Lis', subtitle: '20 un · Casa Brisa', stage: 'producao', owner: null, owner_name: null, due_date: '2027-01-05', amount_minor: 2480000, progress: 60, flag: 'normal', tags: ['Dobra'], custom: {}, product: 'Arandela Lis', station: 'Dobra', qty: 20, produced_qty: 12, scrap_qty: 1, sales_order_ref: 'PV-26-0004', customer: 'Casa Brisa', overdue: false },
    { id: '6d4f0000-0000-4000-8000-000000000009', number: 'OP-26-0409', title: 'OP-PD-AUR-60 · Pendente Aurora Ø60', subtitle: '12 un · Pousada Ventos do Sul', stage: 'inspecao', owner: null, owner_name: null, due_date: '2027-01-19', amount_minor: 4776000, progress: 96, flag: 'normal', tags: ['Qualidade'], product: 'Pendente Aurora Ø60', station: 'Qualidade', qty: 12, produced_qty: 12, scrap_qty: 0, sales_order_ref: 'PV-26-0005', customer: 'Pousada Ventos do Sul', overdue: false },
  ],
  boms_list: [{ id: UUID, product: 'Pendente Aurora Ø40', sku: 'PD-AUR-40', output_qty: 1 }],
  item_stock: [{ item_id: UUID, sku: 'DV-LIS', name: 'Difusor vidro opalino Lis', uom: 'un', std_cost_minor: 4850, on_hand: 22, reserved: 22 }],
  bom_stock: [{ bom_id: UUID, component_sku: 'DV-LIS', required_qty: 1, available_qty: 22 }],
  stations_status: [
    { id: '10000000-0000-4000-8000-000000000101', name: 'Corte a laser', kind: 'corte', status: 'idle', capacity_per_hour: 80, status_note: null, position: 0, order_title: null, qty: null, produced_qty: null },
    { id: '10000000-0000-4000-8000-000000000102', name: 'Dobra', kind: 'conformação', status: 'running', capacity_per_hour: 60, status_note: null, position: 1, order_title: 'OP-AR-LIS · Arandela Lis', qty: 20, produced_qty: 12 },
    { id: '10000000-0000-4000-8000-000000000103', name: 'Solda', kind: 'solda', status: 'down', capacity_per_hour: 20, status_note: 'Parada: troca de eletrodo', position: 2, order_title: null, qty: null, produced_qty: null },
    { id: '10000000-0000-4000-8000-000000000104', name: 'Banho e pintura', kind: 'acabamento', status: 'idle', capacity_per_hour: 120, status_note: null, position: 3, order_title: null, qty: null, produced_qty: null },
    { id: '10000000-0000-4000-8000-000000000105', name: 'Montagem', kind: 'montagem', status: 'setup', capacity_per_hour: 40, status_note: 'Setup de gabarito', position: 4, order_title: null, qty: null, produced_qty: null },
    { id: '10000000-0000-4000-8000-000000000106', name: 'Embalagem', kind: 'expedição', status: 'idle', capacity_per_hour: 90, status_note: 'Aguardando peças da montagem', position: 5, order_title: null, qty: null, produced_qty: null },
  ],
  downtime_by_cause: [{ cause: 'setup', minutes: 45 }],
  stage_summary: [{ stage: 'producao', count: 1 }, { stage: 'inspecao', count: 1 }],
  can_seed: [{ seeded: true }],
  search_all: [{ type: 'work_order', id: '6d4f0000-0000-4000-8000-000000000008', title: 'OP-26-0408', subtitle: 'Casa Brisa' }],
};

const importApp = {
  import_runs_recent: [{ id: UUID, source: 'dolibarr', status: 'completed', summary_json: { created: 8, updated: 2, failed: 0, skipped: 1 }, errors_json: [], created_at: '2026-11-20T10:30:00.000Z' }],
  sales_ref_lookup: [{ kind: 'account', id: UUID }],
  sales_refs_page: [],
  sales_document_refs_page: [],
  stock_balance_refs_page: [],
  location_refs_page: [],
  billing_refs_page: [],
  supplier_refs_page: [],
  bill_refs_page: [],
  billing_ref_lookup: [],
};

const staticBlocks = { 'command-center': commandCenter, shipping, production, import: importApp };

const store = { queries: {}, actions: {} };

for (const slug of SLUGS) {
  store.queries[slug] = { ...(staticBlocks[slug] ?? {}) };
  store.actions[slug] = {};
  const yaml = parse(readFileSync(new URL(`../apps/${slug}/flutics.yaml`, import.meta.url), 'utf8'));
  let sample = await loadSample(slug);
  if (slug === 'sales' && sample) {
    try {
      const overview = await import(new URL(`../apps/sales/fixtures/overviewRows.ts`, import.meta.url).href);
      if (overview.OVERVIEW_ROWS) sample = { ...sample, order_overview: overview.OVERVIEW_ROWS };
    } catch {
      /* optional */
    }
  }
  const aliases = {
    inbox: { channels_list: 'channels', conversations_queue: 'conversations', messages_list: 'messages', canned_replies_list: 'canned_replies', get_settings: 'settings' },
  };
  const queryIds = new Set((yaml.queries ?? []).map((q) => q.id));
  if (sample && typeof sample === 'object') {
    for (const [key, val] of Object.entries(sample)) {
      if (!queryIds.has(key)) continue;
      const rows = Array.isArray(val) ? val : [val];
      if (rows.length) store.queries[slug][key] = rows;
    }
    for (const [queryId, sampleKey] of Object.entries(aliases[slug] ?? {})) {
      if (!queryIds.has(queryId)) continue;
      const val = sample[sampleKey];
      if (val == null) continue;
      const rows = Array.isArray(val) ? val : [val];
      if (rows.length) store.queries[slug][queryId] = rows;
    }
  }
  for (const q of yaml.queries ?? []) {
    if (!store.queries[slug][q.id]?.length) store.queries[slug][q.id] = [defaultRow(q.id)];
  }
  for (const a of yaml.actions ?? []) {
    store.actions[slug][a.id] = [defaultActionRow(a.id)];
  }
}

const out = new URL('../backend/fixture-store.json', import.meta.url);
writeFileSync(out, JSON.stringify(store, null, 0) + '\n');
console.log('fixture-store →', out.pathname);