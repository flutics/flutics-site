import { useMemo, useState } from 'react';
import { Alert, App, Button, Grid, Space, Table, Tag, Typography } from 'antd';
import { useAction, useQuery } from '@flutics/sdk';

type Mapping = { from: string; to: string };
type Entity = {
  key: string;
  label: string;
  field: string;
  target: string;
  headers: string;
  mapping: Mapping[];
  source_rows: number;
  existing: number;
  new_rows: number;
  errors: number;
};
type Run = {
  id: string;
  status: string;
  started_at: string;
  source: string;
  entities: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
};

const dateOnly = (iso: string) => (iso ? iso.slice(0, 10) : '—');

export default function DolibarrImport() {
  const { message } = App.useApp();
  const narrow = !Grid.useBreakpoint().md;
  const entitiesQ = useQuery('list_import_entities');
  const runsQ = useQuery('list_import_runs');
  const preview = useAction('record_import_preview');
  const [selected, setSelected] = useState('customers');
  const [analyzed, setAnalyzed] = useState(false);

  const entities = (entitiesQ.rows ?? []) as Entity[];
  const runs = (runsQ.rows ?? []) as Run[];
  const active = entities.find((e) => e.key === selected) ?? entities[0] ?? null;
  const totals = useMemo(
    () =>
      entities.reduce(
        (acc, e) => ({
          source: acc.source + e.source_rows,
          fresh: acc.fresh + e.new_rows,
          existing: acc.existing + e.existing,
          errors: acc.errors + e.errors,
        }),
        { source: 0, fresh: 0, existing: 0, errors: 0 },
      ),
    [entities],
  );

  const analyze = async () => {
    try {
      await preview.run({ source: 'Dolibarr CSV' });
      setAnalyzed(true);
      message.success('Dry run complete — no rows written');
    } catch (e: any) {
      message.error(e.message);
    }
  };

  return (
    <div style={{ padding: 'clamp(12px, 3vw, 20px)', maxWidth: 1120 }}>
      <Space align="center" wrap style={{ marginBottom: 4 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Dolibarr Import</Typography.Title>
        <Tag color="gold">Dolibarr (CSV)</Tag>
      </Space>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 14 }}>
        Nine Dolibarr entity CSVs in import order. Opening stock (Estoque inicial) follows products.
      </Typography.Text>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
        <Button type="primary" loading={preview.loading} onClick={() => void analyze()}>Analyze files</Button>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {analyzed ? `${totals.source} rows read · ${totals.fresh} new · ${totals.existing} updates · ${totals.errors} errors` : 'Preview the mapping before writing anything'}
        </Typography.Text>
      </div>

      {analyzed && (
        <Alert
          type="success"
          showIcon
          style={{ marginBottom: 14 }}
          message="Dry run complete"
          description={`${totals.fresh} rows will be created and ${totals.existing} existing records will be updated by external reference. No rows were written.`}
        />
      )}

      <Table<Entity>
        rowKey="key"
        loading={entitiesQ.loading}
        dataSource={entities}
        size="small"
        pagination={false}
        onRow={(r) => ({ onClick: () => setSelected(r.key), style: { cursor: 'pointer', background: r.key === active?.key ? 'rgba(14,124,102,.07)' : undefined } })}
        columns={[
          {
            title: '#',
            width: 44,
            render: (_, r) => entities.indexOf(r) + 1,
            responsive: ['md'],
          },
          {
            title: 'Dolibarr entity',
            render: (_, r) => (
              <>
                <div style={{ fontWeight: 550 }}>{r.label} <Typography.Text type="secondary" code>{r.field}</Typography.Text></div>
                <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{r.target}</Typography.Text>
                {narrow && analyzed && <div style={{ marginTop: 3 }}><Tag color="blue">{r.new_rows} new</Tag><Tag>{r.existing} updates</Tag></div>}
              </>
            ),
          },
          { title: 'Target', dataIndex: 'target', responsive: ['lg'], ellipsis: true },
          { title: 'Rows', dataIndex: 'source_rows', align: 'right', width: 78, responsive: ['md'] },
          {
            title: 'Dry run',
            width: 130,
            responsive: ['md'],
            render: (_, r) => (analyzed ? <><Tag color="blue">{r.new_rows} new</Tag><Tag>{r.existing} upd</Tag></> : '—'),
          },
        ]}
      />

      {active && (
        <section aria-labelledby="mapping-title" style={{ marginTop: 16, background: '#fff', border: '1px solid var(--bd, rgba(128,128,128,.18))', borderRadius: 10, padding: '14px 16px' }}>
          <Typography.Title level={5} id="mapping-title" style={{ marginTop: 0, marginBottom: 2 }}>
            Column mapping · {active.label} → {active.field}
          </Typography.Title>
          <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12.5, marginBottom: 10 }}>
            {active.target}. Template headers: <code>{active.headers}</code>
          </Typography.Text>
          <Table<Mapping>
            rowKey={(r) => r.from}
            dataSource={active.mapping}
            size="small"
            pagination={false}
            columns={[
              { title: 'Dolibarr CSV column', dataIndex: 'from' },
              { title: 'Flutics field', dataIndex: 'to', render: (v: string) => <code>{v}</code> },
            ]}
          />
        </section>
      )}

      <Typography.Title level={5} style={{ marginTop: 22 }}>Recent imports</Typography.Title>
      <Table<Run>
        rowKey="id"
        loading={runsQ.loading}
        dataSource={runs}
        size="small"
        pagination={false}
        columns={[
          {
            title: 'Run',
            render: (_, r) => (
              <>
                <div>{dateOnly(r.started_at)} · {r.source}</div>
                {narrow && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.created} created · {r.updated} updated</Typography.Text>}
              </>
            ),
          },
          { title: 'Status', dataIndex: 'status', render: (v: string) => <Tag color={v === 'completed' ? 'green' : 'gold'}>{v}</Tag> },
          { title: 'Entities', dataIndex: 'entities', align: 'right', width: 80, responsive: ['md'] },
          { title: 'Created', dataIndex: 'created', align: 'right', width: 82, responsive: ['md'] },
          { title: 'Updated', dataIndex: 'updated', align: 'right', width: 82, responsive: ['md'] },
        ]}
      />
    </div>
  );
}
