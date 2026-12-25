import { useEffect, useMemo, useState } from 'react';
import { App, Avatar, Button, DatePicker, Drawer, Flex, Form, Grid, Input, InputNumber, Popconfirm, Segmented, Select, Space, Table, Tabs, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAction, useQuery, useUser, toast } from '@flutics/sdk';

type Deal = {
  id: string;
  title: string;
  stage: string;
  amount: number | null;
  close_date: string | null;
  company_id: string;
  company: string;
  owner_id: string | null;
  owner_name: string | null;
  updated_at: string;
  total: number;
};
type Quote = {
  id: string;
  number: string;
  company: string;
  deal: string | null;
  status: string;
  issue_date: string | null;
  valid_until: string | null;
  total: number;
  order_number: string | null;
};
type SalesOrder = {
  id: string;
  number: string;
  company: string;
  quote_number: string | null;
  status: string;
  order_date: string | null;
  due_date: string | null;
  total: number;
};

const STAGES = ['lead', 'qualified', 'proposal', 'won', 'lost'];
const STAGE_COLOR: Record<string, string | undefined> = { lead: undefined, qualified: 'blue', proposal: 'purple', won: 'green', lost: 'red' };
const QUOTE_COLOR: Record<string, string | undefined> = { draft: undefined, sent: 'gold', accepted: 'green', declined: 'red' };
const ORDER_COLOR: Record<string, string | undefined> = { open: 'blue', in_production: 'purple', shipped: 'cyan', invoiced: 'green', cancelled: 'red' };
const PALETTE = ['#6366f1', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#64748b'];
const PAGE = 10;
const wide = ['md' as const];

const money = (n: number | null) => (n == null ? '—' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }));
const initials = (n: string) => n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
const colorFor = (n: string) => PALETTE[n.charCodeAt(0) % PALETTE.length];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const dateOnly = (v: string | null) => {
  if (!v) return '—';
  const s = String(v).slice(0, 10);
  const [y, m, d] = s.split('-');
  return y && m && d ? `${m}/${d}/${y}` : s;
};

function ago(ts: string) {
  const d = dayjs(ts);
  const mins = dayjs().diff(d, 'minute');
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const h = dayjs().diff(d, 'hour');
  if (h < 24) return `${h} h ago`;
  const days = dayjs().startOf('day').diff(d.startOf('day'), 'day');
  if (days <= 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return d.format('MMM D, YYYY');
}

function Person({ name }: { name: string | null }) {
  if (!name) return <Typography.Text type="secondary">—</Typography.Text>;
  return (
    <Space size={8}>
      <Avatar size={22} style={{ background: colorFor(name), fontSize: 9.5, fontWeight: 700 }}>
        {initials(name)}
      </Avatar>
      {name}
    </Space>
  );
}

function DealsTab() {
  const { message } = App.useApp();
  const user = useUser();
  // Phones: two columns, with the rest under the deal title, so nothing scrolls sideways.
  const narrow = !Grid.useBreakpoint().md;
  const [stage, setStage] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Deal | 'new' | null>(null);
  const [form] = Form.useForm();

  const args = useMemo(
    () => ({ stage: stage === 'all' ? null : stage, search: search.trim() || null, limit: PAGE, offset: (page - 1) * PAGE }),
    [stage, search, page],
  );
  const deals = useQuery('list_deals', args);
  const summary = useQuery('pipeline_summary');
  const companies = useQuery('list_companies');
  const owners = useQuery('list_owners');
  const create = useAction('create_deal');
  const update = useAction('update_deal');
  const remove = useAction('delete_deal');

  const rows = deals.rows as Deal[];
  const total = rows.length ? Number(rows[0].total) : 0;
  const summaryRows = (summary.rows ?? []) as { stage: string; deals: number; amount: number }[];
  const openSummary = summaryRows.filter((s) => !['won', 'lost'].includes(s.stage));
  const openValue = openSummary.reduce((n, s) => n + Number(s.amount), 0);
  const openCount = openSummary.reduce((n, s) => n + Number(s.deals), 0);
  // A delete or edit can empty the last page; keyed on data so stale rows never trigger it.
  useEffect(() => {
    if (deals.data && !rows.length && page > 1) setPage(page - 1);
  }, [deals.data]);

  const open = (d: Deal | 'new') => {
    setEditing(d);
    form.resetFields();
    if (d === 'new') {
      form.setFieldsValue({ stage: 'lead', owner_id: user?.id });
    } else {
      form.setFieldsValue({ ...d, amount: d.amount == null ? null : Number(d.amount), close_date: d.close_date ? dayjs(d.close_date) : null });
    }
  };

  const save = async () => {
    const v = await form.validateFields();
    const payload = { ...v, close_date: v.close_date ? v.close_date.format('YYYY-MM-DD') : null };
    try {
      if (editing === 'new') {
        await create.run(payload);
        toast('Deal created');
        setStage('all');
        setPage(1);
      } else if (editing) {
        await update.run({ id: editing.id, ...payload });
        toast('Deal updated');
      }
      setEditing(null);
      deals.refetch();
      summary.refetch();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const del = async () => {
    if (!editing || editing === 'new') return;
    try {
      await remove.run({ id: editing.id });
      toast('Deal deleted');
      setEditing(null);
      deals.refetch();
      summary.refetch();
    } catch (e: any) {
      message.error(e.status === 404 || e.status === 403 ? 'Only Sales Ops can delete deals' : e.message);
    }
  };

  const stageOptions = [{ label: narrow ? 'All stages' : 'All', value: 'all' }, ...STAGES.slice(0, 4).map((s) => ({ label: cap(s), value: s }))];
  const pickStage = (v: string) => {
    setStage(v);
    setPage(1);
  };
  const stageTag = (s: string) => <Tag color={STAGE_COLOR[s]} bordered={!STAGE_COLOR[s]}>{s}</Tag>;
  const columns = [
    {
      title: 'Deal',
      dataIndex: 'title',
      render: (t: string, d: Deal) => (
        <>
          <div style={{ fontWeight: 500 }}>{t}</div>
          {narrow && <Typography.Text type="secondary">{d.company}</Typography.Text>}
          {narrow && <div style={{ marginTop: 4 }}>{stageTag(d.stage)}</div>}
        </>
      ),
    },
    { title: 'Company', dataIndex: 'company', responsive: wide },
    { title: 'Stage', dataIndex: 'stage', render: stageTag, responsive: wide },
    { title: 'Amount', dataIndex: 'amount', align: 'right' as const, render: money },
    { title: 'Owner', dataIndex: 'owner_name', render: (n: string | null) => <Person name={n} />, responsive: wide },
    { title: 'Updated', dataIndex: 'updated_at', render: (t: string) => <Typography.Text type="secondary">{ago(t)}</Typography.Text>, responsive: wide },
  ];

  return (
    <div>
      <Flex align="center" justify="space-between" style={{ marginBottom: 12 }} gap={8} wrap>
        <div>
          <Typography.Title level={5} style={{ margin: 0, fontSize: 16 }}>
            Deals
          </Typography.Title>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Open pipeline {money(openValue)} across {openCount} deals
          </Typography.Text>
        </div>
        <Flex gap={8} wrap style={narrow ? { width: '100%' } : undefined}>
          <Input.Search
            allowClear
            placeholder="Search deals"
            style={{ width: narrow ? '100%' : 180 }}
            onSearch={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
          {narrow ? (
            // Five segments cut their labels off on a phone.
            <Select aria-label="Stage filter" value={stage} onChange={pickStage} options={stageOptions} style={{ flex: 1 }} />
          ) : (
            <Segmented value={stage} onChange={(v) => pickStage(String(v))} options={stageOptions} />
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>
            New deal
          </Button>
        </Flex>
      </Flex>
      <Table<Deal>
        rowKey="id"
        size="middle"
        bordered={false}
        loading={deals.loading}
        dataSource={rows}
        columns={columns}
        onRow={(d) => ({ onClick: () => open(d), style: { cursor: 'pointer' } })}
        locale={{ emptyText: deals.error ? deals.error.message : 'No deals in this stage' }}
        pagination={{
          current: page,
          pageSize: PAGE,
          total,
          size: 'small',
          onChange: setPage,
          showTotal: (t) => `${rows.length} of ${t}`,
          hideOnSinglePage: false,
        }}
        style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
      />
      <Drawer
        title={editing === 'new' ? 'New deal' : 'Edit deal'}
        open={!!editing}
        width="min(360px, 100%)"
        onClose={() => setEditing(null)}
        destroyOnClose
        footer={
          <Flex justify="space-between">
            <div>
              {editing && editing !== 'new' && (
                <Popconfirm title="Delete this deal?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={del}>
                  <Button danger type="text">
                    Delete
                  </Button>
                </Popconfirm>
              )}
            </div>
            <Space>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="primary" loading={create.loading || update.loading} onClick={save}>
                {editing === 'new' ? 'Create deal' : 'Save changes'}
              </Button>
            </Space>
          </Flex>
        }
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }, { max: 200 }]}>
            <Input placeholder="e.g. Annual renewal" autoFocus />
          </Form.Item>
          <Form.Item name="company_id" label="Company" rules={[{ required: true, message: 'Pick a company' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              loading={companies.loading}
              options={companies.rows.map((c: any) => ({ value: c.id, label: c.name }))}
            />
          </Form.Item>
          <Form.Item name="amount" label="Amount (USD)">
            <InputNumber min={0} style={{ width: '100%' }} placeholder="0" />
          </Form.Item>
          <Form.Item name="stage" label="Stage">
            <Select options={STAGES.map((s) => ({ value: s, label: s }))} />
          </Form.Item>
          <Form.Item name="close_date" label="Close date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="owner_id" label="Owner">
            <Select showSearch optionFilterProp="label" options={owners.rows.map((o: any) => ({ value: o.id, label: o.name }))} />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}

function QuotesTab() {
  const { message } = App.useApp();
  const narrow = !Grid.useBreakpoint().md;
  const quotes = useQuery('list_quotes');
  const convert = useAction('convert_quote');
  const [busy, setBusy] = useState<string | null>(null);
  const rows = (quotes.rows ?? []) as Quote[];

  const doConvert = async (r: Quote) => {
    setBusy(r.id);
    try {
      const res: any = await convert.run({ id: r.id });
      const number = res?.rows?.[0]?.number ?? 'Sales order';
      toast(`Order ${number} created`);
      await quotes.refetch();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };
  const statusTag = (s: string) => <Tag color={QUOTE_COLOR[s]}>{s}</Tag>;
  const convertButton = (r: Quote) =>
    r.order_number ? (
      <Typography.Text type="secondary">Order {r.order_number}</Typography.Text>
    ) : r.status === 'sent' ? (
      <Button size="small" loading={busy === r.id} onClick={() => void doConvert(r)}>
        Convert to order
      </Button>
    ) : (
      '—'
    );

  return (
    <Table<Quote>
      rowKey="id"
      loading={quotes.loading}
      dataSource={rows}
      size="middle"
      pagination={false}
      columns={[
        {
          title: 'Quote',
          render: (_, r) => (
            <>
              <div style={{ fontWeight: 500 }}>{r.number}</div>
              {narrow && <Typography.Text type="secondary">{r.company}</Typography.Text>}
              {narrow && <div style={{ marginTop: 4 }}>{statusTag(r.status)}</div>}
              {narrow && <div style={{ marginTop: 6 }}>{convertButton(r)}</div>}
            </>
          ),
        },
        { title: 'Customer', dataIndex: 'company', responsive: wide },
        { title: 'Deal', dataIndex: 'deal', render: (v: string | null) => v ?? '—', responsive: wide },
        { title: 'Status', dataIndex: 'status', render: statusTag, responsive: wide },
        { title: 'Issued', dataIndex: 'issue_date', render: dateOnly, responsive: wide },
        { title: 'Valid until', dataIndex: 'valid_until', render: dateOnly, responsive: wide },
        { title: 'Total', dataIndex: 'total', align: 'right' as const, render: money },
        { title: 'Order', width: 190, render: (_, r) => convertButton(r), responsive: wide },
      ]}
      style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
    />
  );
}

function OrdersTab() {
  const narrow = !Grid.useBreakpoint().md;
  const orders = useQuery('list_orders');
  const rows = (orders.rows ?? []) as SalesOrder[];
  const statusTag = (s: string) => <Tag color={ORDER_COLOR[s]}>{s.replace(/_/g, ' ')}</Tag>;
  return (
    <Table<SalesOrder>
      rowKey="id"
      loading={orders.loading}
      dataSource={rows}
      size="middle"
      pagination={false}
      columns={[
        {
          title: 'Order',
          render: (_, r) => (
            <>
              <div style={{ fontWeight: 500 }}>{r.number}</div>
              {narrow && <Typography.Text type="secondary">{r.company}</Typography.Text>}
              {narrow && <div style={{ marginTop: 4 }}>{statusTag(r.status)}</div>}
              {narrow && r.quote_number && <Typography.Text type="secondary" style={{ fontSize: 12 }}>From {r.quote_number}</Typography.Text>}
            </>
          ),
        },
        { title: 'Customer', dataIndex: 'company', responsive: wide },
        { title: 'Quote', dataIndex: 'quote_number', render: (v: string | null) => v ?? '—', responsive: wide },
        { title: 'Status', dataIndex: 'status', render: statusTag, responsive: wide },
        { title: 'Ordered', dataIndex: 'order_date', render: dateOnly, responsive: wide },
        { title: 'Due', dataIndex: 'due_date', render: dateOnly, responsive: wide },
        { title: 'Total', dataIndex: 'total', align: 'right' as const, render: money },
      ]}
      style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
    />
  );
}

export default function SalesCRM() {
  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)' }}>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>Sales</Typography.Title>
      <Tabs
        destroyOnHidden
        items={[
          { key: 'deals', label: 'Deals', children: <DealsTab /> },
          { key: 'quotes', label: 'Quotes', children: <QuotesTab /> },
          { key: 'orders', label: 'Orders', children: <OrdersTab /> },
        ]}
      />
    </div>
  );
}
