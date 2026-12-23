import { Link, useLocation } from 'react-router-dom';
import { docNeighbors } from './nav';

export function DocPager() {
  const { pathname } = useLocation();
  const { prev, next } = docNeighbors(pathname);
  if (!prev && !next) return null;
  return (
    <nav className="docs-pager" aria-label="Adjacent pages">
      {prev ? (
        <Link className="docs-pager-prev" to={prev.path}>
          <span className="docs-pager-dir">Previous</span>
          <span className="docs-pager-title">{prev.navLabel}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link className="docs-pager-next" to={next.path}>
          <span className="docs-pager-dir">Next</span>
          <span className="docs-pager-title">{next.navLabel}</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}