import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Login() {
  const { exportData } = useApp();

  const exportAll = async () => {
    const bundle = await exportData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timeless-wisdom-quotes-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">Optional sign-in</p>
        <h1>No account needed</h1>
        <p>
          Timeless Wisdom Quotes opens straight into a quotation. Sign-in is optional and only exists to sync
          your library between devices.
        </p>
      </div>

      <section className="panel">
        <h2>Cloud sync is not configured</h2>
        <p>
          This local build stores your history, favorites and preferences in this browser. Email
          magic-link sign-in, Google sign-in and cross-device sync require a configured backend and
          have not been enabled here. Nothing is deferred silently — you can keep using every
          reading feature without them.
        </p>
        <p className="field-hint">
          When a backend is configured, signing in will merge the guest history into the account
          without introducing duplicates and without resetting anything.
        </p>
      </section>

      <section className="panel">
        <h2>Take your library with you</h2>
        <p>You can export your data as JSON at any time.</p>
        <button className="btn btn-outline" type="button" onClick={exportAll}>
          <Download className="icon" aria-hidden="true" />
          Export my data
        </button>
      </section>

      <p className="field-hint" style={{ marginTop: 20 }}>
        More detail on the <Link to="/privacy">privacy page</Link>.
      </p>
    </div>
  );
}
