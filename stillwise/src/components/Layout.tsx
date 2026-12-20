import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to the quotation
      </a>

      <header className="site-header">
        <Link className="wordmark" to="/" aria-label="Timeless Wisdom Quotes — discover">
          Timeless Wisdom Quotes
        </Link>
        <nav className="site-nav" aria-label="Primary">
          <NavLink to="/" end>
            Discover
          </NavLink>
          <NavLink to="/favorites">Favorites</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
      </header>

      <main className="site-main" id="main">
        {children}
      </main>
    </div>
  );
}
