import { Link } from 'react-router-dom';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

const MANIFEST_EXAMPLE = `manifest: 1
name: Vendor Reviews
slug: vendor-reviews
version: 0.1.0
description: Security reviews of third-party vendors.
toolchain: "2026.10"
owners: [group:it]

tables:
  reviews:
    columns:
      vendor:      { type: text, required: true, max_length: 120 }
      risk:        { type: enum, values: [low, medium, high], default: medium }
      reviewer_id: { type: user, default: $user_id }
      status:      { type: enum, values: [open, closed], default: open }
    rls:
      select: "true"
      insert: "reviewer_id = current_user_id()"
      update: "reviewer_id = current_user_id() or has_group('it')"
      delete: "has_group('it')"

queries:
  - id: list_reviews
    sql: |
      select id, vendor, risk, status
      from reviews
      where (:risk is null or risk = :risk)
      order by id
      limit :limit
    args:
      risk:  { type: enum, ref: reviews.risk, optional: true }
      limit: { type: int, default: 50, min: 1, max: 200 }

actions:
  - id: create_review
    kind: insert_data
    table: reviews
    args:
      vendor: {}
      risk:   { optional: true }

  - id: update_review
    kind: merge_data
    table: reviews
    args:
      id:   {}
      risk: { optional: true }`;

const SDK_EXAMPLE = `import { useQuery, useAction, files } from '@flutics/sdk';

const data = useQuery('list_reviews', { limit: 100 });
const act = useAction('create_review');
await files.save(bytes, { filename: 'report.pdf', contentType: 'application/pdf' });`;

export function ManifestPage() {
  usePageMeta(
    'Manifest & architecture — Flutics docs',
    'flutics.yaml structure: tables, RLS, queries, actions, schedules, agent access, and frontend SDK rules.',
    '/docs/manifest',
  );

  return (
    <article className="docs-prose">
      <h1>Manifest &amp; architecture</h1>
      <p className="docs-lead">
        Unknown YAML keys are rejected at parse time (<code>flutics validate</code>, publish) with a dotted path such as{' '}
        <code>queries.list_items.limts</code>. Quote values that look like numbers or contain <code>:</code> in flow maps.
      </p>

      <h2 id="example">Annotated example</h2>
      <CodeBlock label="flutics.yaml">{MANIFEST_EXAMPLE}</CodeBlock>

      <h2 id="columns">Column types</h2>
      <p>
        <code>text</code>, <code>int</code>, <code>bigint</code>, <code>number</code>, <code>numeric(p,s)</code> (quoted),{' '}
        <code>boolean</code>, <code>date</code>, <code>timestamp</code>, <code>uuid</code>, <code>json</code>,{' '}
        <code>enum</code> (<code>values</code>), <code>user</code>, <code>ref</code> (<code>table</code>, optional{' '}
        <code>on_delete: cascade</code>).
      </p>

      <h2 id="rls">Row-level security</h2>
      <p>
        Helpers: <code>current_user_id()</code>, <code>current_user_email()</code>, <code>has_group(&apos;slug&apos;)</code>.
        Views <code>flutics_users</code>, <code>flutics_groups</code>, <code>flutics_group_members</code> are workspace-scoped.
      </p>

      <h2 id="queries">Queries</h2>
      <ul>
        <li>:named params only; declare every arg with <code>type</code> or <code>ref: table.column</code>.</li>
        <li>Optional args are NULL — use <code>(:x is null or col = :x)</code>.</li>
        <li>One read-only statement; publishing typechecks SQL against the migrated schema.</li>
      </ul>

      <h2 id="schema-changes">Schema changes</h2>
      <p>
        Dropping or retyping columns needs <code>flutics publish --force</code>. Use <code>rename_from</code> with{' '}
        <code>migrate</code> / <code>post_migrate</code> ( <code>{'{schema}'}</code> in SQL) and idempotent <code>hooks</code>.
      </p>

      <h2 id="actions">Actions</h2>
      <p>Common kinds from the app-builder skill:</p>
      <ul>
        <li>
          <code>insert_data</code>, <code>merge_data</code> — table writes with declared <code>args</code>.
        </li>
        <li>
          <code>delete_data</code> — archives then purges after 30 days.
        </li>
        <li>
          <code>transaction</code> — <code>assertions</code>, <code>mutations</code>, <code>audit</code>; optional{' '}
          <code>after_commit</code> webhooks or email.
        </li>
        <li>
          <code>call_webhook</code> — <code>request.url</code> may use <code>{'{{secret:name}}'}</code>; hosts must be on the
          webhook allowlist at run time.
        </li>
      </ul>
      <p>
        <code>after_commit</code> and scheduled runs retry for about 7.5h; dedupe uses <code>Flutics-Delivery</code>.{' '}
        <code>optional: true</code> on a webhook skips when the secret is unset.
      </p>

      <h3 id="allow-shared">Cross-workspace share recipients</h3>
      <p>
        <code>allow_shared: true</code> (default off) on an action lets a user who opened the app through a cross-workspace{' '}
        <strong>operate</strong> share run that action. The caller is <code>current_user_kind() = &apos;shared&apos;</code>{' '}
        — scope inserts and updates in RLS; other actions return 403 unless opted in. Hook actions cannot set{' '}
        <code>allow_shared</code>. See <Link to="/docs/admin/sharing">Sharing and teams</Link>.
      </p>

      <h2 id="schedules">Schedules</h2>
      <p>Top-level <code>schedules:</code> run in UTC with no user; the action runs with <code>groups</code> only:</p>
      <CodeBlock label="flutics.yaml">
        {`schedules:
  - { name: crm_reminders, cron: "0 7 * * 1-5", action: send_reminders, groups: [sales], args: { window_days: 3 } }`}
      </CodeBlock>
      <p>Exactly one of <code>cron</code> (5 fields) or <code>every</code> (≥ <code>1m</code>).</p>

      <h2 id="agent">Agent access</h2>
      <p>
        Default is <strong>read-only</strong> (queries exposed, actions denied). Top-level <code>agent: all | read | none</code>;
        per-item <code>agent: true|false</code>. Tool names are <code>&lt;app-slug&gt;__&lt;id&gt;</code> (colliding query/action id
        gets <code>_action</code> suffix). <code>agent: {'{confirm: true}'}</code> for destructive runs.{' '}
        <code>403 not_exposed</code> when exposure, workspace agent writes, or <code>agent:write</code> scope is missing.
      </p>

      <h2 id="files">Files API</h2>
      <p>
        Declare <code>uploads:</code> slots in the manifest; use <code>files.save</code> in the SDK. Signed downloads follow
        attachment rules from the skill.
      </p>

      <h2 id="sdk">Frontend SDK</h2>
      <p>Allowed imports: <code>react</code>, <code>react-dom</code>, <code>antd</code>, <code>@ant-design/icons</code>,{' '}
        <code>dayjs</code>, <code>@flutics/sdk</code> only.
      </p>
      <CodeBlock label="src/main.tsx">{SDK_EXAMPLE}</CodeBlock>
      <ul>
        <li>No direct network (CSP → Flutics API only).</li>
        <li>No <code>window.prompt</code>, <code>alert</code>, or <code>confirm</code>; use antd feedback components.</li>
        <li>
          See <Link to="/docs/cross-app">Cross-app sharing</Link> for <code>exports:</code> / <code>imports:</code>.
        </li>
      </ul>

      <DocPager />
    </article>
  );
}