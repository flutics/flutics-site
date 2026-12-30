import { CORE_REPO_URL } from '../../config';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function SsoPage() {
  usePageMeta(
    'Single sign-on — Flutics docs',
    'Instance OIDC, SCIM, group rules, and setup steps for Microsoft Entra ID, Okta, and generic OIDC.',
    '/docs/admin/sso',
  );

  return (
    <article className="docs-prose">
      <h1>Single sign-on</h1>
      <p className="docs-lead">
        One OpenID Connect provider, one SSO domain list, one SCIM endpoint, and one rule list serve every workspace on
        the instance. Configure them under <strong>Settings → Instance → Single sign-on &amp; SCIM</strong> or in{' '}
        <code>platform.yaml</code> (see{' '}
        <a href={`${CORE_REPO_URL}/blob/main/docs/sso.md`} rel="noopener noreferrer">
          core SSO doc
        </a>
        ).
      </p>

      <h2 id="how-sign-in-works">How sign-in works</h2>
      <ul>
        <li>
          The instance provider signs people in at <code>/sso/_/login</code>. A workspace-specific provider, if enabled,
          takes precedence; otherwise sign-in falls back to the instance provider.
        </li>
        <li>
          <strong>SSO email domains</strong> route users from their email on the sign-in page (
          <code>POST /api/v1/auth/discover</code>). Domains are unique across the instance.
        </li>
        <li>
          <strong>Group rules</strong> map an IdP group to a workspace and role. Groups match SCIM <code>externalId</code>{' '}
          first, then display name. Rules re-run on sign-in, SCIM changes, config apply, and <strong>Re-evaluate now</strong>.
        </li>
        <li>
          OIDC client secrets are write-only; in config they use <code>{'{'}from_env: …{'}'}</code> and never export in
          plain text.
        </li>
      </ul>

      <h2 id="scim">SCIM provisioning</h2>
      <ol>
        <li>Generate an instance SCIM bearer token under <strong>Settings → Instance → Single sign-on &amp; SCIM</strong>.</li>
        <li>
          Point the directory at <code>https://&lt;host&gt;/scim/v2</code> with that token. Provisioned users and groups
          apply instance-wide; deleting a user removes them from every workspace.
        </li>
      </ol>
      <p>Workspace-scoped SCIM tokens from older releases still provision only their workspace.</p>

      <h2 id="groups-claim">OIDC groups claim</h2>
      <p>
        Set <strong>Groups claim</strong> (typical value <code>groups</code>) to sync IdP groups from the ID token on each
        sign-in. Flutics creates or matches workspace groups with <code>source=oidc</code> and sets OIDC membership to
        match the claim; local, SCIM, and Google groups are left unchanged.
      </p>

      <h2 id="entra">Microsoft Entra ID</h2>
      <ol>
        <li>
          App registration → redirect URI <code>https://&lt;flutics-host&gt;/sso/callback</code>.
        </li>
        <li>Token configuration → optional ID token claim <strong>groups</strong> (security groups assigned to the app).</li>
        <li>
          In Flutics: issuer <code>https://login.microsoftonline.com/&lt;tenant-id&gt;/v2.0</code>, client ID and secret,
          enable SSO, set <strong>Groups claim</strong> to <code>groups</code> when using group sync.
        </li>
        <li>
          Optional SCIM: in Entra <strong>Enterprise application → Provisioning</strong>, tenant URL{' '}
          <code>https://&lt;flutics-host&gt;/scim/v2</code> and the Flutics SCIM token.
        </li>
      </ol>

      <h2 id="okta">Okta</h2>
      <ol>
        <li>
          <strong>Applications → Create App Integration</strong> → OIDC Web; redirect URI{' '}
          <code>https://&lt;flutics-host&gt;/sso/callback</code>.
        </li>
        <li>
          <strong>Sign On → OpenID Connect ID Token</strong> → add <strong>groups</strong> (or your claim name) to the ID
          token; use the same name in Flutics <strong>Groups claim</strong>.
        </li>
        <li>
          Optional SCIM 2.0 app with base URL <code>https://&lt;flutics-host&gt;/scim/v2</code> and the Flutics SCIM token.
        </li>
      </ol>

      <h2 id="generic-oidc">Generic OIDC</h2>
      <p>
        Any OIDC provider works with redirect URI <code>https://&lt;flutics-host&gt;/sso/callback</code>, issuer URL,
        client credentials, and optional groups claim. Use SCIM 2.0 from Entra, Okta, or any SCIM-capable directory for
        provisioning.
      </p>
      <p>
        <strong>Google Workspace</strong> does not offer SCIM for custom OIDC apps. Use OIDC sign-in and/or Admin SDK
        directory sync under <strong>Settings → SSO &amp; SCIM → Google Workspace directory</strong> (service account +
        domain-wide delegation). Synced users join as Member; suspended users in Google are suspended in Flutics.
      </p>

      <DocPager />
    </article>
  );
}