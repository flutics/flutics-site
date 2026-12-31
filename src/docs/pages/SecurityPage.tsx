import { Link } from 'react-router-dom';
import { CORE_REPO_URL } from '../../config';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SecurityPage() {
  usePageMeta(
    'Security and trust — Flutics docs',
    'Isolation model: per-app Postgres schema and RLS, sandboxed content origin, audit log, rate limits, and supply-chain checks.',
    '/docs/admin/security',
  );

  return (
    <article className="docs-prose">
      <h1>Security and trust</h1>
      <p className="docs-lead">
        Flutics isolates tenant data in Postgres, runs app UI in a separate origin, and applies the same authorization at
        the REST API, shell, and MCP layers. This page states what the product does today — not third-party attestations.
      </p>

      <h2 id="data-isolation">Data isolation</h2>
      <ul>
        <li>Each published app gets its own Postgres schema and restricted runtime role.</li>
        <li>
          Row-level security in the manifest filters every query and action. The platform refuses truncated query results
          where that would leak data.
        </li>
        <li>Workspaces remain separate admin boundaries (roles, secrets, connections, quotas).</li>
      </ul>

      <h2 id="app-sandbox">Sandboxed app runtime</h2>
      <p>
        The shell loads apps in an iframe on a <strong>content origin</strong> (<code>FLUTICS_CONTENT_URL</code>), separate
        from the app/API origin (<code>FLUTICS_PUBLIC_URL</code>). Cross-origin policies are built from those exact URLs.
        Production guidance is to put the content hostname on a <strong>different registrable domain</strong> than the
        shell so app code cannot set cookies for the parent site. Details:{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/hosting/README.md#architecture-two-origins`} rel="noopener noreferrer">
          hosting — two origins
        </a>
        .
      </p>

      <h2 id="audit">Audit log</h2>
      <p>
        Security-relevant events land in <code>flutics.audit_events</code> (sign-in, permission changes, publishes,
        shares, MCP tool calls, uploads, mutations with column names only). Writes are buffered with a synchronous
        fallback when the buffer is full. Workspace and instance admins can filter and export; retention is configurable
        (default 365 days for audit until overridden). See{' '}
        <Link to="/docs/admin/data-privacy#audit-export">Data export — audit</Link> and{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/operations.md#audit-log`} rel="noopener noreferrer">
          operations
        </a>
        .
      </p>

      <h2 id="auth">Sign-in and tokens</h2>
      <ul>
        <li>Local password, instance or workspace OIDC SSO, and SCIM-provisioned users.</li>
        <li>Logout and password reset revoke server-side sessions, personal API tokens, and OAuth grants where applicable.</li>
        <li>
          On hosted multi-org (cell) deployments, passkeys enroll on the central login host; self-hosted instances use
          password and SSO on the instance URL unless you integrate cell mode separately.
        </li>
      </ul>

      <h2 id="rate-limits">Rate limits and quotas</h2>
      <p>
        Shared GCRA limits cover sign-in (fail closed if the store is down), authenticated API traffic, <code>/mcp</code>,
        iframe runtime, and per-query/action manifest buckets. Limits store in Postgres by default in production, or
        Redis when configured. Instance and workspace quotas cap storage, rows, users, apps, and MCP calls per day. See{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/operations.md#rate-limiting`} rel="noopener noreferrer">
          operations — rate limiting
        </a>
        .
      </p>

      <h2 id="supply-chain">Supply chain</h2>
      <ul>
        <li>
          Marketplace installs verify an Ed25519 signature over the manifest and bundle against published keys before the
          app is published to your workspace.
        </li>
        <li>
          An app manifest can include SQL hooks that run with the platform&apos;s own database privileges when the app is
          published. On hosted Flutics only signed marketplace apps may contain them; on a self-hosted instance only an
          instance admin can publish them.
        </li>
        <li>Manifest publish rejects unknown YAML keys; strict parsing is shared by CLI, API, and MCP.</li>
      </ul>

      <p>
        Flutics does not claim SOC 2, ISO, or other certifications on this site. Hardening checklists live in the core repo
        plans for operators who need them.
      </p>

      <DocPager />
    </article>
  );
}