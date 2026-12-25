import { useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Flex, Grid, Space, Table, Tag, Typography } from 'antd';
import { parse } from 'yaml';
import { useAction, useQuery } from '@flutics/sdk';

const STAGE_COLOR: Record<string, string | undefined> = { lead: undefined, qualified: 'blue', proposal: 'purple', won: 'green', lost: 'red' };
const LABELS: Record<string, string> = {
  title: 'Title',
  company_id: 'Company',
  stage: 'Stage',
  amount: 'Amount',
  close_date: 'Close date',
  owner_id: 'Owner',
  priority: 'Priority',
  discount_pct: 'Discount %',
  region: 'Region',
  next_step: 'Next step',
};
const SAMPLE: Record<string, string[]> = {
  priority: ['High', 'Medium', 'Low', 'High', 'Medium', 'Low', 'High', 'Medium'],
  discount_pct: ['5%', '10%', '—', '7.5%', '—', '12%', '5%', '10%'],
  region: ['South', 'West', 'Midwest', 'Northeast', 'South', 'West', 'South', 'Midwest'],
  next_step: ['Send revised quote', 'Site visit booked', 'Follow up Friday', 'Awaiting deposit', 'Sample sent', 'Demo scheduled', 'Awaiting PO', 'Call Thursday'],
};
const money = (n: number | null | undefined) =>
  n == null ? '—' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

const PRESETS = [
  { id: 'priority', label: 'Add a priority field to deals', column: 'priority', spec: '{ type: enum, values: [low, medium, high], default: medium }' },
  { id: 'discount', label: 'Add a discount % column', column: 'discount_pct', spec: '{ type: "numeric(5,2)", min: 0, max: 100 }' },
  { id: 'region', label: 'Add a region field', column: 'region', spec: '{ type: text, max_length: 60 }' },
] as const;

function addDealColumn(src: string, name: string, spec: string) {
  const lines = src.split('\n');
  const dealsAt = lines.findIndex((l) => /^  deals:\s*$/.test(l));
  if (dealsAt < 0) return src;
  const colsAt = lines.findIndex((l, i) => i > dealsAt && /^    columns:\s*$/.test(l));
  if (colsAt < 0) return src;
  let end = colsAt + 1;
  while (end < lines.length) {
    const l = lines[end];
    if (l.trim() !== '' && !l.trim().startsWith('#') && !/^      /.test(l)) break;
    end++;
  }
  const existing = lines.findIndex((l, i) => i > colsAt && i < end && new RegExp(`^      ${name}:`).test(l));
  if (existing >= 0) {
    lines[existing] = `      ${name}: ${spec}`;
    return lines.join('\n');
  }
  lines.splice(end, 0, `      ${name}: ${spec}`);
  return lines.join('\n');
}

type Parsed = { doc: any; error: string | null };

function parseManifest(source: string): Parsed {
  if (!source.trim()) return { doc: null, error: 'Manifest is empty' };
  try {
    const doc = parse(source);
    if (!doc || typeof doc !== 'object') return { doc: null, error: 'Manifest must be a YAML object' };
    if (!doc.tables?.deals?.columns || typeof doc.tables.deals.columns !== 'object') {
      return { doc: null, error: 'Expected tables.deals.columns' };
    }
    return { doc, error: null };
  } catch (e) {
    return { doc: null, error: e instanceof Error ? e.message.split('\n')[0] : 'Invalid YAML' };
  }
}

export default function ManifestStudio() {
  const { message } = App.useApp();
  const narrow = !Grid.useBreakpoint().md;
  const preview = useQuery('preview_deals');
  const record = useAction('record_manifest_edit');
  const [source, setSource] = useState('');
  const [initial, setInitial] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch('/api/v1/w/alder/apps/sales-crm')
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load the Sales manifest (${r.status})`);
        return r.json();
      })
      .then((data) => {
        if (!alive) return;
        const yaml = String(data?.manifest_yaml ?? '');
        setSource(yaml);
        setInitial(yaml);
      })
      .catch((e: any) => {
        if (alive) message.error(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const { doc, error } = useMemo(() => parseManifest(source), [source]);
  const columnNames = useMemo<string[]>(() => {
    const cols = doc?.tables?.deals?.columns;
    return cols && typeof cols === 'object' ? Object.keys(cols) : [];
  }, [doc]);

  const rows = (preview.rows ?? []) as any[];

  const cell = (name: string, row: any, index: number) => {
    if (name === 'title') return <span style={{ fontWeight: 500 }}>{row.title}</span>;
    if (name === 'company_id' || name === 'company') return row.company ?? '—';
    if (name === 'owner_id' || name === 'owner_name') return row.owner_name ?? '—';
    if (name === 'stage') return <Tag color={STAGE_COLOR[row.stage]}>{row.stage}</Tag>;
    if (name === 'amount') return money(row.amount);
    if (name === 'close_date') return row.close_date ?? '—';
    if (name in row && row[name] != null) return String(row[name]);
    const samples = SAMPLE[name];
    if (samples) return samples[index % samples.length];
    const spec = doc?.tables?.deals?.columns?.[name];
    if (spec?.default !== undefined) return String(spec.default);
    return '—';
  };

  const columns = columnNames.map((name) => ({
    title: LABELS[name] ?? name.replace(/_/g, ' '),
    key: name,
    render: (_: any, row: any, index: number) => cell(name, row, index),
  }));

  const applyPreset = async (preset: (typeof PRESETS)[number]) => {
    setSource((current) => addDealColumn(current, preset.column, preset.spec));
    try {
      await record.run({ summary: preset.label });
    } catch (e: any) {
      message.error(e.message);
    }
  };

  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)', maxWidth: 1280 }}>
      <Flex align="center" justify="space-between" wrap gap={8} style={{ marginBottom: 2 }}>
        <Space align="center" wrap>
          <Typography.Title level={4} style={{ margin: 0 }}>Manifest Studio</Typography.Title>
          <Tag>flutics.yaml</Tag>
          <Tag color="purple">sales-crm</Tag>
        </Space>
        <Button size="small" onClick={() => setSource(initial)} disabled={loading || source === initial} aria-label="Reset manifest to the published Sales manifest">
          Reset source
        </Button>
      </Flex>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        Edit a field or column in the manifest and the preview updates as you type.
      </Typography.Text>

      <div style={{ marginBottom: 14 }}>
        <Typography.Text type="secondary" style={{ fontSize: 12.5, display: 'block', marginBottom: 6 }}>Agent prompts</Typography.Text>
        <Flex wrap gap={8} role="group" aria-label="Agent prompt presets">
          {PRESETS.map((p) => (
            <Button key={p.id} size="small" onClick={() => void applyPreset(p)} disabled={loading || !source}>
              {p.label}
            </Button>
          ))}
        </Flex>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: narrow ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(0, 1.1fr)', gap: 14, alignItems: 'start' }}>
        <section aria-labelledby="manifest-editor-title" style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
            <Typography.Text id="manifest-editor-title" strong>flutics.yaml</Typography.Text>
            {!loading && (error ? <Tag color="red">Invalid YAML</Tag> : <Tag color="green">Manifest valid</Tag>)}
          </div>
          <textarea
            aria-label="flutics.yaml manifest source"
            value={source}
            spellCheck={false}
            onChange={(e) => setSource(e.target.value)}
            disabled={loading}
            style={{
              width: '100%',
              minHeight: narrow ? 280 : 460,
              resize: 'vertical',
              border: '1px solid var(--bd, rgba(128,128,128,.28))',
              borderRadius: 10,
              padding: 12,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              fontSize: 12,
              lineHeight: 1.55,
              background: '#fff',
              color: 'inherit',
            }}
          />
        </section>

        <section aria-labelledby="manifest-preview-title" style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
            <Typography.Text id="manifest-preview-title" strong>Live app preview</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>Deals table · columns from manifest</Typography.Text>
          </div>
          {error ? (
            <Alert type="error" showIcon message="Fix the manifest to update the preview" description={error} />
          ) : (
            <div style={{ border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>
              <Table
                rowKey="id"
                size="small"
                loading={preview.loading || loading}
                dataSource={rows}
                columns={columns}
                pagination={false}
                scroll={{ x: 'max-content' }}
                locale={{ emptyText: preview.error ? preview.error.message : 'No deals yet' }}
              />
            </div>
          )}
          {!error && columnNames.length > 0 && (
            <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12.5, marginTop: 8 }}>
              {columnNames.length} columns on <code>deals</code>: {columnNames.join(', ')}
            </Typography.Text>
          )}
        </section>
      </div>
    </div>
  );
}
