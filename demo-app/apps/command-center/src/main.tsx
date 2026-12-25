import { useState } from 'react';
import { App, Checkbox, Grid, Spin, Tag, Typography } from 'antd';
import { useAction, useQuery } from '@flutics/sdk';

const money = (n: number | null | undefined) =>
  n == null ? '—' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

type Summary = {
  open_pipeline: number;
  won_value: number;
  open_receivables: number;
  stock_alerts: number;
  open_orders: number;
  quotes_waiting: number;
};
type Step = { id: string; label: string; hint: string; done: boolean };

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div style={{ background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '14px 16px', minWidth: 0 }}>
      <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{label}</Typography.Text>
      <div style={{ fontSize: 24, fontWeight: 750, lineHeight: 1.25, marginTop: 2, letterSpacing: '-0.03em', overflowWrap: 'anywhere' }}>{value}</div>
      {hint && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{hint}</Typography.Text>}
    </div>
  );
}

export default function CommandCenter() {
  const { message } = App.useApp();
  const narrow = !Grid.useBreakpoint().md;
  const summaryQ = useQuery('dashboard_summary');
  const stepsQ = useQuery('list_onboarding');
  const setStep = useAction('set_onboarding_step');
  const [busy, setBusy] = useState<string | null>(null);

  const summary = (summaryQ.rows?.[0] ?? null) as Summary | null;
  const steps = (stepsQ.rows ?? []) as Step[];
  const done = steps.filter((s) => s.done).length;

  const toggle = async (step: Step, value: boolean) => {
    setBusy(step.id);
    try {
      await setStep.run({ id: step.id, done: value });
      await stepsQ.refetch();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)', maxWidth: 1120 }}>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 2 }}>Command Center</Typography.Title>
      <Typography.Text type="secondary">Alder Light · live counts from Sales, Billing and Inventory</Typography.Text>

      <Spin spinning={summaryQ.loading && !summary}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: narrow ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
            gap: 12,
            margin: '16px 0 22px',
          }}
        >
          <Kpi label="Open pipeline" value={money(summary?.open_pipeline)} hint={`${summary?.quotes_waiting ?? 0} quotes awaiting reply`} />
          <Kpi label="Open receivables" value={money(summary?.open_receivables)} hint="Invoices less payments and credits" />
          <Kpi label="Open orders" value={String(summary?.open_orders ?? '—')} hint="Not yet invoiced" />
          <Kpi label="Stock alerts" value={String(summary?.stock_alerts ?? '—')} hint="Out, short or below minimum" />
          <Kpi label="Won deals" value={money(summary?.won_value)} hint="Closed won value" />
          <Kpi label="Quotes out" value={String(summary?.quotes_waiting ?? '—')} hint="Sent, waiting on the customer" />
        </div>
      </Spin>

      <section aria-labelledby="setup-title" style={{ background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
          <Typography.Title level={5} id="setup-title" style={{ margin: 0 }}>Getting started</Typography.Title>
          <Tag color={done === steps.length && steps.length > 0 ? 'green' : 'default'}>{done} of {steps.length} complete</Tag>
        </div>
        <div style={{ height: 6, background: 'rgba(128,128,128,.14)', borderRadius: 99, overflow: 'hidden', marginBottom: 10 }}>
          <div style={{ width: `${steps.length ? (done / steps.length) * 100 : 0}%`, height: '100%', background: 'var(--ant-color-primary, #0e7c66)', transition: 'width .2s ease' }} />
        </div>
        <Spin spinning={stepsQ.loading && !steps.length}>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {steps.map((s) => (
              <li key={s.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderTop: '1px solid var(--bd, rgba(128,128,128,.14))' }}>
                <Checkbox
                  checked={s.done}
                  disabled={busy === s.id}
                  onChange={(e) => void toggle(s, e.target.checked)}
                  aria-label={s.label}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 550, textDecoration: s.done ? 'line-through' : undefined, color: s.done ? 'rgba(0,0,0,.45)' : undefined }}>{s.label}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{s.hint}</Typography.Text>
                </div>
              </li>
            ))}
          </ul>
        </Spin>
      </section>
    </div>
  );
}
