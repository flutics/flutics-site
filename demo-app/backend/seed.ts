// Lumina Bronze — fictional lighting manufacturer (pt-BR demo workspace).
export const SEED_VERSION = 4;

export const USER = { id: 'u-guest', name: 'Visitante', email: 'visitante@lumina-bronze.example' };
export const TEAM = [
  USER,
  { id: 'u-sales', name: 'Equipe Comercial', email: 'comercial@lumina-bronze.example' },
  { id: 'u-ops', name: 'Operações', email: 'operacoes@lumina-bronze.example' },
];

export const APP_IDS: Record<string, string> = {
  'command-center': '44444444-4444-4444-8444-444444444441',
  sales: '11111111-1111-4111-8111-111111111111',
  billing: '33333333-3333-4333-8333-333333333333',
  inventory: '22222222-2222-4222-8222-222222222222',
  shipping: '77777777-7777-4777-8777-777777777772',
  production: '88888888-8888-4888-8888-888888888883',
  inbox: '99999999-9999-4999-8999-999999999994',
  import: '55555555-5555-4555-8555-555555555551',
};

const SLUGS = Object.keys(APP_IDS);

export function seed(now = Date.now()) {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  return {
    version: SEED_VERSION,
    theme: 'light',
    locale: 'pt-BR',
    onboarding_done: false,
    layout: {
      custom: true,
      sidebar: [
        { type: 'page', ref: 'home' },
        { type: 'page', ref: 'catalog' },
        ...SLUGS.map((ref) => ({ type: 'app', ref })),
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