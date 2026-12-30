import { CORE_REPO_URL } from '../../config';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function EmailPage() {
  usePageMeta(
    'Email setup — Flutics docs',
    'Instance and workspace SMTP, Mailgun, outbox delivery, retention, and how apps send mail from actions.',
    '/docs/admin/email',
  );

  return (
    <article className="docs-prose">
      <h1>Email setup</h1>
      <p className="docs-lead">
        Flutics sends transactional email from <code>after_commit</code> steps in app actions. Messages queue in{' '}
        <code>flutics.email_outbox</code> and a platform worker delivers them over SMTP or Mailgun.
      </p>

      <h2 id="instance">Instance defaults</h2>
      <ol>
        <li>
          Sign in as an instance admin → <strong>Settings → Instance → Email</strong> (or{' '}
          <code>PUT /api/v1/admin/settings/email</code>).
        </li>
        <li>
          Set <strong>from</strong> address and provider. SMTP passwords use a <strong>vault secret</strong> (
          <code>password_secret</code>), not a plaintext field.
        </li>
        <li>
          Optional <code>provider: mailgun</code> posts each message to a Mailgun-compatible <code>messages.mime</code>{' '}
          HTTPS endpoint; the API key is also a vault secret.
        </li>
      </ol>
      <p>
        Full field reference:{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/email.md`} rel="noopener noreferrer">
          {CORE_REPO_URL}/blob/main/docs/email.md
        </a>
        .
      </p>

      <h2 id="workspace">Workspace overrides</h2>
      <p>
        Workspace admins can override from address, quotas, and optional workspace SMTP under <strong>Settings →
        Workspace → Email</strong> or <code>GET/PUT /api/v1/workspaces/{'{slug}'}/email</code>. A workspace that defines
        its own SMTP keeps SMTP even when the instance uses Mailgun; the same outbox, retries, and egress rules apply.
      </p>

      <h2 id="delivery">Delivery log and retries</h2>
      <p>Workspace admins list, retry, and cancel outbox rows in Settings → Email or via:</p>
      <ul>
        <li>
          <code>GET /api/v1/workspaces/{'{slug}'}/email/outbox</code>
        </li>
        <li>
          <code>POST …/email/outbox/{'{id}'}/retry</code> and <code>…/cancel</code>
        </li>
      </ul>
      <p>
        Each action run with email steps writes one <code>app.email_send</code> audit row (recipient count and truncated
        subject only — never bodies). If no from address is configured, enqueue returns <strong>503</strong> (
        <code>unconfigured</code>).
      </p>

      <h2 id="apps">In apps</h2>
      <p>
        Declare <code>email_templates</code> and <code>after_commit</code> email steps in the manifest; see{' '}
        <code>get_manifest_schema</code> or the{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/email.md#manifest`} rel="noopener noreferrer">
          manifest section
        </a>{' '}
        in the core docs. Apps can attach PDFs by rendering a document in the action and referencing the staged file in
        the email step. Password-reset and invite flows use the same outbox when mail is configured.
      </p>

      <h2 id="security">Security and retention</h2>
      <ul>
        <li>SMTP requires TLS; plain SMTP is rejected.</li>
        <li>Outbound delivery respects the instance egress allowlist.</li>
        <li>Anonymous or external actions cannot use <code>{'{{args.*}}'}</code> for recipient addresses.</li>
        <li>
          Purge sent outbox rows under <strong>Settings → Instance → Data retention → Email outbox (days)</strong>.
        </li>
      </ul>

      <DocPager />
    </article>
  );
}