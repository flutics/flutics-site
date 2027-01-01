import { Link } from 'react-router-dom';
import { CORE_REPO_URL, DEMO_URL } from '../../config';
import { CodeBlock } from '../CodeBlock';
import { DocPager } from '../DocPager';
import { usePageMeta } from '../usePageMeta';

export function OverviewPage() {
  usePageMeta(
    'Overview & Quickstart — Flutics docs',
    'What a Flutics app is, how the platform runs manifests and React bundles, and how to publish with the flutics CLI.',
    '/docs',
  );

  return (
    <article className="docs-prose">
      <h1>Overview &amp; Quickstart</h1>
      <p className="docs-lead">
        A Flutics app is a folder with <code>flutics.yaml</code> and <code>src/main.tsx</code> that default-exports a React
        component. There is no server code in the app: the platform migrates the schema, runs queries as the signed-in user
        under row-level security, and serves the bundle in a sandboxed iframe. Data access is only through <code>@flutics/sdk</code>.
      </p>

      <h2 id="where-to-go">Where to go</h2>
      <ul>
        <li>
          <Link to="/docs/suite">Use the Business Suite</Link> — Sales, inventory, billing, production, shipping, and
          day-to-day workflows in the reference apps.
        </li>
        <li>
          <Link to="/docs/admin/users-and-roles">Administer</Link> — users, groups, sharing, SSO, email, and security
          settings.
        </li>
        <li>
          <Link to="/docs/build-an-app">Build on Flutics</Link> — manifests, cross-app contracts, CLI publish, and agent
          skills.
        </li>
        <li>
          <a href={DEMO_URL}>Try the demo</a> — open the hosted Approvals starter app and the Business Suite sample in your browser.
        </li>
      </ul>

      <h2 id="layout">App layout</h2>
      <CodeBlock label="my-app/">
        {`my-app/
  flutics.yaml    # tables, RLS, queries, actions, optional exports/imports
  src/main.tsx    # default-export a React component`}
      </CodeBlock>

      <h2 id="quickstart">Quickstart</h2>
      <p>Install the CLI (npm, PyPI, or uv), confirm it runs, then log in and scaffold an app.</p>
      <CodeBlock label="terminal">
        {`npm i -g flutics
# or: pip install flutics
# or: uv tool install flutics

flutics version
flutics login
flutics init my-app
cd my-app
# edit flutics.yaml and src/main.tsx
flutics validate
flutics publish --dry-run
flutics publish`}
      </CodeBlock>
      <p>
        Cross-app contracts and publish ordering are in <Link to="/docs/cross-app">Cross-app sharing</Link>. Manifest rules
        and SDK limits are in <Link to="/docs/manifest">Manifest &amp; architecture</Link>. CLI flags and CI tokens are in{' '}
        <Link to="/docs/cli">CLI &amp; publishing</Link>.
      </p>

      <h2 id="guides">Guides</h2>
      <ul>
        <li>
          <Link to="/docs/build-an-app">Build your first app</Link> — scaffold with <code>flutics init</code>, write a
          table, query, and actions in <code>flutics.yaml</code>, validate, and publish.
        </li>
        <li>
          <Link to="/docs/dolibarr-migration">Migrating from Dolibarr</Link> — import the nine entity CSVs plus opening
          stock into Sales, Inventory, and Billing safely.
        </li>
      </ul>

      <h2 id="learn-more">Source and skills</h2>
      <p>
        The platform source, agent skills, and hosting guides live in the core repository:{' '}
        <a href={CORE_REPO_URL} rel="noopener noreferrer">
          github.com/flutics/flutics
        </a>
        . Install the four official skills for Claude Code, Cursor, Codex, or OpenCode from{' '}
        <Link to="/docs/skills">Agent skills</Link>.
      </p>

      <DocPager />
    </article>
  );
}