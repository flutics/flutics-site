// Reads apps/<slug>/flutics.yaml into the metadata the shell shows on app pages.
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export const SLUGS = ['approvals', 'command-center', 'sales', 'billing', 'inventory', 'shipping', 'production', 'inbox', 'import'];
const PUBLISHED = '2026-12-30T12:00:00.000Z';

export function loadApp(slug) {
  const raw = readFileSync(new URL(`../apps/${slug}/flutics.yaml`, import.meta.url), 'utf8');
  const doc = parse(raw);
  const args = (list) => Object.entries(list ?? {}).map(([name, spec]) => ({ name, optional: !!spec?.optional, source: spec?.source }));
  const manifest = {
    owners: doc.owners ?? [],
    tables: Object.entries(doc.tables ?? {}).map(([name, t]) => ({ name, visibility: t.visibility ?? 'private', columns: Object.keys(t.columns ?? {}).map((c) => ({ name: c })) })),
    queries: (doc.queries ?? []).map((q) => ({ id: q.id, args: args(q.args), rate_limit: q.rate_limit })),
    actions: (doc.actions ?? []).map((a) => ({ id: a.id, kind: a.kind, args: args(a.args), rate_limit: a.rate_limit })),
  };
  return {
    slug,
    name: doc.name,
    description: doc.description ?? '',
    labels: doc.labels ?? undefined,
    category: doc.category ?? '',
    color: doc.color,
    version: doc.version,
    version_id: `${slug}@${doc.version}`,
    toolchain: doc.toolchain,
    published_at: PUBLISHED,
    tables: manifest.tables.length,
    queries: manifest.queries.length,
    actions: manifest.actions.length,
    exports: [],
    imports: [],
    url: `/w/lumina/apps/${slug}`,
    content_path: `/apps/${slug}/`,
    manifest,
    manifest_yaml: raw,
    versions: [{ version: doc.version, published_at: PUBLISHED, by: '', trigger: 'publish' }],
  };
}
