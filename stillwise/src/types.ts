export type VerificationStatus = 'verified' | 'pending' | 'disputed' | 'unverified';
export type RightsStatus = 'public_domain' | 'rights_cleared' | 'restricted' | 'unknown';
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type AttributionType = 'direct' | 'excerpt' | 'dramatic_line' | 'translation';
export type MatchingType = 'direct' | 'metaphorical' | 'emotional';
export type Era = 'ancient' | 'medieval' | 'early_modern' | 'modern';

export type WorkflowStage =
  | 'draft'
  | 'source_review'
  | 'attribution_verification'
  | 'rights_review'
  | 'image_matching'
  | 'editorial_approval'
  | 'published'
  | 'archived';

export type MoodId = 'motivation' | 'peace' | 'uncertain' | 'hope' | 'grow' | 'surprise';

export interface Author {
  id: string;
  name: string;
  slug: string;
  biography: string;
  culturalContext: string;
  birthYear: number | null;
  deathYear: number | null;
  region: string;
  tradition: string;
  era: Era;
  gender: 'female' | 'male' | 'collective';
  sourceUrl: string;
}

export interface Source {
  id: string;
  workTitle: string;
  author: string;
  edition: string;
  publicationYear: number | null;
  locator: string;
  referenceUrl: string;
  rightsNotes: string;
  originalLanguage: string;
  translator: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Artwork {
  id: string;
  assetUrl: string;
  altText: string;
  creator: string;
  license: string;
  credit: string;
  focalPoint: { x: number; y: number };
  redistributionAllowed: boolean;
}

export interface Quote {
  id: string;
  authorId: string;
  text: string;
  originalText: string | null;
  originalLanguage: string;
  attributionType: AttributionType;
  contextNote: string | null;
  sourceId: string;
  verificationStatus: VerificationStatus;
  verificationNote: string;
  rightsStatus: RightsStatus;
  publicationStatus: PublicationStatus;
  workflowStage: WorkflowStage;
  categoryIds: string[];
  moods: MoodId[];
  imageId: string | null;
  matchingType: MatchingType;
  emotionalTheme: string;
  tone: string;
}

export interface MoodOption {
  id: MoodId;
  label: string;
  description: string;
  categoryIds: string[];
}

export interface HistoryRecord {
  id?: number;
  userId: string;
  quoteId: string;
  servedAt: string;
  requestId: string;
  origin: 'discovery' | 'initial' | 'author';
}

export interface FavoriteRecord {
  id: string;
  userId: string;
  quoteId: string;
  savedAt: string;
}

export interface NoteRecord {
  id: string;
  userId: string;
  quoteId: string;
  text: string;
  updatedAt: string;
}

/** Cached machine translation for one quotation and one target language. */
export interface TranslationRecord {
  id: string;
  quoteId: string;
  languageKey: string;
  languageName: string;
  text: string;
  provider: string;
  createdAt: string;
}

export interface Preferences {
  appearance: 'light' | 'dark' | 'auto';
  textSize: 'small' | 'default' | 'large';
  imageFree: boolean;
  reduceMotion: boolean;
  preferredCategoryIds: string[];
  language: 'en';
  rememberMood: boolean;
  translationLanguageKey: string | null;
  translationLanguageName: string | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  action: string;
  quoteId: string | null;
  detail: string;
}

export interface EditorialState {
  addedQuotes: Quote[];
  addedAuthors: Author[];
  addedSources: Source[];
  overrides: Record<string, Partial<Quote>>;
  audit: AuditEntry[];
}

export interface DiscoveryState {
  currentQuoteId: string | null;
  updatedAt: string | null;
}

export interface Filters {
  mood: MoodId | null;
  categoryIds: string[];
}

export interface ServeResult {
  status: 'served' | 'exhausted' | 'filtered-exhausted';
  quoteId?: string;
  scope?: 'all' | 'filtered';
  remaining?: number;
  reason?: string;
}
