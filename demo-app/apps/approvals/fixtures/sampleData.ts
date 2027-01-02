import { buildDemoApprovals } from './demoData.ts';
import { TEAM } from '../../../backend/seed.ts';

const names = new Map(TEAM.map((u) => [u.id, u.name]));
const { requests, events } = buildDemoApprovals();

function listRow(r: (typeof requests)[0]) {
  return {
    id: r.id,
    title: r.title,
    details: r.details,
    status: r.status,
    requester_id: r.requester_id,
    requester: names.get(r.requester_id ?? '') ?? r.requester_name,
    requester_name: r.requester_name,
    sample: r.sample,
    amount: r.amount,
    currency: r.currency,
    category: r.category,
    cost_center: r.cost_center,
    needed_by: r.needed_by,
    reason: r.reason,
    decided_by: r.decided_by ? (names.get(r.decided_by) ?? 'Guest') : null,
    decided_at: r.decided_at,
    submitted_at: r.submitted_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

const pending = requests.filter((r) => r.status === 'pending');
const oldest = pending.reduce((a, b) => (a.submitted_at < b.submitted_at ? a : b), pending[0]);
const weekStart = (() => {
  const d = new Date();
  const mondayOffset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - mondayOffset);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
})();
const approved_week = requests.filter((r) => r.status === 'approved' && Date.parse(r.decided_at ?? r.updated_at) >= weekStart).length;
const rejected_week = requests.filter((r) => r.status === 'rejected' && Date.parse(r.decided_at ?? r.updated_at) >= weekStart).length;
const totals = new Map<string, number>();
for (const r of pending) totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.amount);
const waiting_totals = [...totals.entries()].map(([currency, total]) => ({ currency, total }));

export const SAMPLE = {
  queue_summary: [{
    waiting_count: pending.length,
    approved_week,
    rejected_week,
    oldest_submitted_at: oldest?.submitted_at ?? null,
    oldest_title: oldest?.title ?? null,
    has_sample: false,
    waiting_totals,
  }],
  session_caps: [{ can_approve: true, user_id: 'u-guest' }],
  list_requests: requests.map(listRow),
  request_events: events.slice(0, 5).map((e) => ({
    id: e.id,
    request_id: e.request_id,
    kind: e.kind,
    actor: e.actor_id ? names.get(e.actor_id) ?? e.actor_name : e.actor_name,
    reason: e.reason,
    created_at: e.occurred_at,
  })),
};