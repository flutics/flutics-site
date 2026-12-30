// The part of the Flutics /api/v1 surface the shell and the sample apps call, over one plain state object.
import { APP_IDS, TEAM, USER, type State } from './seed.ts';
import { buildHandlers } from './runtime.ts';

export const WS = { id: 'ws-lumina', slug: 'lumina', name: 'Lumina Bronze', org: 'Lumina Bronze Iluminação Ltda.' };
const PERMS = ['apps:read', 'apps:execute', 'workspaces:update'];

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

const registry = buildHandlers(Object.keys(APP_IDS));
export const queries = registry.queries;
export const actions = registry.actions;

function workspace(apps: AppMeta[]) {
  return { ...WS, members: TEAM.length, groups: 1, apps: apps.length, permissions: PERMS };
}

function me(db: State, apps: AppMeta[], origin: string) {
  return {
    user: { ...USER, kind: 'internal', source: 'local' },
    workspaces: [workspace(apps)],
    prefs: { theme: db.theme, default_workspace: WS.slug, locale: db.locale },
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
    if (body?.locale === 'en' || body?.locale === 'pt-BR') db.locale = body.locale;
    return { ok: true };
  }
  if (path === '/me' || path.startsWith('/me/')) fail(403, 'This change isn’t available in the demo');

  const rt = path.match(/^\/rt\/apps\/([^/]+)\/(queries|actions)\/([\w.]+)$/);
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
      if (tail === '/groups') return [{ id: 'g-sales', name: 'sales-manager' }];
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