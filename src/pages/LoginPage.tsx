import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brand } from '../brand/Logo';
import { DEMO_URL } from '../config';
import './login.css';

const HUB: [title: string, text: string][] = [
  ['Build internal apps', 'Manifest, Postgres and React — publish tools your team actually uses.'],
  ['Shared permissions', 'People and agents run the same declared queries and actions under row-level rules.'],
  ['Audit trail', 'Publishes, MCP calls, denials and data changes are recorded with who and when.'],
];

// Design skeleton: nothing is submitted anywhere. Real sign-in lives at LOGIN_URL.
export function LoginPage() {
  const [tried, setTried] = useState(false);
  useEffect(() => {
    const previous = document.title;
    document.title = 'Sign in · Flutics';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => {
      document.title = previous;
      robots.remove();
    };
  }, []);
  return (
    <div className="lg">
      <main className="lg-main">
        <Link to="/" className="lg-brand" aria-label="Flutics home">
          <Brand />
        </Link>
        <div className="lg-form">
          <h1>Sign in to your workspace</h1>
          <button type="button" className="lg-btn primary" onClick={() => setTried(true)}>
            Sign in with a passkey
          </button>
          <p className="lg-or">or use your company account</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
            }}
          >
            <label htmlFor="lg-email">Work email</label>
            <input id="lg-email" type="email" autoComplete="email" required />
            <button type="submit" className="lg-btn">
              Continue with SSO
            </button>
          </form>
          <p className="lg-note" role="status">
            {tried ? 'Sign-in isn’t connected in this preview.' : 'Design preview. Nothing you type is sent.'}{' '}
            <a href={DEMO_URL}>Open the demo</a>
          </p>
        </div>
      </main>

      <aside className="lg-side" aria-labelledby="lg-pitch">
        <h2 id="lg-pitch">Internal apps for your team and agents.</h2>
        <p>Self-host on Postgres, customize with manifests, and connect MCP when you are ready.</p>
        <ul>
          {HUB.map(([title, text]) => (
            <li key={title}>
              <b>{title}</b>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
