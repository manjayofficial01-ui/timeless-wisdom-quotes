import { beforeEach, describe, expect, it } from 'vitest';
import type { Quote } from '../types';
import { buildCatalog, EMPTY_EDITORIAL, type Catalog } from './catalog';
import { destroyDb } from './db';
import { mulberry32 } from './random';
import * as repo from './repo';

function makeQuote(index: number): Quote {
  return {
    id: `q-${index}`,
    authorId: 'author-1',
    text: `Test quotation ${index}`,
    originalText: null,
    originalLanguage: 'English',
    attributionType: 'direct',
    contextNote: null,
    sourceId: 'source-1',
    verificationStatus: 'verified',
    verificationNote: 'test',
    rightsStatus: 'public_domain',
    publicationStatus: 'published',
    workflowStage: 'published',
    categoryIds: ['wisdom'],
    moods: ['surprise'],
    imageId: 'first-light',
    matchingType: 'emotional',
    emotionalTheme: 'quiet',
    tone: 'calm'
  };
}

function catalogWith(quotes: Quote[]): Catalog {
  return { ...buildCatalog(EMPTY_EDITORIAL), quotes };
}

const base = catalogWith([makeQuote(0), makeQuote(1), makeQuote(2)]);

describe('local persistence and discovery', () => {
  beforeEach(async () => {
    await destroyDb();
  });

  it('serves each canonical quotation once and then reports exhaustion', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const result = await repo.serveNext({
        catalog: base,
        filters: { mood: null, categoryIds: [] },
        preferredCategoryIds: [],
        requestId: `req-${i}`,
        rng: mulberry32(20 + i)
      });
      expect(result.status).toBe('served');
      ids.push(result.quoteId!);
    }
    expect(new Set(ids).size).toBe(3);

    const exhausted = await repo.serveNext({
      catalog: base,
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      requestId: 'req-4',
      rng: mulberry32(99)
    });
    expect(exhausted.status).toBe('exhausted');
    expect((await repo.getHistory()).length).toBe(3);
  });

  it('is idempotent for a repeated request id', async () => {
    const options = {
      catalog: base,
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      requestId: 'same-request',
      rng: mulberry32(5)
    };
    const first = await repo.serveNext(options);
    const second = await repo.serveNext(options);
    expect(second.quoteId).toBe(first.quoteId);
    expect((await repo.getHistory()).length).toBe(1);
  });

  it('returns a newly published quotation after exhaustion', async () => {
    const rng = mulberry32(3);
    for (let i = 0; i < 3; i += 1) {
      await repo.serveNext({
        catalog: base,
        filters: { mood: null, categoryIds: [] },
        preferredCategoryIds: [],
        requestId: `first-${i}`,
        rng
      });
    }
    const added = makeQuote(99);
    const result = await repo.serveNext({
      catalog: catalogWith([...base.quotes, added]),
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      requestId: 'after-add',
      rng
    });
    expect(result.quoteId).toBe(added.id);
  });

  it('keeps discovery history intact when a favorite is removed', async () => {
    const served = await repo.serveNext({
      catalog: base,
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      requestId: 'fav-1',
      rng: mulberry32(1)
    });
    const id = served.quoteId!;
    expect(await repo.toggleFavorite(id)).toBe(true);
    expect((await repo.getFavorites()).length).toBe(1);
    expect(await repo.toggleFavorite(id)).toBe(false);
    expect((await repo.getFavorites()).length).toBe(0);
    expect((await repo.getHistory()).map((row) => row.quoteId)).toContain(id);
  });

  it('exports the whole guest library', async () => {
    await repo.serveNext({
      catalog: base,
      filters: { mood: null, categoryIds: [] },
      preferredCategoryIds: [],
      requestId: 'export-1',
      rng: mulberry32(2)
    });
    await repo.toggleFavorite('q-0');
    await repo.saveTranslation({
      id: repo.translationId('q-0', 'es'),
      quoteId: 'q-0',
      languageKey: 'es',
      languageName: 'Español Spanish',
      text: 'Traducción de prueba',
      provider: 'test',
      createdAt: new Date().toISOString()
    });
    const bundle = await repo.exportAll();
    expect(bundle.app).toBe('timeless-wisdom-quotes');
    expect(bundle.history.length).toBe(1);
    expect(bundle.favorites.length).toBe(1);
    expect(bundle.translations.length).toBe(1);
  });
});
