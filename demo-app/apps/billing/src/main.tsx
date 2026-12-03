import { useState } from 'react';
import { App, Button, Descriptions, Grid, Space, Table, Tag, Typography } from 'antd';
import { useAction, useQuery, toast } from '@flutics/sdk';

const money = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const dDate = (v: string | null) => {
  if (!v) return '—';
  const s = String(v).slice(0, 10);
  const [y, m, d] = s.split('-');
  return y && m && d ? `${m}/${d}/${y}` : s;
};
const stColor: Record<string, string> = { open: 'gold', paid: 'green', draft: 'default', void: 'red' };
// Columns hidden on phones; the key facts move under the first column.
const wide = ['md' as const];
const status = (s: string) => <Tag color={stColor[s]}>{s}</Tag>;

export default function BillingApp() {
  const { message } = App.useApp();
  const narrow = !Grid.useBreakpoint().md;
  const list = useQuery('list_invoices');
  const [id, setId] = useState<string | null>(null);
  const inv = useQuery('get_invoice', { id }, { enabled: !!id });
  const lines = useQuery('list_invoice_lines', { id }, { enabled: !!id });
  const inst = useQuery('list_installments', { id }, { enabled: !!id });
  const pay = useAction('record_payment');
  const header = (inv.rows?.[0] || null) as any;

  if (id && header) {
    return (
      <div style={{ padding: 'clamp(12px, 3vw, 20px)' }}>
        <div>
          <Button type="link" onClick={() => setId(null)} style={{ padding: 0 }}>← Invoices</Button>
        </div>
        <Space align="center" style={{ margin: '8px 0 16px' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>{header.number}</Typography.Title>
          <Tag color={stColor[header.status]}>{header.status}</Tag>
        </Space>
        <Descriptions size="small" column={{ xs: 1, md: 4 }} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Customer">{header.account_name}</Descriptions.Item>
          <Descriptions.Item label="Issued">{dDate(header.issue_date)}</Descriptions.Item>
          <Descriptions.Item label="Total">{money(header.total)}</Descriptions.Item>
          <Descriptions.Item label="Outstanding">{money(header.outstanding)}</Descriptions.Item>
        </Descriptions>
        <Typography.Title level={5}>Lines</Typography.Title>
        <Table
          rowKey="line_no"
          loading={lines.loading}
          dataSource={(lines.rows || []) as any[]}
          size="small"
          pagination={false}
          style={{ marginBottom: 20 }}
          columns={[
            { title: 'Product', render: (_, r) => (<><div>{r.description}</div>{narrow && <Typography.Text type="secondary">{r.qty} {r.uom} at {money(r.unit_price)}</Typography.Text>}</>) },
            { title: 'Qty', render: (_, r) => `${r.qty} ${r.uom}`, width: 90, responsive: wide },
            { title: 'Unit', render: (_, r) => money(r.unit_price), align: 'right', width: 110, responsive: wide },
            { title: 'Total', render: (_, r) => money(r.line_total), align: 'right', width: 110 },
          ]}
        />
        <Typography.Title level={5}>Installments</Typography.Title>
        <Table
          rowKey="id"
          loading={inst.loading}
          dataSource={(inst.rows || []) as any[]}
          size="small"
          pagination={false}
          columns={[
            { title: '#', dataIndex: 'seq', width: 48, responsive: wide },
            { title: 'Due', render: (_, r) => (<><div>{dDate(r.due_date)}</div>{narrow && <div style={{ marginTop: 4 }}>{status(r.status)}</div>}{narrow && r.reference && <Typography.Text type="secondary">{r.reference}</Typography.Text>}</>) },
            { title: 'Amount', render: (_, r) => money(r.amount), align: 'right' },
            { title: 'Status', render: (_, r) => status(r.status), responsive: wide },
            { title: 'Reference', dataIndex: 'reference', render: (v) => v || '—', responsive: wide },
            {
              title: '',
              width: narrow ? undefined : 140,
              render: (_, r) =>
                r.status === 'open' ? (
                  <Button
                    size="small"
                    onClick={async () => {
                      try {
                        await pay.run({ id: r.id, reference: `ACH: DEMO-${Date.now().toString().slice(-6)}` });
                        toast('Payment recorded');
                        await Promise.all([inv.refetch(), inst.refetch(), list.refetch()]);
                      } catch (e: any) {
                        message.error(e.message);
                      }
                    }}
                  >
                    Record payment
                  </Button>
                ) : null,
            },
          ]}
        />
      </div>
    );
  }

  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)' }}>
      <Typography.Title level={4} style={{ marginTop: 0 }}>Invoices</Typography.Title>
      <Table
        rowKey="id"
        loading={list.loading}
        dataSource={(list.rows || []) as any[]}
        size="small"
        pagination={false}
        onRow={(r) => ({ onClick: () => setId(r.id), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Invoice', dataIndex: 'number', render: (v, r) => (<><Button type="link" onClick={() => setId(r.id)} style={{ padding: 0 }}>{v}</Button>{narrow && <div><Typography.Text type="secondary">{r.account_name}</Typography.Text></div>}</>) },
          { title: 'Customer', dataIndex: 'account_name', responsive: wide },
          { title: 'Issued', render: (_, r) => dDate(r.issue_date), responsive: wide },
          { title: 'Status', dataIndex: 'status', render: status },
          { title: 'Total', render: (_, r) => money(r.total), align: 'right' },
          { title: 'Paid', render: (_, r) => money(r.paid), align: 'right', responsive: wide },
        ]}
      />
    </div>
  );
}
