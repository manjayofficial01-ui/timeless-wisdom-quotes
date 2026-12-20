import { describe, expect, it } from 'vitest';
import type { Author, Quote } from '../types';
import { canPublish, isDiscoverable, selectNext } from './engine';
import { mulberry32 } from './random';

const authors: Author[] = Array.from({ length: 10 }, (_, i) => ({
  id: `author-${i}`,
  name: `Author ${i}`,
  slug: `author-${i}`,
  biography: '',
  culturalContext: '',
  birthYear: null,
  deathYear: null,
  region: ['A', 'B', 'C'][i % 3],
  tradition: ['T1', 'T2'][i % 2],
  era: i % 2 ? 'ancient' : 'modern',
  gender: 'male',
  sourceUrl: ''
}));

function makeQuote(index: number, overrides: Partial<Quote> = {}): Quote {
  return {
    id: `q-${index}`,
    authorId: `author-${index % 10}`,
    text: `Quotation number ${index} says something worth remembering about life.`,
    originalText: null,
    originalLanguage: 'English',
    attributionType: 'direct',
    contextNote: null,
    sourceId: `source-${index}`,
    verificationStatus: 'verified',
    verificationNote: 'matched',
    rightsStatus: 'public_domain',
    publicationStatus: 'published',
    workflowStage: 'published',
    categoryIds: [['hope', 'patience', 'wisdom'][index % 3]],
    moods: [index % 2 ? 'peace' : 'hope'],
    imageId: 'first-light',
    matchingType: 'emotional',
    emotionalTheme: 'quiet',
    tone: 'calm',
    ...overrides
  };
}

describe('discovery engine', () => {
  it('serves 100 consecutive distinct quotations, then reports exhaustion', () => {
    const quotes = Array.from({ length: 100 }, (_, i) => makeQuote(i));
    const rng = mulberry32(42);
    const seen = new Set<string>();
    const recent: string[] = [];

    for (let i = 0; i < 100; i += 1) {
      const result = selectNext({
        quotes,
        authors,
        historyIds: seen,
        recentQuoteIds: recent,
        filters: { mood: null, categoryIds: [] },
        preferredCategoryIds: [],
        rng
      });
      expect(result.status).toBe('ok');
      expect(result.quote).not.toBeNull();
      expect(seen.has(result.quote!.id)).toBe(false);
      seen.add(result.quote!.id);
      recent.unshift(result.quote!.id);
    }

    expect(seen.size).toBe(100);

    const exhausted = selectNext({
      quotes,
      authors,
      historyIds: seen,
      recentQuoteIds: recent,
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      rng
    });
    expect(exhausted.status).toBe('exhausted');
    expect(exhausted.quote).toBeNull();
  });

  it('returns only a newly approved quotation after exhaustion', () => {
    const quotes = Array.from({ length: 3 }, (_, i) => makeQuote(i));
    const seen = new Set(quotes.map((q) => q.id));
    const added = makeQuote(99);
    const result = selectNext({
      quotes: [...quotes, added],
      authors,
      historyIds: seen,
      recentQuoteIds: [],
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      rng: mulberry32(7)
    });
    expect(result.status).toBe('ok');
    expect(result.quote!.id).toBe(added.id);
  });

  it('reports filtered exhaustion without losing unseen items elsewhere', () => {
    const quotes = [
      makeQuote(0, { categoryIds: ['hope'] }),
      makeQuote(1, { categoryIds: ['patience'] })
    ];
    const result = selectNext({
      quotes,
      authors,
      historyIds: new Set(['q-0']),
      recentQuoteIds: [],
      filters: { mood: null, categoryIds: ['hope'] },
      preferredCategoryIds: [],
      rng: mulberry32(3)
    });
    expect(result.status).toBe('filtered-exhausted');
    expect(result.unseenAll).toBe(1);
  });

  it('never offers drafts, disputed attributions or restricted rights', () => {
    const eligible = makeQuote(0);
    const excluded = [
      makeQuote(1, { publicationStatus: 'draft' }),
      makeQuote(2, { verificationStatus: 'disputed' }),
      makeQuote(3, { rightsStatus: 'restricted' }),
      makeQuote(4, { publicationStatus: 'archived' })
    ];
    expect(isDiscoverable(eligible)).toBe(true);
    expect(excluded.every((q) => !isDiscoverable(q))).toBe(true);
  });

  it('applies mood filters globally', () => {
    const quotes = [
      makeQuote(0, { moods: ['peace'] }),
      makeQuote(1, { moods: ['hope'] })
    ];
    const seen = new Set<string>();
    const result = selectNext({
      quotes,
      authors,
      historyIds: seen,
      recentQuoteIds: [],
      filters: { mood: 'hope', categoryIds: [] },
      preferredCategoryIds: [],
      rng: mulberry32(11)
    });
    expect(result.quote?.id).toBe('q-1');
    seen.add(result.quote!.id);
    const done = selectNext({
      quotes,
      authors,
      historyIds: seen,
      recentQuoteIds: [],
      filters: { mood: 'hope', categoryIds: [] },
      preferredCategoryIds: [],
      rng: mulberry32(11)
    });
    expect(done.status).toBe('filtered-exhausted');
  });

  it('enforces the publication gate', () => {
    const quote = makeQuote(0);
    expect(canPublish(quote, true, true).ok).toBe(true);
    expect(canPublish(quote, false, true).missing).toContain('Source record');
    expect(canPublish(quote, true, false).missing).toContain('Image match');
    expect(canPublish(makeQuote(1, { rightsStatus: 'restricted' }), true, true).ok).toBe(false);
  });
});
