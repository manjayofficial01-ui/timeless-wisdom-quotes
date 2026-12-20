import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy, Heart, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { categoryNames, findArtwork, findAuthor, findQuote, findSource } from '../lib/catalog';
import { copyToClipboard, quoteShareText, quoteUrl, shareQuote } from '../lib/format';
import { isVerse } from '../lib/text';
import { ArtworkFigure } from './ArtworkFigure';
import { TranslationControl } from './TranslationControl';
import { useToast } from './Toast';

interface QuoteStageProps {
  quoteId: string;
  announcement?: string;
  onNext?: () => void;
  nextBusy?: boolean;
  nextLabel?: string;
  showNext?: boolean;
  children?: React.ReactNode;
}

/**
 * The primary reading experience: image, quotation, attribution, actions and
 * a single forward control. There is deliberately no previous-quote control.
 */
export function QuoteStage({
  quoteId,
  announcement,
  onNext,
  nextBusy = false,
  nextLabel = 'Next wisdom',
  showNext = true,
  children
}: QuoteStageProps) {
  const { catalog, isFavorite, toggleFavorite } = useApp();
  const toast = useToast();
  const [pulse, setPulse] = useState(false);

  const quote = findQuote(catalog, quoteId);
  const author = findAuthor(catalog, quote?.authorId);
  const source = findSource(catalog, quote?.sourceId);
  const artwork = findArtwork(catalog, quote?.imageId);
  const saved = isFavorite(quoteId);

  useEffect(() => {
    setPulse(false);
  }, [quoteId]);

  if (!quote) {
    return (
      <div className="error-state">
        <h2>This thought is no longer available</h2>
        <p>It may have been archived by the editorial team.</p>
        <Link className="btn btn-outline" to="/">
          Return to discovery
        </Link>
      </div>
    );
  }

  const shareText = quoteShareText(quote, author, source);

  const onSave = async () => {
    const nowSaved = await toggleFavorite(quote.id);
    setPulse(true);
    window.setTimeout(() => setPulse(false), 320);
    if (nowSaved) {
      toast.push('Saved to your library.');
    } else {
      toast.push('Removed from your library.', {
        label: 'Undo',
        onClick: () => void toggleFavorite(quote.id)
      });
    }
  };

  const onCopy = async () => {
    const ok = await copyToClipboard(shareText);
    toast.push(ok ? 'Copied.' : 'Copying is not available in this browser.');
  };

  const onShare = async () => {
    const outcome = await shareQuote({
      title: 'Timeless Wisdom Quotes',
      text: shareText,
      url: quoteUrl(quote.id)
    });
    if (outcome === 'copied') toast.push('Link and quotation copied.');
    else if (outcome === 'failed') toast.push('Sharing was cancelled.');
  };

  return (
    <div className="stage">
      {announcement ? (
        <p className="sr-only" role="status">
          {announcement}
        </p>
      ) : null}

      <figure className="quote-figure stage-fade" key={quote.id}>
        <ArtworkFigure artwork={artwork} priority />
        <blockquote className="quote-text" data-verse={isVerse(quote.text)} cite={source?.referenceUrl}>
          {quote.text}
        </blockquote>
        <figcaption className="quote-attribution">
          {author ? (
            <Link className="quote-author" to={`/author/${author.slug}`}>
              {author.name}
            </Link>
          ) : (
            <span className="quote-author">Unknown</span>
          )}
          {source ? (
            <span className="quote-source">
              {source.workTitle}
              {source.locator ? `, ${source.locator}` : ''}
              {source.translator ? ` · translated by ${source.translator}` : ''}
            </span>
          ) : null}
          {quote.contextNote ? <span className="quote-note">{quote.contextNote}</span> : null}
          <span className="quote-rule" aria-hidden="true" />
          <span className="quote-categories">{categoryNames(catalog, quote.categoryIds).join(' · ')}</span>
        </figcaption>
      </figure>

      <div className="actions">
        <TranslationControl quoteId={quote.id} text={quote.text} />
        <button className="btn" type="button" onClick={onCopy}>
          <Copy className="icon" aria-hidden="true" />
          Copy
        </button>
        <button className="btn" type="button" onClick={onShare}>
          <Share2 className="icon" aria-hidden="true" />
          Share
        </button>
        <button
          className="btn btn-save"
          type="button"
          aria-pressed={saved}
          data-pulse={pulse ? 'true' : 'false'}
          onClick={onSave}
        >
          <Heart className="icon" aria-hidden="true" />
          {saved ? 'Saved' : 'Save'}
        </button>
        {children}
      </div>

      {showNext && onNext ? (
        <div className="next-row">
          <button className="btn btn-primary" type="button" onClick={onNext} disabled={nextBusy}>
            {nextLabel}
            <ArrowRight className="icon" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
