import { useMemo, useState } from 'react';
import { Alert, App, Button, Descriptions, Flex, Form, Grid, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, Typography } from 'antd';
import { useAction, useQuery, toast } from '@flutics/sdk';

const money = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const dDate = (v: string | null) => {
  if (!v) return '—';
  const s = String(v).slice(0, 10);
  const [y, m, d] = s.split('-');
  return y && m && d ? `${m}/${d}/${y}` : s;
};
const todayIso = () => new Date().toISOString().slice(0, 10);
const stColor: Record<string, string> = { open: 'gold', paid: 'green', draft: 'default', void: 'red', issued: 'blue', cancelled: 'red', matched: 'green', exception: 'red', approved: 'green' };
// Columns hidden on phones; the key facts move under the first column.
const wide = ['md' as const];
const useNarrow = () => !Grid.useBreakpoint().md;
const status = (s: string) => <Tag color={stColor[s]}>{s}</Tag>;

type Invoice = {
  id: string;
  number: string;
  account_name: string;
  status: string;
  issue_date: string;
  total: number;
  paid: number;
  credits?: number;
  outstanding: number;
  installment_count: number;
};
type CreditNote = {
  id: string;
  number: string;
  invoice_id: string;
  invoice_number: string;
  account_name: string;
  issue_date: string;
  amount: number;
  reason: string;
  status: string;
};
type Suggestion = {
  installment_id: string;
  invoice_id: string;
  invoice_number: string;
  account_name: string;
  due_date: string;
  amount: number;
};
type BankTxn = {
  id: string;
  date: string;
  description: string;
  amount: number;
  reference: string | null;
  matched: boolean;
  matched_invoice_number: string | null;
  suggestion: Suggestion | null;
};
type ParsedTxn = { date: string; description: string; amount: number; reference: string | null };

const CSV_SAMPLE = `Date,Description,Amount,Reference
2026-12-22,ACH NORTH LIGHT STUDIO,41200.00,REC-2026-0441
2026-12-23,BANK FEE,-25.00,FEE-2026-12`;

const OFX_SAMPLE = `OFXHEADER:100
DATA:OFXSGML
<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261224
<TRNAMT>15700.00
<FITID>REC-2026-0444
<NAME>ACH SIERRA BLUE HOTEL
</STMTTRN>
</BANKTRANLIST>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

function splitCsvLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      cells.push(cell);
      cell = '';
    } else cell += ch;
  }
  cells.push(cell);
  return cells.map((c) => c.trim());
}

function parseBankStatement(text: string): ParsedTxn[] {
  const source = text.trim();
  if (!source) throw new Error('Paste or upload a CSV or OFX statement first');
  if (/<STMTTRN>/i.test(source) || /<OFX>/i.test(source)) {
    const blocks = source.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) ?? [];
    if (!blocks.length) throw new Error('No <STMTTRN> entries found in the OFX file');
    return blocks.map((block, index) => {
      const get = (tag: string) => {
        const match = block.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i'));
        return match ? match[1].trim() : '';
      };
      const rawDate = get('DTPOSTED');
      const date = /^\d{8}/.test(rawDate) ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}` : rawDate.slice(0, 10);
      const amount = Number(get('TRNAMT').replace(/[,\s]/g, ''));
      const description = get('NAME') || get('MEMO');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`OFX entry ${index + 1}: missing date (DTPOSTED)`);
      if (!Number.isFinite(amount) || amount === 0) throw new Error(`OFX entry ${index + 1}: invalid TRNAMT`);
      if (!description) throw new Error(`OFX entry ${index + 1}: missing NAME or MEMO`);
      return { date, description, amount, reference: get('FITID') || get('CHECKNUM') || null };
    });
  }
  const lines = source.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new Error('CSV needs a header row and at least one transaction');
  const delimiter = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const header = splitCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());
  const idx = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const dateIdx = idx('date', 'posted date', 'posting date');
  const descIdx = idx('description', 'memo', 'payee', 'details');
  const amountIdx = idx('amount', 'value');
  const refIdx = idx('reference', 'ref', 'fitid', 'id');
  if (dateIdx < 0 || descIdx < 0 || amountIdx < 0) throw new Error('CSV needs Date, Description and Amount columns');
  return lines.slice(1).map((line, index) => {
    const cells = splitCsvLine(line, delimiter);
    const date = (cells[dateIdx] ?? '').slice(0, 10);
    const description = (cells[descIdx] ?? '').trim();
    const amount = Number((cells[amountIdx] ?? '').replace(/[$,\s]/g, ''));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Row ${index + 2}: date must be YYYY-MM-DD`);
    if (!description) throw new Error(`Row ${index + 2}: description is required`);
    if (!Number.isFinite(amount) || amount === 0) throw new Error(`Row ${index + 2}: invalid amount`);
    const reference = refIdx >= 0 ? (cells[refIdx] ?? '').trim() || null : null;
    return { date, description, amount, reference };
  });
}

function InvoicesTab() {
  const { message } = App.useApp();
  const narrow = useNarrow();
  const list = useQuery('list_invoices');
  const [id, setId] = useState<string | null>(null);
  const inv = useQuery('get_invoice', { id }, { enabled: !!id });
  const lines = useQuery('list_invoice_lines', { id }, { enabled: !!id });
  const inst = useQuery('list_installments', { id }, { enabled: !!id });
  const pay = useAction('record_payment');
  const header = ((inv.rows?.[0] || null) as Invoice | null);

  if (id && header) {
    return (
      <div>
        <div>
          <Button type="link" onClick={() => setId(null)} style={{ padding: 0 }}>← Invoices</Button>
        </div>
        <Space align="center" wrap style={{ margin: '8px 0 12px' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>{header.number}</Typography.Title>
          {status(header.status)}
        </Space>
        <Descriptions size="small" column={{ xs: 1, sm: 2, md: 4 }} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Customer">{header.account_name}</Descriptions.Item>
          <Descriptions.Item label="Issued">{dDate(header.issue_date)}</Descriptions.Item>
          <Descriptions.Item label="Total">{money(header.total)}</Descriptions.Item>
          <Descriptions.Item label="Outstanding">{money(header.outstanding)}</Descriptions.Item>
          {!!header.credits && <Descriptions.Item label="Credit notes">{money(header.credits)}</Descriptions.Item>}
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
    <Table
      rowKey="id"
      loading={list.loading}
      dataSource={(list.rows || []) as any[]}
      size="small"
      pagination={false}
      onRow={(r) => ({ onClick: () => setId(r.id), style: { cursor: 'pointer' } })}
      columns={[
        { title: 'Invoice', dataIndex: 'number', render: (v, r) => (<><Button type="link" onClick={() => setId(r.id)} style={{ padding: 0 }}>{v}</Button>{narrow && <div><Typography.Text type="secondary">{r.account_name}</Typography.Text></div>}{narrow && <div style={{ marginTop: 4 }}>{status(r.status)}</div>}</>) },
        { title: 'Customer', dataIndex: 'account_name', responsive: wide },
        { title: 'Issued', render: (_, r) => dDate(r.issue_date), responsive: wide },
        { title: 'Status', dataIndex: 'status', render: status, responsive: wide },
        { title: 'Total', render: (_, r) => money(r.total), align: 'right', responsive: wide },
        { title: 'Outstanding', render: (_, r) => money(r.outstanding), align: 'right' },
      ]}
    />
  );
}

function ReceivablesTab() {
  const narrow = useNarrow();
  const summary = useQuery('receivable_summary');
  const open = useQuery('list_open_installments');
  const s = (summary.rows?.[0] ?? { open_invoices: 0, outstanding: 0, overdue: 0 }) as { open_invoices: number; outstanding: number; overdue: number };
  const rows = (open.rows ?? []) as any[];
  const today = todayIso();
  const dueLabel = (due: string) => (due < today ? <Tag color="red">Overdue</Tag> : <Tag color="gold">Due</Tag>);

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginBottom: 14 }}>
        {[
          ['Open invoices', String(s.open_invoices)],
          ['Outstanding', money(s.outstanding)],
          ['Overdue', money(s.overdue)],
        ].map(([label, value]) => (
          <div key={label} style={{ background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '10px 12px', minWidth: 0 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{label}</Typography.Text>
            <div style={{ fontSize: narrow ? 18 : 22, fontWeight: 750, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{value}</div>
          </div>
        ))}
      </div>
      <Table
        rowKey="id"
        loading={open.loading}
        dataSource={rows}
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Invoice',
            render: (_, r) => (
              <>
                <div style={{ fontWeight: 500 }}>{r.invoice_number}</div>
                {narrow && <Typography.Text type="secondary">{r.account_name}</Typography.Text>}
                {narrow && <div style={{ marginTop: 4 }}>{dDate(r.due_date)} {dueLabel(r.due_date)}</div>}
              </>
            ),
          },
          { title: 'Customer', dataIndex: 'account_name', responsive: wide },
          { title: 'Due', dataIndex: 'due_date', render: (v: string) => (<Space size={6}><span>{dDate(v)}</span>{dueLabel(v)}</Space>), responsive: wide },
          { title: 'Installment', render: (_, r) => `#${r.seq}`, responsive: wide },
          { title: 'Amount', render: (_, r) => money(r.amount), align: 'right' },
        ]}
        style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
      />
    </div>
  );
}

function CreditNotesTab() {
  const { message } = App.useApp();
  const narrow = useNarrow();
  const notes = useQuery('list_credit_notes');
  const invoices = useQuery('list_invoices');
  const issue = useAction('issue_credit_note');
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const rows = (notes.rows ?? []) as CreditNote[];
  const invoiceRows = (invoices.rows ?? []) as Invoice[];
  const openInvoices = invoiceRows.filter((i) => i.outstanding > 0.004);

  const submit = async () => {
    const v = await form.validateFields();
    try {
      await issue.run({ invoice_id: v.invoice_id, amount: v.amount, reason: v.reason });
      toast('Credit note issued');
      setOpen(false);
      form.resetFields();
      await Promise.all([notes.refetch(), invoices.refetch()]);
    } catch (e: any) {
      message.error(e.message);
    }
  };

  return (
    <div>
      <Flex justify="space-between" align="center" wrap gap={8} style={{ marginBottom: 10 }}>
        <Typography.Text type="secondary">Credit notes reduce the open balance on issued invoices.</Typography.Text>
        <Button type="primary" onClick={() => { form.resetFields(); setOpen(true); }}>Issue credit note</Button>
      </Flex>
      <Table<CreditNote>
        rowKey="id"
        loading={notes.loading}
        dataSource={rows}
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Credit note',
            render: (_, r) => (
              <>
                <div style={{ fontWeight: 500 }}>{r.number}</div>
                {narrow && <Typography.Text type="secondary">{r.account_name}</Typography.Text>}
                {narrow && <div><Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{r.reason}</Typography.Text></div>}
              </>
            ),
          },
          { title: 'Customer', dataIndex: 'account_name', responsive: wide },
          { title: 'Invoice', dataIndex: 'invoice_number', responsive: wide },
          { title: 'Issued', dataIndex: 'issue_date', render: dDate, responsive: wide },
          { title: 'Reason', dataIndex: 'reason', ellipsis: true, responsive: wide },
          { title: 'Amount', dataIndex: 'amount', align: 'right', render: money },
          { title: 'Status', dataIndex: 'status', render: status, responsive: wide },
        ]}
        style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
      />
      <Modal
        title="Issue credit note"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => void submit()}
        okText="Issue credit note"
        confirmLoading={issue.loading}
        destroyOnClose
      >
        <Form form={form} layout="vertical" requiredMark>
          <Form.Item name="invoice_id" label="Invoice" rules={[{ required: true, message: 'Pick an invoice' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={openInvoices.map((i) => ({ value: i.id, label: `${i.number} · ${i.account_name} (${money(i.outstanding)} open)` }))}
            />
          </Form.Item>
          <Form.Item name="amount" label="Amount (USD)" rules={[{ required: true, message: 'Amount is required' }, { type: 'number', min: 0.01, message: 'Amount must be greater than zero' }]}>
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} placeholder="0.00" />
          </Form.Item>
          <Form.Item name="reason" label="Reason" rules={[{ max: 200 }]}>
            <Input.TextArea rows={2} placeholder="e.g. Damaged item returned" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function BankTab() {
  const { message } = App.useApp();
  const narrow = useNarrow();
  const list = useQuery('list_bank_transactions');
  const match = useAction('match_bank_transaction');
  const importTxns = useAction('import_bank_transactions');
  const [busy, setBusy] = useState<string | null>(null);
  const [statement, setStatement] = useState('');
  const [previewRows, setPreviewRows] = useState<ParsedTxn[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const rows = (list.rows ?? []) as BankTxn[];
  const unmatched = rows.filter((r) => !r.matched).length;
  const suggested = rows.filter((r) => !r.matched && r.suggestion).length;

  const doMatch = async (t: BankTxn) => {
    setBusy(t.id);
    try {
      await match.run({ id: t.id, ...(t.suggestion ? { installment_id: t.suggestion.installment_id } : {}) });
      toast('Payment recorded');
      await list.refetch();
    } catch (e: any) {
      message.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const matchCell = (r: BankTxn) => {
    if (r.matched) return <Tag color="green">Matched{r.matched_invoice_number ? ` · ${r.matched_invoice_number}` : ''}</Tag>;
    if (!r.suggestion) return <Tag>Unmatched</Tag>;
    return (
      <Space size={8} wrap>
        <Button size="small" loading={busy === r.id} onClick={() => void doMatch(r)}>Match</Button>
        <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{r.suggestion.invoice_number} · {r.suggestion.account_name}</Typography.Text>
      </Space>
    );
  };

  const preview = () => {
    try {
      const parsed = parseBankStatement(statement);
      setPreviewRows(parsed);
      setParseError(null);
    } catch (e: any) {
      setPreviewRows([]);
      setParseError(e.message);
    }
  };

  const addToStatement = async () => {
    try {
      const res: any = await importTxns.run({ transactions: previewRows });
      const count = res?.rows?.length ?? 0;
      toast(count ? `${count} transactions added` : 'No new transactions');
      setStatement('');
      setPreviewRows([]);
      setParseError(null);
      await list.refetch();
    } catch (e: any) {
      message.error(e.message);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setStatement(await file.text());
      setPreviewRows([]);
      setParseError(null);
    } catch {
      message.error('Could not read that file');
    }
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 14 }}>
        {[
          ['Transactions', String(rows.length)],
          ['Unmatched', `${unmatched} (${suggested} suggested)`],
        ].map(([label, value]) => (
          <div key={label} style={{ background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '10px 12px', minWidth: 0 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{label}</Typography.Text>
            <div style={{ fontSize: narrow ? 18 : 22, fontWeight: 750, lineHeight: 1.25, overflowWrap: 'anywhere' }}>{value}</div>
          </div>
        ))}
      </div>

      <Table<BankTxn>
        rowKey="id"
        loading={list.loading}
        dataSource={rows}
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Bank transaction',
            render: (_, r) => (
              <>
                <div style={{ fontWeight: 500 }}>{r.description}</div>
                {narrow && <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{dDate(r.date)}{r.reference ? ` · ${r.reference}` : ''}</Typography.Text>}
                {narrow && <div style={{ marginTop: 6 }}>{matchCell(r)}</div>}
              </>
            ),
          },
          { title: 'Date', dataIndex: 'date', render: dDate, responsive: wide },
          { title: 'Reference', dataIndex: 'reference', render: (v) => v || '—', responsive: wide },
          { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v: number) => (<span style={v < 0 ? { color: '#b42318' } : undefined}>{money(v)}</span>) },
          { title: 'Match', render: (_, r) => matchCell(r), responsive: wide },
        ]}
        style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden' }}
      />

      <section aria-labelledby="import-statement-title" style={{ marginTop: 16, background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '14px 16px' }}>
        <Typography.Title level={5} id="import-statement-title" style={{ marginTop: 0, marginBottom: 8 }}>Import statement (CSV or OFX)</Typography.Title>
        <Flex wrap gap={8} align="center" style={{ marginBottom: 8 }}>
          <Button size="small" onClick={() => { setStatement(CSV_SAMPLE); setPreviewRows([]); setParseError(null); }}>Load CSV sample</Button>
          <Button size="small" onClick={() => { setStatement(OFX_SAMPLE); setPreviewRows([]); setParseError(null); }}>Load OFX sample</Button>
          <label style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span>or choose a file</span>
            <input
              type="file"
              accept=".csv,.ofx,.txt,text/csv"
              aria-label="Upload CSV or OFX statement"
              onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }}
              style={{ maxWidth: 210 }}
            />
          </label>
        </Flex>
        <textarea
          aria-label="Bank statement CSV or OFX"
          value={statement}
          onChange={(e) => { setStatement(e.target.value); setPreviewRows([]); setParseError(null); }}
          placeholder="Paste CSV columns Date, Description, Amount, Reference or an OFX statement…"
          spellCheck={false}
          style={{
            width: '100%',
            minHeight: 110,
            resize: 'vertical',
            border: '1px solid var(--bd, rgba(128,128,128,.28))',
            borderRadius: 8,
            padding: 10,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: 12,
            background: '#fff',
            color: 'inherit',
          }}
        />
        <Flex wrap gap={8} align="center" style={{ marginTop: 8 }}>
          <Button onClick={preview} disabled={!statement.trim()}>Preview transactions</Button>
          <Button type="primary" onClick={() => void addToStatement()} disabled={previewRows.length === 0} loading={importTxns.loading}>
            Add {previewRows.length || ''} to statement
          </Button>
        </Flex>
        {parseError && <Alert type="error" showIcon message={parseError} style={{ marginTop: 10 }} />}
        {previewRows.length > 0 && (
          <Table<ParsedTxn>
            rowKey={(_, i) => String(i)}
            dataSource={previewRows}
            size="small"
            pagination={false}
            style={{ marginTop: 10 }}
            columns={[
              { title: 'Date', dataIndex: 'date', render: (v: string) => dDate(v) },
              { title: 'Description', dataIndex: 'description' },
              { title: 'Reference', dataIndex: 'reference', render: (v) => v || '—', responsive: wide },
              { title: 'Amount', dataIndex: 'amount', align: 'right', render: (v: number) => money(v) },
            ]}
          />
        )}
      </section>
    </div>
  );
}

export default function BillingApp() {
  const items = useMemo(
    () => [
      { key: 'invoices', label: 'Invoices', children: <InvoicesTab /> },
      { key: 'receivables', label: 'Receivables', children: <ReceivablesTab /> },
      { key: 'credit-notes', label: 'Credit notes', children: <CreditNotesTab /> },
      { key: 'bank', label: 'Bank reconciliation', children: <BankTab /> },
    ],
    [],
  );
  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)' }}>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>Billing</Typography.Title>
      <Tabs destroyOnHidden items={items} />
    </div>
  );
}
