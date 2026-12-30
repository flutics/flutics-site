import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SharingPage() {
  usePageMeta(
    'Sharing and teams — Flutics docs',
    'Viewer-level app shares, org teams, allow_shared actions, and what share recipients can do in the shell and MCP.',
    '/docs/admin/sharing',
  );

  return (
    <article className="docs-prose">
      <h1>Sharing and teams</h1>
      <p className="docs-lead">
        The workspace stays the admin boundary. Cross-workspace sharing adds a grant on a specific app or folder without
        making the recipient a member.
      </p>

      <h2 id="enable">Turn on cross-workspace sharing</h2>
      <ol>
        <li>Open <strong>Settings → Workspace → General</strong>.</li>
        <li>
          Enable <strong>Cross-workspace sharing</strong> (off by default). Sharing is same-org only; admins can turn it
          off again.
        </li>
      </ol>

      <h2 id="org-teams">Org teams</h2>
      <p>
        <strong>Settings → Organization → Teams</strong> defines org-wide teams (<code>flutics.org_groups</code>).
        Members can span workspaces. When you share an app, pick subject <strong>Team</strong> to grant Viewer access to
        every member of that team without inviting them into the sharing workspace.
      </p>

      <h2 id="grant-access">Grant access to an app or folder</h2>
      <ol>
        <li>From the app catalog, open <strong>Share</strong> on an app or folder (app owner or workspace Admin).</li>
        <li>
          Pick a subject: <strong>User</strong>, <strong>Team</strong> (org-wide), another <strong>Workspace</strong>{' '}
          (all its members), a <strong>Group</strong> in this workspace, or a <strong>Public link</strong>.
        </li>
        <li>
          Confirm the preview and grant. Phase 1 shares use <strong>Viewer</strong> level: open the app and run read-only
          queries under each app&apos;s row-level security.
        </li>
      </ol>
      <p>
        Workspace group shares must name a group in the sharing workspace. For read-only data contracts between apps in
        the same workspace, use <Link to="/docs/cross-app">cross-app exports</Link>.
      </p>

      <h2 id="allow-shared">Opt-in actions for share recipients</h2>
      <p>
        By default, share recipients cannot run actions (REST, shell, and MCP return <strong>403</strong>). Set{' '}
        <code>allow_shared: true</code> on an action in <code>flutics.yaml</code> to let share principals run that
        action only. Publish warns when any action opts in. Action audits record <code>identity_kind: shared</code> and
        the <code>share_id</code>.
      </p>
      <p>
        In RLS and actions, share users run as <code>current_user_kind() = 'shared'</code>, distinct from internal
        members.
      </p>

      <h2 id="recipient-view">What recipients see</h2>
      <ul>
        <li>
          <strong>Shared with me</strong> lists granted apps with <strong>Viewer</strong> level and whether any{' '}
          <code>allow_shared</code> actions are available.
        </li>
        <li>
          Share recipients are not workspace members: no catalog, settings, roles, or audit. Only an allowlisted app
          surface (token, queries, opted-in actions, PDF render) responds; everything else returns <strong>404</strong>.
        </li>
        <li>Revocation deletes the share and bumps the workspace epoch so app tokens and signed delivery URLs expire on the next request.</li>
      </ul>

      <h2 id="viewer-role">Viewer role vs Viewer share</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th></th>
              <th>Viewer (member)</th>
              <th>Viewer share (non-member)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Workspace membership</td>
              <td>Yes</td>
              <td>No</td>
            </tr>
            <tr>
              <td>Other apps in workspace</td>
              <td>Per role</td>
              <td>Only shared apps/folders</td>
            </tr>
            <tr>
              <td>Queries</td>
              <td>Yes</td>
              <td>Yes (RLS applies)</td>
            </tr>
            <tr>
              <td>Actions</td>
              <td>No</td>
              <td>Only when <code>allow_shared: true</code></td>
            </tr>
            <tr>
              <td>Agents (MCP)</td>
              <td>Read tools; no write actions</td>
              <td>
                Read-only on shared workspaces; catalog and management tools hidden. See{' '}
                <Link to="/docs/admin/mcp">Connect agents (MCP)</Link>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <DocPager />
    </article>
  );
}