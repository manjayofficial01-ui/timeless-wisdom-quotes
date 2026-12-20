import type {
  Author,
  Filters,
  MoodId,
  Quote,
  RightsStatus,
  WorkflowStage
} from '../types';
import { cryptoRandom, pickWeighted, type Rng } from './random';

/**
 * The discovery engine.
 *
 * Rules it enforces (blueprint §08):
 *  - only approved, rights-cleared quotations are eligible;
 *  - every quotation already served to this user is excluded, globally,
 *    regardless of filters or a changed image;
 *  - selection is weighted random, favouring variety of author, era, region,
 *    tradition, theme and tone, and honouring the reader's preferences;
 *  - exhaustion is reported, never silently worked around.
 */

export const ELIGIBLE_RIGHTS: RightsStatus[] = ['public_domain', 'rights_cleared'];

export function isDiscoverable(quote: Quote): boolean {
  return (
    quote.publicationStatus === 'published' &&
    quote.verificationStatus === 'verified' &&
    ELIGIBLE_RIGHTS.includes(quote.rightsStatus)
  );
}

export function matchesFilters(quote: Quote, filters: Filters): boolean {
  if (filters.mood && filters.mood !== 'surprise' && !quote.moods.includes(filters.mood)) {
    return false;
  }
  if (filters.categoryIds.length > 0) {
    const hit = filters.categoryIds.some((id) => quote.categoryIds.includes(id));
    if (!hit) return false;
  }
  return true;
}

export interface SelectionInput {
  quotes: Quote[];
  authors: Author[];
  /** Every canonical id already served to this reader. */
  historyIds: Iterable<string>;
  /** Most recent first — used only for variety weighting. */
  recentQuoteIds: string[];
  filters: Filters;
  preferredCategoryIds: string[];
  rng?: Rng;
}

export interface SelectionResult {
  status: 'ok' | 'exhausted' | 'filtered-exhausted';
  quote: Quote | null;
  /** Unseen eligible quotations that still match the active filters. */
  remaining: number;
  /** Unseen eligible quotations across the whole collection. */
  unseenAll: number;
  total: number;
}

const RECENT_WINDOW = 12;

export function selectNext(input: SelectionInput): SelectionResult {
  const { quotes, authors, filters, preferredCategoryIds } = input;
  const rng = input.rng ?? cryptoRandom;
  const history = new Set(input.historyIds);

  const eligible = quotes.filter(isDiscoverable);
  const unseen = eligible.filter((q) => !history.has(q.id));
  const matching = unseen.filter((q) => matchesFilters(q, filters));

  const base = {
    remaining: matching.length,
    unseenAll: unseen.length,
    total: eligible.length
  };

  if (unseen.length === 0) {
    return { status: 'exhausted', quote: null, ...base, remaining: 0 };
  }
  if (matching.length === 0) {
    return { status: 'filtered-exhausted', quote: null, ...base, remaining: 0 };
  }

  const byId = new Map(quotes.map((q) => [q.id, q] as const));
  const authorById = new Map(authors.map((a) => [a.id, a] as const));

  // Variety profile from the most recent discoveries.
  const recent = input.recentQuoteIds
    .slice(0, RECENT_WINDOW)
    .map((id) => byId.get(id))
    .filter((q): q is Quote => Boolean(q));

  const count = (values: Quote[], key: (q: Quote) => string) => {
    const map = new Map<string, number>();
    for (const value of values) {
      const k = key(value);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  };

  const recentAuthors = count(recent, (q) => q.authorId);
  const recentEras = count(recent, (q) => authorById.get(q.authorId)?.era ?? 'unknown');
  const recentRegions = count(recent, (q) => authorById.get(q.authorId)?.region ?? 'unknown');
  const recentTraditions = count(recent, (q) => authorById.get(q.authorId)?.tradition ?? 'unknown');
  const recentTones = count(recent, (q) => q.tone);
  const recentCategories = count(recent, (q) => q.categoryIds[0] ?? 'none');

  const weights = matching.map((quote) => {
    const author = authorById.get(quote.authorId);
    let weight = 1;

    // Reader preferences: preferred categories and an active mood.
    if (preferredCategoryIds.length > 0) {
      const overlap = quote.categoryIds.filter((id) => preferredCategoryIds.includes(id)).length;
      if (overlap > 0) weight *= 1 + Math.min(overlap, 2) * 0.6;
    }
    if (filters.mood && filters.mood !== 'surprise' && quote.moods.includes(filters.mood)) {
      weight *= 1.4;
    }

    // Variety: dampen what has just been shown.
    const damp = (map: Map<string, number>, key: string, factor: number) => {
      const seen = map.get(key) ?? 0;
      if (seen > 0) weight *= factor ** seen;
    };
    damp(recentAuthors, quote.authorId, 0.35);
    if (author) {
      damp(recentEras, author.era, 0.8);
      damp(recentRegions, author.region, 0.7);
      damp(recentTraditions, author.tradition, 0.75);
    }
    damp(recentTones, quote.tone, 0.85);
    damp(recentCategories, quote.categoryIds[0] ?? 'none', 0.8);

    return weight;
  });

  const chosen = pickWeighted(matching, weights, rng);
  return {
    status: 'ok',
    quote: chosen ?? matching[0],
    remaining: Math.max(0, matching.length - 1),
    unseenAll: Math.max(0, unseen.length - 1),
    total: eligible.length
  };
}

/* ------------------------------------------------------------------ *
 * Editorial workflow gates (blueprint §14.2)
 * ------------------------------------------------------------------ */

export const WORKFLOW_ORDER: WorkflowStage[] = [
  'draft',
  'source_review',
  'attribution_verification',
  'rights_review',
  'image_matching',
  'editorial_approval',
  'published'
];

export const WORKFLOW_LABELS: Record<WorkflowStage, string> = {
  draft: 'Draft',
  source_review: 'Source review',
  attribution_verification: 'Attribution verification',
  rights_review: 'Rights review',
  image_matching: 'Image matching',
  editorial_approval: 'Editorial approval',
  published: 'Published',
  archived: 'Archived'
};

export interface PublishGate {
  ok: boolean;
  missing: string[];
}

/** Only approved, rights-cleared content may reach discovery. */
export function canPublish(quote: Quote, hasSource: boolean, hasImage: boolean): PublishGate {
  const missing: string[] = [];
  if (!quote.text.trim()) missing.push('Quotation text');
  if (!quote.authorId) missing.push('Author');
  if (!hasSource) missing.push('Source record');
  if (!quote.sourceId) missing.push('Source reference');
  if (quote.verificationStatus !== 'verified') missing.push('Attribution verification');
  if (!ELIGIBLE_RIGHTS.includes(quote.rightsStatus)) missing.push('Rights clearance');
  if (!quote.categoryIds.length) missing.push('At least one category');
  if (!hasImage) missing.push('Image match');
  if (!quote.imageId) missing.push('Image selection');
  if (quote.workflowStage !== 'editorial_approval' && quote.workflowStage !== 'published') {
    missing.push('Editorial approval');
  }
  return { ok: missing.length === 0, missing };
}

export function nextStage(stage: WorkflowStage): WorkflowStage {
  const index = WORKFLOW_ORDER.indexOf(stage);
  if (index < 0) return 'draft';
  return WORKFLOW_ORDER[Math.min(index + 1, WORKFLOW_ORDER.length - 1)];
}

export function previousStage(stage: WorkflowStage): WorkflowStage {
  const index = WORKFLOW_ORDER.indexOf(stage);
  if (index <= 0) return 'draft';
  return WORKFLOW_ORDER[index - 1];
}

export function moodLabel(mood: MoodId): string {
  switch (mood) {
    case 'motivation':
      return 'Motivation';
    case 'peace':
      return 'Peace';
    case 'uncertain':
      return 'Uncertainty';
    case 'hope':
      return 'Hope';
    case 'grow':
      return 'Growth';
    default:
      return 'Surprise';
  }
}
