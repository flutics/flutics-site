// Lumina Bronze — fictional lighting manufacturer; demo opens the English approvals app first.
export const SEED_VERSION = 5;

export const USER = { id: 'u-guest', name: 'Guest', email: 'guest@demo.example' };
export const TEAM = [
  USER,
  { id: 'u-requester', name: 'Alex Morgan', email: 'alex@demo.example' },
  { id: 'u-sales', name: 'Equipe Comercial', email: 'comercial@lumina-bronze.example' },
  { id: 'u-ops', name: 'Operações', email: 'operacoes@lumina-bronze.example' },
];

export const APP_IDS: Record<string, string> = {
  approvals: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'command-center': '44444444-4444-4444-8444-444444444441',
  sales: '11111111-1111-4111-8111-111111111111',
  billing: '33333333-3333-4333-8333-333333333333',
  inventory: '22222222-2222-4222-8222-222222222222',
  shipping: '77777777-7777-4777-8777-777777777772',
  production: '88888888-8888-4888-8888-888888888883',
  inbox: '99999999-9999-4999-8999-999999999994',
  import: '55555555-5555-4555-8555-555555555551',
};

const SUITE_SLUGS = Object.keys(APP_IDS).filter((s) => s !== 'approvals');

export type ApprovalRequest = {
  id: string;
  title: string;
  details: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requester_id: string;
  reason: string | null;
  decided_by: string | null;
  updated_at: string;
};

function initialApprovalRequests(now: number): ApprovalRequest[] {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  return [
    {
      id: 'a1000000-0000-4000-8000-000000000001',
      title: 'Conference ticket — design systems summit',
      details: 'One ticket for the team lead; early-bird pricing ends Friday.',
      status: 'pending',
      requester_id: 'u-requester',
      reason: null,
      decided_by: null,
      updated_at: ago(5),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000002',
      title: '27" monitor for the office',
      details: 'Replace the flickering display at desk 4.',
      status: 'pending',
      requester_id: 'u-requester',
      reason: null,
      decided_by: null,
      updated_at: ago(28),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000003',
      title: 'Vendor security questionnaire',
      details: 'Annual review for the payroll integration.',
      status: 'approved',
      requester_id: 'u-requester',
      reason: null,
      decided_by: USER.id,
      updated_at: ago(72),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000004',
      title: 'Team lunch budget',
      details: 'Q1 planning offsite meal.',
      status: 'rejected',
      requester_id: 'u-requester',
      reason: 'Use the existing per-diems instead.',
      decided_by: USER.id,
      updated_at: ago(96),
    },
  ];
}

export function seed(now = Date.now()) {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  return {
    version: SEED_VERSION,
    theme: 'light',
    locale: 'en',
    onboarding_done: false,
    approval_requests: initialApprovalRequests(now),
    layout: {
      custom: true,
      sidebar: [
        { type: 'app', ref: 'approvals' },
        { type: 'page', ref: 'home' },
        { type: 'page', ref: 'catalog' },
        ...SUITE_SLUGS.map((ref) => ({ type: 'app', ref })),
      ],
      tabs: [] as string[],
    },
    onboarding_tasks: [
      { id: 'step-pipeline', seq: 1, label: 'Revisar o funil de vendas', hint: 'Abra Vendas e veja oportunidades por etapa.', done: false },
      { id: 'step-ship', seq: 2, label: 'Acompanhar uma remessa', hint: 'Expedição → Remessas', done: false },
      { id: 'step-op', seq: 3, label: 'Conferir uma ordem de produção', hint: 'Produção → Ordens', done: false },
      { id: 'step-inbox', seq: 4, label: 'Responder uma conversa', hint: 'Inbox → fila', done: false },
      { id: 'step-import', seq: 5, label: 'Simular importação Dolibarr', hint: 'Importação → histórico', done: false },
    ],
    folders: [
      { id: 'f-o2c', name: 'Pedido a cobrança', parent_id: null },
      { id: 'f-ops', name: 'Operações', parent_id: null },
      { id: 'f-platform', name: 'Plataforma', parent_id: null },
    ],
    app_folder: [
      { slug: 'command-center', folder_id: 'f-o2c' },
      { slug: 'sales', folder_id: 'f-o2c' },
      { slug: 'billing', folder_id: 'f-o2c' },
      { slug: 'inbox', folder_id: 'f-o2c' },
      { slug: 'inventory', folder_id: 'f-ops' },
      { slug: 'shipping', folder_id: 'f-ops' },
      { slug: 'production', folder_id: 'f-ops' },
      { slug: 'import', folder_id: 'f-platform' },
    ],
    audit: [{ action: 'app.publish', target: 'Business Suite', actor: 'Operações', at: ago(12) }],
    shared: [] as unknown[],
  };
}

export type State = ReturnType<typeof seed>;