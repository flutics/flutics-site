import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CORE_REPO_URL,
  DEMO_URL,
  LOGIN_URL,
  MARKETPLACE_URL,
  PUBLISHER_URL,
  REPO_URL,
  SKILLS_URL,
} from '../config';
import { Contact, TOPICS } from './Contact';
import { LANDING_HASH_LINKS, SiteFooter, SiteHeader, useHashScroll } from './siteChrome';

const TEMPLATE_APPS = [
  {
    name: 'Approvals',
    text: 'Send requests to one queue, where approvers accept or reject them.',
    template: 'approvals',
    image: '/screens/approvals.png',
    webp: '/screens/approvals.webp',
    width: 768,
    height: 680,
    alt: 'Approvals app listing pending and rejected requests, such as a conference ticket and a monitor for the office',
  },
  {
    name: 'Operations dashboard',
    text: 'Track operational signals, trends by day, and open exceptions from one summary view.',
    template: 'dashboard',
    image: '/screens/operations-dashboard.png',
    webp: '/screens/operations-dashboard.webp',
    width: 768,
    height: 680,
    alt: 'Operations dashboard with signal trends and exception counts by severity',
  },
  {
    name: 'Support inbox',
    text: 'Assign conversations, reply, and track what is open, pending or closed.',
    template: 'inbox',
    image: '/screens/support-inbox.png',
    webp: '/screens/support-inbox.webp',
    width: 768,
    height: 680,
    alt: 'Support inbox with an open thread about a broken export button',
  },
] as const;

export function LandingPage() {
  const [topic, setTopic] = useState(TOPICS[0]);
  useHashScroll();

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader links={LANDING_HASH_LINKS} />
      <main id="main">
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="wrap">
            <div className="hero-copy">
              <h1 id="hero-title">Internal business apps for your team and your AI agents.</h1>
              <p className="lead">
                Describe the tool you need, let an agent build it, and run it on your own server. Everyone, including the agent,
                works under the same permissions, and the actions they run are recorded in an audit log.
              </p>
              <div className="hero-cta">
                <a className="btn primary on-dark" href={DEMO_URL} aria-describedby="hero-demo-note">
                  Live demo
                </a>
              </div>
              <p id="hero-demo-note" className="hero-note">
                Opens the Business Suite sample, in Portuguese.
              </p>
              <nav className="prospect-path" aria-label="Other ways to start">
                <a href={LOGIN_URL}>Start your workspace</a>
                <Link to="/docs">Read the docs</Link>
                <a href="#contact" onClick={() => setTopic(TOPICS[0])}>
                  Contact us
                </a>
              </nav>
            </div>
            <div className="hero-frame">
              <picture>
                <source srcSet="/screens/operations-dashboard.webp" type="image/webp" />
                <img
                  src="/screens/operations-dashboard.png"
                  width={768}
                  height={680}
                  alt="Operations dashboard showing signal trends and open exceptions in a Flutics workspace"
                />
              </picture>
            </div>
          </div>
        </section>

        <section className="section" id="templates" aria-labelledby="templates-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="templates-title">Start from a working app</h2>
              <p className="lead">
                Three templates come with the CLI. Publish one to your workspace, then change its tables, rules and screens to fit
                your team.
              </p>
            </div>
            {TEMPLATE_APPS.map((app) => (
              <article className="app-row" key={app.template}>
                <div>
                  <p className="app-name">{app.name}</p>
                  <p>{app.text}</p>
                  <p className="init-cmd">
                    <code>flutics init my-app --template {app.template}</code>
                  </p>
                </div>
                <picture>
                  <source srcSet={app.webp} type="image/webp" />
                  <img src={app.image} width={app.width} height={app.height} alt={app.alt} loading="lazy" />
                </picture>
              </article>
            ))}
          </div>
        </section>

        <section className="section alt" id="permissions" aria-labelledby="permissions-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="permissions-title">Same permissions in the browser, CLI and MCP</h2>
              <p className="lead">
                Each app stores data in Postgres with row-level rules on its tables. The server runs only declared, typed queries
                and actions, always as the signed-in user or API token. An agent connects with its own token and cannot exceed that
                identity&apos;s role.
              </p>
            </div>
            <ul className="perm-list">
              <li>
                The audit log records query runs, data changes made by actions, MCP tool calls, app publishes and
                data-sharing decisions, each with who did it and when.
              </li>
              <li>For data changes it lists the affected columns, not the values.</li>
              <li>
                Default audit retention is 365 days (instance setting <code>FLUTICS_AUDIT_RETENTION_DAYS</code>).
              </li>
            </ul>
            <p className="demo-note" style={{ marginTop: 20 }}>
              Connect Cursor, Claude or ChatGPT with MCP — see <Link to="/docs/admin/mcp">MCP setup</Link> and the{' '}
              <a href={SKILLS_URL} rel="noopener noreferrer">
                operator skill
              </a>
              .
            </p>
          </div>
        </section>

        <section className="section" id="hosting" aria-labelledby="hosting-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="hosting-title">Self-hosting, license and pricing</h2>
              <p className="lead">
                Run Flutics on your infrastructure with Docker and Postgres. Core platform source is under the Elastic License 2.0.
                Pricing is on request — <a href="#contact">contact us</a>.
              </p>
              <div className="hero-cta platform-cta">
                <Link className="btn ghost" to="/docs/admin/self-hosting">
                  Self-hosting guide
                </Link>
                <a className="btn ghost" href={MARKETPLACE_URL}>
                  Marketplace
                </a>
                <a className="btn ghost" href={PUBLISHER_URL}>
                  Publisher
                </a>
              </div>
            </div>
            <div className="limits-block" id="limits" aria-labelledby="limits-title">
              <h3 id="limits-title">Current limits</h3>
              <article className="card limits-card">
                <ul>
                  <li>Early-stage product — features and APIs evolve with each release.</li>
                  <li>
                    Core platform source is available under the{' '}
                    <a href={`${CORE_REPO_URL}/blob/main/LICENSE`} rel="noopener noreferrer">
                      Elastic License 2.0
                    </a>
                    , not a permissive open-source license.
                  </li>
                  <li>No Brazilian NF-e (electronic invoice) issuing in the product today.</li>
                  <li>No third-party security audit or certification yet.</li>
                  <li>
                    Pricing is on request — <a href="#contact">contact us</a>.
                  </li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="section alt" id="suite" aria-labelledby="suite-title">
          <div className="wrap split">
            <div>
              <p className="pilot-badge">Pilot</p>
              <h2 id="suite-title">Business Suite as a sample you can install and change</h2>
              <p className="lead">
                Eight linked apps for sales, billing, stock and purchasing. Install them as a starting point and change what you
                need.
              </p>
              <div className="hero-cta platform-cta">
                <Link className="btn ghost" to="/business-suite">
                  Business Suite page
                </Link>
              </div>
            </div>
            <img
              src="/screens/workspace.png"
              width={1600}
              height={900}
              alt="Flutics workspace home with Business Suite apps in the catalog"
              loading="eager"
              decoding="sync"
            />
          </div>
        </section>

        <section className="section" id="resources" aria-labelledby="resources-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="resources-title">Docs and repos</h2>
            </div>
            <ul className="res-list">
              <li>
                <a href={DEMO_URL}>
                  <strong>Live demo</strong>
                  <span>Business Suite sample apps in your browser (pt-BR sample data).</span>
                  <em>Open demo</em>
                </a>
              </li>
              <li>
                <Link to="/docs">
                  <strong>Developer docs</strong>
                  <span>Manifests, cross-app contracts, CLI, publish rules, and agent skills.</span>
                  <em>Read docs</em>
                </Link>
              </li>
              <li>
                <Link to="/docs/build-an-app">
                  <strong>Build your first app</strong>
                  <span>Manifest, React UI, validate, publish and hand off with Agent Skills.</span>
                  <em>Read tutorial</em>
                </Link>
              </li>
              <li>
                <Link to="/docs/dolibarr-migration">
                  <strong>Dolibarr migration guide</strong>
                  <span>Nine-entity CSV import, re-imports, error messages and verification.</span>
                  <em>Read guide</em>
                </Link>
              </li>
              <li>
                <a href={REPO_URL}>
                  <strong>Website source</strong>
                  <span>This site, the sample apps and the in-browser demo backend.</span>
                  <em>View on GitHub</em>
                </a>
              </li>
              <li>
                <a href={CORE_REPO_URL} rel="noopener noreferrer">
                  <strong>Flutics platform</strong>
                  <span>Server, CLI, shell toolchain, hosting guides, and agent skills.</span>
                  <em>View on GitHub</em>
                </a>
              </li>
              <li>
                <Link to="/docs/admin/self-hosting">
                  <strong>Self-hosting</strong>
                  <span>Run Flutics on your own server with Docker and Postgres.</span>
                  <em>Read guide</em>
                </Link>
              </li>
              <li>
                <Link to="/docs/admin/mcp">
                  <strong>MCP connection</strong>
                  <span>Connect Claude, ChatGPT or Cursor.</span>
                  <em>Read guide</em>
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <Contact topic={topic} onTopic={setTopic} />
      </main>
      <SiteFooter links={LANDING_HASH_LINKS} />
    </>
  );
}