import { useMemo, useState } from 'react';
import { App, Button, Descriptions, Grid, Space, Table, Tabs, Tag, Typography } from 'antd';
import { useAction, useQuery, toast } from '@flutics/sdk';

const money = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const sitColor: Record<string, string> = { ok: 'green', below_min: 'gold', short: 'red', out: 'red' };
const sitLabel: Record<string, string> = { ok: 'OK', below_min: 'Below minimum', short: 'Short for orders', out: 'Out of stock' };
const poColor: Record<string, string> = { draft: 'default', approved: 'blue', sent: 'gold', received: 'green', cancelled: 'red' };
const matchMeta: Record<string, [string, string]> = {
  matched: ['Matched', 'green'],
  approved: ['Approved', 'green'],
  price_variance: ['Price variance', 'red'],
  qty_variance: ['Qty variance', 'red'],
  awaiting_bill: ['Awaiting bill', 'gold'],
  awaiting_receipt: ['Awaiting receipt', 'gold'],
};
// Columns hidden on phones; the key facts move under the first column.
const wide = ['md' as const];
const useNarrow = () => !Grid.useBreakpoint().md;
const situation = (r: any) => <Tag color={sitColor[r.situation]}>{sitLabel[r.situation] || r.situation}</Tag>;

function StockTab() {
  const stock = useQuery('list_stock');
  const narrow = useNarrow();
  const rows = (stock.rows || []) as any[];
  return (
    <Table
      rowKey="id"
      loading={stock.loading}
      dataSource={rows}
      size="small"
      pagination={false}
      columns={[
        { title: 'Item', render: (_, r) => (<div><div>{r.name}</div><Typography.Text type="secondary">{r.sku}</Typography.Text>{narrow && <div style={{ marginTop: 4 }}>{situation(r)}</div>}</div>) },
        { title: 'Type', dataIndex: 'kind', width: 120, responsive: wide },
        { title: 'On hand', dataIndex: 'on_hand', align: 'right', width: 90, responsive: wide },
        { title: 'Reserved', dataIndex: 'reserved', align: 'right', width: 90, responsive: wide },
        { title: 'Available', dataIndex: 'available', align: 'right', width: 90 },
        { title: 'Minimum', render: (_, r) => `${r.min_qty} ${r.uom}`, width: 110, responsive: wide },
        { title: 'Incoming', dataIndex: 'incoming', align: 'right', width: 90, responsive: wide },
        { title: 'Situation', render: (_, r) => situation(r), width: 140, responsive: wide },
      ]}
    />
  );
}

function PurchaseOrdersTab() {
  const { message } = App.useApp();
  const list = useQuery('list_purchase_orders');
  const [id, setId] = useState<string | null>(null);
  const po = useQuery('get_purchase_order', { id }, { enabled: !!id });
  const lines = useQuery('list_purchase_order_lines', { id }, { enabled: !!id });
  const receive = useAction('receive_purchase_order');
  const header = (po.rows?.[0] || null) as any;
  const narrow = useNarrow();
  const receiving = header && header.status !== 'received';

  if (id) {
    return (
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Button type="link" onClick={() => setId(null)} style={{ padding: 0 }}>← Purchase orders</Button>
        {header && (
          <>
            <Space align="center" wrap>
              <Typography.Title level={4} style={{ margin: 0 }}>{header.number}</Typography.Title>
              <Tag color={poColor[header.status]}>{header.status}</Tag>
              {receiving && (
                <Button
                  type="primary"
                  onClick={async () => {
                    try {
                      await receive.run({ id });
                      toast('Goods received');
                      await Promise.all([po.refetch(), lines.refetch(), list.refetch()]);
                    } catch (e: any) {
                      message.error(e.message);
                    }
                  }}
                >
                  Receive goods
                </Button>
              )}
            </Space>
            <Descriptions size="small" column={{ xs: 1, md: 3 }}>
              <Descriptions.Item label="Supplier">{header.supplier}</Descriptions.Item>
              <Descriptions.Item label="Location">{[header.city, header.state].filter(Boolean).join(', ')}</Descriptions.Item>
              <Descriptions.Item label="Total">{money(header.total)}</Descriptions.Item>
            </Descriptions>
            <Table
              rowKey="line_no"
              loading={lines.loading}
              dataSource={(lines.rows || []) as any[]}
              size="small"
              pagination={false}
              columns={[
                { title: '#', dataIndex: 'line_no', width: 48, responsive: wide },
                { title: 'Item', render: (_, r) => (<div><div>{r.item}</div><Typography.Text type="secondary">{r.sku}{narrow && ` · ${r.received_qty} received`}</Typography.Text></div>) },
                { title: 'Qty', render: (_, r) => (narrow ? `${r.qty} ${r.uom}` : r.qty), align: 'right' },
                { title: 'Unit', dataIndex: 'uom', responsive: wide },
                { title: 'Unit price', render: (_, r) => money(r.unit_price), align: 'right' },
                { title: 'Received', dataIndex: 'received_qty', align: 'right', responsive: wide },
              ]}
            />
          </>
        )}
      </Space>
    );
  }

  return (
    <Table
      rowKey="id"
      loading={list.loading}
      dataSource={(list.rows || []) as any[]}
      size="small"
      pagination={false}
      onRow={(r) => ({ onClick: () => setId(r.id), style: { cursor: 'pointer' } })}
      columns={[
        { title: 'PO', dataIndex: 'number', render: (v, r) => (<><Button type="link" onClick={() => setId(r.id)} style={{ padding: 0 }}>{v}</Button>{narrow && <div><Typography.Text type="secondary">{r.supplier}</Typography.Text></div>}</>) },
        { title: 'Supplier', dataIndex: 'supplier', responsive: wide },
        { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={poColor[s]}>{s}</Tag> },
        { title: 'Lines', dataIndex: 'line_count', align: 'right', responsive: wide },
        { title: 'Total', render: (_, r) => money(r.total), align: 'right' },
      ]}
    />
  );
}

type MatchRow = {
  purchase_order_id: string;
  po_number: string;
  po_status: string;
  supplier: string;
  bill_id: string | null;
  bill_number: string | null;
  bill_status: string | null;
  line_no: number;
  sku: string;
  item: string;
  ordered_qty: number;
  received_qty: number;
  billed_qty: number | null;
  po_unit_price: number;
  bill_unit_price: number | null;
  status: string;
};

function ThreeWayTab() {
  const { message } = App.useApp();
  const narrow = useNarrow();
  const match = useQuery('three_way_match');
  const summary = useQuery('three_way_summary');
  const approve = useAction('approve_supplier_bill');
  const [busy, setBusy] = useState<string | null>(null);
  const rows = (match.rows ?? []) as MatchRow[];
  const counts = (summary.rows?.[0] ?? { matched: 0, exceptions: 0, awaiting: 0 }) as { matched: number; exceptions: number; awaiting: number };
  const statusTag = (s: string) => {
    const [label, color] = matchMeta[s] ?? [s, 'default'];
    return <Tag color={color}>{label}</Tag>;
  };
  const approveButton = (r: MatchRow) => {
    if (!r.bill_id || r.bill_status !== 'exception') return null;
    if (rows.find((x) => x.bill_id === r.bill_id)?.line_no !== r.line_no) return null;
    return (
      <Button
        size="small"
        loading={busy === r.bill_id}
        onClick={async () => {
          setBusy(r.bill_id);
          try {
            await approve.run({ id: r.bill_id });
            toast('Bill approved with variance');
            await Promise.all([match.refetch(), summary.refetch()]);
          } catch (e: any) {
            message.error(e.message);
          } finally {
            setBusy(null);
          }
        }}
      >
        Approve bill
      </Button>
    );
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginBottom: 14 }}>
        {[
          ['Matched', counts.matched],
          ['Exceptions', counts.exceptions],
          ['Awaiting', counts.awaiting],
        ].map(([label, value]) => (
          <div key={String(label)} style={{ background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '10px 12px' }}>
            <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{label}</Typography.Text>
            <div style={{ fontSize: 22, fontWeight: 750, lineHeight: 1.2 }}>{value}</div>
          </div>
        ))}
      </div>
      <Table<MatchRow>
        rowKey={(r) => `${r.purchase_order_id}-${r.line_no}`}
        loading={match.loading}
        dataSource={rows}
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Purchase order',
            render: (_, r) => (
              <>
                <div style={{ fontWeight: 500 }}>{r.po_number}</div>
                <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{r.supplier}</Typography.Text>
                {r.bill_number && <div><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>Bill {r.bill_number}</Typography.Text></div>}
              </>
            ),
          },
          {
            title: 'Item',
            render: (_, r) => (
              <>
                <div>{r.item}</div>
                <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{r.sku}</Typography.Text>
                {narrow && <div style={{ marginTop: 4 }}>{statusTag(r.status)}</div>}
                {narrow && <div style={{ marginTop: 4 }}>{r.received_qty} recv · {r.billed_qty ?? 0} billed</div>}
                {narrow && <div style={{ marginTop: 6 }}>{approveButton(r)}</div>}
              </>
            ),
          },
          { title: 'Ordered', dataIndex: 'ordered_qty', align: 'right', width: 86 },
          { title: 'Received', dataIndex: 'received_qty', align: 'right', width: 86, responsive: wide },
          { title: 'Billed', render: (_, r) => r.billed_qty ?? '—', align: 'right', width: 78, responsive: wide },
          { title: 'PO price', render: (_, r) => money(r.po_unit_price), align: 'right', width: 100, responsive: wide },
          { title: 'Bill price', render: (_, r) => money(r.bill_unit_price), align: 'right', width: 100, responsive: wide },
          { title: 'Match', render: (_, r) => statusTag(r.status), width: 150, responsive: wide },
          { title: '', width: 130, render: (_, r) => approveButton(r), responsive: wide },
        ]}
        style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
      />
    </div>
  );
}

export default function InventoryApp() {
  const tab = useMemo(() => new URLSearchParams(location.search).get('tab') || 'stock', []);
  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)' }}>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>Inventory</Typography.Title>
      <Tabs
        defaultActiveKey={tab}
        destroyOnHidden
        items={[
          { key: 'stock', label: 'Stock', children: <StockTab /> },
          { key: 'purchase-orders', label: 'Purchase orders', children: <PurchaseOrdersTab /> },
          { key: 'three-way', label: '3-way match', children: <ThreeWayTab /> },
        ]}
      />
    </div>
  );
}
