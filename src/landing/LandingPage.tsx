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
  { name: 'Command Center', text: 'Orders, stock, cash and alerts in one dashboard.' },
  {
    name: 'Sales & CRM',
    text: 'Companies, contacts, leads and pipeline; quotes convert to sales orders. Export lists to Excel-safe CSV.',
  },
  {
    name: 'Billing & Finance',
    text: 'Invoices, recurring billing and credit notes, cashflow and aging, overdue reminders. Supplier bills match against purchase orders and receipts (3-way match), and bank statements reconcile from CSV or OFX. Printable A4 PDF and Excel-safe CSV.',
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
    text: 'Migrate from Dolibarr with clean CSV import: companies, contacts, products, opening stock, suppliers, quotes, sales orders, invoices and supplier bills.',
  },
];

const APPS = [
  {
    name: 'Sales',
    title: 'From first contact to a delivered order.',
    text: 'Keep companies, contacts and the pipeline together, so anyone can answer a customer without asking around.',
    points: ['Deals by stage, amount and owner', 'Catalog, quotes and orders', 'Order status that follows the real work'],
    image: '/screens/pipeline.png',
    alt: 'Sales app listing deals with company, stage, amount and owner',
  },
  {
    name: 'Inventory',
    title: 'Know what is short before it stops an order.',
    text: 'See what you can really promise: stock on hand minus what is already reserved.',
    points: ['One alert per item, with no duplicates', 'Purchase drafts for the preferred supplier, approved by a person', 'Received goods update stock'],
    image: '/screens/inventory.png',
    alt: 'Inventory app showing stock levels with out of stock and below minimum warnings',
  },
  {
    name: 'Billing',
    title: 'Invoices that know the order behind them.',
    text: 'Billed and paid amounts sit next to the sale, so finance and sales read the same numbers.',
    points: ['Invoice all or part of an order', 'Installments and recorded payments', 'Your company’s currency and formats'],
    image: '/screens/billing.png',
    alt: 'Billing app showing one invoice with its lines and installment payments',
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
                The Business Suite covers order-to-cash in one workspace: sales, stock, billing and the handoffs in
                between, with AI that helps your team find answers and get things done — on an open platform where every
                screen and workflow can be customized or extended by your team or your AI agents.
              </p>
              <div className="hero-cta">
                <a className="btn on-dark" href={DEMO_URL}>
                  Open the live demo
                </a>
                <a className="btn ghost-dark" href="#contact" onClick={() => setTopic(TOPICS[0])}>
                  Talk to us
                </a>
              </div>
              <p className="hero-note">No account needed. The demo uses a sample company and stays in your browser.</p>
            </div>
            <div className="hero-frame">
              <img
                src="/screens/workspace.png"
                width={1600}
                height={900}
                alt="Flutics workspace home with the app menu and Sales, Inventory and Billing apps"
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
              <h2 id="apps-title">Business Suite: order-to-cash in one place.</h2>
              <p className="lead">
                The modules share the same sign-in and records. Turn on what you need; sales, stock and billing read and
                update the same orders and invoices. Access is controlled by workspace groups and permissions.
              </p>
            </div>
            <ul className="suite-grid">
              {SUITE_MODULES.map((m) => (
                <li key={m.name} className="suite-module">
                  <h3>{m.name}</h3>
                  <p>{m.text}</p>
                </li>
              ))}
            </ul>
            <p className="demo-note">
              Screenshots below are from the browser demo. It includes Sales, Inventory and Billing only; the other
              modules are not in the demo.
            </p>
            {APPS.map((app) => (
              <article className="app-row" key={app.name}>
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
                <img src={app.image} width={1600} height={1000} alt={app.alt} loading="lazy" />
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
                  changes need <code>--force</code>; semver rules and CI tokens are documented in the CLI skill.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Agent skills</h3>
                <p>
                  Three official skills for Claude Code, Cursor, and Codex: app builder, cross-app wiring, and CLI publish —
                  plain Markdown in the core repo’s <code>skills/</code> folder.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Row-level security</h3>
                <p>
                  Each app gets its own schema and database role. Every query runs as the signed-in user; policies use{' '}
                  <code>current_user_id()</code> and <code>has_group</code>. Screens cannot bypass RLS.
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
                  <span>The workspace with Sales, Inventory and Billing, running in your browser.</span>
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

        <Contact topic={topic} onTopic={setTopic} />

        <section className="cta-band" aria-labelledby="cta-title">
          <div className="wrap">
            <h2 id="cta-title">Look around a sample company.</h2>
            <p className="lead">
              Browse Sales, Inventory and Billing in the demo, change records, and reset whenever you want a clean sample
              again.
            </p>
            <div className="hero-cta">
              <a className="btn on-dark" href={DEMO_URL}>
                Open the live demo
              </a>
              <a className="btn ghost-dark" href="#contact" onClick={() => setTopic(TOPICS[0])}>
                Talk to us
              </a>
            </div>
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