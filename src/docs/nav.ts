export type DocPage = { path: string; title: string; navLabel: string };

export const DOC_PAGES: DocPage[] = [
  { path: '/docs', title: 'Overview & Quickstart', navLabel: 'Overview' },
  { path: '/docs/build-an-app', title: 'Build your first app', navLabel: 'Build an app' },
  { path: '/docs/manifest', title: 'Manifest & architecture', navLabel: 'Manifest' },
  { path: '/docs/cross-app', title: 'Cross-app sharing', navLabel: 'Cross-app' },
  { path: '/docs/cli', title: 'CLI & publishing', navLabel: 'CLI' },
  { path: '/docs/dolibarr-migration', title: 'Migrating from Dolibarr', navLabel: 'Migration' },
  { path: '/docs/skills', title: 'Agent skills', navLabel: 'Skills' },
];

export function docNeighbors(path: string): { prev?: DocPage; next?: DocPage } {
  const i = DOC_PAGES.findIndex((p) => p.path === path);
  if (i < 0) return {};
  return { prev: DOC_PAGES[i - 1], next: DOC_PAGES[i + 1] };
}