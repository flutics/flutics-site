import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Brand } from '../brand/Logo';
import { CONTACT_EMAIL, DEMO_URL, LOGIN_URL, MARKETPLACE_URL, PUBLISHER_URL } from '../config';

export const LANDING_HASH_LINKS = [
  ['#templates', 'Internal apps'],
  ['#permissions', 'Permissions'],
  ['#hosting', 'Self-host'],
  ['#suite', 'Business Suite'],
  ['#resources', 'Resources'],
  ['#contact', 'Contact'],
] as const;

export const LEGACY_HOME_HASH: Record<string, string> = {
  apps: '/business-suite#apps',
  ai: '#permissions',
  platform: '#hosting',
  marketplace: '#resources',
  problems: '#top',
};

function scrollToHash(raw: string) {
  if (!raw || raw.length < 2) {
    window.scrollTo(0, 0);
    return;
  }
  let id = raw.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Malformed escape: use raw fragment.
  }
  const legacy = LEGACY_HOME_HASH[id];
  if (legacy) {
    if (legacy.startsWith('/')) {
      window.location.replace(legacy);
      return;
    }
    id = legacy.slice(1);
  }
  document.getElementById(id)?.scrollIntoView();
}

/** Scroll to the fragment on `/` or send legacy hashes to the right page/section. */
export function useLandingHashScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname !== '/') return;
    scrollToHash(hash);
  }, [pathname, hash]);
}

export function useSuiteHashScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname !== '/business-suite') return;
    scrollToHash(hash || '#top');
  }, [pathname, hash]);
}

type NavProps = { links?: readonly (readonly [string, string])[] };

function navTo(href: string, pathname: string) {
  if (href.startsWith('/') && !href.startsWith('/#')) {
    return href;
  }
  if (href.startsWith('#')) {
    if (pathname === '/') return { hash: href.slice(1) };
    if (pathname === '/business-suite' && href === '#suite') return { pathname: '/business-suite', hash: 'top' };
    return { pathname: '/', hash: href.slice(1) };
  }
  return href;
}

function NavItem({
  href,
  label,
  pathname,
  onNavigate,
}: {
  href: string;
  label: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  if (href.startsWith('/') && !href.startsWith('/#')) {
    return (
      <Link to={href} onClick={onNavigate}>
        {label}
      </Link>
    );
  }
  if (href.startsWith('#')) {
    return (
      <Link to={navTo(href, pathname)} onClick={onNavigate}>
        {label}
      </Link>
    );
  }
  return (
    <a href={href} onClick={onNavigate}>
      {label}
    </a>
  );
}

export function SiteHeader({ links = LANDING_HASH_LINKS }: NavProps) {
  const { pathname } = useLocation();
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
            <NavItem key={href + label} href={href} label={label} pathname={pathname} onNavigate={close} />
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
  ['#top', 'Overview'],
  ['#apps', 'Modules'],
  ['#suite-apps', 'Screenshots'],
  ['/docs/dolibarr-migration', 'Dolibarr'],
];

export function SuiteHeader() {
  return <SiteHeader links={SUITE_NAV} />;
}

export function SiteFooter({ links = LANDING_HASH_LINKS }: NavProps) {
  const { pathname } = useLocation();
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
              .filter(([href]) => href !== '#contact')
              .map(([href, label]) => (
                <NavItem key={href + label} href={href} label={label} pathname={pathname} />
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