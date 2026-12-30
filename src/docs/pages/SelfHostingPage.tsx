import { CORE_REPO_URL } from '../../config';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

const hosting = (path: string) => `${CORE_REPO_URL}/blob/main/docs/hosting/${path}`;

export function SelfHostingPage() {
  usePageMeta(
    'Self-hosting overview — Flutics docs',
    'Flutics is one Go binary plus Postgres: two public origins, hosting guides, upgrades, and backups.',
    '/docs/admin/self-hosting',
  );

  return (
    <article className="docs-prose">
      <h1>Self-hosting overview</h1>
      <p className="docs-lead">
        Flutics ships as <code>flutics-server</code> (one Go binary from the core repo Dockerfile) and Postgres 15+. You
        can run it on a VPS, containers, or managed cloud — the same authorization and app model as Flutics Cloud.
      </p>

      <h2 id="architecture">Two public origins</h2>
      <p>
        Every deployment needs two HTTPS hostnames: the <strong>app origin</strong> (shell, <code>/api/v1</code>,{' '}
        <code>/mcp</code>, SSO, SCIM) and the <strong>content origin</strong> (sandboxed app iframes and bundles). Set{' '}
        <code>FLUTICS_PUBLIC_URL</code> and <code>FLUTICS_CONTENT_URL</code> to exactly what browsers see. Prefer a
        different registrable domain for content than for the shell.
      </p>
      <p>
        Full architecture and sizing:{' '}
        <a href={hosting('README.md')} rel="noopener noreferrer">
          Self-hosting README
        </a>
        .
      </p>

      <h2 id="guides">Hosting guides</h2>
      <div className="docs-table-wrap">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Guide</th>
              <th>Good for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <a href={hosting('all-in-one.md')} rel="noopener noreferrer">
                  All-in-one image
                </a>
              </td>
              <td>Single Docker image with embedded Postgres (panel UIs)</td>
            </tr>
            <tr>
              <td>
                <a href={hosting('single-host.md')} rel="noopener noreferrer">
                  Single host
                </a>
              </td>
              <td>One VPS, Compose, bind-mounted data</td>
            </tr>
            <tr>
              <td>
                <a href={hosting('vps.md')} rel="noopener noreferrer">
                  VPS + Compose
                </a>
              </td>
              <td>Caddy, nginx, or OpenLiteSpeed in front</td>
            </tr>
            <tr>
              <td>
                <a href={hosting('aws.md')} rel="noopener noreferrer">
                  AWS
                </a>
              </td>
              <td>ECS Fargate, RDS, optional Redis and S3</td>
            </tr>
            <tr>
              <td>
                <a href={hosting('render.md')} rel="noopener noreferrer">
                  Render
                </a>
              </td>
              <td>Managed platform from committed <code>render.yaml</code></td>
            </tr>
            <tr>
              <td>
                <a href={hosting('other-platforms.md')} rel="noopener noreferrer">
                  Other platforms
                </a>
              </td>
              <td>Fly.io, Railway, Kubernetes</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Copy-paste configs:{' '}
        <a href={hosting('files/compose.yml')} rel="noopener noreferrer">
          docs/hosting/files/
        </a>
        .
      </p>

      <h2 id="operations">Operations</h2>
      <ul>
        <li>
          Upgrades, scaling multiple instances, shared rate limits, and zero-downtime notes:{' '}
          <a href={hosting('operations.md')} rel="noopener noreferrer">
            hosting/operations.md
          </a>
          .
        </li>
        <li>
          Platform behaviour (audit retention, query limits, quotas):{' '}
          <a href={`${CORE_REPO_URL}/blob/main/docs/operations.md`} rel="noopener noreferrer">
            docs/operations.md
          </a>
          .
        </li>
      </ul>

      <h2 id="backups">Backups</h2>
      <p>
        Back up Postgres, <code>FLUTICS_SECRET</code> (required to decrypt stored secrets after restore), and local bundle
        storage when using <code>FLUTICS_STORAGE=local</code>. The backup guide covers cold copies, <code>pg_dump</code>,
        restore drills, and <code>flutics-server -repair</code> on Compose hosts:{' '}
        <a href={hosting('backup-restore.md')} rel="noopener noreferrer">
          backup-restore.md
        </a>
        .
      </p>

      <DocPager />
    </article>
  );
}