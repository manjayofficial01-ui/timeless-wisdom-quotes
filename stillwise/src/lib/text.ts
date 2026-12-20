/** Text utilities: normalisation, duplicate detection and canvas wrapping. */

const DIACRITICS = /[\u0300-\u036f]/g;

/**
 * Normalise a quotation for comparison: strip diacritics, casing, punctuation
 * and whitespace so that "Hope is the thing with feathers" and
 * "hope is the thing, with feathers!" compare as identical.
 */
export function normalizeForMatch(text: string): string {
  return text
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201F]/g, '"')
    .replace(/[\u2013\u2014\-]/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

function tokenSet(text: string): Set<string> {
  return new Set(normalizeForMatch(text).split(' ').filter((w) => w.length > 2));
}

/**
 * Similarity between two quotations, 0–1.
 * Uses the better of an edit-distance ratio and a token overlap ratio so that
 * both reworded and truncated variants are caught.
 */
export function similarity(a: string, b: string): number {
  const na = normalizeForMatch(a).slice(0, 400);
  const nb = normalizeForMatch(b).slice(0, 400);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const distance = levenshtein(na, nb);
  const editRatio = 1 - distance / Math.max(na.length, nb.length);

  const ta = tokenSet(a);
  const tb = tokenSet(b);
  let shared = 0;
  for (const token of ta) if (tb.has(token)) shared += 1;
  const union = ta.size + tb.size - shared;
  const tokenRatio = union === 0 ? 0 : shared / union;

  return Math.max(editRatio, tokenRatio);
}

export interface DuplicateMatch {
  id: string;
  score: number;
  text: string;
}

/** Find existing quotations that closely match a candidate text. */
export function findDuplicates(
  candidate: string,
  existing: Array<{ id: string; text: string }>,
  threshold = 0.8
): DuplicateMatch[] {
  return existing
    .map((item) => ({ id: item.id, text: item.text, score: similarity(candidate, item.text) }))
    .filter((match) => match.score >= threshold)
    .sort((a, b) => b.score - a.score);
}

/** True when the quotation is laid out as verse and must keep its line breaks. */
export function isVerse(text: string): boolean {
  return text.includes('\n');
}

/** Word count, used to pick a starting type size. */
export function wordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Wrap text into lines that fit `maxWidth`, preserving explicit line breaks.
 * `measure` receives a candidate string and returns its rendered width.
 */
export function wrapText(text: string, measure: (s: string) => number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (measure(candidate) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

/** Collapse a quotation to a single line for compact list views. */
export function toSingleLine(text: string, maxWords = 24): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const words = flat.split(' ');
  if (words.length <= maxWords) return flat;
  return `${words.slice(0, maxWords).join(' ')}…`;
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
