// Serves manifest queries/actions from fixture-store.json (see scripts/build-fixture-store.mjs).
import { approvalActions, approvalQueries } from './approvals.ts';
import store from './fixture-store.json' with { type: 'json' };
import type { State } from './seed.ts';

type Row = Record<string, unknown>;
type Handler = (db: State, args: Record<string, unknown>) => Row[];

const Q = store.queries as Record<string, Record<string, Row[]>>;
const A = store.actions as Record<string, Record<string, Row[]>>;

function filterRows(rows: Row[], args: Record<string, unknown>): Row[] {
  let out = rows;
  if (args.id && out.some((r) => 'id' in r)) {
    const id = String(args.id);
    const hit = out.filter((r) => String(r.id) === id);
    if (hit.length) out = hit;
  }
  if (args.order_id && out.some((r) => 'order_id' in r)) {
    out = out.filter((r) => r.order_id === args.order_id);
  }
  if (args.invoice_id && out.some((r) => 'invoice_id' in r)) {
    out = out.filter((r) => r.invoice_id === args.invoice_id);
  }
  if (args.shipment_id && out.some((r) => 'shipment_id' in r)) {
    out = out.filter((r) => r.shipment_id === args.shipment_id);
  }
  if (args.work_order_id && out.some((r) => 'work_order_id' in r)) {
    out = out.filter((r) => r.work_order_id === args.work_order_id);
  }
  if (args.conversation_id && out.some((r) => 'conversation_id' in r)) {
    out = out.filter((r) => r.conversation_id === args.conversation_id);
  }
  if (args.stage && out.some((r) => 'stage' in r)) out = out.filter((r) => r.stage === args.stage);
  if (args.q) {
    const q = String(args.q).toLowerCase();
    out = out.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }
  const offset = Math.max(0, Number(args.offset) || 0);
  const limit = Math.min(500, Math.max(1, Number(args.limit) || 100));
  if (args.offset != null || args.limit != null) out = out.slice(offset, offset + limit);
  return out;
}

function makeQuery(slug: string, id: string): Handler {
  return (_db, args) => {
    const rows = Q[slug]?.[id] ?? [{ id: 'missing', ok: true }];
    return filterRows(structuredClone(rows), args ?? {});
  };
}

function makeAction(slug: string, id: string): Handler {
  return (db, args) => {
    const rows = A[slug]?.[id] ?? [{ ok: true }];
    if (id === 'seed_demo' || id === 'seed_sample_data') db.onboarding_done = true;
    return structuredClone(rows);
  };
}

export function buildHandlers(slugs: string[]) {
  const queries: Record<string, Record<string, Handler>> = {};
  const actions: Record<string, Record<string, Handler>> = {};
  for (const slug of slugs) {
    queries[slug] = {};
    actions[slug] = {};
    for (const id of Object.keys(Q[slug] ?? {})) queries[slug][id] = makeQuery(slug, id);
    for (const id of Object.keys(A[slug] ?? {})) actions[slug][id] = makeAction(slug, id);
  }
  if (slugs.includes('approvals')) {
    for (const [id, fn] of Object.entries(approvalQueries)) queries.approvals[id] = fn as Handler;
    for (const [id, fn] of Object.entries(approvalActions)) actions.approvals[id] = fn as Handler;
  }
  return { queries, actions };
}