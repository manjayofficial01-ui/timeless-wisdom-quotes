import { ARTWORKS, AUTHORS, CATEGORIES, MOODS, QUOTES, SOURCES } from '../data/catalog';
import type {
  Artwork,
  Author,
  Category,
  EditorialState,
  MoodOption,
  Quote,
  Source
} from '../types';

export const EMPTY_EDITORIAL: EditorialState = {
  addedQuotes: [],
  addedAuthors: [],
  addedSources: [],
  overrides: {},
  audit: []
};

export interface Catalog {
  quotes: Quote[];
  authors: Author[];
  sources: Source[];
  artworks: Artwork[];
  categories: Category[];
  moods: MoodOption[];
}

/** Merge the reviewed seed collection with local editorial changes. */
export function buildCatalog(editorial: EditorialState = EMPTY_EDITORIAL): Catalog {
  const quotes = QUOTES.map((quote) => {
    const override = editorial.overrides[quote.id];
    return override ? { ...quote, ...override } : quote;
  });
  return {
    quotes: [...quotes, ...editorial.addedQuotes],
    authors: [...AUTHORS, ...editorial.addedAuthors],
    sources: [...SOURCES, ...editorial.addedSources],
    artworks: ARTWORKS,
    categories: CATEGORIES,
    moods: MOODS
  };
}

export function findQuote(catalog: Catalog, id: string | null | undefined): Quote | null {
  if (!id) return null;
  return catalog.quotes.find((q) => q.id === id) ?? null;
}

export function findAuthor(catalog: Catalog, id: string | null | undefined): Author | null {
  if (!id) return null;
  return catalog.authors.find((a) => a.id === id) ?? null;
}

export function findAuthorBySlug(catalog: Catalog, slug: string): Author | null {
  return catalog.authors.find((a) => a.slug === slug) ?? null;
}

export function findSource(catalog: Catalog, id: string | null | undefined): Source | null {
  if (!id) return null;
  return catalog.sources.find((s) => s.id === id) ?? null;
}

export function findArtwork(catalog: Catalog, id: string | null | undefined): Artwork | null {
  if (!id) return null;
  return catalog.artworks.find((a) => a.id === id) ?? null;
}

export function findCategory(catalog: Catalog, id: string): Category | null {
  return catalog.categories.find((c) => c.id === id) ?? null;
}

export function categoryNames(catalog: Catalog, ids: string[]): string[] {
  return ids
    .map((id) => findCategory(catalog, id)?.name)
    .filter((name): name is string => Boolean(name));
}

/** Quotation attribution line: "Author — Work, locator". */
export function attributionLine(catalog: Catalog, quote: Quote): string {
  const author = findAuthor(catalog, quote.authorId);
  const source = findSource(catalog, quote.sourceId);
  const parts = [author?.name ?? 'Unknown'];
  if (source) parts.push(`${source.workTitle}${source.locator ? `, ${source.locator}` : ''}`);
  return parts.join(' — ');
}
