// Sample workspace. Companies are invented; people are roles, never names.
export const SEED_VERSION = 3;

export const USER = { id: 'u-guest', name: 'Guest', email: 'guest@alder-light.example' };
export const TEAM = [
  USER,
  { id: 'u-sales', name: 'Sales Desk', email: 'sales@alder-light.example' },
  { id: 'u-projects', name: 'Projects Desk', email: 'projects@alder-light.example' },
];

export const APP_IDS: Record<string, string> = {
  'command-center': '44444444-4444-4444-8444-444444444441',
  'sales-crm': '11111111-1111-4111-8111-111111111111',
  billing: '33333333-3333-4333-8333-333333333333',
  inventory: '22222222-2222-4222-8222-222222222222',
  'dolibarr-import': '55555555-5555-4555-8555-555555555551',
  'manifest-studio': '66666666-6666-4666-8666-666666666661',
};

type Row = Record<string, any>;
const rows = (keys: string, values: any[][]): Row[] => values.map((v) => Object.fromEntries(keys.split(' ').map((k, i) => [k, v[i]])));

export function seed(now = Date.now()) {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  const [guest, sales, projects] = TEAM.map((u) => u.id);
  return {
    version: SEED_VERSION,
    theme: 'light',
    layout: {
      custom: true,
      sidebar: [
        ...['home', 'catalog', 'shared'].map((ref) => ({ type: 'page', ref })),
        ...Object.keys(APP_IDS).map((ref) => ({ type: 'app', ref })),
      ],
      tabs: [] as string[],
    },
    onboarding_tasks: [
      { id: 'step-pipeline', seq: 1, label: 'Review the sales pipeline', hint: 'Open Sales to see deals by stage.', done: true },
      { id: 'step-quote', seq: 2, label: 'Convert a quote to an order', hint: 'Sales → Quotes', done: false },
      { id: 'step-reconcile', seq: 3, label: 'Match a bank transaction', hint: 'Billing → Bank reconciliation', done: false },
      { id: 'step-receive', seq: 4, label: 'Receive a purchase order', hint: 'Inventory → Purchase orders', done: false },
      { id: 'step-import', seq: 5, label: 'Preview a Dolibarr CSV map', hint: 'Dolibarr Import', done: false },
      { id: 'step-manifest', seq: 6, label: 'Add a field in Manifest Studio', hint: 'Manifest Studio', done: false },
    ],
    companies: rows('id name domain segment', [
      ['c-sierra', 'Sierra Blue Hotel', 'sierrabluehotel.example', 'enterprise'],
      ['c-form', 'Form & Light Distributors', 'formandlight.example', 'mid_market'],
      ['c-south', 'South Tide Construction', 'southtide.example', 'mid_market'],
      ['c-oak', 'Oak & Linen Interiors', 'oakandlinen.example', 'smb'],
      ['c-copper', 'Copper Atelier Architecture', 'copperatelier.example', 'smb'],
      ['c-fig', 'The Old Fig Restaurant', 'oldfig.example', 'smb'],
      ['c-free', 'Free Line Studio', 'freeline.example', 'smb'],
      ['c-water', 'Waterside Inn', 'watersideinn.example', 'smb'],
      ['c-willow', 'Willow Path Studio', 'willowpath.example', 'smb'],
    ]),
    deals: rows('id title company_id stage amount close_date owner_id updated_at', [
      ['d-1', 'Garden path lighting', 'c-water', 'lead', 18400, '2026-12-20', guest, ago(1)],
      ['d-2', 'Lobby pendants, second building', 'c-willow', 'lead', 14680, '2026-12-28', projects, ago(3)],
      ['d-3', 'Dining room pendants', 'c-fig', 'qualified', 6200, '2026-12-10', guest, ago(7)],
      ['d-4', 'Showroom refresh, wall lights', 'c-oak', 'proposal', 63900, '2026-12-08', guest, ago(26)],
      ['d-5', 'Studio ceiling lights', 'c-copper', 'proposal', 27900, '2026-12-12', guest, ago(30)],
      ['d-6', 'Annex suites, 12 pendants', 'c-sierra', 'proposal', 64500, '2026-12-15', guest, ago(52)],
      ['d-7', 'Site office lighting', 'c-south', 'proposal', 74500, '2026-12-22', sales, ago(75)],
      ['d-8', 'Warehouse restock, Q1', 'c-form', 'won', 118000, '2026-11-20', projects, ago(120)],
      ['d-9', 'Banquet hall sconces', 'c-sierra', 'won', 47100, '2026-11-18', guest, ago(190)],
      ['d-10', 'Retail floor refresh', 'c-form', 'qualified', 38900, '2026-12-05', guest, ago(260)],
    ]),
    quotes: rows('id number company_id deal_id status issue_date valid_until total', [
      ['q-1', 'QT-2026-0142', 'c-willow', 'd-2', 'sent', '2026-12-01', '2026-12-31', 14680],
      ['q-2', 'QT-2026-0138', 'c-oak', 'd-4', 'sent', '2026-11-24', '2026-12-24', 63900],
      ['q-3', 'QT-2026-0131', 'c-sierra', 'd-6', 'accepted', '2026-11-15', '2026-12-15', 64500],
      ['q-4', 'QT-2026-0126', 'c-form', 'd-8', 'accepted', '2026-11-05', '2026-12-05', 118000],
      ['q-5', 'QT-2026-0121', 'c-copper', 'd-5', 'accepted', '2026-11-02', '2026-12-02', 27900],
    ]),
    sales_orders: rows('id number company_id quote_id status order_date due_date total', [
      ['o-1', 'SO-2026-0304', 'c-sierra', 'q-3', 'in_production', '2026-11-18', '2026-12-15', 64500],
      ['o-2', 'SO-2026-0301', 'c-form', 'q-4', 'shipped', '2026-11-08', '2026-11-28', 118000],
      ['o-3', 'SO-2026-0306', 'c-copper', 'q-5', 'invoiced', '2026-11-20', '2026-12-10', 27900],
    ]),
    suppliers: rows('id name city state', [
      ['s-horizon', 'Horizon Glassworks', 'Portland', 'OR'],
      ['s-valley', 'Valley Forge Casting', 'Bethlehem', 'PA'],
    ]),
    items: rows('id sku name kind uom min_qty on_hand reserved incoming', [
      ['i-lis', 'DV-LIS', 'Opal glass diffuser Lis', 'component', 'ea', 40, 82, 26, 0],
      ['i-kit', 'KF-M6', 'M6 fixing kit', 'component', 'ea', 60, 30, 46, 0],
      ['i-led', 'DR-LED20', 'LED driver 20 W', 'component', 'ea', 10, 0, 8, 0],
      ['i-dv38', 'DV-38', 'Sandblasted glass diffuser Ø38', 'component', 'ea', 20, 55, 24, 0],
      ['i-carton', 'EMB-4545', 'Carton 45×45', 'packaging', 'ea', 100, 85, 24, 60],
      ['i-trail', 'BZ-TRI-BE', 'Path bollard Trail · Brushed bronze', 'finished', 'ea', 12, 52, 18, 0],
      ['i-dune', 'DV-DUN-58', 'Opal glass diffuser Dune Ø58', 'component', 'ea', 10, 24, 16, 0],
      ['i-ingot', 'LG-CUSN10', 'Bronze ingot CuSn10', 'raw', 'kg', 500, 412, 0, 250],
    ]),
    purchase_orders: rows('id number supplier_id status total', [
      ['p-29', 'PO-26-0029', 's-valley', 'received', 384],
      ['p-30', 'PO-26-0030', 's-horizon', 'sent', 984],
      ['p-31', 'PO-26-0031', 's-horizon', 'received', 4515.6],
      ['p-32', 'PO-26-0032', 's-valley', 'approved', 3100],
    ]),
    purchase_order_lines: rows('purchase_order_id line_no item_id qty uom unit_price received_qty', [
      ['p-29', 1, 'i-trail', 10, 'ea', 38.4, 10],
      ['p-30', 1, 'i-carton', 40, 'ea', 14.5, 0],
      ['p-30', 2, 'i-carton', 20, 'ea', 20.2, 0],
      ['p-31', 1, 'i-lis', 60, 'ea', 48.5, 60],
      ['p-31', 2, 'i-dv38', 24, 'ea', 36.9, 24],
      ['p-31', 3, 'i-dune', 10, 'ea', 72, 10],
      ['p-32', 1, 'i-ingot', 250, 'kg', 12.4, 0],
    ]),
    supplier_bills: rows('id number supplier_id purchase_order_id status bill_date due_date total', [
      ['b-1', 'BILL-VF-2081', 's-valley', 'p-29', 'matched', '2026-11-16', '2026-12-16', 384],
      ['b-2', 'BILL-HG-1044', 's-horizon', 'p-31', 'exception', '2026-12-05', '2027-01-04', 4525.2],
    ]),
    supplier_bill_lines: rows('bill_id line_no item_id qty unit_price', [
      ['b-1', 1, 'i-trail', 10, 38.4],
      ['b-2', 1, 'i-lis', 60, 48.5],
      ['b-2', 2, 'i-dv38', 24, 37.3],
      ['b-2', 3, 'i-dune', 10, 72],
    ]),
    invoices: rows('id number account_name status issue_date total paid installment_count', [
      ['v-218', 'INV-2026-0218', 'Sierra Blue Hotel', 'open', '2026-11-18', 47100, 15700, 3],
      ['v-214', 'INV-2026-0214', 'Form & Light Distributors', 'open', '2026-11-12', 56590, 0, 2],
      ['v-209', 'INV-2026-0209', 'Free Line Studio', 'paid', '2026-11-08', 9640, 9640, 1],
      ['v-220', 'INV-2026-0220', 'Oak & Linen Interiors', 'open', '2026-12-02', 12500, 0, 1],
    ]),
    invoice_lines: rows('invoice_id line_no description qty uom unit_price line_total', [
      ['v-218', 1, 'Path bollard Trail · Brushed bronze', 18, 'ea', 690, 12420],
      ['v-218', 2, 'Pendant Aurora Ø40 · Brushed bronze', 12, 'ea', 2890, 34680],
      ['v-214', 1, 'Warehouse restock, Q1', 1, 'lot', 56590, 56590],
      ['v-209', 1, 'Studio ceiling lights', 1, 'lot', 9640, 9640],
      ['v-220', 1, 'Showroom pendant install', 5, 'ea', 2500, 12500],
    ]),
    installments: rows('id invoice_id seq due_date amount status reference', [
      ['n-1', 'v-218', 1, '2026-11-18', 15700, 'paid', 'ACH: REC-2026-0412'],
      ['n-2', 'v-218', 2, '2026-12-18', 15700, 'open', null],
      ['n-3', 'v-218', 3, '2027-01-17', 15700, 'open', null],
      ['n-4', 'v-214', 1, '2026-12-12', 28295, 'open', null],
      ['n-5', 'v-214', 2, '2027-01-12', 28295, 'open', null],
      ['n-6', 'v-209', 1, '2026-11-08', 9640, 'paid', 'ACH: REC-2026-0398'],
      ['n-7', 'v-220', 1, '2027-01-02', 12500, 'open', null],
    ]),
    credit_notes: rows('id number invoice_id account_name issue_date amount reason status', [
      ['cn-1', 'CN-2026-0038', 'v-218', 'Sierra Blue Hotel', '2026-11-22', 1200, 'Damaged diffuser returned', 'issued'],
      ['cn-2', 'CN-2026-0041', 'v-220', 'Oak & Linen Interiors', '2026-12-02', 1250, 'Goodwill adjustment', 'issued'],
    ]),
    bank_transactions: rows('id date description amount reference matched_installment_id', [
      ['t-1', '2026-11-18', 'ACH SIERRA BLUE HOTEL', 15700, 'REC-2026-0412', 'n-1'],
      ['t-2', '2026-12-10', 'ACH FORM & LIGHT DISTRIBUTORS', 28295, 'REC-2026-0431', null],
      ['t-3', '2026-12-12', 'WIRE SIERRA BLUE HOTEL', 15700, 'REC-2026-0432', null],
      ['t-4', '2026-12-15', 'BANK FEE', -35, 'FEE-2026-12', null],
      ['t-5', '2026-12-20', 'CARD PURCHASE PACKAGING', 642.5, 'CARD-2026-12', null],
    ]),
    import_runs: rows('id status started_at source entities created updated skipped failed', [
      ['ir-1', 'completed', '2026-11-18T14:20:00.000Z', 'Dolibarr CSV', 9, 142, 0, 0, 0],
      ['ir-2', 'completed', '2026-11-12T09:05:00.000Z', 'Dolibarr CSV', 9, 58, 12, 0, 0],
    ]),
    folders: rows('id name parent_id', [
      ['f-o2c', 'Order-to-cash', null],
      ['f-p2p', 'Procure-to-pay', null],
      ['f-platform', 'Platform', null],
    ]),
    app_folder: rows('slug folder_id', [
      ['command-center', 'f-o2c'],
      ['sales-crm', 'f-o2c'],
      ['billing', 'f-o2c'],
      ['inventory', 'f-p2p'],
      ['dolibarr-import', 'f-platform'],
      ['manifest-studio', 'f-platform'],
    ]),
    audit: rows('action target actor at', [
      ['app.publish', 'Billing', 'Projects Desk', ago(4)],
      ['app.publish', 'Inventory', 'Projects Desk', ago(22)],
      ['grant.approved', 'Sales → Billing receivables', 'Projects Desk', ago(36)],
      ['folder.share', 'Order-to-cash', 'Sales Desk', ago(52)],
      ['app.share', 'Field catalog', 'Sales Desk', ago(68)],
      ['app.publish', 'Dolibarr Import', 'Projects Desk', ago(96)],
    ]),
    shared: [
      {
        app_id: '77777777-7777-4777-8777-777777777771',
        slug: 'field-catalog',
        name: 'Field catalog',
        kind: 'app',
        color: '#0e7c66',
        version: '0.4.2',
        level: 'viewer',
        via_name: 'North Pier Trading',
        workspace: 'north-pier',
        url: 'https://north-pier.flutics.com/w/north-pier/apps/field-catalog',
      },
    ],
  };
}

export type State = ReturnType<typeof seed>;
