import { useEffect, useState } from 'react';
import type { Artwork } from '../types';

/**
 * The image supports the quotation and never competes with it.
 * If it fails to load, the reading experience falls back to a calm
 * typographic panel — never a broken image icon.
 */
export function ArtworkFigure({
  artwork,
  priority = false
}: {
  artwork: Artwork | null;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [artwork?.assetUrl]);

  if (!artwork) {
    return (
      <div className="quote-image-wrap" data-fallback="true">
        <span className="image-fallback">Timeless Wisdom Quotes</span>
      </div>
    );
  }

  return (
    <div className="quote-image-wrap" data-fallback={failed ? 'true' : 'false'}>
      {failed ? (
        <span className="image-fallback">Timeless Wisdom Quotes</span>
      ) : (
        <img
          className="quote-image"
          src={artwork.assetUrl}
          alt={artwork.altText}
          data-loaded={loaded ? 'true' : 'false'}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ objectPosition: `${artwork.focalPoint.x * 100}% ${artwork.focalPoint.y * 100}%` }}
        />
      )}
    </div>
  );
}
