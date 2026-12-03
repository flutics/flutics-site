// The part of the Flutics /api/v1 surface the shell and the sample apps call, over one plain state object.
// Pure apart from mutating `db`, so it runs the same in the browser and in tests.
import { APP_IDS, TEAM, USER, type State } from './seed.ts';

export const WS = { id: 'ws-alder', slug: 'alder', name: 'Alder Light', org: 'Alder Light Co.' };
const PERMS = ['apps:read', 'apps:execute'];
const STAGES = ['lead', 'qualified', 'proposal', 'won', 'lost'];
const SEGMENTS = ['smb', 'mid_market', 'enterprise'];

/** An app as the shell renders it; built from its flutics.yaml (see scripts/apps.mjs). */
export type AppMeta = { slug: string; name: string; version: string; [key: string]: unknown };

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
const fail = (status: number, message: string): never => {
  throw new HttpError(status, message);
};
const find = <T extends Record<string, any>>(list: T[], id: unknown, what: string): T => list.find((x) => x.id === id) ?? fail(404, `${what} not found`);

// The round trip rejects days that do not exist, such as 02-30.
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

function dealFields(db: State, a: any) {
  const out: Record<string, any> = {};
  if (a.title !== undefined) {
    const title = String(a.title ?? '').trim();
    if (!title || title.length > 200) fail(400, 'Title must be 1 to 200 characters');
    out.title = title;
  }
  if (a.company_id !== undefined) out.company_id = find(db.companies, a.company_id, 'Company').id;
  if (a.stage !== undefined) out.stage = STAGES.includes(a.stage) ? a.stage : fail(400, 'Unknown stage');
  if (a.amount !== undefined) {
    const n = a.amount === null ? null : Number(a.amount);
    if (n !== null && !(Number.isFinite(n) && n >= 0)) fail(400, 'Amount must be zero or more');
    out.amount = n;
  }
  if (a.close_date !== undefined) {
    if (a.close_date !== null && !isDate(a.close_date)) fail(400, 'Close date must be YYYY-MM-DD');
    out.close_date = a.close_date;
  }
  if (a.owner_id !== undefined) out.owner_id = a.owner_id === null ? null : find(TEAM, a.owner_id, 'Owner').id;
  return out;
}

const invoiceView = (v: any) => ({ ...v, outstanding: v.total - v.paid });
const bySeq = (key: string) => (a: any, b: any) => a[key] - b[key];
const poView = (db: State, po: any) => {
  const s = find(db.suppliers, po.supplier_id, 'Supplier');
  return { ...po, supplier: s.name, city: s.city, state: s.state, line_count: db.purchase_order_lines.filter((l) => l.purchase_order_id === po.id).length };
};
function situation(i: any) {
  if (i.on_hand <= 0) return 'out';
  if (i.on_hand - i.reserved < 0) return 'short';
  return i.on_hand < i.min_qty ? 'below_min' : 'ok';
}
const RANK = ['out', 'short', 'below_min', 'ok'];

type Endpoint = (db: State, args: any) => any[];

export const queries: Record<string, Record<string, Endpoint>> = {
  'sales-crm': {
    list_deals(db, a) {
      const needle = String(a.search ?? '').trim().toLowerCase();
      const all = db.deals
        .map((d) => ({ ...d, company: find(db.companies, d.company_id, 'Company').name, owner_name: TEAM.find((u) => u.id === d.owner_id)?.name ?? null }))
        .filter((d: any) => (!a.stage || d.stage === a.stage) && (!needle || `${d.title}\n${d.company}`.toLowerCase().includes(needle)))
        .sort((x: any, y: any) => y.updated_at.localeCompare(x.updated_at));
      const offset = Math.max(0, Number(a.offset) || 0);
      const limit = Math.min(200, Math.max(1, Number(a.limit) || 50));
      return all.slice(offset, offset + limit).map((d) => ({ ...d, total: all.length }));
    },
    list_companies: (db) => [...db.companies].sort((a, b) => a.name.localeCompare(b.name)),
    pipeline_summary: (db) =>
      [...new Set(db.deals.map((d) => d.stage))].sort().map((stage) => {
        const in_ = db.deals.filter((d) => d.stage === stage);
        return { stage, deals: in_.length, amount: in_.reduce((n, d) => n + (d.amount ?? 0), 0) };
      }),
    my_open_deals: (db) => db.deals.filter((d) => d.owner_id === USER.id && d.stage !== 'won' && d.stage !== 'lost'),
    list_owners: () => TEAM.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  },
  inventory: {
    list_stock: (db) =>
      db.items
        .map((i) => ({ ...i, available: i.on_hand - i.reserved, situation: situation(i) }))
        .sort((a: any, b: any) => RANK.indexOf(a.situation) - RANK.indexOf(b.situation) || a.name.localeCompare(b.name)),
    list_purchase_orders: (db) => db.purchase_orders.map((p) => poView(db, p)).sort((a, b) => b.number.localeCompare(a.number)),
    get_purchase_order: (db, a) => db.purchase_orders.filter((p) => p.id === a.id).map((p) => poView(db, p)),
    list_purchase_order_lines: (db, a) =>
      db.purchase_order_lines
        .filter((l) => l.purchase_order_id === a.id)
        .sort(bySeq('line_no'))
        .map((l) => {
          const item = find(db.items, l.item_id, 'Item');
          return { ...l, sku: item.sku, item: item.name };
        }),
  },
  billing: {
    list_invoices: (db) => db.invoices.map(invoiceView).sort((a, b) => b.issue_date.localeCompare(a.issue_date)),
    get_invoice: (db, a) => db.invoices.filter((v) => v.id === a.id).map(invoiceView),
    list_invoice_lines: (db, a) => db.invoice_lines.filter((l) => l.invoice_id === a.id).sort(bySeq('line_no')),
    list_installments: (db, a) => db.installments.filter((n) => n.invoice_id === a.id).sort(bySeq('seq')),
  },
};

export const actions: Record<string, Record<string, Endpoint>> = {
  'sales-crm': {
    create_deal(db, a) {
      if (a.title === undefined || a.company_id === undefined) fail(400, 'Title and company are required');
      const deal: any = { id: crypto.randomUUID(), stage: 'lead', amount: null, close_date: null, owner_id: USER.id, ...dealFields(db, a), updated_at: new Date().toISOString() };
      db.deals.push(deal);
      return [deal];
    },
    update_deal(db, a) {
      const deal = find(db.deals, a.id, 'Deal');
      Object.assign(deal, dealFields(db, a), { updated_at: new Date().toISOString() });
      return [deal];
    },
    delete_deal(db, a) {
      const deal = find(db.deals, a.id, 'Deal');
      db.deals.splice(db.deals.indexOf(deal), 1);
      return [{ id: deal.id }];
    },
    create_company(db, a) {
      const name = String(a.name ?? '').trim();
      if (!name || name.length > 120) fail(400, 'Name must be 1 to 120 characters');
      if (a.segment != null && !SEGMENTS.includes(a.segment)) fail(400, 'Unknown segment');
      if (a.domain && db.companies.some((c) => c.domain === a.domain)) fail(409, 'That domain already exists');
      const company = { id: crypto.randomUUID(), name, domain: a.domain ?? null, segment: a.segment ?? null };
      db.companies.push(company);
      return [company];
    },
  },
  inventory: {
    receive_purchase_order(db, a) {
      const po = find(db.purchase_orders, a.id, 'Purchase order');
      if (po.status === 'received') return [];
      for (const line of db.purchase_order_lines.filter((l) => l.purchase_order_id === po.id)) {
        const item = find(db.items, line.item_id, 'Item');
        item.on_hand += line.qty;
        item.incoming = Math.max(item.incoming - line.qty, 0);
        line.received_qty = line.qty;
      }
      po.status = 'received';
      return [po];
    },
  },
  billing: {
    record_payment(db, a) {
      const part = find(db.installments, a.id, 'Installment');
      if (part.status !== 'paid') Object.assign(part, { status: 'paid', reference: String(a.reference ?? '').slice(0, 80) || part.reference });
      const invoice = find(db.invoices, part.invoice_id, 'Invoice');
      invoice.paid = db.installments.filter((n) => n.invoice_id === invoice.id && n.status === 'paid').reduce((sum, n) => sum + n.amount, 0);
      invoice.status = invoice.paid >= invoice.total ? 'paid' : 'open';
      return [invoice];
    },
  },
};

function workspace(apps: AppMeta[]) {
  return { ...WS, members: TEAM.length, groups: 1, apps: apps.length, permissions: PERMS };
}

function me(db: State, apps: AppMeta[], origin: string) {
  return {
    user: { ...USER, kind: 'internal', source: 'local' },
    workspaces: [workspace(apps)],
    prefs: { theme: db.theme, default_workspace: WS.slug },
    can_create_workspace: false,
    instance_admin: false,
    content_url: origin,
    toolchain: '2026.10',
    csrf_token: 'demo',
    branding: branding(),
  };
}

const branding = () => ({ company_name: 'Flutics', primary_color: '#0e7c66', primary_color_dark: '#22c5a6', logo_url: '/brand/logo.svg', favicon_url: '/favicon.svg' });

function appRecord(app: AppMeta, origin: string) {
  return {
    ...app,
    id: APP_IDS[app.slug],
    kind: 'app',
    workspace_id: WS.id,
    workspace: WS.slug,
    owner_name: '',
    created_by: '',
    folder_id: null,
    folder_path: '',
    content_url: `${origin}/apps/${app.slug}/`,
  };
}

function route(db: State, apps: AppMeta[], origin: string, method: string, path: string, body: any): any {
  const is = (m: string, p: string) => method === m && path === p;
  const appBy = (key: 'slug' | 'id', value: string) => apps.find((a) => (key === 'slug' ? a.slug : APP_IDS[a.slug]) === value) ?? fail(404, 'App not found');
  if (is('GET', '/me')) return me(db, apps, origin);
  if (is('GET', '/public/branding')) return branding();
  if (is('GET', '/public/shell-config')) return {};
  if (is('GET', '/workspaces')) return [workspace(apps)];
  if (is('GET', '/permissions')) return { all: PERMS };
  if (method === 'GET' && ['/me/shared', '/me/pins', '/me/tokens', '/me/oauth/grants', '/me/snowflake/connections'].includes(path)) return [];
  if (is('POST', '/auth/logout')) return { ok: true };
  if (is('PUT', '/me/prefs')) {
    if (['light', 'dark', 'system'].includes(body?.theme)) db.theme = body.theme;
    return { ok: true };
  }
  if (path === '/me' || path.startsWith('/me/')) fail(403, 'This change isn’t available in the demo');

  const rt = path.match(/^\/rt\/apps\/([^/]+)\/(queries|actions)\/(\w+)$/);
  if (rt && method === 'POST') {
    const [, id, kind, name] = rt;
    const table = (kind === 'queries' ? queries : actions)[appBy('id', id).slug];
    if (!Object.hasOwn(table, name)) fail(404, `Unknown endpoint ${name}`);
    const rows = table[name](db, body?.args ?? {});
    return { columns: Object.keys(rows[0] ?? {}).map((n) => ({ name: n })), rows: structuredClone(rows), row_count: rows.length, ms: 1 };
  }

  const scoped = path.match(/^\/(?:workspaces|w)\/([^/]+)(\/.*)?$/);
  if (scoped) {
    if (scoped[1] !== WS.slug) fail(404, 'Workspace not found');
    const tail = scoped[2] ?? '';
    if (method === 'GET') {
      if (tail === '') return workspace(apps);
      if (tail === '/apps') return apps.map((a) => appRecord(a, origin));
      if (tail === '/layout') return db.layout;
      if (tail === '/users') return TEAM;
      if (tail === '/groups') return [{ id: 'g-sales', name: 'sales-ops' }];
      if (['/folders', '/grants', '/roles', '/audit'].includes(tail)) return [];
    }
    if (method === 'PUT' && tail === '/layout') {
      if (Array.isArray(body?.sidebar)) db.layout.sidebar = body.sidebar;
      if (Array.isArray(body?.tabs)) db.layout.tabs = body.tabs;
      return db.layout;
    }
    const one = tail.match(/^\/apps\/([^/]+)(\/token)?$/);
    if (one) {
      const app = appBy('slug', one[1]);
      if (method === 'GET' && !one[2]) return appRecord(app, origin);
      if (method === 'POST' && one[2]) return { token: 'demo', expires_at: new Date(Date.now() + 600_000).toISOString() };
    }
  }
  return fail(404, 'This isn’t available in the demo');
}

export function handle(db: State, apps: AppMeta[], origin: string, method: string, url: string, body?: unknown): { status: number; data: any } {
  const path = new URL(url, origin).pathname.replace(/^\/api\/v1/, '').replace(/\/$/, '');
  try {
    return { status: 200, data: route(db, apps, origin, method.toUpperCase(), path, body) };
  } catch (e) {
    if (!(e instanceof HttpError)) throw e;
    return { status: e.status, data: { error: { message: e.message, code: 'demo' } } };
  }
}
