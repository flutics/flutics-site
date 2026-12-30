import { Link } from 'react-router-dom';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function UsersRolesPage() {
  usePageMeta(
    'Users, roles and groups — Flutics docs',
    'Built-in and custom org roles, workspace groups, effective permissions, and member management.',
    '/docs/admin/users-and-roles',
  );

  return (
    <article className="docs-prose">
      <h1>Users, roles and groups</h1>
      <p className="docs-lead">
        Workspace members get permissions from roles bound directly or through workspace groups. Org-wide custom roles
        and org teams are defined at organization scope and referenced from workspaces.
      </p>

      <h2 id="built-in-roles">Built-in roles</h2>
      <p>Five built-in roles ship in every org. You can reference them in config; the platform never rewrites them.</p>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Role</th>
              <th>Typical use</th>
              <th>Highlights</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Owner</td>
              <td>Workspace lead</td>
              <td>Full control, including billing and workspace delete</td>
            </tr>
            <tr>
              <td>Admin</td>
              <td>IT or ops</td>
              <td>Apps, users, groups, settings, connections; cannot create/delete workspaces or manage billing</td>
            </tr>
            <tr>
              <td>Builder</td>
              <td>App authors</td>
              <td>Create, update, publish and delete apps they own; use apps</td>
            </tr>
            <tr>
              <td>Member</td>
              <td>Day-to-day users</td>
              <td>Read and run apps (<code>apps:read</code>, <code>apps:execute</code>)</td>
            </tr>
            <tr>
              <td>Viewer</td>
              <td>Read-only member</td>
              <td>
                <code>apps:read</code> only — queries yes, mutating actions no (same rule for agents; see{' '}
                <Link to="/docs/admin/mcp">Connect agents (MCP)</Link>)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="custom-roles">Custom roles</h2>
      <p>
        Instance admins define custom roles under <strong>Settings → Organization → Roles</strong> (
        <code>/api/v1/org/roles</code>). Custom roles are <strong>org-wide</strong>: a workspace config export may create
        one, but changing an existing custom role through workspace apply is refused — edit at org scope. Bind custom
        roles to users or workspace groups like built-ins. Changes are audited.
      </p>

      <h2 id="permission-groups">Permission groups</h2>
      <p>Roles grant scopes from Apps, Workspaces, Groups, Users, Connections, and Billing.</p>
      <ul>
        <li>
          <code>apps:execute</code> covers running actions; Viewers can run read queries but not mutating actions.
        </li>
        <li>
          <code>instance:admin</code> is for instance service tokens only — no workspace role may hold it.
        </li>
        <li>Admins cannot grant permissions they do not hold. A workspace with an Owner cannot be left without one.</li>
      </ul>

      <h2 id="groups">Workspace groups</h2>
      <p>
        Groups belong to one workspace. Assign a role to a group to give every member those permissions. Groups can be
        local, OIDC (<code>source=oidc</code>), SCIM, or Google directory sync. Directory-managed membership is not edited
        in Flutics.
      </p>
      <p>
        Instance SSO rules map an IdP group to a workspace and role on sign-in and SCIM changes. Hand-granted roles
        survive rule removal. See <Link to="/docs/admin/sso">Single sign-on</Link>.
      </p>
      <p>
        <strong>Org teams</strong> (organization scope) are separate from workspace groups and are used mainly for{' '}
        <Link to="/docs/admin/sharing">cross-workspace app shares</Link>.
      </p>

      <h2 id="manage-members">Add and manage members</h2>
      <ol>
        <li>Open the workspace → <strong>Users</strong>.</li>
        <li>
          Invite with email, pick an initial role, and optional workspace groups. Local invites may return an enrollment
          link; SCIM or SSO users show a source tag.
        </li>
        <li>
          Change roles from the row menu. Removing a member revokes their workspace-scoped personal API tokens and OAuth
          grants for that workspace.
        </li>
      </ol>

      <DocPager />
    </article>
  );
}