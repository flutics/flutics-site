import { useEffect, useState } from 'react';
import { Brand } from '../brand/Logo';
import { DEMO_URL, LOGIN_URL } from '../config';

const LINKS = [
  ['#apps', 'Apps'],
  ['#ai', 'AI assistants'],
  ['#it', 'For IT teams'],
];

const APPS = [
  {
    name: 'Sales',
    title: 'See every deal and who is on it.',
    text: 'Companies, deals and pipeline stages in one list. Add a deal, move it forward and see the owner at a glance.',
    image: '/screens/sales.png',
    alt: 'Sales app listing deals with company, stage, amount and owner',
  },
  {
    name: 'Inventory',
    title: 'Know what is short before it stops an order.',
    text: 'Stock on hand, reserved and available, with shortages flagged. Open a purchase order and receive the goods.',
    image: '/screens/inventory.png',
    alt: 'Inventory app showing stock levels with out of stock and below minimum warnings',
  },
  {
    name: 'Billing',
    title: 'Follow what has been billed and paid.',
    text: 'Invoices by customer with their status, total and amount paid.',
    image: '/screens/billing.png',
    alt: 'Billing app listing invoices with customer, status, total and amount paid',
  },
];

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
          <nav className="lnav-links" aria-label="Page">
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>
                {label}
              </a>
            ))}
          </nav>
          <div className="lnav-cta">
            <a className="signin" href={LOGIN_URL}>Sign in</a>
            <a className="btn primary" href={DEMO_URL} onClick={() => setOpen(false)}>
              Live demo
            </a>
          </div>
          <button className="menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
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
                Run sales, stock, billing and the rest of your daily work in one place, with AI that helps your team find
                answers and get things done.
              </p>
              <div className="hero-cta">
                <a className="btn on-dark" href={DEMO_URL}>
                  Open the live demo
                </a>
                <a className="btn ghost-dark" href="#apps">
                  See what’s inside
                </a>
              </div>
              <p className="hero-note">No account needed. The demo uses a sample company and stays in your browser.</p>
            </div>
            <div className="hero-frame">
              <img
                src="/screens/hero.png"
                width={1600}
                height={900}
                alt="Flutics workspace with the app menu on the left and the sales deals list open"
              />
            </div>
          </div>
        </section>

        <section className="section" id="apps" aria-labelledby="apps-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="apps-title">One place for the work your team already does.</h2>
              <p className="lead">
                Stop copying between spreadsheets and separate tools. Everyone signs in once, finds their apps in one
                menu and sees what they are allowed to see.
              </p>
            </div>
            {APPS.map((app) => (
              <article className="app-row" key={app.name}>
                <div>
                  <p className="app-name">{app.name}</p>
                  <h3>{app.title}</h3>
                  <p>{app.text}</p>
                </div>
                <img src={app.image} width={1310} height={655} alt={app.alt} loading="lazy" />
              </article>
            ))}
          </div>
        </section>

        <section className="section alt" id="ai" aria-labelledby="ai-title">
          <div className="wrap ai">
            <div>
              <h2 id="ai-title">AI that works with your team’s permissions.</h2>
              <p className="lead">
                Connect ChatGPT, Claude or Grok and ask for what you need in everyday words. The browser demo doesn’t
                include this connection.
              </p>
            </div>
            <dl>
              <div>
                <dt>Ask</dt>
                <dd>“Which items are short for open orders?” The assistant reads the same records your apps show.</dd>
              </div>
              <div>
                <dt>Act</dt>
                <dd>Have it draft a quote or prepare an update, using the actions your apps already offer.</dd>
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
        </section>

        <section className="section" id="it" aria-labelledby="it-title">
          <div className="wrap">
            <div className="section-head">
              <h2 id="it-title">What your IT team will want to know.</h2>
            </div>
            <div className="grid g3">
              <article className="card">
                <h3>Access</h3>
                <p>
                  Single sign-on, automatic user setup from your directory, roles and groups. Data rules are enforced in
                  the database.
                </p>
              </article>
              <article className="card">
                <h3>Hosting</h3>
                <p>
                  Self-host with Docker and Postgres, with no per-seat fee. A hosted Flutics Cloud is being planned.
                </p>
              </article>
              <article className="card">
                <h3>Your own apps</h3>
                <p>
                  Developers can build apps with the SDK and command-line tool, and connect assistants over MCP. Public
                  documentation isn’t available yet.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="cta-band" aria-labelledby="cta-title">
          <div className="wrap">
            <h2 id="cta-title">Look around a sample company.</h2>
            <p className="lead">
              Browse the sales, inventory and billing apps, change records, and reset whenever you want a clean sample
              again.
            </p>
            <div className="hero-cta">
              <a className="btn on-dark" href={DEMO_URL}>
                Open the live demo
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
              {LINKS.map(([href, label]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
              <a href={DEMO_URL}>Live demo</a>
              <a href={LOGIN_URL}>Sign in</a>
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
