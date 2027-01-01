import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Brand } from '../brand/Logo';
import { CONTACT_EMAIL, DEMO_URL, LOGIN_URL, MARKETPLACE_URL, PUBLISHER_URL } from '../config';

export const LANDING_HASH_LINKS = [
  ['/#templates', 'Internal apps'],
  ['/#permissions', 'Permissions'],
  ['/#hosting', 'Self-host'],
  ['/#suite', 'Business Suite'],
  ['/#resources', 'Resources'],
  ['/#contact', 'Contact'],
] as const;

/** Sections that moved when the landing page was reordered. */
const LEGACY_HOME_HASH: Record<string, string> = {
  apps: '/business-suite#apps',
  ai: '/#permissions',
  platform: '/#hosting',
  marketplace: '/#hosting',
  problems: '/#top',
};

/** Scroll to the URL fragment on load and on every in-app link click. */
export function useHashScroll() {
  const { pathname, hash, key } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // Malformed escape: use the raw fragment.
    }
    const moved = pathname === '/' ? LEGACY_HOME_HASH[id] : undefined;
    if (moved) {
      navigate(moved, { replace: true });
      return;
    }
    if (id) document.getElementById(id)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, key, navigate]);
}

type NavProps = { links?: readonly (readonly [string, string])[] };

export function SiteHeader({ links = LANDING_HASH_LINKS }: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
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

  const close = () => setOpen(false);

  return (
    <header className={`lnav${scrolled ? ' on' : ''}${open ? ' open' : ''}`}>
      <div className="wrap">
        <Link className="brand" to="/" onClick={close} aria-label="Flutics home">
          <Brand />
        </Link>
        <nav className="lnav-links" id="lnav-menu" aria-label="Primary">
          {links.map(([href, label]) => (
            <Link key={href} to={href} onClick={close}>
              {label}
            </Link>
          ))}
          <Link to="/docs" onClick={close}>
            Docs
          </Link>
        </nav>
        <div className="lnav-cta">
          <a className="signin" href={LOGIN_URL}>
            Sign in
          </a>
          <a className="btn primary" href={DEMO_URL} onClick={close}>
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
  );
}

const SUITE_NAV: readonly (readonly [string, string])[] = [
  ['/business-suite#top', 'Overview'],
  ['/business-suite#apps', 'Modules'],
  ['/business-suite#suite-apps', 'Screenshots'],
  ['/docs/dolibarr-migration', 'Dolibarr'],
];

export function SuiteHeader() {
  return <SiteHeader links={SUITE_NAV} />;
}

export function SiteFooter({ links = LANDING_HASH_LINKS }: NavProps) {
  return (
    <footer className="lfoot">
      <div className="wrap">
        <div className="lfoot-grid">
          <div>
            <Link className="brand" to="/" aria-label="Flutics home">
              <Brand />
            </Link>
            <p className="fine">Internal business apps for your team and your AI agents.</p>
          </div>
          <nav aria-label="Footer">
            {links
              .filter(([href]) => href !== '/#contact')
              .map(([href, label]) => (
                <Link key={href} to={href}>
                  {label}
                </Link>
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
  );
}