import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Privacy() {
  const { catalog } = useApp();

  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">Privacy</p>
        <h1>Your reading stays yours</h1>
        <p>
          Timeless Wisdom Quotes is local-first. In this build, everything is stored in your browser on this
          device. Nothing is sent to a server, and there is no analytics or advertising.
        </p>
      </div>

      <section className="panel">
        <h2>What is stored</h2>
        <ul>
          <li>A persistent anonymous identifier, generated on this device.</li>
          <li>The canonical ID of every quotation you have been shown, so none is repeated.</li>
          <li>Quotations you save, with their save dates.</li>
          <li>Reading preferences and any private reflection notes you write.</li>
        </ul>
        <p className="field-hint">
          Your mood choice is not stored unless you enable “Remember my mood choice” in Settings.
          Even then it lasts only for the browser session.
        </p>
      </section>

      <section className="panel">
        <h2>What is not stored</h2>
        <ul>
          <li>No account, email address, name or password is required.</li>
          <li>No reading history is sold, shared or used for advertising.</li>
          <li>No location permission is requested.</li>
          <li>No third-party tracking scripts are loaded.</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Your controls</h2>
        <p>
          Export everything from <Link to="/settings">Settings</Link>, or erase all local data
          there. Clearing this site's browser data also removes your guest history and favorites.
          If you erase them, they cannot be recovered.
        </p>
        <p className="field-hint">
          Optional cross-device sign-in and cloud sync are not configured in this local build. If
          they are added later, they will require explicit consent and a clear migration of your
          guest history.
        </p>
      </section>

      <section className="panel">
        <h2>Content and attribution</h2>
        <p>
          The {catalog.quotes.length} quotations in this demonstration collection come from
          public-domain editions, each with a recorded source. Attribution and rights notes are
          shown in the editorial dashboard and on each reading view.
        </p>
      </section>
    </div>
  );
}
