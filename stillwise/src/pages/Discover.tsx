import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { findAuthor, findQuote } from '../lib/catalog';
import { QuoteStage } from '../components/QuoteStage';

export function Discover() {
  const { catalog, currentQuoteId, next, busy, exhausted, clearFilters, dismissExhausted } =
    useApp();
  const [announcement, setAnnouncement] = useState('');
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleNext = useCallback(async () => {
    await next();
  }, [next]);

  useEffect(() => {
    if (!currentQuoteId) return;
    const quote = findQuote(catalog, currentQuoteId);
    const author = findAuthor(catalog, quote?.authorId);
    setAnnouncement(`New quotation by ${author?.name ?? 'an unknown author'}.`);
  }, [currentQuoteId, catalog]);

  // Keyboard: the right arrow moves forward. There is no way back by design.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        void handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext]);

  if (exhausted) {
    const filtered = exhausted.scope === 'filtered';
    return (
      <div className="page">
        <div className="exhausted">
          <h1>{filtered ? 'You have seen everything in this selection' : 'You have explored every available thought'}</h1>
          <p>
            {filtered
              ? `${exhausted.remaining} unseen ${exhausted.remaining === 1 ? 'quotation remains' : 'quotations remain'} outside your current filters.`
              : 'New wisdom will be added over time. Until then, perhaps revisit the words you chose to keep.'}
          </p>
          <div className="actions">
            {filtered ? (
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  clearFilters();
                  dismissExhausted();
                }}
              >
                Explore all wisdom
              </button>
            ) : null}
            <Link className="btn btn-outline" to="/favorites">
              Visit Favorites
            </Link>
            <button className="btn" type="button" onClick={dismissExhausted}>
              Back to the quotation
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuoteId) {
    return (
      <div className="page">
        <div className="empty-state">
          <h1>Nothing to show just yet</h1>
          <p>The collection is being prepared. Please try again in a moment.</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="page"
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (dx < -70 && Math.abs(dy) < 60) void handleNext();
      }}
    >
      <QuoteStage
        quoteId={currentQuoteId}
        announcement={announcement}
        onNext={handleNext}
        nextBusy={busy}
        nextLabel={busy ? 'Finding something new…' : 'Next wisdom'}
      />
    </div>
  );
}
