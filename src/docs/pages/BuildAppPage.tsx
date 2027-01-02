import { Link } from 'react-router-dom';
import { CORE_REPO_URL } from '../../config';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

const MANIFEST = `manifest: 1
name: Vendor Reviews
slug: vendor-reviews
version: 0.1.0
description: Security and compliance reviews of third-party vendors.
category: Operations
toolchain: "2026.10"
owners: [group:ops-admin]

imports:
  - sales.accounts_v1

tables:
  reviews:
    columns:
      vendor_name:  { type: text, required: true, max_length: 160 }
      account_id:   { type: uuid }
      risk:         { type: enum, values: [low, medium, high], default: medium }
      notes:        { type: text, max_length: 2000 }
      status:       { type: enum, values: [open, closed], default: open }
      reviewer_id:  { type: user, default: $user_id }
    indexes: [[risk], [reviewer_id, status]]
    rls:
      select: "true"
      insert: "reviewer_id = current_user_id()"
      update: "reviewer_id = current_user_id() or has_group('ops-admin')"
      delete: "has_group('ops-admin')"

queries:
  - id: list_reviews
    description: List vendor reviews with optional risk filter and linked account.
    rate_limit: 120/min
    sql: |
      select r.id, r.vendor_name, r.risk, r.status, r.notes,
             a.legal_name as account, u.name as reviewer, r.created_at
      from reviews r
      left join accounts_v1 a on a.id = r.account_id
      left join flutics_users u on u.id = r.reviewer_id
      where (:risk is null or r.risk = :risk)
      order by r.created_at desc, r.id desc
      limit :limit
    args:
      risk:  { type: enum, ref: reviews.risk, optional: true }
      limit: { type: int, default: 50, min: 1, max: 200 }

actions:
  - id: create_review
    description: Create a vendor review owned by the signed-in user.
    kind: insert_data
    table: reviews
    rate_limit: 30/min
    args:
      vendor_name: {}
      account_id:  { optional: true }
      risk:        { optional: true }
      notes:       { optional: true }

  - id: close_review
    description: Close a vendor review and optionally update its risk.
    kind: merge_data
    table: reviews
    rate_limit: 60/min
    args:
      id:     {}
      risk:   { optional: true }
      status: { optional: true }

exports:
  - name: vendor_reviews_v1
    description: Vendor review records for downstream reporting apps.
    visibility: public
    sql: |
      select id, vendor_name, account_id, risk, status, reviewer_id, created_at
      from reviews
    columns:
      id: uuid
      vendor_name: text
      account_id: uuid
      risk: text
      status: text
      reviewer_id: uuid
      created_at: timestamp`;

const UI = `import { useState } from 'react';
import { Button, Flex, Input, Select, Table, Tag, Typography } from 'antd';
import { useAction, useQuery } from '@flutics/sdk';

type Review = {
  id: string;
  vendor_name: string;
  risk: 'low' | 'medium' | 'high';
  status: 'open' | 'closed';
  account: string | null;
  reviewer: string | null;
};

export default function App() {
  const [vendor, setVendor] = useState('');
  const [risk, setRisk] = useState<Review['risk']>('medium');
  const reviews = useQuery<Review>('list_reviews', { limit: 50 });
  const create = useAction('create_review');
  const close = useAction('close_review');

  const add = async () => {
    const vendor_name = vendor.trim();
    if (!vendor_name) return;
    await create.run({ vendor_name, risk });
    setVendor('');
    await reviews.refetch();
  };

  const markClosed = async (id: string) => {
    await close.run({ id, status: 'closed' });
    await reviews.refetch();
  };

  return (
    <div style={{ padding: 16 }}>
      <Flex gap={8} wrap style={{ marginBottom: 12 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>Vendor Reviews</Typography.Title>
        <Input
          placeholder="Vendor name"
          value={vendor}
          onChange={(e) => setVendor(e.target.value)}
          style={{ width: 200 }}
        />
        <Select
          value={risk}
          onChange={(v) => setRisk(v as Review['risk'])}
          style={{ width: 120 }}
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
        />
        <Button type="primary" loading={create.loading} onClick={() => void add()}>
          Add review
        </Button>
      </Flex>
      <Table<Review>
        rowKey="id"
        size="middle"
        loading={reviews.loading}
        dataSource={reviews.rows}
        pagination={false}
        columns={[
          { title: 'Vendor', dataIndex: 'vendor_name' },
          { title: 'Account', dataIndex: 'account', render: (v: string | null) => v ?? '—' },
          { title: 'Risk', dataIndex: 'risk', render: (v: string) => <Tag>{v}</Tag> },
          {
            title: 'Status',
            dataIndex: 'status',
            render: (v: string, row) =>
              v === 'open' ? (
                <Button size="small" onClick={() => void markClosed(row.id)}>Close</Button>
              ) : (
                <Tag color="green">closed</Tag>
              ),
          },
          { title: 'Reviewer', dataIndex: 'reviewer', render: (v: string | null) => v ?? '—' },
        ]}
      />
    </div>
  );
}`;

export function BuildAppPage() {
  usePageMeta(
    'Build your first app — Flutics docs',
    'Scaffold a Flutics app with flutics init, write flutics.yaml tables, queries, actions and imports, connect the React UI, validate, preview, publish, and hand off with Agent Skills.',
    '/docs/build-an-app',
  );

  return (
    <article className="docs-prose">
      <h1>Build your first app</h1>
      <p className="docs-lead">
        A Flutics app is a folder with <code>flutics.yaml</code> and <code>src/main.tsx</code>. This walkthrough builds a
        Vendor Reviews app with one table, one read query, two actions, and a cross-app import; then validates, previews,
        and publishes it with the <code>flutics</code> CLI.
      </p>

      <h2 id="scaffold">1. Scaffold with flutics init</h2>
      <p>
        Install the CLI (npm, PyPI, or uv), log in, choose a workspace, and scaffold a slug. Slugs are 3–50 lowercase
        letters, digits, or dashes, starting with a letter and ending with a letter or digit; <code>init</code> refuses to
        overwrite existing files.
      </p>
      <CodeBlock label="terminal">
        {`npm i -g flutics
# or: pip install flutics
# or: uv tool install flutics

flutics version
flutics login
flutics workspace use <workspace-slug>
flutics init vendor-reviews
cd vendor-reviews`}
      </CodeBlock>
      <p>
        Use <code>flutics init SLUG --name "Display Name" --dir PATH</code> to set the display name or target directory. The
        command creates five files; there is no <code>package.json</code> and no server code:
      </p>
      <CodeBlock label="vendor-reviews/">
        {`flutics.yaml          # manifest: tables, RLS, queries, actions, exports/imports
src/main.tsx          # default-exported React component
src/flutics-env.d.ts  # local SDK types for editors
tsconfig.json
.gitignore`}
      </CodeBlock>
      <p>
        When the app runs, the Flutics server provides <code>@flutics/sdk</code>. Its types are already in{' '}
        <code>src/flutics-env.d.ts</code>, so no npm install is needed. <code>npm i -D @flutics/sdk</code> is optional
        and adds the same types as a package.
      </p>

      <h2 id="manifest">2. Define the manifest</h2>
      <p>
        Replace the scaffolded <code>flutics.yaml</code> with this manifest. It validates cleanly with{' '}
        <code>flutics validate</code> and keeps <code>toolchain</code> quoted because YAML reads <code>2026.10</code> as a
        number.
      </p>
      <CodeBlock label="flutics.yaml">{MANIFEST}</CodeBlock>
      <ul>
        <li>
          <strong>Table and RLS:</strong> <code>reviews</code> declares its columns, defaults, and indexes. The platform adds
          its standard row columns (id, timestamps, audit fields). <code>reviewer_id</code> defaults to <code>$user_id</code>;
          everyone can select, users insert and update their own rows, and only <code>ops-admin</code> can delete (use a
          group that exists in your workspace).
        </li>
        <li>
          <strong>Query view:</strong> <code>list_reviews</code> is a single read-only SELECT with named parameters. Declare
          every argument; optional <code>:risk</code> is NULL when omitted, so <code>(:risk is null or r.risk = :risk)</code>{' '}
          filters only when passed. <code>order by r.created_at desc, r.id desc</code> gives stable pages.
        </li>
        <li>
          <strong>Actions:</strong> <code>create_review</code> is <code>insert_data</code> and <code>close_review</code> is{' '}
          <code>merge_data</code>. Each declares its arguments; optional arguments inherit the column type when omitted.
        </li>
        <li>
          <strong>Cross-app import:</strong> <code>imports: [sales.accounts_v1]</code> exposes the Sales export view as{' '}
          <code>accounts_v1</code> for the left join. <code>sales.accounts_v1</code> is <code>protected</code>: the importing
          app can read it when listed in that export&apos;s <code>share_with</code> or with an approved Data-page grant.
          Without either, publishing creates a pending grant request (auto-approved if you can approve for Sales) and reads
          stay blocked until approval; add <code>app:vendor-reviews</code> to <code>share_with</code> or approve the grant
          before querying.
        </li>
        <li>
          <strong>Export view:</strong> <code>vendor_reviews_v1</code> is a public, parameterless view with a stable{' '}
          <code>columns</code> contract and a name matching <code>_v&lt;N&gt;</code>. Use <code>protected</code> plus{' '}
          <code>share_with</code> for named consumers.
        </li>
      </ul>

      <h2 id="frontend">3. Connect the UI</h2>
      <p>
        Replace <code>src/main.tsx</code> so the component reads <code>list_reviews</code> and calls the two actions instead
        of the scaffold&apos;s <code>items</code> queries. Only <code>react</code>, <code>react-dom</code>,{' '}
        <code>antd</code>, <code>@ant-design/icons</code>, <code>dayjs</code>, and <code>@flutics/sdk</code> may be imported.
      </p>
      <CodeBlock label="src/main.tsx">{UI}</CodeBlock>
      <p>
        Data access goes through the SDK query and action hooks; the iframe has no direct external network access, and
        browser dialogs such as <code>alert</code>, <code>confirm</code>, and <code>window.prompt</code> are blocked. Use
        antd feedback components and <code>@flutics/sdk</code> helpers such as <code>files.save</code> for downloads.
      </p>

      <h2 id="validate">4. Validate and iterate</h2>
      <CodeBlock label="terminal">
        {`flutics validate
flutics publish --dry-run
flutics dev`}
      </CodeBlock>
      <ul>
        <li>
          <code>flutics validate</code> reads <code>flutics.yaml</code> and checks schema keys, column types, RLS expressions,
          SQL, arguments, exports, and imports. Unknown keys fail with a dotted path such as{' '}
          <code>queries.list_reviews.limts</code>; warnings point out missing descriptions or rate limits. On success it
          prints <code>✓ vendor-reviews 0.1.0 is valid</code>.
        </li>
        <li>
          <code>flutics publish --dry-run</code> builds the bundle and returns the migration plan without applying it. Always
          run it before a real publish.
        </li>
        <li>
          <code>flutics dev</code> publishes once and watches the directory, republishing on save; stop with Ctrl+C. The
          published command prints the app URL under <code>/w/&lt;workspace&gt;/apps/&lt;slug&gt;</code>. Use{' '}
          <code>flutics build</code> if you only want <code>dist/app.js</code>.
        </li>
      </ul>

      <h2 id="publish">5. Publish and keep the DAG clean</h2>
      <CodeBlock label="terminal">
        {`flutics publish --dry-run
flutics publish`}
      </CodeBlock>
      <ul>
        <li>
          <strong>Versions:</strong> publishing a manifest version already published auto-bumps the patch version; a lower
          version returns <code>409 version X is older than the published Y</code>. Dropping or retyping columns needs{' '}
          <code>flutics publish --force</code>; prefer <code>rename_from</code> with <code>migrate</code>/
          <code>post_migrate</code> and idempotent <code>hooks</code> (see <Link to="/docs/manifest">Manifest &amp; architecture</Link>).
        </li>
        <li>
          <strong>Order:</strong> publish the exporter before the importer in the same workspace. Importer publish fails with{' '}
          <code>no app named</code> when the exporter is missing, <code>has no export named</code> when the export is absent,
          or <code>export is private</code> when the export is private. A <code>protected</code> export without a grant does
          not block publish: it records a pending grant request, and reads stay blocked until approved.
        </li>
        <li>
          <strong>One-way DAG:</strong> never let an exporter import from its consumer. The server does not reject cycles, but
          they block ordered publish and deletion. Changing an imported export&apos;s <code>columns</code> or contract fails
          publish; ship a new name such as <code>vendor_reviews_v2</code>, migrate importers, then retire v1. Dropping an
          imported export fails with <code>cannot drop export … imported by app(s)</code>; deleting an imported app returns{' '}
          <code>409 app is imported by: …</code>.
        </li>
      </ul>

      <h2 id="agent">6. Hand the task to an AI agent</h2>
      <p>
        The core repository ships four Agent Skills as plain Markdown with YAML frontmatter. Clone{' '}
        <a href={CORE_REPO_URL} rel="noopener noreferrer">
          github.com/flutics/flutics
        </a>{' '}
        and install them for your tool:
      </p>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Skill</th>
              <th>Use for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>flutics-app-builder</code>
              </td>
              <td>
                <code>flutics.yaml</code>, tables/RLS, queries/actions, <code>share_with</code> exports/imports/events,
                SDK UI, CLI validate &amp; publish
              </td>
            </tr>
            <tr>
              <td>
                <code>flutics-testing-and-review</code>
              </td>
              <td>Go/web/Playwright tests, security checklist, lean PR hygiene</td>
            </tr>
            <tr>
              <td>
                <code>flutics-mcp-operator</code>
              </td>
              <td>Workspace MCP operations, read/write confirmations, audit logging</td>
            </tr>
            <tr>
              <td>
                <code>flutics-dolibarr-migration</code>
              </td>
              <td>
                Dolibarr CSV prep, <code>erp-import</code> run tracking, load order, idempotent upserts, verification
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li>
          <strong>Claude Code:</strong> <code>cp -r skills/flutics-* ~/.claude/skills/</code> (or project{' '}
          <code>.claude/skills/</code>).
        </li>
        <li>
          <strong>Cursor:</strong> copy each <code>skills/flutics-*/</code> folder into <code>.cursor/skills/</code>, or
          reference the paths from <code>.cursor/rules/</code> / <code>AGENTS.md</code>.
        </li>
        <li>
          <strong>Codex:</strong> point <code>AGENTS.md</code> at the <code>skills/flutics-*/SKILL.md</code> paths (Codex reads{' '}
          <code>AGENTS.md</code>), or copy the folders into your Codex skills directory.
        </li>
        <li>
          <strong>OpenCode:</strong> point <code>AGENTS.md</code> at the same paths (OpenCode reads <code>AGENTS.md</code>), or
          copy the folders into its skills directory.
        </li>
      </ul>
      <p>Give the agent the scope, contract, and verification loop in one brief:</p>
      <CodeBlock label="agent brief">
        {`Use skills/flutics-app-builder and flutics-testing-and-review.
Workspace: <workspace-slug>. App: vendor-reviews (flutics.yaml + src/main.tsx).
Keep table reviews, query list_reviews, and actions create_review/close_review.
Import sales.accounts_v1 only after the share_with or Data-page grant is approved.
Run flutics validate and flutics publish --dry-run before publishing; do not force destructive schema changes.`}
      </CodeBlock>
      <p>
        For tool-driven runs, <code>flutics mcp</code> serves MCP over stdio, or call{' '}
        <code>https://&lt;org&gt;.flutics.com/mcp</code> with a Bearer token. The loop is{' '}
        <code>get_manifest_schema</code> → <code>scaffold_app</code> → <code>validate_manifest</code> →{' '}
        <code>publish_app</code> (<code>dry_run</code> first) → <code>run_query</code>/<code>run_action</code>. By default{' '}
        <code>agent</code> is <code>read</code> (queries exposed, actions denied); set <code>agent: all</code> or per-item{' '}
        <code>agent: true</code> to expose the actions, and keep descriptions and ordered queries for reliable paging. See{' '}
        <Link to="/docs/skills">Agent skills</Link> and <Link to="/docs/cli#mcp">CLI &amp; publishing</Link>.
      </p>

      <DocPager />
    </article>
  );
}
