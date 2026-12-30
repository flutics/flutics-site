import { CORE_REPO_URL } from '../../config';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function DataPrivacyPage() {
  usePageMeta(
    'Data export, privacy and retention — Flutics docs',
    'Workspace data zip, GDPR user export and anonymize, config export, audit export, and retention purges.',
    '/docs/admin/data-privacy',
  );

  return (
    <article className="docs-prose">
      <h1>Data export, privacy and retention</h1>
      <p className="docs-lead">
        Admins can export operational data for portability or review. Instance administrators handle per-user export and
        anonymization. Retention settings prune platform logs on a schedule.
      </p>

      <h2 id="workspace-export">Export workspace data</h2>
      <ol>
        <li>
          Open <strong>Settings → Workspace → General</strong> → <strong>Export workspace data</strong> (requires{' '}
          <code>workspaces:update</code> and <code>apps:read</code>).
        </li>
        <li>
          Or call <code>POST /api/v1/workspaces/{'{ws}'}/export</code> — streams a zip with <code>manifest.json</code> and
          one CSV per manifest-declared table for each app (<code>{'<app-slug>/<table>.csv'}</code>).
        </li>
      </ol>
      <p>
        Export runs as the calling admin under row-level security, with row and byte caps and rate limits. Audited as{' '}
        <code>workspace.export</code>.
      </p>

      <h2 id="config-export">Config export (no secrets)</h2>
      <p>
        <code>GET /api/v1/workspaces/{'{ws}'}/config/export</code> serializes editable workspace settings as a{' '}
        <code>flutics/v1</code> document for config-as-code. Instance admins use{' '}
        <code>GET /api/v1/admin/config/export</code>. Secrets, tokens, and connection credentials are never included. See{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/config-as-code.md`} rel="noopener noreferrer">
          config-as-code
        </a>
        .
      </p>

      <h2 id="gdpr">User export and anonymize</h2>
      <p>Instance administrators only:</p>
      <ul>
        <li>
          <code>GET /api/v1/admin/users/{'{id}'}/export</code> — zip of profile, memberships, API token metadata, related
          audit rows, and rows in manifest-declared app tables where a <code>user</code>-typed column matches (
          <code>user.export</code> audit).
        </li>
        <li>
          <code>POST /api/v1/admin/users/{'{id}'}/anonymize</code> — revokes sessions and tokens, removes workspace
          memberships, replaces PII on the user row, scrubs that email from audit metadata, and returns app tables that
          still reference the user id for follow-up in owning apps (<code>user.anonymize</code> audit).
        </li>
      </ul>
      <p>SCIM- or SSO-managed users are owned by the identity provider; use directory processes where appropriate.</p>

      <h2 id="audit-export">Audit export</h2>
      <p>
        Workspace admins with <code>workspaces:update</code> export audit history from the Audit page or{' '}
        <code>GET /api/v1/workspaces/{'{ws}'}/audit/export?format=csv|jsonl</code>. Instance admins use{' '}
        <code>GET /api/v1/admin/audit</code> (CSV via <code>?format=csv</code>).
      </p>

      <h2 id="retention">Data retention</h2>
      <p>
        Instance admins set day counts under <strong>Settings → Instance → Data retention</strong> for platform events,
        webhook deliveries, email outbox, and audit history. Use <code>0</code> to keep a category forever. Audit default
        follows <code>FLUTICS_AUDIT_RETENTION_DAYS</code> until you save a setting. A daily job prunes expired rows;
        sessions expire on their own TTL.
      </p>
      <p>
        Operator tuning:{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/operations.md#audit-log`} rel="noopener noreferrer">
          operations — audit log
        </a>
        .
      </p>

      <DocPager />
    </article>
  );
}