import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Download, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findAuthor, findQuote } from '../lib/catalog';
import { copyToClipboard, formatDate, quoteShareText } from '../lib/format';
import { toSingleLine } from '../lib/text';
import { useToast } from '../components/Toast';

type Sort = 'recent' | 'author';

export function Favorites() {
  const { catalog, favorites, toggleFavorite, openQuote, exportData } = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<Sort>('recent');

  const saved = useMemo(() => {
    return favorites
      .map((record) => {
        const quote = findQuote(catalog, record.quoteId);
        if (!quote) return null;
        return { record, quote, author: findAuthor(catalog, quote.authorId) };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [favorites, catalog]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return saved
      .filter(({ quote, author }) => {
        if (category !== 'all' && !quote.categoryIds.includes(category)) return false;
        if (!needle) return true;
        return (
          quote.text.toLowerCase().includes(needle) ||
          (author?.name.toLowerCase().includes(needle) ?? false)
        );
      })
      .sort((a, b) => {
        if (sort === 'author') {
          return (a.author?.name ?? '').localeCompare(b.author?.name ?? '');
        }
        return b.record.savedAt.localeCompare(a.record.savedAt);
      });
  }, [saved, query, category, sort]);

  const exportLibrary = async () => {
    const bundle = await exportData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `timeless-wisdom-quotes-library-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.push('Library exported.');
  };

  if (saved.length === 0) {
    return (
      <div className="page">
        <div className="page-head">
          <p className="eyebrow">Favorites</p>
          <h1>Your library is empty</h1>
          <p>
            Quotations you save while reading live here, on this device. Nothing is required of you —
            save only what you want to keep.
          </p>
        </div>
        <div className="empty-state panel">
          <h2>Nothing kept yet</h2>
          <p>When a quotation stays with you, press Save. It will wait for you here.</p>
          <Link className="btn btn-primary" to="/">
            Return to discovery
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">Favorites</p>
        <h1>Saved wisdom</h1>
        <p>
          {saved.length} {saved.length === 1 ? 'quotation' : 'quotations'} kept. Removing one never
          returns it to discovery.
        </p>
      </div>

      <div className="panel">
        <div className="field">
          <label htmlFor="favorites-search">Search text or author</label>
          <input
            id="favorites-search"
            type="text"
            value={query}
            placeholder="e.g. courage, Dickinson"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="row">
          <div className="field" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label htmlFor="favorites-category">Category</label>
            <select
              id="favorites-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {catalog.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label htmlFor="favorites-sort">Sort</label>
            <select
              id="favorites-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
            >
              <option value="recent">Recently saved</option>
              <option value="author">Author name</option>
            </select>
          </div>
        </div>
      </div>

      <div className="row" style={{ margin: '18px 0 6px' }}>
        <span className="field-hint">
          Showing {visible.length} of {saved.length}
        </span>
        <span className="spacer" />
        <button className="btn" type="button" onClick={exportLibrary}>
          <Download className="icon" aria-hidden="true" />
          Export library
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state panel">
          <h2>No matches</h2>
          <p>Try a different word, or clear the category filter.</p>
          <button
            className="btn btn-outline"
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
          >
            Reset search
          </button>
        </div>
      ) : (
        <ul className="saved-list">
          {visible.map(({ record, quote, author }) => (
            <li className="saved-item" key={record.id}>
              <button
                className="saved-button"
                type="button"
                onClick={async () => {
                  await openQuote(quote.id, 'favorites');
                  navigate(`/quote/${quote.id}`);
                }}
              >
                <span className="saved-quote">{toSingleLine(quote.text, 40)}</span>
                <span className="saved-meta">
                  <span className="author">{author?.name ?? 'Unknown'}</span>
                  <span>Saved {formatDate(record.savedAt)}</span>
                </span>
              </button>
              <div className="actions" style={{ justifyContent: 'flex-start', paddingBottom: 14 }}>
                <button
                  className="btn btn-icon"
                  type="button"
                  onClick={async () => {
                    const ok = await copyToClipboard(quoteShareText(quote, author, null));
                    toast.push(ok ? 'Copied.' : 'Copying is not available in this browser.');
                  }}
                  aria-label={`Copy the quotation by ${author?.name ?? 'this author'}`}
                >
                  <Copy className="icon" aria-hidden="true" />
                </button>
                <button
                  className="btn btn-icon"
                  type="button"
                  onClick={async () => {
                    await toggleFavorite(quote.id);
                    toast.push('Removed from your library.', {
                      label: 'Undo',
                      onClick: () => void toggleFavorite(quote.id)
                    });
                  }}
                  aria-label={`Remove the quotation by ${author?.name ?? 'this author'}`}
                >
                  <Trash2 className="icon" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
