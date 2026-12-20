import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, NotebookPen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findAuthor, findQuote } from '../lib/catalog';
import { QuoteStage } from '../components/QuoteStage';
import { useToast } from '../components/Toast';

export function QuoteView() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { catalog, next, busy, isFavorite, notes, saveNote, openQuote } = useApp();
  const toast = useToast();
  const [note, setNote] = useState('');

  const quote = findQuote(catalog, id);
  const author = findAuthor(catalog, quote?.authorId);
  const from = params.get('from');
  const saved = id ? isFavorite(id) : false;

  useEffect(() => {
    if (id) setNote(notes[id] ?? '');
  }, [id, notes]);

  useEffect(() => {
    if (id && from === 'author') void openQuote(id, 'author');
  }, [id, from, openQuote]);

  if (!quote) {
    return (
      <div className="page">
        <div className="empty-state">
          <h1>This thought was not found</h1>
          <p>The link may be out of date, or the quotation may have been archived.</p>
          <Link className="btn btn-primary" to="/">
            Discover wisdom
          </Link>
        </div>
      </div>
    );
  }

  const discoverAnother = async () => {
    await next();
    navigate('/');
  };

  return (
    <div className="page">
      <div className="row" style={{ marginBottom: 10 }}>
        <Link className="btn btn-icon" to={from === 'favorites' ? '/favorites' : '/'}>
          <ArrowLeft className="icon" aria-hidden="true" />
          {from === 'favorites' ? 'Back to Favorites' : 'Discover'}
        </Link>
        <span className="spacer" />
        <span className="field-hint">Shared thought</span>
      </div>

      <QuoteStage
        quoteId={quote.id}
        announcement={`Quotation by ${author?.name ?? 'an unknown author'}.`}
        showNext={false}
      />

      <div className="next-row" style={{ marginTop: 28 }}>
        <button className="btn btn-primary" type="button" onClick={discoverAnother} disabled={busy}>
          Discover another
          <ArrowLeft className="icon" aria-hidden="true" style={{ transform: 'rotate(180deg)' }} />
        </button>
      </div>

      {saved ? (
        <section className="panel note-editor" style={{ marginTop: 34 }} aria-labelledby="note-heading">
          <h2 id="note-heading">
            <NotebookPen className="icon" aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Your reflection
          </h2>
          <p className="field-hint">Private to this device. Optional, and never shared.</p>
          <div className="field">
            <label htmlFor="reflection" className="sr-only">
              Reflection on this quotation
            </label>
            <textarea
              id="reflection"
              value={note}
              placeholder="What does this stay with you for?"
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <button
            className="btn btn-outline"
            type="button"
            onClick={async () => {
              await saveNote(quote.id, note);
              toast.push(note.trim() ? 'Reflection saved.' : 'Reflection removed.');
            }}
          >
            Save reflection
          </button>
        </section>
      ) : null}

      <p className="field-hint" style={{ textAlign: 'center', marginTop: 22 }}>
        Opening a shared link does not count as a new discovery.
      </p>
    </div>
  );
}
