export type DocPage = { path: string; title: string; navLabel: string };
export type DocSection = { title: string; pages: DocPage[] };

export const DOC_SECTIONS: DocSection[] = [
  {
    title: 'Get started',
    pages: [{ path: '/docs', title: 'Overview & Quickstart', navLabel: 'Overview' }],
  },
  {
    title: 'Use the Business Suite',
    pages: [
    { path: '/docs/suite', title: 'Business home', navLabel: 'Business home' },
    { path: '/docs/suite/sales', title: 'Sales', navLabel: 'Sales' },
    { path: '/docs/suite/billing', title: 'Billing and payables', navLabel: 'Billing' },
    { path: '/docs/suite/inventory', title: 'Inventory and purchasing', navLabel: 'Inventory' },
    { path: '/docs/suite/production', title: 'Production', navLabel: 'Production' },
    { path: '/docs/suite/shipping', title: 'Shipping', navLabel: 'Shipping' },
    { path: '/docs/suite/automations', title: 'Automations', navLabel: 'Automations' },
    { path: '/docs/suite/collaboration', title: 'Comments, mentions and notifications', navLabel: 'Collaboration' },
    { path: '/docs/suite/import-export', title: 'CSV import and export', navLabel: 'CSV import/export' },
    ],
  },
  {
    title: 'Administer',
    pages: [
    { path: '/docs/admin/users-and-roles', title: 'Users, roles and groups', navLabel: 'Users and roles' },
    { path: '/docs/admin/sharing', title: 'Sharing and teams', navLabel: 'Sharing' },
    { path: '/docs/admin/mcp', title: 'Connect ChatGPT, Claude and other agents', navLabel: 'Connect agents (MCP)' },
    { path: '/docs/admin/sso', title: 'Single sign-on', navLabel: 'SSO' },
    { path: '/docs/admin/email', title: 'Email setup', navLabel: 'Email' },
    { path: '/docs/admin/data-privacy', title: 'Data export, privacy and retention', navLabel: 'Data and privacy' },
    { path: '/docs/admin/security', title: 'Security and trust', navLabel: 'Security' },
    { path: '/docs/admin/self-hosting', title: 'Self-hosting overview', navLabel: 'Self-hosting' },
    ],
  },
  {
    title: 'Build on Flutics',
    pages: [
    { path: '/docs/build-an-app', title: 'Build your first app', navLabel: 'Build an app' },
    { path: '/docs/manifest', title: 'Manifest & architecture', navLabel: 'Manifest' },
    { path: '/docs/cross-app', title: 'Cross-app sharing', navLabel: 'Cross-app' },
    { path: '/docs/app-events', title: 'App events', navLabel: 'App events' },
    { path: '/docs/cli', title: 'CLI & publishing', navLabel: 'CLI' },
    { path: '/docs/dolibarr-migration', title: 'Migrating from Dolibarr', navLabel: 'Migration' },
    { path: '/docs/skills', title: 'Agent skills', navLabel: 'Skills' },
    ],
  },
];

export const DOC_PAGES: DocPage[] = DOC_SECTIONS.flatMap((s) => s.pages);

export function docNeighbors(path: string): { prev?: DocPage; next?: DocPage } {
  const i = DOC_PAGES.findIndex((p) => p.path === path);
  if (i < 0) return {};
  return { prev: DOC_PAGES[i - 1], next: DOC_PAGES[i + 1] };
}
