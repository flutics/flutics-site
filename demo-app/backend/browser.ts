// Loaded as a classic script before the shell and before every app frame: answers /api/v1 from IndexedDB.
import { handle, type AppMeta } from './api.ts';
import { SEED_VERSION, seed, type State } from './seed.ts';

declare const __APPS__: AppMeta[];

const DB = 'flutics-demo';
const STORE = 'workspace';
const KEY = 'state';

let opened: Promise<IDBDatabase> | undefined;
function open() {
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opened;
}

/** One transaction per request, so the shell and app frames never overwrite each other's writes. */
async function transact<T>(fn: (state: State, store: IDBObjectStore) => T): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const get = store.get(KEY);
    let out: T;
    let thrown: unknown;
    get.onsuccess = () => {
      try {
        let state = get.result as State | undefined;
        if (state?.version !== SEED_VERSION) store.put((state = seed()), KEY);
        out = fn(state, store);
      } catch (e) {
        thrown = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(out);
    tx.onabort = tx.onerror = () => reject(thrown ?? tx.error);
  });
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/v1/')) return realFetch(req);
  const text = await req.text();
  let status: number;
  let data: unknown;
  try {
    let body: unknown;
    try {
      body = text ? JSON.parse(text) : undefined;
    } catch {
      body = undefined;
    }
    ({ status, data } = await transact((state, store) => {
      const res = handle(state, __APPS__, location.origin, req.method, req.url, body);
      if (req.method !== 'GET' && res.status === 200) store.put(state, KEY);
      return res;
    }));
  } catch (e) {
    console.error('demo backend', e);
    status = 500;
    data = { error: { message: 'The demo could not use browser storage' } };
  }
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
};

function syncDemoNav() {
  const path = location.pathname;
  const approvals = path.includes('/apps/approvals');
  const suite = !approvals && (path.includes('/w/lumina/home') || path.includes('/w/lumina/apps/') || path.includes('/w/lumina/catalog'));
  for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-demo-nav]')) {
    const here = a.dataset.demoNav === 'approvals' ? approvals : a.dataset.demoNav === 'suite' ? suite : false;
    if (here) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

// The bar exists only on the shell page, not in app frames.
document.addEventListener('DOMContentLoaded', () => {
  const path = location.pathname.replace(/\/$/, '') || '/';
  if (path === '/demo') location.replace('/w/lumina/apps/approvals');

  syncDemoNav();
  window.addEventListener('popstate', syncDemoNav);
  const wrap = <T extends History['pushState']>(fn: T) =>
    function (this: History, ...args: Parameters<T>) {
      const r = fn.apply(this, args);
      syncDemoNav();
      return r;
    };
  history.pushState = wrap(history.pushState);
  history.replaceState = wrap(history.replaceState);

  const reset = document.getElementById('demo-reset') as HTMLButtonElement | null;
  if (!reset) return;
  const note = document.getElementById('demo-note')!;
  open().catch(() => {
    // Without storage every request fails and the shell would show a sign-in form.
    note.textContent = 'The demo needs browser storage. Allow site data, then reload.';
    document.getElementById('root')!.hidden = true;
    reset.hidden = true;
  });
  reset.addEventListener('click', async () => {
    reset.disabled = true;
    try {
      await transact((_, store) => store.put(seed(), KEY));
      localStorage.removeItem('flutics-theme');
      location.assign('/w/lumina/apps/approvals');
    } catch (e) {
      console.error('demo reset', e);
      note.textContent = 'Reset failed. Reload the page and try again.';
      reset.disabled = false;
    }
  });
});
