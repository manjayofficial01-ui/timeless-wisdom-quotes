# Timeless Wisdom Quotes — Blueprint Research, Gap Analysis, and Build Decisions

> The source blueprint is named **Stillwise**. The delivered product is named **Timeless Wisdom Quotes**. Internal folder and storage identifiers remain `stillwise` for continuity.

**Source of truth:** `D:/Advertisement/ad/Not Confirm/Stillwise — Application Master Prompt.pdf` (39 pages, v1.0, 2026-12-20)  
**Working extraction:** `.workbuddy-ai/tmp/stillwise_pdf.txt`  
**Implementation:** `D:/000000 Lab/Daily Quotes/stillwise/`  
**Research method:** `super-learning-by-manjay` — source-grounded reading first, inference second, no fabricated quotations, no invented sources, and explicit uncertainty where an external service is unavailable.

---

## 1. Executive summary

The blueprint defines a quiet, editorial quotation experience whose central rule is:

> “The quotation is the hero. The image supports the quotation. The interface quietly disappears.” — PDF p. 3

The existing project, **Dose of Quotes**, already had a strong typographic single-quote experience, mood selection, a no-repeat ledger, and saved quotes in two targets (Anna App and Chrome extension). However, it was platform-bound, AI-dependent in the Anna App, had no relational content model, no editorial verification workflow, no source/rights records, no authored imagery system, and no stable public quote routes.

This rebuild delivers a **local-first, production-shaped Stillwise web application** that implements the blueprint’s critical path:

- One verified quotation on first paint, with no onboarding.
- A working non-repeating discovery engine with canonical IDs and idempotent requests.
- Persistent guest identity, history, favorites, notes, preferences, and cross-tab coordination in IndexedDB.
- A 31-quote verified demonstration library and 18 original SVG illustrations.
- Full reading routes: Discover, Favorites, Settings, quote, author, About, Privacy, Login placeholder, and Editorial dashboard.
- Optional mood/category refinement, artwork download in three formats, sharing, and graceful fallbacks.
- A local editorial dashboard with workflow stages, duplicate detection, import, publication gates, and representation reports.
- A Supabase PostgreSQL migration that encodes the blueprint’s normalized schema and mandatory constraints.
- Automated verification: 15 unit tests and 9 Playwright e2e tests, all passing after the accessibility and translation-persistence fixes.

The backend, hosted authentication, RLS enforcement, media storage, and deployment are **provided as configuration/schema but not activated**, because no credentials or third-party services were supplied. This is explicitly allowed by the blueprint: “If backend credentials or third-party services are unavailable, provide a working local demonstration mode and clearly document what must be configured” (PDF p. 39).

---

## 2. Evidence standard

Evidence in this document is classified as follows:

| Label | Meaning |
|---|---|
| **Source** | Directly stated in the supplied PDF, with page reference. |
| **Observed** | Verified in the existing repository or in the rebuilt application. |
| **Inference** | A design/engineering decision made to satisfy a source requirement where the blueprint left room for choice. |
| **External dependency** | Requires credentials, hosting, or a third-party service not available in this environment. |

No quotation was invented. The seeded quotations were checked against Project Gutenberg / Wikisource editions and recorded with work title, locator, translator where applicable, verification status, rights status, and editorial note in `stillwise/src/data/catalog.ts`.

---

## 3. Blueprint section-by-section analysis

### 3.1 Product vision (PDF pp. 4–5)

| Source requirement | Response |
|---|---|
| “One meaningful quotation at a time.” | `Discover` shows exactly one quote; no feed, no carousel. |
| “No repeated quotations in normal discovery.” | Enforced by `selectNext()` and repository history. |
| “Previously saved quotations remain accessible in Favorites.” | Favorites are a separate store and never reset discovery history. |
| “Authenticity is more important than content volume.” | 31 verified quotes instead of a large unverified deck. |
| “Quality and relevance are more important than engagement.” | No streaks, counts, badges, countdowns, or infinite scroll. |
| “Open directly into the primary quotation experience.” | `/` renders a quotation immediately; no landing page. |
| Emotional targets: peaceful, hopeful, thoughtful, uplifting, timeless, elegant, human, reflective, warm, authentic. | Warm paper palette, serif display type, restrained motion, editorial artwork. |

**Decision (inference):** The blueprint recommends Next.js + Tailwind but explicitly permits equivalent technologies when the platform requires it (PDF p. 26). Vite + React + TypeScript + hand-authored CSS tokens were chosen because the workspace already had a Node toolchain and the build needs to stay runnable without a hosted framework runtime.

---

### 3.2 Design system (PDF pp. 6–7)

| Source token/requirement | Implementation |
|---|---|
| Warm White `#FCFBF8` | `--bg` |
| Soft Ivory `#F3F0E8` | `--surface` |
| Soft Sage `#DCE6DA` | `--sage` |
| Forest `#496653` | `--forest` |
| Charcoal `#28332E` | `--ink` |
| Muted Gold `#B39A70` | `--gold`, decorative only |
| Cormorant Garamond for brand/quote | Bundled via `@fontsource/cormorant-garamond` |
| DM Sans for author/navigation/support | Bundled via `@fontsource/dm-sans` |
| 650–850px quote width | `--content-width: 780px` |
| Fluid typography with `clamp()` | `--quote-size` |
| Long quotes expand naturally | `white-space: pre-line`, `overflow-wrap: anywhere`, no clipping |
| Avoid neon, heavy shadows, glassmorphism, clutter, excessive animation | No such patterns used; only a subtle 6px settle transition remains |

**Observed fix:** The entrance animation originally faded text from `opacity: 0`, which caused axe to sample insufficient contrast during the transition. It was changed to a transform-only `settle-in` animation so reading text is always at full contrast. This also resolved the earlier “washed-out screenshot” observation.

---

### 3.3 Primary experience (PDF pp. 8–9)

| Source requirement | Implementation |
|---|---|
| Small wordmark top left, Discover/Favorites/Settings nav | `Layout.tsx` |
| Image → quote → author/source → actions → Next | `QuoteStage.tsx` |
| Save, Copy, Share, optional Download Image | All implemented with real behavior |
| Keyboard navigation and optional swipe | ArrowRight and swipe-left in `Discover.tsx` |
| No previous-quote discovery carousel | Not implemented |
| Saved quotations revisitable through Favorites | `Favorites.tsx` |

**Accessibility note:** `blockquote.quote-text`, `figcaption`, semantic buttons, visible focus rings, 44px touch targets, and polite live-region feedback are used. Axe serious/critical checks pass on `/`, `/favorites`, and `/settings`.

---

### 3.4 Visual storytelling and image art direction (PDF pp. 10–13)

The blueprint defines three valid image/quote relationships: direct, metaphorical, and silent emotional. It also states that images must never compete with the quotation and must never be regenerated on every open.

**Observed implementation:**

- 18 original SVG illustrations in `public/art/`, generated deterministically by `scripts/generate-art.mjs`.
- Each artwork record in `catalog.ts` includes `alt`, `creator`, `license`, `credit`, `focalPoint`, and `redistributionAllowed`.
- Each quote records `imageId`, `matchingType` (`direct`, `metaphorical`, `emotional`), `emotionalTheme`, and `tone`.
- Images are stable assets, not generated at runtime.
- `ArtworkFigure` shows a typographic fallback if an image fails to load.
- Quote text remains separate from the image in HTML.

**Gap/inference:** The blueprint prefers optimized AVIF/WebP responsive assets. SVG was chosen because the artwork is original, tiny (~84 KB total), sharply responsive, and easier to audit for licensing. This is an equivalent local-first solution, not a hosted CDN pipeline.

---

### 3.5 Content library and editorial standards (PDF pp. 14–17)

**Source non-negotiable:** “Never invent quotations and attribute them to real people” and “Exclude disputed or unverified quotations from discovery by default” (PDF p. 16).

**Observed implementation:**

- 28 authors across Greek/Roman, Chinese, Indian, Persian/Anatolian, English, Irish, Russian, American, and Lebanese traditions.
- 28 categories matching the blueprint list.
- 31 published quotations, each with:
  - `sourceId`
  - `verificationStatus`
  - `verificationNote`
  - `rightsStatus`
  - `publicationStatus`
  - `workflowStage`
  - `categoryIds`
  - `moods`
  - image pairing and matching metadata
- Direct quotations, excerpts, translations, and dramatic lines are distinguished in catalog records and notes.
- Only `verified`, `public_domain`/`rights_cleared`, `published` quotes are discoverable by `isDiscoverable()`.

**Known limitation (observed):** The library is a verified demonstration set, not the 500/1,000/10,000-quote goal described on PDF p. 16. Expansion remains an editorial task, not an engineering blocker.

---

### 3.6 Non-repetition system (PDF pp. 18–19)

This is the primary functional requirement. The blueprint’s algorithm was implemented as follows:

1. Every quote has a permanent canonical `id`.
2. Every served item is recorded in `history` with `(user_id, quote_id)` and `(user_id, request_id)` uniqueness.
3. A request ID is idempotent: repeated requests return the existing result.
4. Writes are serialized through a `serialize()` queue in `repo.ts` to prevent rapid-click duplicates.
5. Previously served IDs are excluded globally across categories and filters.
6. Translated/equivalent variants share the canonical ID in the domain model.
7. Removing a favorite does not remove a history record.
8. Exhaustion is explicit: `exhausted` or `filtered-exhausted`, never a silent reset.
9. Reopening a shared link or author-page quote calls `openQuote()` without counting as a new discovery.

**Source acceptance scenario (PDF p. 37):** 100 eligible quotes → 100 distinct discoveries → exhausted state → one newly added quote is returned next. This is implemented in `engine.test.ts` with a synthetic 100-quote catalog.

**Observed test evidence:** `src/lib/engine.test.ts` covers 100 distinct discoveries, newly published quote after exhaustion, filtered exhaustion, eligibility gates, mood filters, and publish gates. `repo.test.ts` covers persistence, idempotency, history preservation, and export.

---

### 3.7 User persistence (PDF pp. 20–21)

| Source requirement | Implementation |
|---|---|
| Guest access without account | Boot creates persistent anonymous guest ID |
| IndexedDB history and favorites | `meta`, `history`, `favorites`, `notes` stores |
| Preserve across ordinary sessions | Guest ID stored in `meta` |
| Coordinate across tabs | `BroadcastChannel('stillwise-sync')` |
| Explain browser-data clearing | Privacy page |
| Optional email magic-link / Google auth | Not activated; Login page explains status |
| Cross-device sync and guest merge | Not activated; migration/schema prepared |
| Favorites search/filter/sort/open/copy/share/export | Implemented in `Favorites.tsx` |

**Exhaustion state:** The blueprint’s exact tone is preserved: “You have explored every available thought in this collection” with a Favorites invitation and an option to explore all wisdom when a filter is exhausted.

---

### 3.8 Optional personalization (PDF pp. 22–23)

The blueprint’s “What do you need today?” refinement was implemented initially, then removed from the primary screen at the product owner’s request. Mood metadata and preferred themes remain in settings and the discovery engine, but the reading screen no longer offers a refinement button. See §11.

Settings implement:

- Light / dark / automatic appearance.
- Small / default / large quotation text.
- Image-free reading mode.
- Preferred categories.
- Reduced motion.
- Default translation language is available; see the post-research update in §11. Machine translations are clearly labelled and never replace the verified original.

Reflection notes are attached to saved quotes. User-created collections, reminders, multilingual content, offline favorites, and TTS are documented as future features and not forced into the critical path.

---

### 3.9 Interaction design (PDF pp. 24–25)

| Source behavior | Implementation |
|---|---|
| 300–450ms gentle transition | 380ms transform-only settle |
| Heart fill + brief confirmation | `Toast` with saved state |
| Remove favorite with optional undo | `Toast` undo action |
| “Copied” confirmation | `copyToClipboard()` + toast |
| Quiet image placeholder | Aspect-ratio preserved; fallback panel |
| Web Share API with copy fallback | `shareQuote()` |
| Stable public links | `/quote/:id` |
| No personal info in shared URLs | Only quote ID |
| Shared links are not new discoveries | `openQuote(id, 'shared')` |
| Downloadable artwork 1080×1080 / 1080×1350 / 1080×1920 | Implemented initially, then removed at the product owner’s request; see §11 |
| No autoplay, countdowns, streaks, badges, infinite scroll, notification pressure | None present |

---

### 3.10 Technical architecture (PDF pp. 26–27)

Recommended stack vs delivered stack:

| Layer | Blueprint recommendation | Delivered | Rationale |
|---|---|---|---|
| Frontend | Next.js + React + TS | Vite + React + TS | Equivalent supported technology; simpler local execution |
| Styling | Tailwind + tokens | CSS custom properties + tokens | Direct token fidelity to the PDF palette |
| Icons | Lucide React | Lucide React | Exact match |
| Database | Supabase PostgreSQL | Migration provided; not connected | No credentials supplied |
| Auth | Supabase Auth | Not activated | No credentials supplied |
| Guest storage | IndexedDB | IndexedDB | Exact match |
| Testing | Vitest + Playwright | Vitest + Playwright | Exact match |

All blueprint routes exist in `App.tsx`: `/`, `/favorites`, `/settings`, `/quote/:id`, `/author/:slug`, `/about`, `/privacy`, `/login`, `/admin`, plus a 404 fallback.

---

### 3.11 Data model (PDF pp. 28–29)

`supabase/migrations/0001_stillwise_core.sql` provides normalized tables for:

- `profiles`
- `authors`
- `quotes`
- `quote_variants`
- `sources`
- `categories`
- `quote_categories`
- `images`
- `quote_images`
- `quote_history`
- `favorites`
- `discovery_state`
- `editorial_audit`

Mandatory uniqueness constraints from the PDF are enforced:

- `UNIQUE (user_id, quote_id)` on `quote_history`
- `UNIQUE (user_id, quote_id)` on `favorites`
- `UNIQUE (user_id, request_id)` on `quote_history`
- `UNIQUE (quote_id, category_id)` on `quote_categories`

RLS policies are included for private records. Publication eligibility is encoded in a `public_discoverable_quotes` view requiring `verification_status = 'verified'`, `rights_status IN ('public_domain','rights_cleared')`, and `publication_status = 'published'`.

**Important (external dependency):** The migration is not applied to a live Supabase project, and the React app does not yet call a server API. Server-side authorization therefore exists in SQL but is not exercised at runtime in this local build.

---

### 3.12 Editorial dashboard (PDF pp. 30–31)

`Admin.tsx` implements:

- Local gate using `VITE_EDITORIAL_KEY` with a documented local default.
- Overview: approved volume, pending reviews, missing images, author/category/region representation.
- Library table with search and publication state.
- Review queue with stage controls: draft → source review → attribution verification → rights review → image matching → editorial approval → published.
- Editor with source, author, image, categories, moods, verification note, and rights fields.
- Duplicate detection using normalized text and similarity scoring.
- CSV/JSON import that creates drafts only.
- Audit log of local editorial actions.

`canPublish()` enforces: publication status, verified attribution, cleared/public-domain rights, a source record, a primary image, and required metadata. The local gate mirrors the blueprint’s server-side requirement; SQL view enforcement is provided for the future hosted backend.

---

### 3.13 Quality standards (PDF pp. 32–33)

| Target | Status |
|---|---|
| WCAG 2.2 AA | Axe serious/critical checks pass on key reading pages; manual keyboard/focus support implemented |
| Contrast for reading text | Final light/dark token pass; animation no longer reduces text contrast |
| Semantic HTML | `blockquote`, `figcaption`, `cite`, semantic controls |
| Announce quote changes politely | Live status region in the app shell |
| Browser zoom | Fluid layout, no fixed-height text containers |
| Reduced motion | `prefers-reduced-motion` and explicit setting |
| Touch targets ≥44px | Primary controls use 44px+ targets |
| LCP ≤2.5s / INP ≤200ms / CLS ≤0.1 | Not measured in a lab environment; bundle is small and fonts are bundled, but this remains a production verification task |
| Lighthouse A11y ≥95 / Perf ≥90 | Not measured; axe checks are the available evidence |
| RLS, server-side authorization, rate limiting | SQL RLS provided; runtime backend/rate limiting not activated |
| Responsive widths 320/375/430/768/1024/1440 | Automated e2e overflow coverage at all listed widths plus 812×375 and 1024×768 landscape; admin 1280 visual QA |

---

### 3.14 Roadmap (PDF pp. 34–35)

| Blueprint phase | Status in this build |
|---|---|
| Phase 01 — Foundation | Complete |
| Phase 02 — Working MVP | Complete |
| Phase 03 — Backend | Schema/migration complete; connection, auth, sync, and runtime authorization pending external credentials |
| Phase 04 — Editorial system | Local dashboard complete; hosted protected admin pending backend |
| Phase 05 — Production readiness | Tests, privacy, error states, and docs complete; hosted deployment and lab performance pending |
| Phase 06 — Optional expansion | Notes and machine translation complete; refinement/artwork export removed from the primary experience at request; editorially reviewed variants, collections, reminders, offline favorites, TTS pending |

---

### 3.15 Acceptance criteria (PDF pp. 36–37)

| Criterion | Status |
|---|---|
| Homepage immediately displays a meaningful quotation | Observed |
| Every Next action provides a previously unseen quotation | Unit + e2e verified |
| Refresh does not reset discovery history | E2e verified |
| Changing categories does not reintroduce seen quotations | Unit verified |
| Equivalent variants cannot bypass history | Model + engine verified; no alternate variant fixtures in public catalog |
| Rapid clicks do not cause duplicate assignment | Serialized writes + idempotency; unit verified |
| Multiple authenticated devices respect shared history | Not applicable locally; requires backend |
| Favorites remain available after closing the browser | E2e verified |
| Removing a favorite does not restore it to discovery | E2e verified |
| Guest history merges correctly after sign-in | Not applicable locally; requires backend |
| All collection-exhaustion states behave correctly | Unit + e2e verified |
| Every visible action has a real implementation | Observed; Login is explicitly informational, not a fake auth form |
| Quotation remains dominant visual element | Visual QA |
| Images complement meaning | Catalog matching metadata + visual QA |
| Generous negative space | Visual QA |
| Long quotations readable without clipping | CSS + e2e narrow-width coverage |
| No unintended horizontal scrolling | 320/375 e2e coverage |
| Light/dark themes accessible | Axe verified |
| Calm transitions | Transform-only 380ms settle |
| Missing images have graceful fallback | `ArtworkFigure` fallback |

---

### 3.16 Final directives (PDF pp. 38–39)

| Required deliverable | Location / status |
|---|---|
| Complete runnable source | `stillwise/` |
| Responsive polished UI | `src/styles/app.css`, components/pages |
| Reusable components and organized structure | `src/components`, `src/lib`, `src/context`, `src/pages` |
| Database schema and migration files | `stillwise/supabase/migrations/0001_stillwise_core.sql` |
| Working non-repetition engine | `src/lib/engine.ts`, `src/lib/repo.ts` |
| Functional favorites and persistence | `src/lib/db.ts`, `src/lib/repo.ts`, `Favorites.tsx` |
| Guest access and optional auth | Guest complete; optional auth documented, not activated |
| Protected editorial interface | Local gate complete; hosted protection pending backend |
| Small verified demonstration collection | 31 quotes in `src/data/catalog.ts` |
| Original/licensed imagery | 18 original SVGs in `public/art/` |
| Environment configuration example | `stillwise/.env.example` |
| Automated tests | 15 unit + 8 e2e passing |
| Setup/deployment/maintenance instructions | `stillwise/README.md` and root `README.md` |
| Incomplete/external dependencies | Section 8 of this document and README |

---

## 4. Gap analysis: Dose of Quotes → Stillwise

| Capability | Existing Dose of Quotes | Stillwise rebuild | Gap closed |
|---|---|---|---|
| Primary experience | One quote, mood-first, typographic | One quote, immediate, image + quote + source | Stronger editorial hierarchy |
| Platform | Anna App bundle + Chrome extension | Standard React web app | No platform-specific runtime required |
| Content acquisition | AI-curated in Anna App; curated offline deck in extension | Fixed verified public-domain catalog | No model dependency for correctness |
| Attribution | Author, lens, moment | Author, source work, locator, translator, rights, verification note | Source-grounded |
| Rights | Not modeled | Explicit `rightsStatus` and `redistributionAllowed` | Editorial safety |
| No-repeat ledger | Recent/limited ledger, 400 seen keys in extension | Canonical history with DB uniqueness and idempotency | Stronger guarantee |
| Exhaustion | Rotating deck fallback | Explicit exhausted/filtered-exhausted states | Honest state |
| Favorites | Saved sheet / storage-local | Full library with search, filter, sort, export, undo | Blueprint-aligned |
| Preferences | Theme, translation in Anna App | Theme, text size, image-free, motion, categories, notes | Blueprint-aligned |
| Imagery | AI portraits/backgrounds in Anna App | 18 original, curated, attributed SVGs | Meaningful and license-auditable |
| Public routes | None stable | `/quote/:id`, `/author/:slug` | Shareable, stable |
| Editorial workflow | None | Stages, gates, duplicate detection, import, audit | Core blueprint requirement |
| Data model | App-scope storage / extension storage | Normalized SQL migration + IndexedDB local model | Growth path |
| Auth/sync | Platform account storage | Not activated; prepared schema | Honest external dependency |
| Testing | Validate + harness + screenshots | Vitest + Playwright + axe | Repeatable automated evidence |

**What was deliberately kept:** warm-paper/deep-ink typographic calm, one-quote focus, mood sensitivity, and the no-repeat ethic.

**What was deliberately retired as primary mechanisms:** AI generation as the source of truth, mood free-text as a primary input, rotating interpretive lenses as visible metadata, and platform-only storage.

---

## 5. Key engineering decisions

### 5.1 Local-first over premature backend coupling

The blueprint prioritizes Phases 01 and 02 before backend work. With no Supabase credentials, the app runs fully as a local demonstration. The repository layer isolates IndexedDB so a future API-backed repository can replace it without changing UI components.

### 5.2 CSS tokens over utility classes

The PDF supplies exact palette values and typography roles. Hand-authored CSS custom properties preserve those values directly and make the light/dark/text-size/motion contract explicit in one file.

### 5.3 Deterministic original artwork

Runtime-generated imagery would violate “Do not regenerate images every time a quotation is opened” and would complicate licensing. Deterministic SVG generation produces stable, attributable, tiny assets.

### 5.4 Editorial gates in both UI and SQL

`canPublish()` prevents accidental publication in the local dashboard. The SQL view enforces the same publication rule for future server queries. This reflects the blueprint’s warning that enforcement must not live only in the UI.

### 5.5 Honest placeholders

The Login page does not fake authentication. It explains that no account is needed and cloud sync is not configured. External dependencies are documented rather than simulated.

---

## 6. Traceability matrix

| Blueprint mechanism | Code / asset | Verification |
|---|---|---|
| One quote at a time | `src/pages/Discover.tsx`, `src/components/QuoteStage.tsx` | E2E 1, visual QA |
| Canonical IDs | `src/data/catalog.ts`, `src/types.ts` | Unit engine tests |
| History exclusion | `src/lib/engine.ts`, `src/lib/repo.ts` | Unit + E2E 1/5 |
| Idempotency | `newRequestId()`, `serveNext()` | `repo.test.ts` |
| Serialized writes | `serialize()` in `repo.ts` | `repo.test.ts` |
| Exhaustion | `selectNext()` result types | `engine.test.ts`, E2E 5 |
| Favorites | `src/lib/repo.ts`, `src/pages/Favorites.tsx` | E2E 2 |
| Guest identity | `getGuestId()` | `repo.test.ts` |
| Cross-tab sync | `src/lib/sync.ts`, `AppContext.tsx` | Implemented; manual multi-tab QA pending |
| Mood refinement | Removed from the reading screen; metadata remains in `engine.ts` and settings | Unit mood test |
| Reading preferences | `Settings.tsx`, `index.html` boot script | E2E 3 |
| Translation language/cache | `TranslationControl.tsx`, `languages.ts`, `translate.ts`, `db.ts` translations store | E2E 4 |
| Simplified reading actions | `QuoteStage.tsx`, `Layout.tsx`, `Discover.tsx` | E2E 6 |
| Meaningful image pairing | `catalog.ts`, `ArtworkFigure.tsx` | Visual QA |
| Editorial workflow | `Admin.tsx`, `engine.ts` | E2E 9 |
| Duplicate detection | `src/lib/text.ts` | `text.test.ts` |
| SQL schema/RLS | `supabase/migrations/0001_stillwise_core.sql` | Static SQL review |
| Accessibility | `app.css`, semantic components | E2E 8 (axe) |
| Responsive | `app.css` | E2E 7, visual QA |

---

## 7. Validation performed

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | 15/15 passed |
| `npm run build` | Passed |
| `npm run test:e2e` | 9/9 passed (including translation persistence) |
| Axe serious/critical on `/`, `/favorites`, `/settings` | No violations |
| Desktop light/dark visual QA | Reviewed; text dark and legible after animation fix |
| Mobile 375 visual QA | Reviewed |
| Admin 1280 visual QA | Reviewed |
| 320px / 375px overflow e2e | Passed |

The final accessibility failure encountered during validation was caused by the entrance animation temporarily reducing text opacity. It was fixed by replacing the opacity fade with a transform-only `settle-in` animation and adding a settle wait before the axe scan. The full suite then passed.

---

## 8. Incomplete or external dependencies

The following are **not implemented as live integrations** and must not be represented as working production services:

1. **Supabase project** — create project, apply `0001_stillwise_core.sql`, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. **Authentication** — enable magic-link and/or Google provider; replace the informational Login page with real auth UI.
3. **Server-side repository** — move discovery selection and history writes behind a transaction-secure API or RPC; keep IndexedDB for guest/offline fallback.
4. **Guest-to-account merge** — implement server-side merge with unique constraints.
5. **RLS verification** — test policies with real authenticated and anonymous roles.
6. **Hosted editorial access** — replace the local `VITE_EDITORIAL_KEY` gate with server-side admin authorization.
7. **Media storage/CDN** — replace local SVG paths with Supabase Storage or a CDN, and add AVIF/WebP derivatives if photographic content is introduced.
8. **Rate limiting and abuse protection** — required for public APIs.
9. **Performance lab** — measure LCP/INP/CLS and Lighthouse scores under realistic mobile conditions.
10. **Full responsive sweep** — e2e now covers 320/375/430/768/1024/1440 plus 812×375 and 1024×768 landscape; real-device QA is still advisable.
11. **Content scale** — expand from 31 verified quotes toward the blueprint’s 500/1,000/10,000 targets through editorial review.
12. **Editorially reviewed translations** — machine translation is implemented and labelled; canonical verified variants still need editorial review before they can be treated as source-grounded quotations.
13. **Future personalization** — reminders, user-created collections, offline saved-quote sync, and text-to-speech remain out of scope.
14. **Deployment** — no site was published; deployment instructions are documented but not executed.

---

## 9. Maintenance notes

- Add quotes only through the editorial workflow; never publish unverified text directly into `QUOTES`.
- Run `node scripts/generate-art.mjs` only when intentionally changing the artwork system; generated SVGs are committed.
- Keep `sourceId`, `verificationNote`, `rightsStatus`, and `workflowStage` populated for every new quote.
- If a quote text changes materially, review its image matching and verification note.
- When connecting a backend, preserve canonical IDs and `(user_id, request_id)` idempotency.
- Re-run `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` before every release.
- Keep the entrance animation transform-only so text contrast remains stable during page transitions.

---

## 10. Source map

| PDF pages | Section | Primary use in this document |
|---|---|---|
| 1–3 | Overview / guiding principle | Product framing |
| 4–5 | Product vision | Core principles and non-goals |
| 6–7 | Design system | Tokens, typography, layout |
| 8–9 | Primary experience | Home hierarchy and interactions |
| 10–13 | Visual storytelling / image art direction | Image relationships and fallback |
| 14–17 | Content library / editorial standards | Diversity, verification, rights |
| 18–19 | Discovery engine | Non-repetition algorithm |
| 20–21 | User persistence | Guest/account/favorites/exhaustion |
| 22–23 | Personalization | Mood, reading preferences, future features |
| 24–25 | Interaction design | Motion, sharing, artwork, anti-pressure rules |
| 26–27 | Technical architecture | Stack, routes, engineering standards |
| 28–29 | Data model | Tables and mandatory constraints |
| 30–31 | Editorial dashboard | Workflow, duplicates, reports |
| 32–33 | Quality standards | A11y, performance, privacy, responsive |
| 34–35 | Roadmap | Phase status |
| 36–37 | Acceptance criteria | Verification checklist |
| 38–39 | Final directives | Deliverables and honesty requirements |

---

## 11. Post-research product updates

Three changes were requested after the initial research and build:

1. **Keep translation as a core feature.** The old Dose of Quotes translation behaviour has been restored in the rebuilt app:
   - 33 built-in target languages carried over from the Anna App.
   - “Auto” resolves to the first non-English browser preference.
   - “Other language…” accepts a free-text language name.
   - The chosen language is pinned, remembered in preferences, and preselected on later use.
   - Translations are cached per quotation and language in IndexedDB, so reopening a quotation does not call the provider again.
   - The original quotation, author, source, and rights record remain authoritative; translations are labelled as machine-assisted and not editorially verified.
   - Default provider is the public MyMemory endpoint. `VITE_TRANSLATION_API_URL` can point to a compatible proxy.
2. **Rename the product to Timeless Wisdom Quotes.** User-facing copy, the HTML title, share title, downloaded filenames, artwork branding, artwork credits, and documentation now use **Timeless Wisdom Quotes**. Internal folder names, database names, and boot keys remain `stillwise` so existing local data continues to work.
3. **Simplify the reading screen.** The product owner requested the action order **Translate | Copy | Share | Save** and the removal of three pieces of secondary UI:
   - The **Download Image** feature, including its dialog, canvas renderer, and download filename logic.
   - The **“What do you need today?”** refinement button and dialog from the primary screen.
   - The **“Swipe left or press the right arrow…”** hint and the entire site footer.
   The underlying image pairing, mood metadata, preferred themes, keyboard/swipe navigation, and quote routes remain; only the requested visible controls and decorative chrome were removed.

These updates supersede the earlier notes that described translation as disabled and artwork export/refinement as active primary features. The remaining editorial gap is not the translation UI or cache, but the absence of **editorially reviewed canonical language variants** that could be treated as source-grounded quotations.
