/** Lumina demo spend requests (20 rows, no sample flag). Used by seed and static fixtures. */

export type ApprovalCategory = 'software' | 'equipment' | 'travel' | 'services' | 'marketing' | 'other';

export type ApprovalRequest = {
  id: string;
  title: string;
  details: string | null;
  amount: number;
  currency: string;
  category: ApprovalCategory;
  cost_center: string;
  needed_by: string;
  submitted_at: string;
  requester_id: string | null;
  requester_name: string | null;
  sample: boolean;
  status: 'pending' | 'approved' | 'rejected';
  reason: string | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ApprovalEvent = {
  id: string;
  request_id: string;
  kind: 'submitted' | 'approved' | 'rejected';
  actor_id: string | null;
  actor_name: string | null;
  reason: string | null;
  occurred_at: string;
  created_at: string;
};

export function dateFromToday(days: number, now: number): string {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function utcDaysAgo(days: number, now: number): string {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(10, 0, 0, 0);
  return new Date(Math.min(d.getTime(), now)).toISOString();
}

type RowSpec = {
  n: number;
  title: string;
  details?: string;
  amount: number;
  currency: string;
  category: ApprovalCategory;
  cost_center: string;
  neededByDays: number;
  submittedDaysAgo: number;
  requester_id: string;
  status?: ApprovalRequest['status'];
  reason?: string;
  decidedDaysAgo?: number;
  decided_by?: string;
};

// u-guest Guest, u-design Design team, u-sales Sales team, u-ops Operations
const SPECS: RowSpec[] = [
  { n: 1, title: 'Annual CAD license renewal', details: 'Engineering tooling seats', amount: 12450, currency: 'USD', category: 'software', cost_center: 'ENG-420', neededByDays: 14, submittedDaysAgo: 18, requester_id: 'u-design' },
  { n: 2, title: '27" monitor for prototyping lab', details: 'Replace flickering display at bench 4', amount: 879, currency: 'USD', category: 'equipment', cost_center: 'DES-110', neededByDays: 21, submittedDaysAgo: 12, requester_id: 'u-design' },
  { n: 3, title: 'Trade show booth panels', details: 'Modular booth for lighting expo', amount: 6200, currency: 'USD', category: 'marketing', cost_center: 'MKT-330', neededByDays: 45, submittedDaysAgo: 9, requester_id: 'u-sales' },
  { n: 4, title: 'Field printer lease', details: 'São Paulo showroom', amount: 890, currency: 'USD', category: 'equipment', cost_center: 'OPS-210', neededByDays: 7, submittedDaysAgo: 4, requester_id: 'u-ops' },
  { n: 5, title: 'Sales kickoff flights', details: 'Curitiba to Florianópolis round trip', amount: 1840, currency: 'USD', category: 'travel', cost_center: 'SAL-510', neededByDays: 10, submittedDaysAgo: 2, requester_id: 'u-sales' },
  { n: 6, title: 'Penetration test retainer', details: 'External security firm', amount: 4500, currency: 'EUR', category: 'services', cost_center: 'SEC-900', neededByDays: 30, submittedDaysAgo: 21, requester_id: 'u-ops' },
  { n: 7, title: 'CRM seat expansion', details: '40 additional seats', amount: 9600, currency: 'USD', category: 'software', cost_center: 'REV-120', neededByDays: 5, submittedDaysAgo: 6, requester_id: 'u-sales', status: 'approved', decidedDaysAgo: 1, decided_by: 'u-guest' },
  { n: 8, title: 'Standing desks (batch)', details: 'Hybrid workspace refresh', amount: 3150, currency: 'USD', category: 'equipment', cost_center: 'FAC-050', neededByDays: -5, submittedDaysAgo: 15, requester_id: 'u-design', status: 'rejected', reason: 'Over budget this quarter', decidedDaysAgo: 2, decided_by: 'u-guest' },
  { n: 9, title: 'Conference sponsorship', details: 'Regional ops summit', amount: 2500, currency: 'USD', category: 'marketing', cost_center: 'OPS-330', neededByDays: 60, submittedDaysAgo: 11, requester_id: 'u-ops' },
  { n: 10, title: 'Freight forwarding', details: 'EU warehouse inbound', amount: 1380, currency: 'EUR', category: 'services', cost_center: 'LOG-440', neededByDays: 12, submittedDaysAgo: 7, requester_id: 'u-ops' },
  { n: 11, title: 'Visitor badge system', details: 'Lobby hardware refresh', amount: 2100, currency: 'USD', category: 'equipment', cost_center: 'FAC-050', neededByDays: 18, submittedDaysAgo: 16, requester_id: 'u-design' },
  { n: 12, title: 'Team offsite lodging', details: 'Leadership meetup', amount: 4200, currency: 'USD', category: 'travel', cost_center: 'LDR-010', neededByDays: 25, submittedDaysAgo: 3, requester_id: 'u-sales' },
  { n: 13, title: 'Analytics warehouse add-on', details: 'Extra capacity for reporting', amount: 7800, currency: 'USD', category: 'software', cost_center: 'DATA-700', neededByDays: -2, submittedDaysAgo: 5, requester_id: 'u-design' },
  { n: 14, title: 'Contractor localization SOW', details: 'Label translation sprint', amount: 5600, currency: 'USD', category: 'services', cost_center: 'PROD-220', neededByDays: 20, submittedDaysAgo: 8, requester_id: 'u-ops', status: 'approved', decidedDaysAgo: 0, decided_by: 'u-guest' },
  { n: 15, title: 'Podcast ad spend', details: 'Product launch campaign', amount: 1900, currency: 'USD', category: 'marketing', cost_center: 'MKT-880', neededByDays: -3, submittedDaysAgo: 10, requester_id: 'u-sales', status: 'rejected', reason: 'Pause paid media', decidedDaysAgo: 3, decided_by: 'u-guest' },
  { n: 16, title: 'Field toolkit kits', details: 'Replacement torque sets', amount: 640, currency: 'USD', category: 'equipment', cost_center: 'FLD-300', neededByDays: 9, submittedDaysAgo: 14, requester_id: 'u-ops' },
  { n: 17, title: 'Customer advisory travel', details: 'Rail passes for council', amount: 920, currency: 'EUR', category: 'travel', cost_center: 'CS-410', neededByDays: 16, submittedDaysAgo: 19, requester_id: 'u-sales' },
  { n: 18, title: 'SSL wildcard upgrade', details: 'Edge cert consolidation', amount: 499, currency: 'USD', category: 'software', cost_center: 'INF-050', neededByDays: 4, submittedDaysAgo: 1, requester_id: 'u-design' },
  { n: 19, title: 'Office catering', details: 'All-hands quarterly', amount: 1100, currency: 'USD', category: 'services', cost_center: 'FAC-100', neededByDays: 2, submittedDaysAgo: 13, requester_id: 'u-ops' },
  { n: 20, title: 'Showroom display refresh', details: 'Guest-submitted fixture lighting update', amount: 2400, currency: 'USD', category: 'equipment', cost_center: 'RET-120', neededByDays: 12, submittedDaysAgo: 4, requester_id: 'u-guest' },
];

function id(n: number) {
  return `a1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export function buildDemoApprovals(now = Date.now()) {
  const requests: ApprovalRequest[] = [];
  const events: ApprovalEvent[] = [];
  let eid = 1;
  for (const s of SPECS) {
    const submitted_at = utcDaysAgo(s.submittedDaysAgo, now);
    const status = s.status ?? 'pending';
    const decided_at = s.decidedDaysAgo != null ? utcDaysAgo(s.decidedDaysAgo, now) : null;
    const updated_at = decided_at ?? submitted_at;
    const rid = id(s.n);
    requests.push({
      id: rid,
      title: s.title,
      details: s.details ?? null,
      amount: s.amount,
      currency: s.currency,
      category: s.category,
      cost_center: s.cost_center,
      needed_by: dateFromToday(s.neededByDays, now),
      submitted_at,
      requester_id: s.requester_id,
      requester_name: null,
      sample: false,
      status,
      reason: s.reason ?? null,
      decided_by: s.decided_by ?? null,
      decided_at,
      created_at: submitted_at,
      updated_at,
    });
    const evSubmit = `e1000000-0000-4000-8000-${String(eid++).padStart(12, '0')}`;
    events.push({
      id: evSubmit,
      request_id: rid,
      kind: 'submitted',
      actor_id: s.requester_id,
      actor_name: null,
      reason: null,
      occurred_at: submitted_at,
      created_at: submitted_at,
    });
    if (status !== 'pending' && decided_at) {
      const evDec = `e1000000-0000-4000-8000-${String(eid++).padStart(12, '0')}`;
      events.push({
        id: evDec,
        request_id: rid,
        kind: status,
        actor_id: s.decided_by ?? 'u-guest',
        actor_name: null,
        reason: s.reason ?? null,
        occurred_at: decided_at,
        created_at: decided_at,
      });
    }
  }
  return { requests, events };
}