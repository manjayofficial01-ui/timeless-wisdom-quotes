import type { Author, Quote, Source } from '../types';

/** Text used for copying and sharing: quotation plus verified attribution. */
export function quoteShareText(quote: Quote, author: Author | null, source: Source | null): string {
  const lines = [`“${quote.text}”`, `— ${author?.name ?? 'Unknown'}`];
  if (source) {
    const bits = [source.workTitle];
    if (source.locator) bits.push(source.locator);
    lines.push(bits.join(', '));
  }
  return lines.join('\n');
}

export function quoteUrl(id: string): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/quote/${encodeURIComponent(id)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** Web Share API when available, otherwise a copy fallback. */
export async function shareQuote(options: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareOutcome> {
  const nav = navigator as Navigator & {
    share?: (data: ShareData) => Promise<void>;
    canShare?: (data: ShareData) => boolean;
  };
  if (typeof nav.share === 'function') {
    try {
      if (!nav.canShare || nav.canShare(options)) {
        await nav.share(options);
        return 'shared';
      }
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return 'failed';
    }
  }
  const copied = await copyToClipboard(`${options.text}\n${options.url}`);
  return copied ? 'copied' : 'failed';
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return iso;
  }
}

export function formatYearRange(birth: number | null, death: number | null): string {
  const fmt = (year: number) => (year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`);
  if (birth === null && death === null) return 'Dates uncertain';
  if (birth !== null && death !== null) return `${fmt(birth)} – ${fmt(death)}`;
  return birth !== null ? `b. ${fmt(birth)}` : `d. ${fmt(death ?? 0)}`;
}
