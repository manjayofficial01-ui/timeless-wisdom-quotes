import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  findArtwork,
  findAuthor,
  findQuote,
  findSource
} from '../lib/catalog';
import {
  WORKFLOW_LABELS,
  WORKFLOW_ORDER,
  canPublish,
  nextStage,
  previousStage
} from '../lib/engine';
import { findDuplicates, slugify } from '../lib/text';
import type {
  AuditEntry,
  Author,
  EditorialState,
  MoodId,
  Quote,
  RightsStatus,
  Source,
  VerificationStatus,
  WorkflowStage
} from '../types';

type Tab = 'overview' | 'library' | 'review' | 'editor' | 'import' | 'audit';

interface Draft {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  biography: string;
  region: string;
  tradition: string;
  sourceId: string;
  workTitle: string;
  sourceYear: string;
  locator: string;
  referenceUrl: string;
  originalLanguage: string;
  translator: string;
  categoryIds: string[];
  moods: MoodId[];
  imageId: string;
  matchingType: Quote['matchingType'];
  emotionalTheme: string;
  tone: string;
  contextNote: string;
  attributionType: Quote['attributionType'];
  verificationStatus: VerificationStatus;
  rightsStatus: RightsStatus;
  workflowStage: WorkflowStage;
}

const EDITORIAL_KEY = import.meta.env.VITE_EDITORIAL_KEY || 'timeless-wisdom-quotes-local-editor';
const IS_DEFAULT_KEY = !import.meta.env.VITE_EDITORIAL_KEY;

function emptyDraft(): Draft {
  return {
    id: '',
    text: '',
    authorId: 'new',
    authorName: '',
    biography: '',
    region: '',
    tradition: '',
    sourceId: 'new',
    workTitle: '',
    sourceYear: '',
    locator: '',
    referenceUrl: '',
    originalLanguage: 'English',
    translator: '',
    categoryIds: [],
    moods: [],
    imageId: '',
    matchingType: 'emotional',
    emotionalTheme: '',
    tone: 'reflective',
    contextNote: '',
    attributionType: 'direct',
    verificationStatus: 'pending',
    rightsStatus: 'unknown',
    workflowStage: 'draft'
  };
}

function draftFromQuote(quote: Quote, author: Author | null, source: Source | null): Draft {
  return {
    id: quote.id,
    text: quote.text,
    authorId: author?.id ?? 'new',
    authorName: author?.name ?? '',
    biography: author?.biography ?? '',
    region: author?.region ?? '',
    tradition: author?.tradition ?? '',
    sourceId: source?.id ?? 'new',
    workTitle: source?.workTitle ?? '',
    sourceYear: source?.publicationYear?.toString() ?? '',
    locator: source?.locator ?? '',
    referenceUrl: source?.referenceUrl ?? '',
    originalLanguage: source?.originalLanguage ?? quote.originalLanguage,
    translator: source?.translator ?? '',
    categoryIds: [...quote.categoryIds],
    moods: [...quote.moods],
    imageId: quote.imageId ?? '',
    matchingType: quote.matchingType,
    emotionalTheme: quote.emotionalTheme,
    tone: quote.tone,
    contextNote: quote.contextNote ?? '',
    attributionType: quote.attributionType,
    verificationStatus: quote.verificationStatus,
    rightsStatus: quote.rightsStatus,
    workflowStage: quote.workflowStage
  };
}

function audit(action: string, quoteId: string | null, detail: string): AuditEntry {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    action,
    quoteId,
    detail
  };
}

/** Small CSV parser supporting quoted fields and embedded commas. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
    } else if (char === '\n') {
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function Admin() {
  const { catalog, editorial, saveEditorial } = useApp();
  const [unlocked, setUnlocked] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [previewMobile, setPreviewMobile] = useState(false);
  const [importText, setImportText] = useState('');
  const [importNotes, setImportNotes] = useState<string[]>([]);
  const [pendingImport, setPendingImport] = useState<Draft[]>([]);

  const allQuotes = catalog.quotes;
  const sourceById = new Map(catalog.sources.map((s) => [s.id, s] as const));
  const authorById = new Map(catalog.authors.map((a) => [a.id, a] as const));

  const duplicates = useMemo(() => {
    if (!draft.text.trim()) return [];
    return findDuplicates(
      draft.text,
      allQuotes
        .filter((q) => q.id !== draft.id)
        .map((q) => ({ id: q.id, text: q.text })),
      0.78
    );
  }, [draft.text, draft.id, allQuotes]);

  const candidateQuote = useMemo<Quote | null>(() => {
    if (!draft.text.trim()) return null;
    const id = draft.id || `q-local-${slugify(draft.text).slice(0, 32)}-${Date.now().toString(36)}`;
    return {
      id,
      authorId: draft.authorId === 'new' ? `author-${slugify(draft.authorName || 'unknown')}` : draft.authorId,
      text: draft.text,
      originalText: null,
      originalLanguage: draft.originalLanguage,
      attributionType: draft.attributionType,
      contextNote: draft.contextNote || null,
      sourceId: draft.sourceId === 'new' ? `source-${slugify(draft.workTitle || 'unknown')}` : draft.sourceId,
      verificationStatus: draft.verificationStatus,
      verificationNote: 'Reviewed in the local editorial dashboard.',
      rightsStatus: draft.rightsStatus,
      publicationStatus: draft.workflowStage === 'published' ? 'published' : 'draft',
      workflowStage: draft.workflowStage,
      categoryIds: draft.categoryIds,
      moods: draft.moods,
      imageId: draft.imageId || null,
      matchingType: draft.matchingType,
      emotionalTheme: draft.emotionalTheme || 'quiet',
      tone: draft.tone
    };
  }, [draft]);

  const gate = candidateQuote
    ? canPublish(candidateQuote, Boolean(draft.workTitle), Boolean(draft.imageId))
    : { ok: false, missing: ['Quotation text'] };

  const stats = useMemo(() => {
    const published = allQuotes.filter((q) => q.publicationStatus === 'published');
    const pending = allQuotes.filter((q) => q.publicationStatus !== 'published');
    const authorIds = new Set(allQuotes.map((q) => q.authorId));
    const regions = new Set(
      allQuotes.map((q) => authorById.get(q.authorId)?.region ?? 'Unknown')
    );
    const missingImages = allQuotes.filter((q) => !q.imageId || !findArtwork(catalog, q.imageId));
    const categoryCounts = catalog.categories
      .map((category) => ({
        name: category.name,
        count: allQuotes.filter((q) => q.categoryIds.includes(category.id)).length
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
    const regionCounts = Array.from(regions)
      .map((region) => ({
        name: region,
        count: allQuotes.filter((q) => authorById.get(q.authorId)?.region === region).length
      }))
      .sort((a, b) => b.count - a.count);
    return {
      published: published.length,
      pending: pending.length,
      authors: authorIds.size,
      regions: regions.size,
      missingImages: missingImages.length,
      categoryCounts,
      regionCounts
    };
  }, [allQuotes, catalog, authorById]);

  if (!unlocked) {
    return (
      <div className="page">
        <div className="page-head">
          <p className="eyebrow">Editorial</p>
          <h1>Editorial dashboard</h1>
          <p>
            This is a local demonstration gate, not production authentication. A deployed
            installation should require a real editor account and server-side authorisation.
          </p>
        </div>
        <section className="panel" style={{ maxWidth: 520 }}>
          <div className="field">
            <label htmlFor="editorial-key">Editorial key</label>
            <input
              id="editorial-key"
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  if (passcode === EDITORIAL_KEY) setUnlocked(true);
                  else setPasscodeError('That key does not match.');
                }
              }}
            />
            {IS_DEFAULT_KEY ? (
              <p className="field-hint">Local demo key: timeless-wisdom-quotes-local-editor</p>
            ) : null}
            {passcodeError ? <p className="field-hint">{passcodeError}</p> : null}
          </div>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              if (passcode === EDITORIAL_KEY) setUnlocked(true);
              else setPasscodeError('That key does not match.');
            }}
          >
            <ShieldCheck className="icon" aria-hidden="true" />
            Unlock editorial tools
          </button>
        </section>
      </div>
    );
  }

  const commit = (next: EditorialState) => {
    void saveEditorial(next);
  };

  const saveDraft = (publish: boolean) => {
    if (!candidateQuote) return;
    const quote = { ...candidateQuote };
    if (publish) {
      if (!gate.ok) return;
      quote.workflowStage = 'published';
      quote.publicationStatus = 'published';
    } else if (draft.workflowStage === 'published') {
      quote.workflowStage = 'editorial_approval';
      quote.publicationStatus = 'draft';
    }

    const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, addedQuotes: [...editorial.addedQuotes], addedAuthors: [...editorial.addedAuthors], addedSources: [...editorial.addedSources], audit: [...editorial.audit] };

    let authorId = draft.authorId;
    if (draft.authorId === 'new') {
      authorId = quote.authorId;
      if (!next.addedAuthors.some((a) => a.id === authorId)) {
        next.addedAuthors.push({
          id: authorId,
          name: draft.authorName.trim() || 'Unknown',
          slug: slugify(draft.authorName || 'unknown'),
          biography: draft.biography.trim() || 'Biography not yet reviewed.',
          culturalContext: 'Cultural context not yet reviewed.',
          birthYear: null,
          deathYear: null,
          region: draft.region.trim() || 'Unrecorded',
          tradition: draft.tradition.trim() || 'Unrecorded',
          era: 'modern',
          gender: 'male',
          sourceUrl: draft.referenceUrl.trim() || '#'
        });
      }
    }

    let sourceId = draft.sourceId;
    if (draft.sourceId === 'new') {
      sourceId = quote.sourceId;
      if (!next.addedSources.some((s) => s.id === sourceId)) {
        next.addedSources.push({
          id: sourceId,
          workTitle: draft.workTitle.trim() || 'Unnamed source',
          author: draft.authorName.trim() || 'Unknown',
          edition: 'Added through the local editorial dashboard.',
          publicationYear: draft.sourceYear ? Number(draft.sourceYear) : null,
          locator: draft.locator.trim(),
          referenceUrl: draft.referenceUrl.trim(),
          rightsNotes: 'Rights status recorded separately; verify before publication.',
          originalLanguage: draft.originalLanguage,
          translator: draft.translator.trim() || null
        });
      }
    }

    const savedQuote = { ...quote, authorId, sourceId };
    const isNew = !draft.id;
    if (isNew) {
      next.addedQuotes.push(savedQuote);
    } else {
      next.overrides[draft.id] = { ...next.overrides[draft.id], ...savedQuote };
    }

    next.audit.push(
      audit(
        publish ? 'Published quotation' : isNew ? 'Created draft' : 'Updated quotation',
        savedQuote.id,
        `${savedQuote.text.slice(0, 60)}…`
      )
    );
    commit(next);
    setDraft(emptyDraft());
    setTab('library');
  };

  const beginEdit = (quote: Quote) => {
    setDraft(draftFromQuote(quote, authorById.get(quote.authorId) ?? null, sourceById.get(quote.sourceId) ?? null));
    setTab('editor');
  };

  const advance = (quote: Quote) => {
    const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, audit: [...editorial.audit] };
    const updated: Partial<Quote> = { workflowStage: nextStage(quote.workflowStage) };
    if (quote.id.startsWith('q-local-')) {
      next.addedQuotes = editorial.addedQuotes.map((q) => (q.id === quote.id ? { ...q, ...updated } : q));
    } else {
      next.overrides[quote.id] = { ...next.overrides[quote.id], ...updated };
    }
    next.audit.push(audit('Advanced workflow stage', quote.id, WORKFLOW_LABELS[updated.workflowStage!]));
    commit(next);
  };

  const publish = (quote: Quote) => {
    const author = authorById.get(quote.authorId);
    const source = sourceById.get(quote.sourceId);
    const gateResult = canPublish(quote, Boolean(source), Boolean(findArtwork(catalog, quote.imageId)));
    if (!gateResult.ok) return;
    const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, audit: [...editorial.audit] };
    const updated: Partial<Quote> = { workflowStage: 'published', publicationStatus: 'published' };
    if (quote.id.startsWith('q-local-')) {
      next.addedQuotes = editorial.addedQuotes.map((q) => (q.id === quote.id ? { ...q, ...updated } : q));
    } else {
      next.overrides[quote.id] = { ...next.overrides[quote.id], ...updated };
    }
    next.audit.push(audit('Published quotation', quote.id, author?.name ?? 'Unknown author'));
    commit(next);
  };

  const archive = (quote: Quote) => {
    const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, audit: [...editorial.audit] };
    const archived = quote.publicationStatus === 'archived';
    const updated: Partial<Quote> = {
      publicationStatus: archived ? 'published' : 'archived',
      workflowStage: archived ? 'published' : 'archived'
    };
    if (quote.id.startsWith('q-local-')) {
      next.addedQuotes = editorial.addedQuotes.map((q) => (q.id === quote.id ? { ...q, ...updated } : q));
    } else {
      next.overrides[quote.id] = { ...next.overrides[quote.id], ...updated };
    }
    next.audit.push(audit(archived ? 'Restored quotation' : 'Archived quotation', quote.id, quote.text.slice(0, 50)));
    commit(next);
  };

  const prepareImport = () => {
    const trimmed = importText.trim();
    const notes: string[] = [];
    let raw: Array<Record<string, string>> = [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as Array<Record<string, string>>;
        raw = Array.isArray(parsed) ? parsed : [];
      } catch {
        setImportNotes(['JSON could not be parsed.']);
        return;
      }
    } else {
      const rows = parseCsv(trimmed);
      if (rows.length < 2) {
        setImportNotes(['CSV needs a header row and at least one data row.']);
        return;
      }
      const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ''));
      raw = rows.slice(1).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ''])));
    }

    const prepared: Draft[] = [];
    for (const row of raw) {
      const base = emptyDraft();
      const text = row.text ?? row.quote ?? '';
      if (!text.trim()) {
        notes.push('Skipped a row with no quotation text.');
        continue;
      }
      const matches = findDuplicates(text, allQuotes.map((q) => ({ id: q.id, text: q.text })), 0.82);
      if (matches.length > 0) {
        notes.push(`Possible duplicate of ${matches[0].id} (${Math.round(matches[0].score * 100)}%) — flagged for human review.`);
      }
      prepared.push({
        ...base,
        text,
        authorName: row.author ?? '',
        workTitle: row.source_title ?? row.work_title ?? '',
        sourceYear: row.source_year ?? '',
        locator: row.locator ?? '',
        referenceUrl: row.reference_url ?? '',
        originalLanguage: row.original_language ?? 'English',
        translator: row.translator ?? '',
        categoryIds: (row.categories ?? '').split('|').map((s) => s.trim()).filter(Boolean),
        moods: (row.moods ?? '').split('|').map((s) => s.trim()).filter(Boolean) as MoodId[],
        imageId: row.image_id ?? '',
        emotionalTheme: row.emotional_theme ?? '',
        workflowStage: 'draft'
      });
    }
    setPendingImport(prepared);
    if (notes.length === 0) notes.push(`${prepared.length} row(s) ready for review. Nothing was published.`);
    setImportNotes(notes);
  };

  const commitImport = () => {
    if (pendingImport.length === 0) return;
    const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, addedQuotes: [...editorial.addedQuotes], addedAuthors: [...editorial.addedAuthors], addedSources: [...editorial.addedSources], audit: [...editorial.audit] };
    for (const item of pendingImport) {
      const id = `q-local-${slugify(item.text).slice(0, 32)}-${Math.random().toString(36).slice(2, 8)}`;
      const authorId = `author-${slugify(item.authorName || 'unknown')}`;
      const sourceId = `source-${slugify(item.workTitle || 'unknown')}-${Math.random().toString(36).slice(2, 6)}`;
      if (!next.addedAuthors.some((a) => a.id === authorId)) {
        next.addedAuthors.push({
          id: authorId,
          name: item.authorName || 'Unknown',
          slug: slugify(item.authorName || 'unknown'),
          biography: 'Biography not yet reviewed.',
          culturalContext: 'Cultural context not yet reviewed.',
          birthYear: null,
          deathYear: null,
          region: 'Unrecorded',
          tradition: 'Unrecorded',
          era: 'modern',
          gender: 'male',
          sourceUrl: item.referenceUrl || '#'
        });
      }
      next.addedSources.push({
        id: sourceId,
        workTitle: item.workTitle || 'Unnamed source',
        author: item.authorName || 'Unknown',
        edition: 'Imported through the local editorial dashboard.',
        publicationYear: item.sourceYear ? Number(item.sourceYear) : null,
        locator: item.locator,
        referenceUrl: item.referenceUrl,
        rightsNotes: 'Verify rights before publication.',
        originalLanguage: item.originalLanguage,
        translator: item.translator || null
      });
      next.addedQuotes.push({
        id,
        authorId,
        text: item.text,
        originalText: null,
        originalLanguage: item.originalLanguage,
        attributionType: 'direct',
        contextNote: null,
        sourceId,
        verificationStatus: 'pending',
        verificationNote: 'Imported; awaiting source review.',
        rightsStatus: 'unknown',
        publicationStatus: 'draft',
        workflowStage: 'draft',
        categoryIds: item.categoryIds,
        moods: item.moods,
        imageId: item.imageId || null,
        matchingType: item.matchingType,
        emotionalTheme: item.emotionalTheme || 'quiet',
        tone: 'reflective'
      });
    }
    next.audit.push(audit('Imported drafts', null, `${pendingImport.length} quotation(s)`));
    commit(next);
    setPendingImport([]);
    setImportText('');
    setTab('review');
  };

  const filteredLibrary = allQuotes.filter((quote) => {
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    const author = authorById.get(quote.authorId);
    return quote.text.toLowerCase().includes(needle) || (author?.name.toLowerCase().includes(needle) ?? false);
  });

  const previewArt = findArtwork(catalog, candidateQuote?.imageId);
  const previewAuthor = candidateQuote ? authorById.get(candidateQuote.authorId) ?? null : null;

  return (
    <div className="page-wide">
      <div className="page-head">
        <p className="eyebrow">Editorial</p>
        <h1>Editorial dashboard</h1>
        <p>Local demonstration mode. Every change is stored in this browser and recorded in the audit log.</p>
      </div>

      <div className="tabs" role="tablist" aria-label="Editorial sections">
        {(['overview', 'library', 'review', 'editor', 'import', 'audit'] as Tab[]).map((name) => (
          <button
            key={name}
            className="tab"
            type="button"
            role="tab"
            aria-selected={tab === name}
            onClick={() => setTab(name)}
          >
            {name === 'review' ? 'Review queue' : name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div>
          <dl className="stat-grid">
            <div className="stat"><dt>Published</dt><dd>{stats.published}</dd></div>
            <div className="stat"><dt>In review</dt><dd>{stats.pending}</dd></div>
            <div className="stat"><dt>Authors</dt><dd>{stats.authors}</dd></div>
            <div className="stat"><dt>Regions</dt><dd>{stats.regions}</dd></div>
            <div className="stat"><dt>Missing images</dt><dd>{stats.missingImages}</dd></div>
          </dl>

          <div className="panel" style={{ marginTop: 18 }}>
            <h2>Category distribution</h2>
            {stats.categoryCounts.map((item) => (
              <div key={item.name} style={{ marginBottom: 10 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span>{item.name}</span>
                  <span className="field-hint">{item.count}</span>
                </div>
                <div className="meter">
                  <span style={{ width: `${(item.count / stats.published) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <h2>Regional representation</h2>
            {stats.regionCounts.map((item) => (
              <div key={item.name} style={{ marginBottom: 10 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span>{item.name}</span>
                  <span className="field-hint">{item.count}</span>
                </div>
                <div className="meter">
                  <span style={{ width: `${(item.count / stats.published) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === 'library' ? (
        <div>
          <div className="field">
            <label htmlFor="library-search">Search quotations or authors</label>
            <input
              id="library-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search the collection"
            />
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Quotation</th>
                  <th>Author</th>
                  <th>Status</th>
                  <th>Stage</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLibrary.map((quote) => {
                  const author = authorById.get(quote.authorId);
                  return (
                    <tr key={quote.id}>
                      <td>{quote.text.slice(0, 80)}{quote.text.length > 80 ? '…' : ''}</td>
                      <td>{author?.name ?? 'Unknown'}</td>
                      <td>
                        <span className={`badge ${quote.publicationStatus === 'published' ? 'badge-good' : 'badge-warn'}`}>
                          {quote.publicationStatus}
                        </span>
                      </td>
                      <td>{WORKFLOW_LABELS[quote.workflowStage]}</td>
                      <td>
                        <div className="row" style={{ gap: 4 }}>
                          <button className="btn btn-icon" type="button" onClick={() => beginEdit(quote)} aria-label="Edit">
                            <Pencil className="icon" aria-hidden="true" />
                          </button>
                          <button className="btn" type="button" onClick={() => archive(quote)}>
                            {quote.publicationStatus === 'archived' ? 'Restore' : 'Archive'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === 'review' ? (
        <div className="stack">
          {allQuotes
            .filter((q) => q.publicationStatus !== 'published' || q.workflowStage !== 'published')
            .map((quote) => {
              const author = authorById.get(quote.authorId);
              const source = sourceById.get(quote.sourceId);
              const result = canPublish(quote, Boolean(source), Boolean(findArtwork(catalog, quote.imageId)));
              return (
                <section className="panel" key={quote.id}>
                  <p className="eyebrow">{WORKFLOW_LABELS[quote.workflowStage]}</p>
                  <h3>“{quote.text.slice(0, 120)}{quote.text.length > 120 ? '…' : ''}”</h3>
                  <p className="field-hint">{author?.name ?? 'Unknown author'} · {source?.workTitle ?? 'No source'}</p>
                  {result.missing.length > 0 ? (
                    <p className="field-hint">Before publication: {result.missing.join(', ')}.</p>
                  ) : (
                    <p className="field-hint">All publication gates are satisfied.</p>
                  )}
                  <div className="row" style={{ marginTop: 12 }}>
                    <button
                      className="btn"
                      type="button"
                      onClick={() => {
                        const next: EditorialState = { ...editorial, overrides: { ...editorial.overrides }, audit: [...editorial.audit] };
                        const updated = { workflowStage: previousStage(quote.workflowStage) };
                        if (quote.id.startsWith('q-local-')) {
                          next.addedQuotes = editorial.addedQuotes.map((q) => (q.id === quote.id ? { ...q, ...updated } : q));
                        } else {
                          next.overrides[quote.id] = { ...next.overrides[quote.id], ...updated };
                        }
                        next.audit.push(audit('Moved workflow stage back', quote.id, WORKFLOW_LABELS[updated.workflowStage]));
                        commit(next);
                      }}
                    >
                      Back a stage
                    </button>
                    <button className="btn" type="button" onClick={() => advance(quote)}>
                      Advance to {WORKFLOW_LABELS[nextStage(quote.workflowStage)]}
                    </button>
                    <button className="btn btn-primary" type="button" onClick={() => publish(quote)} disabled={!result.ok}>
                      <Check className="icon" aria-hidden="true" />
                      Publish
                    </button>
                    <button className="btn" type="button" onClick={() => beginEdit(quote)}>Edit</button>
                  </div>
                </section>
              );
            })}
          {allQuotes.every((q) => q.publicationStatus === 'published' && q.workflowStage === 'published') ? (
            <div className="empty-state panel">
              <h2>The review queue is empty</h2>
              <p>Everything in the collection is published.</p>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === 'editor' ? (
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 520px' }}>
            <section className="panel">
              <div className="row">
                <h2 style={{ margin: 0 }}>{draft.id ? 'Edit quotation' : 'New quotation'}</h2>
                <span className="spacer" />
                <button className="btn" type="button" onClick={() => setDraft(emptyDraft())}>
                  {draft.id ? 'New instead' : 'Clear'}
                </button>
              </div>

              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="edit-text">Quotation text</label>
                <textarea id="edit-text" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
              </div>
              {duplicates.length > 0 ? (
                <div className="panel" style={{ background: 'var(--surface)' }}>
                  <p className="field-hint"><strong>Possible duplicates — review before saving:</strong></p>
                  <ul>
                    {duplicates.slice(0, 4).map((d) => (
                      <li key={d.id} className="field-hint">{d.id} · {Math.round(d.score * 100)}% match</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="row">
                <div className="field" style={{ flex: '1 1 240px' }}>
                  <label htmlFor="edit-author">Author</label>
                  <select id="edit-author" value={draft.authorId} onChange={(e) => setDraft({ ...draft, authorId: e.target.value })}>
                    <option value="new">New author…</option>
                    {catalog.authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                {draft.authorId === 'new' ? (
                  <div className="field" style={{ flex: '1 1 240px' }}>
                    <label htmlFor="edit-author-name">Author name</label>
                    <input id="edit-author-name" type="text" value={draft.authorName} onChange={(e) => setDraft({ ...draft, authorName: e.target.value })} />
                  </div>
                ) : null}
              </div>

              {draft.authorId === 'new' ? (
                <div className="row">
                  <div className="field" style={{ flex: '1 1 180px' }}>
                    <label htmlFor="edit-region">Region</label>
                    <input id="edit-region" type="text" value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} />
                  </div>
                  <div className="field" style={{ flex: '1 1 180px' }}>
                    <label htmlFor="edit-tradition">Tradition</label>
                    <input id="edit-tradition" type="text" value={draft.tradition} onChange={(e) => setDraft({ ...draft, tradition: e.target.value })} />
                  </div>
                </div>
              ) : null}

              <div className="row">
                <div className="field" style={{ flex: '1 1 240px' }}>
                  <label htmlFor="edit-source">Source</label>
                  <select id="edit-source" value={draft.sourceId} onChange={(e) => setDraft({ ...draft, sourceId: e.target.value })}>
                    <option value="new">New source…</option>
                    {catalog.sources.map((s) => <option key={s.id} value={s.id}>{s.workTitle}</option>)}
                  </select>
                </div>
                {draft.sourceId === 'new' ? (
                  <div className="field" style={{ flex: '1 1 240px' }}>
                    <label htmlFor="edit-work">Work title</label>
                    <input id="edit-work" type="text" value={draft.workTitle} onChange={(e) => setDraft({ ...draft, workTitle: e.target.value })} />
                  </div>
                ) : null}
              </div>

              <div className="row">
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label htmlFor="edit-year">Year</label>
                  <input id="edit-year" type="text" value={draft.sourceYear} onChange={(e) => setDraft({ ...draft, sourceYear: e.target.value })} />
                </div>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label htmlFor="edit-locator">Locator</label>
                  <input id="edit-locator" type="text" value={draft.locator} onChange={(e) => setDraft({ ...draft, locator: e.target.value })} />
                </div>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label htmlFor="edit-language">Original language</label>
                  <input id="edit-language" type="text" value={draft.originalLanguage} onChange={(e) => setDraft({ ...draft, originalLanguage: e.target.value })} />
                </div>
              </div>

              <div className="field">
                <label htmlFor="edit-url">Reference URL</label>
                <input id="edit-url" type="url" value={draft.referenceUrl} onChange={(e) => setDraft({ ...draft, referenceUrl: e.target.value })} />
              </div>

              <div className="field">
                <label>Categories</label>
                <div className="chip-group">
                  {catalog.categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      className="chip"
                      aria-pressed={draft.categoryIds.includes(category.id)}
                      onClick={() => setDraft({
                        ...draft,
                        categoryIds: draft.categoryIds.includes(category.id)
                          ? draft.categoryIds.filter((id) => id !== category.id)
                          : [...draft.categoryIds, category.id]
                      })}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Moods</label>
                <div className="chip-group">
                  {catalog.moods.map((mood) => (
                    <button
                      key={mood.id}
                      type="button"
                      className="chip"
                      aria-pressed={draft.moods.includes(mood.id)}
                      onClick={() => setDraft({
                        ...draft,
                        moods: draft.moods.includes(mood.id)
                          ? draft.moods.filter((m) => m !== mood.id)
                          : [...draft.moods, mood.id]
                      })}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row">
                <div className="field" style={{ flex: '1 1 200px' }}>
                  <label htmlFor="edit-image">Matching image</label>
                  <select id="edit-image" value={draft.imageId} onChange={(e) => setDraft({ ...draft, imageId: e.target.value })}>
                    <option value="">None</option>
                    {catalog.artworks.map((art) => <option key={art.id} value={art.id}>{art.id} — {art.altText.slice(0, 42)}…</option>)}
                  </select>
                </div>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label htmlFor="edit-match">Relationship</label>
                  <select id="edit-match" value={draft.matchingType} onChange={(e) => setDraft({ ...draft, matchingType: e.target.value as Quote['matchingType'] })}>
                    <option value="direct">Direct</option>
                    <option value="metaphorical">Metaphorical</option>
                    <option value="emotional">Emotional</option>
                  </select>
                </div>
                <div className="field" style={{ flex: '1 1 160px' }}>
                  <label htmlFor="edit-tone">Tone</label>
                  <input id="edit-tone" type="text" value={draft.tone} onChange={(e) => setDraft({ ...draft, tone: e.target.value })} />
                </div>
              </div>

              <div className="row">
                <div className="field" style={{ flex: '1 1 180px' }}>
                  <label htmlFor="edit-verification">Attribution</label>
                  <select id="edit-verification" value={draft.verificationStatus} onChange={(e) => setDraft({ ...draft, verificationStatus: e.target.value as VerificationStatus })}>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="disputed">Disputed</option>
                    <option value="unverified">Unverified</option>
                  </select>
                </div>
                <div className="field" style={{ flex: '1 1 180px' }}>
                  <label htmlFor="edit-rights">Rights</label>
                  <select id="edit-rights" value={draft.rightsStatus} onChange={(e) => setDraft({ ...draft, rightsStatus: e.target.value as RightsStatus })}>
                    <option value="unknown">Unknown</option>
                    <option value="public_domain">Public domain</option>
                    <option value="rights_cleared">Rights cleared</option>
                    <option value="restricted">Restricted</option>
                  </select>
                </div>
                <div className="field" style={{ flex: '1 1 180px' }}>
                  <label htmlFor="edit-stage">Workflow stage</label>
                  <select id="edit-stage" value={draft.workflowStage} onChange={(e) => setDraft({ ...draft, workflowStage: e.target.value as WorkflowStage })}>
                    {[...WORKFLOW_ORDER, 'archived' as WorkflowStage].map((stage) => (
                      <option key={stage} value={stage}>{WORKFLOW_LABELS[stage]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="edit-context">Context note (for excerpts and dramatic lines)</label>
                <textarea id="edit-context" value={draft.contextNote} onChange={(e) => setDraft({ ...draft, contextNote: e.target.value })} />
              </div>

              {gate.missing.length > 0 ? (
                <p className="field-hint">Publication gate: {gate.missing.join(', ')}.</p>
              ) : (
                <p className="field-hint">Publication gate satisfied.</p>
              )}

              <div className="row" style={{ marginTop: 18 }}>
                <button className="btn btn-outline" type="button" onClick={() => saveDraft(false)}>
                  Save draft
                </button>
                <button className="btn btn-primary" type="button" onClick={() => saveDraft(true)} disabled={!gate.ok}>
                  <Check className="icon" aria-hidden="true" />
                  Save &amp; publish
                </button>
              </div>
            </section>
          </div>

          <aside style={{ flex: '0 1 320px' }}>
            <section className="panel">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>Preview</h2>
                <div className="chip-group">
                  <button className="chip" type="button" aria-pressed={!previewMobile} onClick={() => setPreviewMobile(false)}>Desktop</button>
                  <button className="chip" type="button" aria-pressed={previewMobile} onClick={() => setPreviewMobile(true)}>Mobile</button>
                </div>
              </div>
              <div style={{ maxWidth: previewMobile ? 320 : '100%', margin: '16px auto 0' }}>
                {previewArt ? (
                  <img
                    src={previewArt.assetUrl}
                    alt={previewArt.altText}
                    style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 12 }}
                  />
                ) : null}
                <blockquote style={{ fontFamily: 'var(--serif)', fontSize: previewMobile ? '1.4rem' : '1.8rem', lineHeight: 1.25, margin: '18px 0 8px' }}>
                  {draft.text ? `“${draft.text}”` : 'The quotation appears here.'}
                </blockquote>
                <p className="field-hint">{previewAuthor?.name || draft.authorName || 'Author'}</p>
                <p className="field-hint">{draft.workTitle || 'Source'}</p>
              </div>
              <p className="field-hint" style={{ marginTop: 16 }}>
                Long quotations expand naturally. Nothing is clipped.
              </p>
            </section>
          </aside>
        </div>
      ) : null}

      {tab === 'import' ? (
        <div>
          <section className="panel">
            <h2>Import reviewed collections</h2>
            <p className="field-hint">
              Paste JSON (array of objects) or CSV with a header row. Imports always become drafts;
              nothing is published automatically. Duplicates are flagged for human review.
            </p>
            <div className="field">
              <label htmlFor="import-data">Collections</label>
              <textarea
                id="import-data"
                value={importText}
                onChange={(event) => setImportText(event.target.value)}
                placeholder={'text,author,source_title,locator,categories\n"An example quotation","An Author","A Book","ch. 1","hope|patience"'}
                style={{ minHeight: 180 }}
              />
            </div>
            <button className="btn btn-outline" type="button" onClick={prepareImport}>Check for duplicates</button>
            {importNotes.length > 0 ? (
              <div style={{ marginTop: 14 }}>
                {importNotes.map((note, index) => <p className="field-hint" key={index}>{note}</p>)}
              </div>
            ) : null}
            {pendingImport.length > 0 ? (
              <button className="btn btn-primary" type="button" style={{ marginTop: 12 }} onClick={commitImport}>
                <Plus className="icon" aria-hidden="true" />
                Import {pendingImport.length} draft(s)
              </button>
            ) : null}
          </section>
        </div>
      ) : null}

      {tab === 'audit' ? (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>When</th><th>Action</th><th>Quotation</th><th>Detail</th></tr>
            </thead>
            <tbody>
              {[...editorial.audit].reverse().map((entry) => (
                <tr key={entry.id}>
                  <td>{new Date(entry.at).toLocaleString()}</td>
                  <td>{entry.action}</td>
                  <td>{entry.quoteId ?? '—'}</td>
                  <td>{entry.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {editorial.audit.length === 0 ? (
            <p className="field-hint" style={{ padding: 18 }}>No editorial changes have been made in this browser.</p>
          ) : null}
        </div>
      ) : null}

      <p className="field-hint" style={{ marginTop: 24 }}>
        Editorial changes are local to this browser. A production installation needs Supabase Auth,
        editor roles and server-side enforcement. <Link to="/about">Read the editorial policy</Link>.
      </p>
    </div>
  );
}
