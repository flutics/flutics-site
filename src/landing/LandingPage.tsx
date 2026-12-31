import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brand } from '../brand/Logo';
import {
  CONTACT_EMAIL,
  CORE_REPO_URL,
  DEMO_URL,
  LOGIN_URL,
  MARKETPLACE_URL,
  PUBLISHER_URL,
  REPO_URL,
} from '../config';
import { Contact, TOPICS } from './Contact';

const HASH_LINKS = [
  ['#apps', 'Apps'],
  ['#ai', 'AI assistants'],
  ['#platform', 'Platform'],
  ['#marketplace', 'Marketplace'],
  ['#resources', 'Resources'],
  ['#contact', 'Contact'],
] as const;

const SUITE_MODULES = [
  { name: 'Command Center', text: 'Orders, stock, cash and alerts in one dashboard, with a getting-started checklist.' },
  {
    name: 'Sales & CRM',
    text: 'Companies, contacts, leads and pipeline; quotes convert to sales orders. Export lists to Excel-safe CSV.',
  },
  {
    name: 'Billing & Finance',
    text: 'Invoices, recurring billing and credit notes, receivables and aging, overdue reminders. Supplier bills match against purchase orders and receipts (3-way match), and bank statements reconcile from CSV or OFX. Printable A4 PDF and Excel-safe CSV.',
  },
  {
    name: 'Inventory & Purchasing',
    text: 'Catalog with SKU CSV import and export, lots and expiry, manual and low-stock reorder POs, partial receiving with receipt history, and physical stocktake.',
  },
  { name: 'Shipping', text: 'Shipments and delivery status on the order.' },
  { name: 'Production', text: 'Build and assembly work tied to orders and stock.' },
  { name: 'Inbox', text: 'Customer conversations next to the record they belong to.' },
  {
    name: 'Import',
    text: 'Migrate from Dolibarr with CSV import across nine entities: companies, contacts, products, suppliers, quotes, sales orders, invoices, payments and supplier bills, plus opening stock.',
    link: { to: '/docs/dolibarr-migration', label: 'Dolibarr migration guide' },
  },
];

const APPS = [
  {
    name: 'Command Center',
    title: 'The morning numbers and the setup that follows.',
    text: 'Pipeline, receivables, open orders and stock alerts share one view, with a getting-started checklist that tracks work across the suite.',
    points: ['Open pipeline, receivables and open orders', 'Stock alerts from on-hand and reserved stock', 'Getting-started checklist for the team'],
    image: '/screens/command-center.png',
    alt: 'Command Center showing pipeline, receivables, open orders, stock alerts and a getting started checklist',
  },
  {
    name: 'Sales',
    title: 'From first contact to a delivered order.',
    text: 'Keep companies, contacts and the pipeline together, then turn a sent quote into a sales order and follow it through to invoice.',
    points: ['Deals by stage, amount and owner', 'Quotes that convert to sales orders', 'Order status that follows the real work'],
    image: '/screens/pipeline.png',
    alt: 'Sales app showing deals, quotes and orders tabs',
  },
  {
    name: 'Billing',
    title: 'Invoices that know the order behind them.',
    text: 'Invoices, installments, credit notes and receivables share one ledger, and bank statements reconcile from CSV or OFX files.',
    points: ['Invoice all or part of an order', 'Installments, credit notes and recorded payments', 'CSV or OFX bank reconciliation'],
    image: '/screens/billing.png',
    alt: 'Billing app showing invoices, credit notes and CSV or OFX bank reconciliation',
  },
  {
    name: 'Inventory',
    title: 'Know what is short before it stops an order.',
    text: 'See what you can really promise from on-hand stock and open purchase orders, receive goods, and match supplier bills against orders and receipts.',
    points: ['Stock on hand minus what is already reserved', 'Purchase orders and partial receiving', '3-way match across PO, receipt and supplier bill'],
    image: '/screens/inventory.png',
    alt: 'Inventory app showing a three-way match between purchase order, receipt and supplier bill',
  },
  {
    name: 'Import',
    title: 'Bring nine entities over from Dolibarr.',
    text: 'Preview CSV mappings for customers, contacts, products, suppliers, quotes, orders, invoices, payments and supplier bills before writing rows.',
    points: ['Dry-run preview with existing records counted', 'Opening stock and idempotent re-imports', 'Row messages by file line'],
    image: '/screens/import.png',
    alt: 'Import app showing the nine entity mappings and a dry-run preview',
  },
  {
    name: 'Shipping',
    title: 'Shipments and delivery on the order.',
    text: 'Track posted, in-transit and delivered milestones with carrier notes tied to sales orders.',
    points: ['Shipment list and status timeline', 'Links back to the sales order'],
  },
  {
    name: 'Production',
    title: 'Build work tied to demand.',
    text: 'Work orders, stations and downtime notes follow orders from the Command Center pipeline.',
    points: ['Work orders with progress', 'Station and downtime visibility'],
  },
  {
    name: 'Inbox',
    title: 'Conversations next to the record.',
    text: 'Channels, participants and SLA-aware threads sit beside the customer or deal they reference.',
    points: ['Instagram-style demo channel', 'Open, pending and closed conversations'],
  },
];

const GUIDES = [
  { name: 'Self-hosting', text: 'Run Flutics on your own server with Docker and Postgres.', topic: TOPICS[1] },
  { name: 'MCP connection', text: 'Connect Claude, ChatGPT or Cursor.', topic: TOPICS[3] },
];

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(TOPICS[0]);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      menuBtnRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const raw = window.location.hash;
    if (!raw || raw.length < 2) {
      window.scrollTo(0, 0); // SPA navigation from a scrolled docs page
      return;
    }
    let id = raw.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Malformed escape (e.g. /#%): fall back to the raw fragment.
    }
    document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`lnav${scrolled ? ' on' : ''}${open ? ' open' : ''}`}>
        <div className="wrap">
          <a className="brand" href="#top" onClick={() => setOpen(false)} aria-label="Flutics home">
            <Brand />
          </a>
          <nav className="lnav-links" id="lnav-menu" aria-label="Primary">
            {HASH_LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>
                {label}
              </a>
            ))}
            <Link to="/docs" onClick={() => setOpen(false)}>
              Docs
            </Link>
          </nav>
          <div className="lnav-cta">
            <a className="signin" href={LOGIN_URL}>
              Sign in
            </a>
            <a className="btn primary" href={DEMO_URL} onClick={() => setOpen(false)}>
              Live demo
            </a>
          </div>
          <button
            ref={menuBtnRef}
            type="button"
            className="menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="lnav-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="wrap">
            <div className="hero-copy">
              <h1 id="hero-title">Your company’s digital hub.</h1>
              <p className="lead">
                Run order-to-cash and procure-to-pay in the ready-to-use Business Suite — sales, stock, billing, supplier
                bills, and bank reconciliation in one workspace. What sets Flutics apart is the agent-editable platform
                underneath: every internal app and workflow can be customized or extended by your team or your AI agents,
                with the same permissions and data model.
              </p>
              <div className="hero-cta">
                <a className="btn on-dark" href={DEMO_URL}>
                  Try the live demo
                </a>
                <a className="btn ghost-dark" href={LOGIN_URL}>
                  Start your workspace
                </a>
              </div>
              <nav className="prospect-path" aria-label="Ways to get started">
                <Link to="/docs/dolibarr-migration">Migrate from Dolibarr</Link>
                <Link to="/docs/skills">Agent Skills</Link>
                <a href="#contact" onClick={() => setTopic(TOPICS[0])}>
                  Talk to us
                </a>
              </nav>
              <p className="hero-note">
                No account needed for the demo. Lumina Bronze sample data stays in your browser (pt-BR default, English via
                the shell locale switch); Home shows KPIs, folders, and Viewer shares like hosted Flutics.
              </p>
            </div>
            <div className="hero-frame">
              <img
                src="/screens/workspace.png"
                width={1600}
                height={900}
                alt="Flutics workspace home with the app menu and Business Suite apps including Shipping, Production and Inbox"
              />
            </div>
          </div>
        </section>

        <section className="section" id="problems" aria-labelledby="problems-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="problems-title">The work is already happening. It just isn’t in one system.</h2>
              <p className="lead">
                Most teams already have a CRM, a stock spreadsheet and a billing tool. The cost is the gap between them,
                and the work that only a person can copy across.
              </p>
            </div>
            <div className="grid g3">
              <article className="card">
                <h3>Nobody can say if it can ship.</h3>
                <p>
                  The order lives in the CRM, the bill of materials in a spreadsheet, the invoice in another product.
                  Promised dates slip because reserved parts, assembly and billing are three different conversations.
                </p>
              </article>
              <article className="card">
                <h3>Low stock is noticed too late.</h3>
                <p>
                  Purchase drafts are rebuilt by hand after someone notices a shortage. Alerts pile up as duplicates.
                  Receiving goods does not reliably free the next order in line.
                </p>
              </article>
              <article className="card">
                <h3>AI can write about the work, not do it.</h3>
                <p>
                  An assistant can draft an email, but it cannot check stock or record a payment unless your systems let
                  it, safely. In Flutics it uses the same actions as your team, with the same permissions.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section alt" id="apps" aria-labelledby="apps-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="apps-title">Business Suite: order-to-cash and procure-to-pay together.</h2>
              <p className="lead">
                The modules share one sign-in and one record set. Sales, stock and billing read the same orders and
                invoices; purchasing and supplier bills close the loop on payables. Workspace Home surfaces a KPI strip,
                folders for each process area, and Viewer-first items in Shared with me.
              </p>
            </div>
            <ul className="suite-grid">
              {SUITE_MODULES.map((m) => (
                <li key={m.name} className="suite-module">
                  <h3>{m.name}</h3>
                  <p>{m.text}</p>
                  {m.link && (
                    <Link className="module-link" to={m.link.to}>
                      {m.link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <p className="demo-note">
              The browser demo includes all eight Business Suite apps with Lumina Bronze sample data in pt-BR. Screenshots
              below show fictional sample data and may differ from the current version.
            </p>
            {APPS.map((app) => (
              <article className={`app-row${'image' in app && app.image ? '' : ' text-only'}`} key={app.name}>
                <div>
                  <p className="app-name">{app.name}</p>
                  <h3>{app.title}</h3>
                  <p>{app.text}</p>
                  <ul>
                    {app.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
                {'image' in app && app.image && (
                  <img src={app.image} width={1600} height={1000} alt={app.alt} loading="lazy" />
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="ai" aria-labelledby="ai-title">
          <div className="wrap split">
            <div>
              <h2 id="ai-title">AI that works with your team’s permissions.</h2>
              <p className="lead">
                Connect Claude, ChatGPT or Cursor and ask for what you need in everyday words. The browser demo doesn’t
                include this connection.
              </p>
              <dl className="agent-list">
                <div>
                  <dt>Ask</dt>
                  <dd>“Which items are short for orders?” The assistant reads the same records your apps show.</dd>
                </div>
                <div>
                  <dt>Act</dt>
                  <dd>Have it add a deal or receive a purchase order, using the actions your apps already offer.</dd>
                </div>
                <div>
                  <dt>Stay in control</dt>
                  <dd>
                    It can never do more than you can. Sensitive actions can require confirmation, and what it does is
                    logged.
                  </dd>
                </div>
              </dl>
            </div>
            <div>
              <div className="code">
                <div className="code-h">For developers: mcp.json</div>
                <pre>
                  <code>{`{
  "mcpServers": {
    "flutics": {
      "url": "https://acme.flutics.com/mcp",
      "headers": {
        "Authorization": "Bearer <token>"
      }
    }
  }
}`}</code>
                </pre>
              </div>
              <div className="chips" role="group" aria-label="Example MCP tools">
                {['list_workspaces', 'list_apps', 'run_query', 'run_action', 'validate_manifest', 'publish_app'].map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </div>
              <p className="code-note">
                Each organization has its own host and MCP endpoint, for example https://acme.flutics.com/mcp. Your apps’ queries and actions also appear as their own tools.
              </p>
            </div>
          </div>
        </section>

        <section className="section alt" id="platform" aria-labelledby="platform-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="platform-title">Customize or extend any screen and workflow.</h2>
              <p className="lead">
                Business Suite modules are Flutics apps on the same platform as yours. Your team or an agent can change
                them, add new apps, and wire them together with versioned contracts — without rebuilding sign-in,
                permissions, or Postgres.
              </p>
              <div className="hero-cta platform-cta">
                <Link className="btn primary" to="/docs">
                  Read the docs
                </Link>
                <a className="btn ghost" href={CORE_REPO_URL} rel="noopener noreferrer">
                  View on GitHub
                </a>
              </div>
            </div>
            <div className="tech-grid">
              <article className="card tech-item">
                <h3>Manifest + Postgres + React</h3>
                <p>
                  <code>flutics.yaml</code>: tables with RLS, typed queries, actions. A small React UI uses{' '}
                  <code>@flutics/sdk</code>. Apps run in sandboxed iframes inside one catalog with tabs and a command palette.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Cross-app contracts</h3>
                <p>
                  Versioned <code>exports:</code> / <code>imports:</code> such as <code>deals_v1</code> — view and action
                  contracts, one-way. Publish the exporter first; bump <code>_vN</code> when the column contract changes.
                </p>
              </article>
              <article className="card tech-item">
                <h3>CLI publish</h3>
                <p>
                  <code>flutics validate</code>, then <code>publish --dry-run</code> before every ship. Destructive schema
                  changes need <code>--force</code>; semver rules are documented in the app-builder skill.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Agent skills</h3>
                <p>
                  Four official skills for Claude Code, Cursor, Codex, and OpenCode: app builder, testing &amp; review, MCP
                  operator, and Dolibarr migration — plain Markdown in the core repo’s <code>skills/</code> folder.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Row-level security</h3>
                <p>
                  Each app gets its own schema and database role. Every query runs as the signed-in user; policies use{' '}
                  <code>current_user_id()</code> and <code>has_group</code>. App queries run under row-level security.
                  Publishing an app is a privileged action.
                </p>
              </article>
              <article className="card tech-item">
                <h3>RBAC, SSO, SCIM &amp; self-host</h3>
                <p>
                  Workspace roles plus groups; OpenID Connect with PKCE and SCIM from your directory. Self-host with Docker
                  and Postgres — no per-seat fee on your infrastructure.
                </p>
              </article>
            </div>
            <p className="demo-note" style={{ marginTop: 20 }}>
              Follow the <Link to="/docs/build-an-app">builder tutorial</Link> or the{' '}
              <Link to="/docs/dolibarr-migration">Dolibarr migration guide</Link> to go deeper.
            </p>
          </div>
        </section>

        <section className="section" id="marketplace" aria-labelledby="marketplace-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="marketplace-title">More apps when you need them.</h2>
              <p className="lead">
                Install from the Marketplace or publish your own, and update a whole bundle in one click. Business Suite
                modules are separate from community and partner apps.
              </p>
            </div>
            <div className="dev-cards">
              <article className="card dev-card">
                <h3>Marketplace</h3>
                <p>Find, install and update apps for your workspace.</p>
                <a className="btn ghost" href={MARKETPLACE_URL}>
                  Browse the Marketplace
                </a>
              </article>
              <article className="card dev-card">
                <h3>Publisher</h3>
                <p>Publish an app for organizations that use Flutics.</p>
                <a className="btn ghost" href={PUBLISHER_URL}>
                  Publish an app
                </a>
              </article>
            </div>
          </div>
        </section>

        <section className="section alt" id="resources" aria-labelledby="resources-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="resources-title">Resources for technical teams.</h2>
              <p className="lead">
                Try the demo, read developer docs on this site, and browse the repos. Self-hosting and MCP setup guides are
                available on request.
              </p>
            </div>
            <ul className="res-list">
              <li>
                <a href={DEMO_URL}>
                  <strong>Live demo</strong>
                  <span>
                    Command Center, Sales, Billing, Inventory, Shipping, Production, Inbox and Import, running in your
                    browser.
                  </span>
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
                <Link to="/docs/dolibarr-migration">
                  <strong>Dolibarr migration guide</strong>
                  <span>Nine-entity CSV import, re-imports, error messages and verification.</span>
                  <em>Read guide</em>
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
                <a href={REPO_URL}>
                  <strong>Website source</strong>
                  <span>This site, the sample apps and the in-browser demo backend. The Flutics shell is included only as a build.</span>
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
              {GUIDES.map((g) => (
                <li key={g.name}>
                  <a href="#contact" onClick={() => setTopic(g.topic)}>
                    <strong>{g.name}</strong>
                    <span>{g.text}</span>
                    <em>Ask for the guide</em>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" aria-labelledby="limits-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="limits-title">Current limits</h2>
            </div>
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
        </section>

        <Contact topic={topic} onTopic={setTopic} />

        <section className="cta-band" aria-labelledby="cta-title">
          <div className="wrap">
            <h2 id="cta-title">See the suite, then bring your team on.</h2>
            <p className="lead">
              Try Lumina Bronze in the browser, open a workspace on Flutics, migrate from Dolibarr, or plug in Agent
              Skills for manifests and MCP — same platform underneath.
            </p>
            <div className="hero-cta">
              <a className="btn on-dark" href={DEMO_URL}>
                Try the live demo
              </a>
              <a className="btn ghost-dark" href={LOGIN_URL}>
                Start your workspace
              </a>
            </div>
            <nav className="prospect-path on-dark" aria-label="Ways to get started">
              <Link to="/docs/dolibarr-migration">Migrate from Dolibarr</Link>
              <Link to="/docs/skills">Agent Skills</Link>
              <a href="#contact" onClick={() => setTopic(TOPICS[0])}>
                Talk to us
              </a>
            </nav>
          </div>
        </section>
      </main>

      <footer className="lfoot">
        <div className="wrap">
          <div className="lfoot-grid">
            <div>
              <a className="brand" href="#top" aria-label="Flutics home">
                <Brand />
              </a>
              <p className="fine">Your company’s digital hub for daily work, answers and AI help.</p>
            </div>
            <nav aria-label="Footer">
              {HASH_LINKS.filter(([href]) => href !== '#marketplace').map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
              <Link to="/docs">Docs</Link>
              <a href={DEMO_URL}>Live demo</a>
              <a href={MARKETPLACE_URL}>Marketplace</a>
              <a href={PUBLISHER_URL}>Publisher</a>
              <a href={LOGIN_URL}>Sign in</a>
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </nav>
          </div>
          <div className="lfoot-base">
            <span>© {new Date().getFullYear()} Flutics</span>
          </div>
        </div>
      </footer>
    </>
  );
}