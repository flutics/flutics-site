import { Link } from 'react-router-dom';
import { CORE_REPO_URL } from '../../config';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function McpPage() {
  usePageMeta(
    'Connect ChatGPT, Claude and other agents — Flutics docs',
    'Remote MCP at /mcp: OAuth setup, token scopes, tool modes, workspace agent settings, and read-only access.',
    '/docs/admin/mcp',
  );

  return (
    <article className="docs-prose">
      <h1>Connect ChatGPT, Claude and other agents</h1>
      <p className="docs-lead">
        Flutics exposes a remote MCP server on your instance. Clients act as the signed-in user under the same RBAC,
        row-level security, rate limits, and audit rules as the shell.
      </p>

      <CodeBlock label="MCP URL">{`https://<your-flutics-domain>/mcp`}</CodeBlock>
      <p>
        On multi-tenant hosts use the org subdomain, for example <code>https://acme.example.test/mcp</code>. Bind one
        workspace with <code>?workspace=&lt;slug&gt;</code> or a personal access token (PAT) scoped to that workspace.
      </p>

      <h2 id="quick-setup">Quick setup</h2>
      <ol>
        <li>
          In ChatGPT, Claude Desktop, Cursor, or another MCP client that supports remote servers, add the MCP URL above.
        </li>
        <li>The client opens Flutics sign-in (password or workspace SSO).</li>
        <li>
          Review consent: app name, redirect host, and requested OAuth scopes. Access applies to every workspace you
          belong to; pass <code>workspace</code> on each tool call (see <code>list_workspaces</code>).
        </li>
        <li>After you allow access, the client receives OAuth tokens and connects.</li>
      </ol>
      <p>
        Clients that support OAuth 2.1 MCP discovery and dynamic registration need no manual Client ID. Otherwise use{' '}
        <strong>Settings → OAuth clients</strong> to pre-register a client, or the manual fields in the table below.
      </p>

      <h2 id="manual-oauth">Manual OAuth fields</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Field</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Resource / MCP URL</td>
              <td>
                <code>https://&lt;domain&gt;/mcp</code>
              </td>
            </tr>
            <tr>
              <td>Authorization server metadata</td>
              <td>
                <code>https://&lt;domain&gt;/.well-known/oauth-authorization-server</code>
              </td>
            </tr>
            <tr>
              <td>Scopes (defaults if omitted)</td>
              <td>
                <code>agent:read agent:write apps:read apps:create apps:update apps:execute</code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="tokens">Personal access tokens</h2>
      <p>
        PATs (<code>flt_pat_…</code>) work for MCP alongside OAuth. Add <code>agent:read</code> for queries and{' '}
        <code>agent:write</code> for actions, or <code>agent:app:&lt;slug&gt;</code> to limit tools to named apps.
        Effective permission is the intersection of token scopes and your workspace roles — approving{' '}
        <code>apps:create</code> does not help if your role is Viewer.
      </p>

      <h2 id="workspace-settings">Workspace agent settings</h2>
      <p>Workspace admins configure caps under <strong>Settings → Workspace → Agent access</strong>:</p>
      <ul>
        <li>Turn agent access off for the whole workspace.</li>
        <li>Allow queries only, or actions (writes) as well.</li>
        <li>Require confirmation for destructive actions.</li>
        <li>Set an hourly tool-call budget per token (default 600).</li>
        <li>Disable agent access per app when needed.</li>
      </ul>
      <p>Manifest <code>agent</code> flags on queries and actions still apply; admin switches win over the manifest.</p>

      <h2 id="read-only">Read-only and shared users</h2>
      <ul>
        <li>
          <strong>Viewer</strong> members get query tools only; write per-app tools and mutating <code>run_action</code>{' '}
          calls are refused.
        </li>
        <li>
          <code>agent:read</code> without <code>agent:write</code> limits the token to queries even when the user is a
          Member.
        </li>
        <li>
          Users who reach a workspace only through a <strong>share</strong> get read-only MCP on that workspace:{' '}
          <code>list_apps</code>, describe, and query tools for exposed queries; actions only when the manifest sets{' '}
          <code>allow_shared: true</code>. Catalog and management tools (<code>publish_app</code>, settings, grants) stay
          unavailable. See <Link to="/docs/admin/sharing">Sharing</Link>.
        </li>
      </ul>

      <h2 id="tools-modes">Tool modes and app links</h2>
      <p>
        Use <code>?tools=apps</code>, <code>?tools=generic</code>, or <code>?tools=both</code> (default while the
        workspace exposes at most 60 per-app tools). Tool results include <code>url</code> for the shell link users
        should open — never share <code>content_url</code> (the sandbox iframe origin).
      </p>
      <p>
        Revoke a client under <strong>Settings → Connected apps</strong>, or disable the OAuth client. Refresh tokens
        rotate on use; reuse revokes the whole token family.
      </p>
      <p>
        Step-by-step OAuth notes for clients:{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/connect-remote-mcp.md`} rel="noopener noreferrer">
          connect-remote-mcp.md
        </a>
        . For CLI stdio MCP and publish-loop tools, see <Link to="/docs/skills#mcp">Agent skills — MCP</Link> and{' '}
        <Link to="/docs/cli#mcp">CLI &amp; publishing</Link>.
      </p>

      <DocPager />
    </article>
  );
}