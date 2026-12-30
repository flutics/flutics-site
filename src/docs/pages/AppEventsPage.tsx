import { Link } from 'react-router-dom';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

const MANIFEST_EXAMPLE = `# publisher: sales
actions:
  - id: confirm_order
    kind: transaction
    emits:
      - type: sales.order_confirmed.v1
        required: [order_id]
        schema:
          - { name: order_id, type: uuid, required: true }
          - { name: number, type: text, optional: true }
        sql: |
          select o.id::text as subject, o.id::text as correlation_id,
                 'confirmed:' || o.id::text as dedupe_key,
                 jsonb_build_object('order_id', o.id, 'number', o.number) as data
          from orders o where o.id = :order_id

# consumer: production
exports:
  - { name: intake_order_v1, kind: action, share_with: [app:sales] }
subscribes:
  - on: sales.order_confirmed.v1
    action: intake_order_v1
    groups: [production]
    args:
      title: "Order {{data.number}}"
      client_ref: "{{uuid:event.id}}"`;

export function AppEventsPage() {
  usePageMeta(
    'App events — Flutics docs',
    'emits and subscribes, payload schema, versioned event types, delivery quota, and publish order between publisher and consumer apps.',
    '/docs/app-events',
  );

  return (
    <article className="docs-prose">
      <h1>App events</h1>
      <p className="docs-lead">
        Data actions record business events in the same database transaction as the write. Other apps in the workspace run
        exported actions when those events appear. Contracts use versioned type names, optional payload schemas, and{' '}
        <Link to="/docs/cross-app">cross-app exports</Link>.
      </p>

      <h2 id="publish">Publish with emits</h2>
      <p>
        On <code>transaction</code>, <code>insert_data</code>, <code>merge_data</code>, or <code>delete_data</code>, list{' '}
        <code>emits:</code> on the action. Each entry has a <code>type</code> and one <code>sql</code> SELECT that runs
        under the app role after the mutations, still inside the transaction. Every result row becomes one event with{' '}
        <code>data</code> (json object), optional <code>subject</code> and <code>correlation_id</code> (ordering within a
        publisher), and optional <code>dedupe_key</code> (a repeat key emits nothing). Emit SQL is prepared at publish,
        like queries — bad columns or types fail before deploy.
      </p>
      <p>
        Optional <code>schema:</code> lists payload fields using the same Arg types as actions; <code>required:</code> on
        the emit is shorthand for marking those keys required in the schema. At run time each row&apos;s <code>data</code>{' '}
        is checked against the schema; a bad row aborts the action with <strong>422</strong> and stores no event. Schemas
        are stored in <code>flutics.app_event_types</code> when the publisher publishes.
      </p>

      <h2 id="versioning">Event type names</h2>
      <p>
        Types must match <code>&lt;app-slug&gt;.&lt;name&gt;.v&lt;N&gt;</code> (for example{' '}
        <code>sales.order_confirmed.v1</code>). An app may only publish under its own slug. When the payload contract
        changes incompatibly while another app still subscribes, publish is refused — bump the version suffix (
        <code>.v1</code> → <code>.v2</code>) and point subscribers at the new type instead of tightening an existing one.
      </p>

      <h2 id="subscribe">Subscribe from another app</h2>
      <ol>
        <li>Define the handler as a normal action in the consumer app.</li>
        <li>
          Export it with <code>kind: action</code> and <code>share_with: [app:&lt;publisher-slug&gt;]</code> (protected
          or public visibility).
        </li>
        <li>
          Declare top-level <code>subscribes:</code> with <code>on:</code>, <code>action:</code>, <code>groups</code>{' '}
          (there is no signed-in user), and <code>args</code> with <code>{'{{event.id}}'}</code>,{' '}
          <code>{'{{data.field}}'}</code>, or <code>{'{{uuid:…}}'}</code> templates.
        </li>
      </ol>
      <p>
        At consumer publish, every <code>{'{{data.<field>}}'}</code>, <code>for_each</code>, and <code>only</code> must
        exist on the publisher schema; a lone <code>{'{{data.field}}'}</code> placeholder must be type-compatible with
        that action argument. Optional <code>for_each</code> / <code>only</code> fan out up to 1000 calls per delivery.
        Delivery is at least once — make handlers safe to run twice for the same event id (
        <code>DUPLICATE</code> / <code>ALREADY_APPLIED</code> count as success).
      </p>

      <h2 id="example">Manifest sketch</h2>
      <CodeBlock label="flutics.yaml">{MANIFEST_EXAMPLE}</CodeBlock>

      <h2 id="publish-order">Publish order</h2>
      <p>
        Publish the <strong>emitter</strong> first so its event types and schemas exist in the workspace. A consumer with{' '}
        <code>subscribes:</code> fails with <em>publish the emitter first</em> if the type is missing. After subscribers
        exist, the emitter cannot remove or retype a schema field subscribers still reference — version the type name
        instead. When a handler also reads exported views, keep the usual exporter-then-importer order from{' '}
        <Link to="/docs/cross-app#publish-rules">Cross-app sharing</Link>.
      </p>

      <h2 id="delivery-quota">Delivery quota</h2>
      <p>
        Workspace scope <code>deliveries_per_minute</code> (environment default{' '}
        <code>FLUTICS_QUOTA_DELIVERIES_PER_MINUTE</code>, <code>0</code> = unlimited; override in{' '}
        <code>flutics.quotas</code>) caps how many event deliveries run per minute. Over quota, the delivery stays{' '}
        <code>retrying</code> with a deferred message until the next minute — never <code>dead</code>, and the attempt is
        not counted against the cap. Per-action rate limits still do not apply to subscribed deliveries.
      </p>

      <h2 id="jobs-schedules">Jobs and schedules</h2>
      <p>
        <code>queue: true</code> enqueues an action via <code>queue.send</code> from <code>@flutics/sdk</code> through the
        same dispatcher. Top-level <code>schedules:</code> are documented under{' '}
        <Link to="/docs/manifest#schedules">Schedules</Link>.
      </p>

      <h2 id="operations">Operations</h2>
      <p>
        Users with <code>workspaces:update</code> read types and subscription counters on{' '}
        <code>GET /api/v1/w/&#123;ws&#125;/apps/&#123;slug&#125;/app-events</code>. The running app can use{' '}
        <code>…/app-events/own</code> and <code>…/app-events/own/deliveries</code> with <code>apps:read</code> (
        <code>events.own()</code> / <code>events.deliveries()</code> in the SDK). Pause, retry, and replay stay on admin
        routes. UI status: <Link to="/docs/suite/automations">Automations</Link>.
      </p>

      <DocPager />
    </article>
  );
}