/** English sample requests for the browser demo (fictional Acme Ops workspace). */
const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export const SAMPLE = {
  list_requests: [
    {
      id: 'a1000000-0000-4000-8000-000000000001',
      title: 'Conference ticket — design systems summit',
      details: 'One ticket for the team lead; early-bird pricing ends Friday.',
      status: 'pending',
      requester_id: 'u-requester',
      requester: 'Alex Morgan',
      reason: null,
      decided_by: null,
      updated_at: ago(5),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000002',
      title: '27" monitor for the office',
      details: 'Replace the flickering display at desk 4.',
      status: 'pending',
      requester_id: 'u-requester',
      requester: 'Alex Morgan',
      reason: null,
      decided_by: null,
      updated_at: ago(28),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000003',
      title: 'Vendor security questionnaire',
      details: 'Annual review for the payroll integration.',
      status: 'approved',
      requester_id: 'u-requester',
      requester: 'Alex Morgan',
      reason: null,
      decided_by: 'Guest',
      updated_at: ago(72),
    },
    {
      id: 'a1000000-0000-4000-8000-000000000004',
      title: 'Team lunch budget',
      details: 'Q1 planning offsite meal.',
      status: 'rejected',
      requester_id: 'u-requester',
      requester: 'Alex Morgan',
      reason: 'Use the existing per-diems instead.',
      decided_by: 'Guest',
      updated_at: ago(96),
    },
  ],
};