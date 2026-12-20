import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findAuthorBySlug, findSource } from '../lib/catalog';
import { isDiscoverable } from '../lib/engine';
import { formatYearRange } from '../lib/format';
import { toSingleLine } from '../lib/text';

export function AuthorView() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { catalog, openQuote } = useApp();
  const author = slug ? findAuthorBySlug(catalog, slug) : null;

  if (!author) {
    return (
      <div className="page">
        <div className="empty-state">
          <h1>Author not found</h1>
          <p>This author has not been added to the reviewed collection.</p>
          <Link className="btn btn-primary" to="/">
            Discover wisdom
          </Link>
        </div>
      </div>
    );
  }

  const quotes = catalog.quotes.filter((q) => q.authorId === author.id && isDiscoverable(q));

  return (
    <div className="page">
      <div className="page-head">
        <p className="eyebrow">Author</p>
        <h1>{author.name}</h1>
        <p>{author.biography}</p>
      </div>

      <section className="panel" aria-label="Author context">
        <dl className="meta-list">
          <dt>Life</dt>
          <dd>{formatYearRange(author.birthYear, author.deathYear)}</dd>
          <dt>Region</dt>
          <dd>{author.region}</dd>
          <dt>Tradition</dt>
          <dd>{author.tradition}</dd>
          <dt>Period</dt>
          <dd>{author.era.replace('_', ' ')}</dd>
        </dl>
        <hr className="divider" />
        <h3>Cultural context</h3>
        <p>{author.culturalContext}</p>
        <a href={author.sourceUrl} target="_blank" rel="noreferrer noopener">
          Reference record <ExternalLink className="icon" aria-hidden="true" style={{ width: 14, height: 14 }} />
        </a>
      </section>

      <section style={{ marginTop: 28 }}>
        <h2>{quotes.length} {quotes.length === 1 ? 'quotation' : 'quotations'} in this collection</h2>
        <p className="field-hint">
          Opening one here marks it as read, so it will not later appear as a new discovery.
        </p>
        <ul className="saved-list">
          {quotes.map((quote) => {
            const source = findSource(catalog, quote.sourceId);
            return (
              <li className="saved-item" key={quote.id}>
                <button
                  className="saved-button"
                  type="button"
                  onClick={async () => {
                    await openQuote(quote.id, 'author');
                    navigate(`/quote/${quote.id}?from=author`);
                  }}
                >
                  <span className="saved-quote">“{toSingleLine(quote.text, 34)}”</span>
                  <span className="saved-meta">
                    <span>{source?.workTitle ?? 'Source unavailable'}</span>
                    <span>{source?.locator}</span>
                    {source?.translator ? <span>translated by {source.translator}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {quotes.length === 0 ? (
          <p className="field-hint">No published quotations from this author are available yet.</p>
        ) : null}
      </section>
    </div>
  );
}
