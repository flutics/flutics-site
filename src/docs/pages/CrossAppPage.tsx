import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function CrossAppPage() {
  usePageMeta(
    'Cross-app sharing — Flutics docs',
    'Versioned exports and imports, visibility, publish order, error strings, and app events.',
    '/docs/cross-app',
  );

  return (
    <article className="docs-prose">
      <h1>Cross-app sharing</h1>
      <p className="docs-lead">
        Tables are private unless <code>visibility: public|protected</code> (plus <code>share_with</code>) on the table or
        exposed via <code>exports:</code>. Imports are one-way contracts — never join another app&apos;s tables directly.
      </p>

      <h2 id="view-export">View exports</h2>
      <p>
        Name MUST match <code>^[a-z][a-z0-9_]*_v[0-9]+$</code>. Stable <code>columns:</code> contract, parameterless{' '}
        <code>sql:</code>, <code>visibility: private|protected|public</code>, optional{' '}
        <code>share_with: [app:&lt;slug&gt;, workspace:&lt;slug&gt;]</code>.
      </p>
      <CodeBlock label="flutics.yaml (exporter: crm)">
        {`exports:
  - name: deals_v1
    visibility: protected
    share_with: [app:revenue-report, workspace:acme-finance]
    sql: |
      select d.id, d.title, d.stage, d.amount, c.name as company
      from deals d join companies c on c.id = d.company_id
    columns: { id: uuid, title: text, stage: text, amount: number, company: text }
  - name: create_deal
    kind: action
    visibility: protected
    share_with: [app:revenue-report]`}
      </CodeBlock>

      <h2 id="imports">Imports</h2>
      <CodeBlock label="flutics.yaml (importer)">
        {`imports:
  - crm.deals_v1          # SQL: from deals_v1
  - crm.create_deal       # action('crm.create_deal', {...})`}
      </CodeBlock>
      <ul>
        <li>Cannot import self; no duplicate imports.</li>
        <li>Import name cannot collide with a table or another import.</li>
        <li>
          <code>public</code> — workspace-wide import. <code>protected</code> — <code>share_with</code> or Data-page grant.
        </li>
      </ul>

      <h2 id="publish-rules">Publish contract rules</h2>
      <p>
        <code>--force</code> overrides the first two bullets:
      </p>
      <ul>
        <li>
          Changing a view export&apos;s <code>columns</code>/contract while another app imports it → publish fails; publish a{' '}
          <strong>new</strong> export name (e.g. <code>deals_v2</code>).
        </li>
        <li>Dropping an imported export → <code>cannot drop export … imported by app(s)</code>.</li>
        <li>Deleting an app others import → <code>409</code> <code>app is imported by: …</code>.</li>
        <li>
          Importer publish fails if exporter missing in the <strong>same workspace</strong> (<code>no app named</code>), export
          missing, or the export/table is private.
        </li>
        <li>
          <strong>Order:</strong> publish exporter first, then importer. Keep imports a one-way DAG: the server does not reject
          cycles, but they block ordered publish and delete (<code>409</code>).
        </li>
      </ul>

      <h2 id="retire">Retire an export</h2>
      <p>
        Publish <code>deals_v2</code> → migrate importers → publish importers without the old import → drop old export → delete
        app if needed.
      </p>

      <h2 id="events">Events between apps</h2>
      <p>
        Publishers use <code>emits:</code> on <code>transaction</code> / <code>insert_data</code> / <code>merge_data</code> /{' '}
        <code>delete_data</code>. Consumers declare <code>subscribes:</code> with <code>on:</code>, <code>action:</code>,{' '}
        <code>groups</code>, and template <code>args</code>. Delivery is at-least-once; handlers should be idempotent (
        <code>DUPLICATE</code> / <code>ALREADY_APPLIED</code> = success). Event types are namespaced{' '}
        <code>&lt;slug&gt;.&lt;name&gt;.v&lt;N&gt;</code>.
      </p>

      <DocPager />
    </article>
  );
}