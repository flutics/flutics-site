import { HttpError } from './errors.ts';
import { TEAM, USER, type ApprovalRequest, type State } from './seed.ts';

const bad = (message: string): never => {
  throw new HttpError(400, message);
};

const STATUSES = new Set(['pending', 'approved', 'rejected']);
const DECISIONS = new Set(['approved', 'rejected']);
const MAX_TITLE = 200;
const MAX_DETAILS = 2000;
const MAX_REASON = 500;

type Row = Record<string, unknown>;

const names = new Map(TEAM.map((u) => [u.id, u.name]));

function row(r: ApprovalRequest): Row {
  return {
    id: r.id,
    title: r.title,
    details: r.details,
    status: r.status,
    requester_id: r.requester_id,
    requester: names.get(r.requester_id) ?? 'Unknown',
    reason: r.reason,
    decided_by: r.decided_by ? (names.get(r.decided_by) ?? 'Unknown') : null,
    updated_at: r.updated_at,
  };
}

function todayUtcStart() {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function summaryRows(db: State): Row[] {
  const reqs = db.approval_requests;
  const start = todayUtcStart();
  const pending = reqs.filter((r) => r.status === 'pending').length;
  const rejected = reqs.filter((r) => r.status === 'rejected').length;
  const approved_today = reqs.filter((r) => {
    if (r.status !== 'approved') return false;
    return Date.parse(r.updated_at) >= start;
  }).length;
  return [{ pending, approved_today, rejected }];
}

function assertLen(value: string, max: number, label: string) {
  if (value.length > max) bad(`${label} must be at most ${max} characters`);
}

export const approvalQueries = {
  queue_summary(db: State, _args: Row): Row[] {
    return summaryRows(db);
  },
  session_caps(_db: State, _args: Row): Row[] {
    // The real server checks sales-ops; the demo guest acts as the approver so approve/reject flows work.
    return [{ can_approve: true, user_id: USER.id }];
  },
  list_requests(db: State, args: Row): Row[] {
    const raw = args.status;
    const status = raw == null || raw === '' ? null : String(raw);
    if (status !== null && !STATUSES.has(status)) bad('Unknown status filter');
    let out = db.approval_requests.slice();
    if (status) out = out.filter((r) => r.status === status);
    out.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return out.slice(0, 200).map(row);
  },
};

export const approvalActions = {
  create_request(db: State, args: Row): Row[] {
    const title = String(args.title ?? '').trim();
    if (!title) bad('Title is required');
    assertLen(title, MAX_TITLE, 'Title');
    const details =
      args.details == null ? null : String(args.details).trim() || null;
    if (details) assertLen(details, MAX_DETAILS, 'Details');
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const rec: ApprovalRequest = {
      id,
      title,
      details,
      status: 'pending',
      requester_id: USER.id,
      reason: null,
      decided_by: null,
      updated_at: now,
    };
    db.approval_requests.push(rec);
    return [row(rec)];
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
    rec.status = decision as ApprovalRequest['status'];
    rec.reason = reason;
    rec.decided_by = USER.id;
    rec.updated_at = new Date().toISOString();
    return [row(rec)];
  },
};
