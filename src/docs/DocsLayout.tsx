import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Brand } from '../brand/Logo';
import { CORE_REPO_URL, DEMO_URL } from '../config';
import { DOC_PAGES } from './nav';
import './docs.css';

export function DocsLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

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
    if (location.hash) {
      let id = location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Malformed escape: fall back to the raw fragment.
      }
      document.getElementById(id)?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  return (
    <>
      <a className="skip" href="#docs-main">
        Skip to content
      </a>
      <header className={`lnav docs-nav${scrolled ? ' on' : ''}${open ? ' open' : ''}`}>
        <div className="wrap">
          <Link className="brand" to="/" onClick={() => setOpen(false)} aria-label="Flutics home">
            <Brand />
          </Link>
          <span className="docs-badge">Docs</span>
          <nav className="lnav-links docs-top-links" id="docs-menu" aria-label="Docs header">
            <Link to="/" onClick={() => setOpen(false)}>
              Home
            </Link>
            <a href={CORE_REPO_URL} rel="noopener noreferrer">
              GitHub
            </a>
            <a href={DEMO_URL}>Live demo</a>
          </nav>
          <button
            ref={menuBtnRef}
            type="button"
            className="menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="docs-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <div className="docs-shell wrap">
        <nav className="docs-sidebar" aria-label="Documentation">
          <details className="docs-sidebar-mobile">
            <summary>On this site</summary>
            <ul className="docs-side-list">
              {DOC_PAGES.map((p) => (
                <li key={p.path}>
                  <NavLink
                    to={p.path}
                    end={p.path === '/docs'}
                    className={({ isActive }) => (isActive ? 'active' : undefined)}
                    onClick={() => setOpen(false)}
                  >
                    {p.navLabel}
                  </NavLink>
                </li>
              ))}
            </ul>
          </details>
          <ul className="docs-side-list docs-side-desktop">
            {DOC_PAGES.map((p) => (
              <li key={p.path}>
                <NavLink
                  to={p.path}
                  end={p.path === '/docs'}
                  className={({ isActive }) => (isActive ? 'active' : undefined)}
                >
                  {p.navLabel}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main id="docs-main" className="docs-main">
          <Outlet />
        </main>
      </div>
    </>
  );
}