import { HttpError } from './errors.ts';
import type { ApprovalCategory, ApprovalEvent, ApprovalRequest } from '../apps/approvals/fixtures/demoData.ts';
import { TEAM, USER, type State } from './seed.ts';

const bad = (message: string): never => {
  throw new HttpError(400, message);
};

const STATUSES = new Set(['pending', 'approved', 'rejected']);
const DECISIONS = new Set(['approved', 'rejected']);
const CATEGORIES = new Set<ApprovalCategory>(['software', 'equipment', 'travel', 'services', 'marketing', 'other']);
const CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'CAD', 'BRL']);
const SORTS = new Set(['waiting', 'amount', 'needed_by']);
const MAX_TITLE = 200;
const MAX_DETAILS = 2000;
const MAX_REASON = 500;
const MAX_COST = 80;
const MAX_Q = 120;

type Row = Record<string, unknown>;

const names = new Map(TEAM.map((u) => [u.id, u.name]));

function weekStartUtcMs(now = Date.now()) {
  const d = new Date(now);
  const mondayOffset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - mondayOffset);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

function requesterName(r: ApprovalRequest): string | null {
  return (r.requester_id && names.get(r.requester_id)) || r.requester_name;
}

function listRow(r: ApprovalRequest): Row {
  return {
    id: r.id,
    title: r.title,
    details: r.details,
    status: r.status,
    requester_id: r.requester_id,
    requester: requesterName(r),
    requester_name: r.requester_name,
    sample: r.sample,
    amount: r.amount,
    currency: r.currency,
    category: r.category,
    cost_center: r.cost_center,
    needed_by: r.needed_by,
    reason: r.reason,
    decided_by: r.decided_by ? (names.get(r.decided_by) ?? 'Unknown') : null,
    decided_at: r.decided_at,
    submitted_at: r.submitted_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function matchesSearch(r: ApprovalRequest, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const req = requesterName(r)?.toLowerCase() ?? '';
  return (
    r.title.toLowerCase().includes(needle)
    || (r.cost_center ?? '').toLowerCase().includes(needle)
    || (r.requester_name ?? '').toLowerCase().includes(needle)
    || req.includes(needle)
  );
}

function filterRequests(db: State, args: Row): ApprovalRequest[] {
  const status = args.status == null || args.status === '' ? null : String(args.status);
  const category = args.category == null || args.category === '' ? null : String(args.category);
  const q = args.q == null || args.q === '' ? null : String(args.q);
  if (status !== null && !STATUSES.has(status)) bad('Unknown status filter');
  if (category !== null && !CATEGORIES.has(category as ApprovalCategory)) bad('Unknown category filter');
  if (q && q.length > MAX_Q) bad('Search text is too long');

  let out = db.approval_requests.filter((r) => {
    if (status && r.status !== status) return false;
    if (category && r.category !== category) return false;
    if (q && !matchesSearch(r, q)) return false;
    return true;
  });
  return out;
}

function assertLen(value: string, max: number, label: string) {
  if (value.length > max) bad(`${label} must be at most ${max} characters`);
}

function parseAmount(raw: unknown): number {
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0.01) bad('Amount must be at least 0.01');
  return amount;
}

function parseDate(raw: unknown): string {
  const value = String(raw ?? '').trim();
  const d = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    bad('Needed by must be a date like 2027-01-31');
  }
  return value;
}

export const approvalQueries = {
  queue_summary(db: State, args: Row): Row[] {
    const category = args.category == null || args.category === '' ? null : String(args.category);
    const q = args.q == null || args.q === '' ? null : String(args.q);
    if (category !== null && !CATEGORIES.has(category as ApprovalCategory)) bad('Unknown category filter');
    if (q && q.length > MAX_Q) bad('Search text is too long');

    const scoped = filterRequests(db, { category, q });
    const pending = scoped.filter((r) => r.status === 'pending');
    const weekStart = weekStartUtcMs();
    const approved_week = scoped.filter((r) => {
      if (r.status !== 'approved') return false;
      const t = Date.parse(r.decided_at ?? r.updated_at);
      return t >= weekStart;
    }).length;
    const rejected_week = scoped.filter((r) => {
      if (r.status !== 'rejected') return false;
      const t = Date.parse(r.decided_at ?? r.updated_at);
      return t >= weekStart;
    }).length;

    let oldest_submitted_at: string | null = null;
    let oldest_title: string | null = null;
    if (pending.length) {
      const oldest = pending.reduce((a, b) => (a.submitted_at < b.submitted_at ? a : b));
      oldest_title = oldest.title;
      oldest_submitted_at = oldest.submitted_at;
    }

    const totals = new Map<string, number>();
    for (const r of pending) {
      totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.amount);
    }
    const order = ['USD', 'EUR', 'GBP', 'CAD', 'BRL'];
    const waiting_totals = [...totals.entries()]
      .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
      .map(([currency, total]) => ({ currency, total }));

    const has_sample = db.approval_requests.some((r) => r.sample);

    return [{
      waiting_count: pending.length,
      approved_week,
      rejected_week,
      oldest_submitted_at,
      oldest_title,
      has_sample,
      waiting_totals,
    }];
  },

  session_caps(_db: State, _args: Row): Row[] {
    return [{ can_approve: true, user_id: USER.id }];
  },

  list_requests(db: State, args: Row): Row[] {
    const sort = args.sort == null || args.sort === '' ? 'waiting' : String(args.sort);
    if (!SORTS.has(sort)) bad('Unknown sort');
    let out = filterRequests(db, args);
    if (sort === 'amount') {
      out.sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
    } else if (sort === 'needed_by') {
      out.sort((a, b) => a.needed_by.localeCompare(b.needed_by) || a.id.localeCompare(b.id));
    } else {
      out.sort((a, b) => a.submitted_at.localeCompare(b.submitted_at) || a.id.localeCompare(b.id));
    }
    return out.slice(0, 200).map(listRow);
  },

  request_events(db: State, args: Row): Row[] {
    const request_id = String(args.request_id ?? '');
    if (!request_id) bad('request_id is required');
    return db.approval_events
      .filter((e) => e.request_id === request_id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(0, 100)
      .map((e) => ({
        id: e.id,
        request_id: e.request_id,
        kind: e.kind,
        actor: e.actor_id ? (names.get(e.actor_id) ?? e.actor_name) : e.actor_name,
        reason: e.reason,
        created_at: e.occurred_at ?? e.created_at,
      }));
  },
};

function pushEvent(db: State, ev: Omit<ApprovalEvent, 'id' | 'created_at'> & { created_at?: string }) {
  const created_at = ev.created_at ?? ev.occurred_at;
  db.approval_events.push({
    id: crypto.randomUUID(),
    request_id: ev.request_id,
    kind: ev.kind,
    actor_id: ev.actor_id,
    actor_name: ev.actor_name,
    reason: ev.reason,
    occurred_at: ev.occurred_at,
    created_at,
  });
}

export const approvalActions = {
  create_request(db: State, args: Row): Row[] {
    const title = String(args.title ?? '').trim();
    if (!title) bad('Title is required');
    assertLen(title, MAX_TITLE, 'Title');
    const details = args.details == null ? null : String(args.details).trim() || null;
    if (details) assertLen(details, MAX_DETAILS, 'Details');
    const amount = parseAmount(args.amount);
    const currency = args.currency == null ? 'USD' : String(args.currency);
    if (!CURRENCIES.has(currency)) bad('Unknown currency');
    const category = String(args.category ?? '');
    if (!CATEGORIES.has(category as ApprovalCategory)) bad('Category is required');
    const cost_center = String(args.cost_center ?? '').trim();
    if (!cost_center) bad('Cost center is required');
    assertLen(cost_center, MAX_COST, 'Cost center');
    const needed_by = parseDate(args.needed_by);

    const now = new Date().toISOString();
    const rec: ApprovalRequest = {
      id: crypto.randomUUID(),
      title,
      details,
      amount,
      currency,
      category: category as ApprovalCategory,
      cost_center,
      needed_by,
      submitted_at: now,
      requester_id: USER.id,
      requester_name: null,
      sample: false,
      status: 'pending',
      reason: null,
      decided_by: null,
      decided_at: null,
      created_at: now,
      updated_at: now,
    };
    db.approval_requests.push(rec);
    pushEvent(db, { request_id: rec.id, kind: 'submitted', actor_id: USER.id, actor_name: null, reason: null, occurred_at: now });
    return [listRow(rec)];
  },

  decide_request(db: State, args: Row): Row[] {
    const request_id = String(args.request_id ?? '');
    const decision = String(args.decision ?? '');
    const reason = args.reason == null ? null : String(args.reason).trim() || null;
    if (!DECISIONS.has(decision)) bad('Decision must be approved or rejected');
    if (reason) assertLen(reason, MAX_REASON, 'Reason');
    const rec = db.approval_requests.find((r) => r.id === request_id);
    if (!rec) throw new HttpError(400, 'Request not found');
    if (rec.requester_id === USER.id) bad('You cannot decide your own request');
    if (rec.status !== 'pending') bad('This request was already decided');
    if (decision === 'rejected' && !reason) bad('A reason is required to reject');

    const now = new Date().toISOString();
    rec.status = decision as ApprovalRequest['status'];
    rec.reason = reason;
    rec.decided_by = USER.id;
    rec.decided_at = now;
    rec.updated_at = now;
    pushEvent(db, {
      request_id: rec.id,
      kind: decision as ApprovalEvent['kind'],
      actor_id: USER.id,
      actor_name: null,
      reason,
      occurred_at: now,
    });
    return [listRow(rec)];
  },

  add_sample_request(db: State, args: Row): Row[] {
    const title = String(args.title ?? '').trim();
    if (!title) bad('Title is required');
    assertLen(title, MAX_TITLE, 'Title');
    const details = args.details == null ? null : String(args.details).trim() || null;
    if (details) assertLen(details, MAX_DETAILS, 'Details');
    const amount = parseAmount(args.amount);
    const currency = args.currency == null ? 'USD' : String(args.currency);
    if (!CURRENCIES.has(currency)) bad('Unknown currency');
    const category = String(args.category ?? '');
    if (!CATEGORIES.has(category as ApprovalCategory)) bad('Category is required');
    const cost_center = String(args.cost_center ?? '').trim();
    if (!cost_center) bad('Cost center is required');
    assertLen(cost_center, MAX_COST, 'Cost center');
    const needed_by = parseDate(args.needed_by);
    const submitted = Date.parse(String(args.submitted_at ?? ''));
    if (Number.isNaN(submitted)) bad('Submitted at must be a date and time');
    const submitted_at = new Date(submitted).toISOString();
    const requester_name = String(args.requester_name ?? '').trim();
    if (!requester_name) bad('Requester name is required');

    const rec: ApprovalRequest = {
      id: crypto.randomUUID(),
      title,
      details,
      amount,
      currency,
      category: category as ApprovalCategory,
      cost_center,
      needed_by,
      submitted_at,
      requester_id: null,
      requester_name,
      sample: true,
      status: 'pending',
      reason: null,
      decided_by: null,
      decided_at: null,
      created_at: submitted_at,
      updated_at: submitted_at,
    };
    db.approval_requests.push(rec);
    pushEvent(db, {
      request_id: rec.id,
      kind: 'submitted',
      actor_id: null,
      actor_name: requester_name,
      reason: null,
      occurred_at: submitted_at,
      created_at: submitted_at,
    });
    return [listRow(rec)];
  },

  remove_sample_data(db: State, _args: Row): Row[] {
    if (!db.approval_requests.some((r) => r.sample)) bad('No sample data to remove');
    const sampleIds = new Set(db.approval_requests.filter((r) => r.sample).map((r) => r.id));
    db.approval_requests = db.approval_requests.filter((r) => !r.sample);
    db.approval_events = db.approval_events.filter((e) => !sampleIds.has(e.request_id));
    return [{ ok: true }];
  },
};