import { Link } from 'react-router-dom';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function CliPage() {
  usePageMeta(
    'CLI & publishing — Flutics docs',
    'flutics CLI environment, commands, publish rules, bundles, MCP, service tokens, and troubleshooting.',
    '/docs/cli',
  );

  return (
    <article className="docs-prose">
      <h1>CLI &amp; publishing</h1>
      <p className="docs-lead">
        The <code>flutics</code> CLI validates manifests, builds bundles, publishes apps, and exposes an MCP server. Cross-app
        publish failures are documented in <Link to="/docs/cross-app">Cross-app sharing</Link>.
      </p>

      <h2 id="env">Environment</h2>
      <p>
        <code>FLUTICS_URL</code>, <code>FLUTICS_TOKEN</code>, <code>FLUTICS_WORKSPACE</code>, <code>FLUTICS_CONFIG_DIR</code>,{' '}
        <code>FLUTICS_PASSWORD</code> (non-interactive login; also <code>--password-stdin</code>).
      </p>

      <h2 id="config">Config file</h2>
      <p>
        <code>~/.config/flutics/config.json</code> (mode <code>0600</code>). Without login:{' '}
        <code>not logged in; run flutics login</code>. Without workspace:{' '}
        <code>no workspace; pass --workspace or run flutics workspace use &lt;slug&gt;</code>.
      </p>

      <h2 id="commands">Commands</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Group</th>
              <th>Commands</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Auth</td>
              <td>
                <code>login [--url URL] [--token TOKEN] [--web] [--password-stdin] [--email EMAIL] [--workspace WS]</code> ·{' '}
                <code>logout</code> · <code>whoami</code>
              </td>
            </tr>
            <tr>
              <td>Workspace</td>
              <td>
                <code>workspace use SLUG</code> · <code>use WORKSPACE</code> (alias) · <code>workspaces list</code>
              </td>
            </tr>
            <tr>
              <td>App dev</td>
              <td>
                <code>init SLUG [--name NAME] [--dir DIR]</code> · <code>validate [DIR]</code> · <code>build [DIR]</code> (writes{' '}
                <code>dist/app.js</code>) · <code>dev [DIR]</code>
              </td>
            </tr>
            <tr>
              <td>Publish</td>
              <td>
                <code>publish [DIR] [--force] [--dry-run] [--workspace WS]</code> ·{' '}
                <code>publish --git REPO [--ref REF] [--path SUBDIR]</code> ·{' '}
                <code>
                  publish --marketplace [DIR_OR_FILE] [--marketplace-url URL] [--unlisted] [--summary S] [--category C]
                  [--description D] [--screenshot FILE]…
                </code>{' '}
                (max 4 png/jpeg ≤512KiB; needs <code>FLUTICS_MARKETPLACE_TOKEN</code> <code>flmp_…</code>; cannot combine with{' '}
                <code>--dry-run</code>/<code>--force</code>/<code>--git</code>/<code>--workspace</code>; <code>--unlisted</code>{' '}
                requires <code>--marketplace</code>; marketplace URL must be <code>https</code> unless localhost)
              </td>
            </tr>
            <tr>
              <td>Infra / admin</td>
              <td>
                <code>apply [FILE] [--dry-run] [--instance] [--workspace WS]</code> · <code>infra init|import|plan|apply</code> ·{' '}
                <code>users list|invite</code> · <code>apps list|get|delete SLUG [--yes]</code>
              </td>
            </tr>
            <tr>
              <td>Tokens / runtime</td>
              <td>
                <code>tokens create --name N --scope P [--scope P] --workspace WS</code> / <code>list</code> / <code>revoke ID</code>{' '}
                · <code>query APP ID [--args JSON]</code> · <code>action APP ID [--args JSON]</code> · <code>mcp</code> (stdio) ·{' '}
                <code>version</code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="publish-rules">Publish rules</h2>
      <ul>
        <li>Manifest version already published → auto-bump patch.</li>
        <li>
          Version lower than newest published → <code>409</code> <code>version X is older than the published Y</code>.
        </li>
        <li>Destructive schema change → <code>--force</code>. Always <code>publish --dry-run</code> first.</li>
      </ul>

      <h2 id="bundles">Bundles</h2>
      <p>
        <code>flutics-bundle.yaml</code>: <code>manifest: 1</code>, <code>kind: bundle</code>, <code>name</code>, <code>slug</code>,{' '}
        <code>version</code>, <code>apps:</code> (1–20 lines, each <code>publisher/slug@MAJOR.MINOR.PATCH</code>, ordered, no
        duplicate slugs), optional <code>groups:</code>. Submit via <code>publish --marketplace</code>. A directory with{' '}
        <code>flutics.yaml</code> wins over <code>flutics-bundle.yaml</code>.
      </p>

      <h2 id="mcp">MCP and CI</h2>
      <p>
        <strong>Loop:</strong> <code>get_manifest_schema</code> → <code>scaffold_app</code> → <code>validate_manifest</code> →{' '}
        <code>publish_app</code> (<code>dry_run</code> first) → <code>run_query</code> / <code>run_action</code>.
      </p>
      <p>
        <strong>HTTP:</strong> <code>https://&lt;host&gt;/mcp</code> (Bearer token). No server filesystem — pass <code>workspace</code>,{' '}
        <code>manifest</code> YAML text, <code>files</code> map (<code>src/main.tsx</code>).
      </p>
      <CodeBlock label="terminal">
        {`flutics tokens create --name ci --scope workspaces:read --scope workspaces:update --workspace main`}
      </CodeBlock>
      <p>
        <code>infra plan</code> / <code>infra apply --auto-approve</code> need those scopes. For CI, set <code>FLUTICS_TOKEN</code>{' '}
        after creating a service token.
      </p>

      <h2 id="troubleshooting">Troubleshooting</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Symptom</th>
              <th>Cause</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Dotted path e.g. <code>queries.list_items.limts</code></td>
              <td>Unknown YAML key (typo)</td>
            </tr>
            <tr>
              <td>
                403 <code>webhook host … is not in the webhook allowlist</code> (at run time)
              </td>
              <td>Add host in Settings → Allowlists</td>
            </tr>
            <tr>
              <td>Publish blocked on secret</td>
              <td>Declared secret missing from vault (set <code>optional: true</code> to allow dormant)</td>
            </tr>
            <tr>
              <td>
                <code>version X is older than the published Y</code>
              </td>
              <td>Bump semver</td>
            </tr>
            <tr>
              <td>
                <code>no app named</code> / <code>export is private</code> / <code>cannot drop export … imported</code> /{' '}
                <code>app is imported by: …</code>
              </td>
              <td>
                See <Link to="/docs/cross-app">Cross-app sharing</Link> (publish order, <code>_vN</code> contracts, retiring exports)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <DocPager />
    </article>
  );
}