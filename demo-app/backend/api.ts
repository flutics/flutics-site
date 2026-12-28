// The part of the Flutics /api/v1 surface the shell and the sample apps call, over one plain state object.
// Pure apart from mutating `db`, so it runs the same in the browser and in tests.
import { APP_IDS, TEAM, USER, type State } from './seed.ts';

export const WS = { id: 'ws-alder', slug: 'alder', name: 'Alder Light', org: 'Alder Light Co.' };
const PERMS = ['apps:read', 'apps:execute', 'workspaces:update'];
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
const today = () => new Date().toISOString().slice(0, 10);
const money2 = (n: unknown) => Math.round(Number(n) * 100) / 100;
const pad4 = (n: number) => String(n).padStart(4, '0');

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

function markStep(db: State, id: string) {
  const step = db.onboarding_tasks.find((s) => s.id === id);
  if (step) step.done = true;
}

function invoiceCredits(db: State, invoiceId: string) {
  return money2(db.credit_notes.filter((c) => c.invoice_id === invoiceId && c.status === 'issued').reduce((n, c) => n + Number(c.amount), 0));
}
function refreshInvoice(db: State, invoice: any) {
  const paid = db.installments.filter((n) => n.invoice_id === invoice.id && n.status === 'paid').reduce((s, n) => s + Number(n.amount), 0);
  invoice.paid = money2(paid);
  const credits = invoiceCredits(db, invoice.id);
  invoice.status = invoice.paid + credits >= Number(invoice.total) - 0.005 ? 'paid' : 'open';
  return invoice;
}
const invoiceView = (db: State, v: any) => {
  const credits = invoiceCredits(db, v.id);
  return { ...v, credits, outstanding: money2(Math.max(Number(v.total) - Number(v.paid) - credits, 0)) };
};

function threeWayRows(db: State) {
  const out: any[] = [];
  for (const po of db.purchase_orders) {
    const supplier = db.suppliers.find((s) => s.id === po.supplier_id);
    const bill = db.supplier_bills.find((b) => b.purchase_order_id === po.id) ?? null;
    for (const line of db.purchase_order_lines.filter((l) => l.purchase_order_id === po.id)) {
      const item = find(db.items, line.item_id, 'Item');
      const bl = bill ? db.supplier_bill_lines.find((l) => l.bill_id === bill.id && l.line_no === line.line_no) ?? null : null;
      let status: string;
      if (!bill || !bl) status = 'awaiting_bill';
      else if (Number(line.received_qty) < Number(line.qty)) status = 'awaiting_receipt';
      else {
        const qtyVar = Number(bl.qty) !== Number(line.qty);
        const priceVar = bl.unit_price == null || Math.abs(Number(bl.unit_price) - Number(line.unit_price)) > 0.005;
        if (qtyVar || priceVar) status = bill.status === 'approved' ? 'approved' : qtyVar ? 'qty_variance' : 'price_variance';
        else status = 'matched';
      }
      out.push({
        purchase_order_id: po.id,
        po_number: po.number,
        po_status: po.status,
        supplier: supplier?.name ?? '',
        bill_id: bill?.id ?? null,
        bill_number: bill?.number ?? null,
        bill_status: bill?.status ?? null,
        line_no: line.line_no,
        sku: item.sku,
        item: item.name,
        ordered_qty: line.qty,
        received_qty: line.received_qty,
        billed_qty: bl?.qty ?? null,
        po_unit_price: line.unit_price,
        bill_unit_price: bl?.unit_price ?? null,
        status,
      });
    }
  }
  return out.sort((a, b) => b.po_number.localeCompare(a.po_number) || a.line_no - b.line_no);
}

const DOLIBARR_ENTITIES = [
  {
    key: 'customers',
    label: 'Clientes',
    field: 'customers',
    target: 'Sales companies and Billing clients',
    headers: 'Id;Nome;Código de Cliente;Phone;E-mail',
    mapping: [['Id', 'external_ref'], ['Nome', 'name'], ['Código de Cliente', 'code'], ['Phone', 'phone'], ['E-mail', 'email']],
    source_rows: 148,
    existing: (db: State) => db.companies.length,
  },
  {
    key: 'contacts',
    label: 'Contatos',
    field: 'contacts',
    target: 'Sales contacts linked to companies',
    headers: 'ID do contato;Sobrenome;Primeiro nome;Cargo;EMail;Phone;ID da empresa',
    mapping: [['ID do contato', 'external_ref'], ['Primeiro nome + Sobrenome', 'name'], ['Cargo', 'title'], ['EMail', 'email'], ['Phone', 'phone'], ['ID da empresa', 'company']],
    source_rows: 212,
    existing: () => 0, // no contacts table in the demo workspace
  },
  {
    key: 'products',
    label: 'Produtos',
    field: 'products',
    target: 'Sales products and Inventory items',
    headers: 'Id;Ref.;Label;Type;Preço Unit. (liq.)',
    mapping: [['Ref.', 'sku'], ['Label', 'name'], ['Type', 'kind'], ['Preço Unit. (liq.)', 'unit_price']],
    source_rows: 96,
    existing: (db: State) => db.items.length,
  },
  {
    key: 'suppliers',
    label: 'Fornecedores',
    field: 'suppliers',
    target: 'Inventory suppliers and Billing supplier bills',
    headers: 'Id;Nome;Código de fornecedor;Phone;E-mail;Condições de pagamento',
    mapping: [['Id', 'external_ref'], ['Nome', 'name'], ['Código de fornecedor', 'code'], ['E-mail', 'email'], ['Condições de pagamento', 'payment_terms']],
    source_rows: 37,
    existing: (db: State) => db.suppliers.length,
  },
  {
    key: 'quotes',
    label: 'Propostas',
    field: 'quotes',
    target: 'Sales quotes, one row per line item',
    headers: 'Ref. proposta;Company name;Status;Data proposta;Ref. produto;Quantidade;Preço Unit. (liq.)',
    mapping: [['Ref. proposta', 'number'], ['Company name', 'company'], ['Data proposta', 'issue_date'], ['Ref. produto', 'sku'], ['Quantidade', 'qty'], ['Preço Unit. (liq.)', 'unit_price']],
    source_rows: 64,
    existing: (db: State) => db.quotes.length,
  },
  {
    key: 'orders',
    label: 'Pedidos',
    field: 'orders',
    target: 'Sales orders linked to their quote',
    headers: 'Ref. pedido;Company name;Ref. proposta;Data de entrega;Ref. produto;Quantidade;Preço Unit. (liq.)',
    mapping: [['Ref. pedido', 'number'], ['Company name', 'company'], ['Ref. proposta', 'quote'], ['Data de entrega', 'due_date'], ['Ref. produto', 'sku'], ['Quantidade', 'qty']],
    source_rows: 81,
    existing: (db: State) => db.sales_orders.length,
  },
  {
    key: 'invoices',
    label: 'Faturas',
    field: 'invoices',
    target: 'Billing invoices with paid state',
    headers: 'ID fatura;Ref. fatura;Company name;Data Vencimento;Total;Status da fatura',
    mapping: [['ID fatura / Ref. fatura', 'number'], ['Company name', 'company'], ['Data Vencimento', 'due_date'], ['Total', 'total'], ['Status da fatura', 'status']],
    source_rows: 142,
    existing: (db: State) => db.invoices.length,
  },
  {
    key: 'payments',
    label: 'Pagamentos',
    field: 'payments',
    target: 'Billing invoice payments',
    headers: 'ID pagamento;Ref. fatura;Valor Pagamento;Date of payment;Forma de pagamento',
    mapping: [['ID pagamento', 'external_ref'], ['Ref. fatura', 'invoice'], ['Valor Pagamento', 'amount'], ['Date of payment', 'paid_at'], ['Forma de pagamento', 'method']],
    source_rows: 119,
    existing: (db: State) => db.installments.filter((i) => i.status === 'paid').length,
  },
  {
    key: 'supplierBills',
    label: 'Contas a pagar',
    field: 'supplierBills',
    target: 'Billing supplier bills matched to purchase orders',
    headers: 'Id;Ref. fatura fornecedor;Fornecedor;Data Vencimento;Total;Status',
    mapping: [['Ref. fatura fornecedor', 'number'], ['Fornecedor', 'supplier'], ['Data Vencimento', 'due_date'], ['Total', 'total'], ['Status', 'status']],
    source_rows: 58,
    existing: (db: State) => db.supplier_bills.length,
  },
];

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
    list_quotes: (db) =>
      db.quotes
        .map((q): any => ({
          ...q,
          company: find(db.companies, q.company_id, 'Company').name,
          deal: q.deal_id ? db.deals.find((d) => d.id === q.deal_id)?.title ?? null : null,
          order_number: db.sales_orders.find((o) => o.quote_id === q.id)?.number ?? null,
        }))
        .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || b.number.localeCompare(a.number)),
    list_orders: (db) =>
      db.sales_orders
        .map((o): any => ({
          ...o,
          company: find(db.companies, o.company_id, 'Company').name,
          quote_number: o.quote_id ? db.quotes.find((q) => q.id === o.quote_id)?.number ?? null : null,
        }))
        .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.number.localeCompare(a.number)),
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
    three_way_match: (db) => threeWayRows(db),
    three_way_summary: (db) => {
      const rows = threeWayRows(db);
      const count = (...statuses: string[]) => rows.filter((r) => statuses.includes(r.status)).length;
      return [{ matched: count('matched', 'approved'), exceptions: count('price_variance', 'qty_variance'), awaiting: count('awaiting_receipt', 'awaiting_bill'), lines: rows.length }];
    },
  },
  billing: {
    list_invoices: (db) => db.invoices.map((v) => invoiceView(db, v)).sort((a, b) => b.issue_date.localeCompare(a.issue_date)),
    get_invoice: (db, a) => db.invoices.filter((v) => v.id === a.id).map((v) => invoiceView(db, v)),
    list_invoice_lines: (db, a) => db.invoice_lines.filter((l) => l.invoice_id === a.id).sort(bySeq('line_no')),
    list_installments: (db, a) => db.installments.filter((n) => n.invoice_id === a.id).sort(bySeq('seq')),
    list_open_installments: (db) =>
      db.installments
        .filter((n) => n.status === 'open')
        .map((n): any => {
          const inv = db.invoices.find((v) => v.id === n.invoice_id);
          return { ...n, invoice_id: n.invoice_id, invoice_number: inv?.number ?? '', account_name: inv?.account_name ?? '' };
        })
        .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.invoice_number.localeCompare(b.invoice_number)),
    receivable_summary: (db) => {
      const views = db.invoices.map((v) => invoiceView(db, v)).filter((v) => v.outstanding > 0.004);
      const now = today();
      let overdue = 0;
      for (const v of views) {
        overdue += db.installments
          .filter((n) => n.invoice_id === v.id && n.status === 'open' && n.due_date < now)
          .reduce((s, n) => s + Number(n.amount), 0);
      }
      return [{ open_invoices: views.length, outstanding: money2(views.reduce((s, v) => s + v.outstanding, 0)), overdue: money2(overdue) }];
    },
    list_credit_notes: (db) =>
      db.credit_notes
        .map((c): any => ({ ...c, invoice_number: db.invoices.find((v) => v.id === c.invoice_id)?.number ?? '' }))
        .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || b.number.localeCompare(a.number)),
    list_bank_transactions: (db) => {
      const open = db.installments.filter((n) => n.status === 'open');
      return db.bank_transactions
        .map((t): any => {
          const matched = t.matched_installment_id ? db.installments.find((n) => n.id === t.matched_installment_id) : null;
          const matchedInvoice = matched ? db.invoices.find((v) => v.id === matched.invoice_id) : null;
          const suggestion =
            !matched && Number(t.amount) > 0
              ? open.find((n) => Math.abs(Number(n.amount) - Number(t.amount)) < 0.005) ?? null
              : null;
          const suggestedInv = suggestion ? db.invoices.find((v) => v.id === suggestion.invoice_id) : null;
          return {
            ...t,
            matched: !!matched,
            matched_invoice_number: matchedInvoice?.number ?? null,
            suggestion: suggestion
              ? {
                  installment_id: suggestion.id,
                  invoice_id: suggestion.invoice_id,
                  invoice_number: suggestedInv?.number ?? '',
                  account_name: suggestedInv?.account_name ?? '',
                  due_date: suggestion.due_date,
                  amount: suggestion.amount,
                }
              : null,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    },
  },
  'command-center': {
    dashboard_summary: (db) => {
      const openPipeline = db.deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost').reduce((n, d) => n + (d.amount ?? 0), 0);
      const wonValue = db.deals.filter((d) => d.stage === 'won').reduce((n, d) => n + (d.amount ?? 0), 0);
      const openReceivables = db.invoices.map((v) => invoiceView(db, v)).reduce((n, v) => n + v.outstanding, 0);
      const stockAlerts = db.items.filter((i) => situation(i) !== 'ok').length;
      const openOrders = db.sales_orders.filter((o) => o.status !== 'invoiced' && o.status !== 'cancelled').length;
      const quotesWaiting = db.quotes.filter((q) => q.status === 'sent').length;
      return [{ open_pipeline: money2(openPipeline), won_value: money2(wonValue), open_receivables: money2(openReceivables), stock_alerts: stockAlerts, open_orders: openOrders, quotes_waiting: quotesWaiting }];
    },
    list_onboarding: (db) => [...db.onboarding_tasks].sort((a, b) => a.seq - b.seq).map((s) => ({ ...s })),
  },
  'dolibarr-import': {
    list_import_entities: (db) =>
      DOLIBARR_ENTITIES.map((e) => {
        const existing = e.existing(db);
        return {
          key: e.key,
          label: e.label,
          field: e.field,
          target: e.target,
          headers: e.headers,
          mapping: e.mapping.map(([from, to]) => ({ from, to })),
          source_rows: e.source_rows,
          existing,
          new_rows: Math.max(e.source_rows - existing, 0),
          errors: 0,
        };
      }),
    list_import_runs: (db) => [...db.import_runs].sort((a, b) => b.started_at.localeCompare(a.started_at)),
  },
  'manifest-studio': {
    preview_deals: (db) =>
      db.deals
        .map((d): any => ({
          ...d,
          company: find(db.companies, d.company_id, 'Company').name,
          owner_name: TEAM.find((u) => u.id === d.owner_id)?.name ?? null,
        }))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 8),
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
    convert_quote(db, a) {
      const quote = find(db.quotes, a.id, 'Quote');
      if (quote.status !== 'sent') fail(400, 'Only sent quotes can be converted');
      if (db.sales_orders.some((o) => o.quote_id === quote.id)) fail(409, 'Quote already has an order');
      const year = today().slice(0, 4);
      const max = db.sales_orders.reduce((n, o) => {
        const match = String(o.number).match(/-(\d+)$/);
        return Math.max(n, match ? Number(match[1]) : 0);
      }, 0);
      const order = {
        id: crypto.randomUUID(),
        number: `SO-${year}-${pad4(max + 1)}`,
        company_id: quote.company_id,
        quote_id: quote.id,
        status: 'open',
        order_date: today(),
        due_date: quote.valid_until ?? null,
        total: quote.total,
      };
      db.sales_orders.push(order);
      quote.status = 'accepted';
      markStep(db, 'step-quote');
      return [order];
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
      markStep(db, 'step-receive');
      return [po];
    },
    approve_supplier_bill(db, a) {
      const bill = find(db.supplier_bills, a.id, 'Supplier bill');
      if (bill.status === 'approved') return [bill];
      if (bill.status !== 'exception') fail(400, 'Only bills with a variance need approval');
      bill.status = 'approved';
      return [bill];
    },
  },
  billing: {
    record_payment(db, a) {
      const part = find(db.installments, a.id, 'Installment');
      if (part.status !== 'paid') Object.assign(part, { status: 'paid', reference: String(a.reference ?? '').slice(0, 80) || part.reference });
      const invoice = find(db.invoices, part.invoice_id, 'Invoice');
      refreshInvoice(db, invoice);
      return [invoice];
    },
    issue_credit_note(db, a) {
      const invoice = find(db.invoices, a.invoice_id, 'Invoice');
      const amount = money2(a.amount);
      if (!Number.isFinite(amount) || amount <= 0) fail(400, 'Amount must be greater than zero');
      if (amount > invoiceView(db, invoice).outstanding + 0.005) fail(400, 'Credit note exceeds outstanding balance');
      const reason = String(a.reason ?? '').trim().slice(0, 200) || 'Credit note';
      const max = db.credit_notes.reduce((n, c) => {
        const match = String(c.number).match(/-(\d+)$/);
        return Math.max(n, match ? Number(match[1]) : 0);
      }, 0);
      const credit = {
        id: crypto.randomUUID(),
        number: `CN-${today().slice(0, 4)}-${pad4(max + 1)}`,
        invoice_id: invoice.id,
        account_name: invoice.account_name,
        issue_date: today(),
        amount,
        reason,
        status: 'issued',
      };
      db.credit_notes.push(credit);
      refreshInvoice(db, invoice);
      return [credit];
    },
    match_bank_transaction(db, a) {
      const txn = find(db.bank_transactions, a.id, 'Bank transaction');
      if (txn.matched_installment_id) fail(409, 'Transaction is already matched');
      if (Number(txn.amount) <= 0) fail(400, 'Only incoming transactions can be matched');
      const suggested = db.installments.find((n) => n.status === 'open' && Math.abs(Number(n.amount) - Number(txn.amount)) < 0.005);
      const part = a.installment_id ? find(db.installments, a.installment_id, 'Installment') : suggested ?? fail(400, 'No open installment matches this amount');
      if (part.status === 'paid') fail(409, 'Installment is already paid');
      if (Math.abs(Number(part.amount) - Number(txn.amount)) > 0.005) fail(400, 'Transaction amount does not match the installment');
      const reference = `Bank: ${txn.reference || txn.description}`.slice(0, 80);
      Object.assign(part, { status: 'paid', reference });
      txn.matched_installment_id = part.id;
      refreshInvoice(db, find(db.invoices, part.invoice_id, 'Invoice'));
      markStep(db, 'step-reconcile');
      return [txn, part];
    },
    import_bank_transactions(db, a) {
      if (!Array.isArray(a.transactions)) fail(400, 'Transactions must be a list');
      const incoming = a.transactions.slice(0, 200);
      const keyOf = (date: string, amount: number, reference: string | null, description: string) => `${date}|${amount.toFixed(2)}|${reference ?? description.trim().toUpperCase()}`;
      const seen = new Set(db.bank_transactions.map((t) => keyOf(t.date, Number(t.amount), t.reference ?? null, t.description)));
      const added: any[] = [];
      for (const raw of incoming) {
        if (!raw || typeof raw !== 'object') fail(400, 'Invalid transaction row');
        const date = String(raw.date ?? '').slice(0, 10);
        if (!isDate(date)) fail(400, 'Transaction date must be YYYY-MM-DD');
        const description = String(raw.description ?? '').trim();
        if (!description || description.length > 200) fail(400, 'Description must be 1 to 200 characters');
        const amount = money2(raw.amount);
        if (!Number.isFinite(amount) || amount === 0) fail(400, 'Transaction amount must be non-zero');
        const reference = raw.reference ? String(raw.reference).trim().slice(0, 80) : null;
        const key = keyOf(date, amount, reference, description);
        if (seen.has(key)) continue;
        seen.add(key);
        const row = { id: crypto.randomUUID(), date, description, amount, reference, matched_installment_id: null };
        added.push(row);
      }
      db.bank_transactions.push(...added);
      return added;
    },
  },
  'command-center': {
    set_onboarding_step(db, a) {
      const step = find(db.onboarding_tasks, a.id, 'Step');
      step.done = typeof a.done === 'boolean' ? a.done : !step.done;
      return [step];
    },
  },
  'dolibarr-import': {
    record_import_preview(db) {
      markStep(db, 'step-import');
      return [{ ok: true }];
    },
  },
  'manifest-studio': {
    record_manifest_edit(db, a) {
      if (a.summary != null && String(a.summary).length > 200) fail(400, 'Summary must be 200 characters or less');
      markStep(db, 'step-manifest');
      return [{ ok: true }];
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

function folderMap(db: State) {
  return new Map(db.folders.map((f) => [f.id, f]));
}

function folderLabel(db: State, id: string, seen = new Set<string>()): string {
  const f = folderMap(db).get(id);
  if (!f || seen.has(id)) return '';
  seen.add(id);
  if (!f.parent_id) return f.name;
  const parent = folderLabel(db, f.parent_id, seen);
  return parent ? `${parent} / ${f.name}` : f.name;
}

function appFolderId(db: State, slug: string) {
  return db.app_folder.find((r) => r.slug === slug)?.folder_id ?? null;
}

function folderCounts(db: State, folderId: string, apps: AppMeta[]) {
  const appsHere = apps.filter((a) => appFolderId(db, a.slug) === folderId).length;
  const subfolders = db.folders.filter((f) => f.parent_id === folderId).length;
  return { apps: appsHere, subfolders };
}

function listFolders(db: State, apps: AppMeta[], parent: string | null, flat: boolean) {
  if (flat) {
    return db.folders
      .map((f) => ({ id: f.id, name: f.name, parent_id: f.parent_id ?? null, label: folderLabel(db, f.id) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }
  const matchParent = (f: Record<string, any>) =>
    parent ? f.parent_id === parent : f.parent_id == null || f.parent_id === '';
  return db.folders
    .filter(matchParent)
    .map((f) => ({ id: f.id, name: f.name, ...folderCounts(db, f.id, apps) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function appRecord(db: State, app: AppMeta, origin: string) {
  const folder_id = appFolderId(db, app.slug);
  return {
    ...app,
    id: APP_IDS[app.slug],
    kind: 'app',
    workspace_id: WS.id,
    workspace: WS.slug,
    owner_name: '',
    created_by: '',
    folder_id,
    folder_path: folder_id ? folderLabel(db, folder_id) : '',
    content_url: `${origin}/apps/${app.slug}/`,
  };
}

function route(db: State, apps: AppMeta[], origin: string, method: string, path: string, search: URLSearchParams, body: any): any {
  const is = (m: string, p: string) => method === m && path === p;
  const appBy = (key: 'slug' | 'id', value: string) => apps.find((a) => (key === 'slug' ? a.slug : APP_IDS[a.slug]) === value) ?? fail(404, 'App not found');
  if (is('GET', '/me')) return me(db, apps, origin);
  if (is('GET', '/public/branding')) return branding();
  if (is('GET', '/public/shell-config')) return {};
  if (is('GET', '/workspaces')) return [workspace(apps)];
  if (is('GET', '/permissions')) return { all: PERMS };
  if (is('GET', '/me/shared')) return structuredClone(db.shared);
  if (method === 'GET' && ['/me/pins', '/me/tokens', '/me/oauth/grants', '/me/snowflake/connections'].includes(path)) return [];
  if (is('POST', '/auth/logout')) return { ok: true };
  if (is('PUT', '/me/prefs')) {
    if (['light', 'dark', 'system'].includes(body?.theme)) db.theme = body.theme;
    return { ok: true };
  }
  if (path === '/me' || path.startsWith('/me/')) fail(403, 'This change isn’t available in the demo');

  const rt = path.match(/^\/rt\/apps\/([^/]+)\/(queries|actions)\/(\w+)$/);
  if (rt && method === 'POST') {
    const [, id, kind, name] = rt;
    const slug = appBy('id', id).slug;
    const table = (kind === 'queries' ? queries : actions)[slug];
    if (!table || !Object.hasOwn(table, name)) fail(404, `Unknown endpoint ${name}`);
    const rows = table[name](db, body?.args ?? {});
    return { columns: Object.keys(rows[0] ?? {}).map((n) => ({ name: n })), rows: structuredClone(rows), row_count: rows.length, ms: 1 };
  }

  const scoped = path.match(/^\/(?:workspaces|w)\/([^/]+)(\/.*)?$/);
  if (scoped) {
    if (scoped[1] !== WS.slug) fail(404, 'Workspace not found');
    const tail = scoped[2] ?? '';
    if (method === 'GET') {
      if (tail === '') return workspace(apps);
      if (tail === '/apps') return apps.map((a) => appRecord(db, a, origin));
      if (tail === '/layout') return db.layout;
      if (tail === '/users') return TEAM;
      if (tail === '/groups') return [{ id: 'g-sales', name: 'sales-ops' }];
      if (tail === '/folders') {
        const flat = search.get('flat') === '1';
        const parent = search.get('parent');
        return listFolders(db, apps, parent, flat);
      }
      if (tail === '/audit') return [...db.audit].sort((a, b) => b.at.localeCompare(a.at));
      if (['/grants', '/roles'].includes(tail)) return [];
    }
    if (method === 'PUT' && tail === '/layout') {
      if (Array.isArray(body?.sidebar)) db.layout.sidebar = body.sidebar;
      if (Array.isArray(body?.tabs)) db.layout.tabs = body.tabs;
      return db.layout;
    }
    const one = tail.match(/^\/apps\/([^/]+)(\/token)?$/);
    if (one) {
      const app = appBy('slug', one[1]);
      if (method === 'GET' && !one[2]) return appRecord(db, app, origin);
      if (method === 'POST' && one[2]) return { token: 'demo', expires_at: new Date(Date.now() + 600_000).toISOString() };
    }
  }
  return fail(404, 'This isn’t available in the demo');
}

export function handle(db: State, apps: AppMeta[], origin: string, method: string, url: string, body?: unknown): { status: number; data: any } {
  const u = new URL(url, origin);
  const path = u.pathname.replace(/^\/api\/v1/, '').replace(/\/$/, '');
  try {
    return { status: 200, data: route(db, apps, origin, method.toUpperCase(), path, u.searchParams, body) };
  } catch (e) {
    if (!(e instanceof HttpError)) throw e;
    return { status: e.status, data: { error: { message: e.message, code: 'demo' } } };
  }
}
