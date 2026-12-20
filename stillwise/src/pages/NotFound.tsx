import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="page">
      <div className="empty-state">
        <h1>This page is not here</h1>
        <p>The address may be incomplete. There is always a quotation waiting on the discovery page.</p>
        <Link className="btn btn-primary" to="/">
          Discover wisdom
        </Link>
      </div>
    </div>
  );
}
