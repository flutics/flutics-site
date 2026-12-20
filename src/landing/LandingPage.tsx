import { useEffect, useRef, useState } from 'react';
import { Brand } from '../brand/Logo';
import {
  CONTACT_EMAIL,
  DEMO_URL,
  LOGIN_URL,
  MARKETPLACE_URL,
  PUBLISHER_URL,
  REPO_URL,
} from '../config';
import { Contact, TOPICS } from './Contact';

const LINKS = [
  ['#apps', 'Apps'],
  ['#ai', 'AI assistants'],
  ['#platform', 'Platform'],
  ['#marketplace', 'Marketplace'],
  ['#resources', 'Resources'],
  ['#contact', 'Contact'],
];

const SUITE_MODULES = [
  { name: 'Command Center', text: 'Orders, stock, cash and alerts in one dashboard.' },
  { name: 'Sales & CRM', text: 'Companies, contacts, deals, quotes and orders. Export lists to Excel-safe CSV.' },
  { name: 'Billing', text: 'Invoices and payments on the sale. Printable A4 PDF documents and Excel-safe CSV export.' },
  {
    name: 'Inventory & Purchasing',
    text: 'Stock, reservations and purchase orders. Export lists to Excel-safe CSV.',
  },
  { name: 'Shipping', text: 'Shipments and delivery status on the order.' },
  { name: 'Production', text: 'Build and assembly work tied to orders and stock.' },
  { name: 'Inbox', text: 'Customer conversations next to the record they belong to.' },
  { name: 'Import', text: 'Spreadsheet import with Dolibarr CSV migration templates.' },
  { name: 'Roadmap', text: 'Plans and priorities, kept next to the work.' },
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

// Public documentation does not exist yet, so these ask us for it.
const GUIDES = [
  { name: 'Self-hosting', text: 'Run Flutics on your own server with Docker and Postgres.', topic: TOPICS[1] },
  { name: 'SDK and command-line tool', text: 'Build, preview and publish your own apps.', topic: TOPICS[2] },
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
    if (!raw || raw.length < 2) return;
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
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>
                {label}
              </a>
            ))}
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
                between, with AI that helps your team find answers and get things done.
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
              <h2 id="platform-title">Built for the people who run it.</h2>
              <p className="lead">
                For IT and development teams: Flutics runs your apps, sign-in, permissions and history on Postgres, so
                you can extend it without building those parts again.
              </p>
            </div>
            <div className="tech-grid">
              <article className="card tech-item">
                <h3>Your own apps</h3>
                <p>
                  Tables, parameterized SQL queries, actions, and data-sharing contracts in a YAML manifest, plus a
                  small React UI. Apps run in sandboxed iframes on a separate origin, inside one catalog with tabs and a
                  command palette.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Postgres and row-level security</h3>
                <p>
                  Each app gets its own schema and database role. Every query runs as the signed-in user. Policies use
                  the current user and group membership. A bug in a screen cannot return rows the policy forbids.
                </p>
              </article>
              <article className="card tech-item">
                <h3>RBAC, SSO and SCIM</h3>
                <p>
                  Workspace roles (Owner, Admin, Builder, Member, Viewer) plus custom roles bound to groups. OpenID
                  Connect with PKCE, optional “require SSO”, and SCIM provisioning from a directory such as Entra ID or
                  Okta.
                </p>
              </article>
              <article className="card tech-item">
                <h3>Self-host with Docker</h3>
                <p>
                  A Go server and Postgres, typically one container in front of your database. There is no per-seat fee
                  to self-host. Hosted Flutics Cloud is being planned.
                </p>
              </article>
              <article className="card tech-item">
                <h3>SDK and CLI</h3>
                <p>
                  An SDK for the React screens, and a CLI to log in, scaffold an app, publish with a dry-run, and run
                  queries. Each publish can record the git commit, branch and origin. A skill file teaches coding agents
                  how to build apps.
                </p>
              </article>
              <article className="card tech-item">
                <h3>MCP, events and contracts</h3>
                <p>
                  Each organization serves MCP at <code>https://&lt;org&gt;.flutics.com/mcp</code>. Apps share data only through versioned view and action contracts —
                  never by joining another app’s tables. Publishes and actions land in an event log; outbound webhooks
                  are signed. BI stays with your own queries on Postgres, not a separate reporting product.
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
              <p className="lead">Try the demo and read the source of this site today. Guides aren’t public yet, so ask and we’ll send what you need.</p>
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
                <a href={REPO_URL}>
                  <strong>Website source</strong>
                  <span>This site, the sample apps and the in-browser demo backend. The Flutics shell is included only as a build.</span>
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
              {LINKS.filter(([href]) => href !== '#marketplace').map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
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