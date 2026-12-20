# Timeless Wisdom Quotes

A quiet digital sanctuary of wisdom — one verified thought at a time.

This is the rebuilt web application described in `../docs/stillwise/RESEARCH_AND_GAP_ANALYSIS.md`, based on the supplied **Stillwise Application Master Prompt v1.0**. The product name is now **Timeless Wisdom Quotes**; internal folder and storage identifiers remain `stillwise` for continuity. It runs fully in local demonstration mode without accounts or API keys.

---

## What is implemented

- Immediate single-quotation reading experience at `/`, with no onboarding or feed.
- Non-repeating discovery using canonical IDs, persistent guest history, idempotent request IDs, serialized writes, and explicit exhaustion states.
- Favorites library with search, category filter, author sort, copy, share, export, and undo on removal.
- Local persistence in IndexedDB: guest identity, history, favorites, notes, preferences, and editorial state.
- Cross-tab coordination through `BroadcastChannel`.
- A deliberately quiet reading screen with only four actions: Translate, Copy, Share and Save. No refinement button, swipe hint or site footer.
- Translation into 33 listed languages plus a free-text “Other language…” option, with a remembered default language, per-quotation cache, show/hide control, and clear machine-translation labelling.
- Light, dark, and automatic themes; three text sizes; image-free mode; reduced motion.
- Stable public routes for quotations and authors.
- A local editorial dashboard with workflow stages, publication gates, duplicate detection, draft-only imports, and representation reports.
- 31 verified public-domain quotations with source locators and rights records.
- 18 original SVG illustrations with alt text, creator, license, credit, focal point, and redistribution metadata.
- Supabase PostgreSQL migration with normalized tables, mandatory uniqueness constraints, RLS policies, a public discovery view, atomic `next_quote()` RPC, and guest merge function.
- Automated unit, browser, and accessibility tests.

---

## Quick start

Requirements: Node.js 20+ and npm.

```bash
cd "D:/000000 Lab/Daily Quotes/stillwise"
npm install
npm run dev
```

Open <http://127.0.0.1:4173>.

Production build and preview:

```bash
npm run build
npm run preview
```

The app opens directly into a quotation. No sign-in is required.

---

## Routes

| Route | Purpose |
|---|---|
| `/` | Main discovery experience |
| `/favorites` | Saved quotation library |
| `/settings` | Reading preferences, export, erase |
| `/quote/:id` | Stable shared quotation view; not counted as new discovery |
| `/author/:slug` | Author context and quotations |
| `/about` | Purpose, editorial standards, image policy |
| `/privacy` | Local-first data explanation |
| `/login` | Honest placeholder explaining that accounts are not configured |
| `/admin` | Local editorial dashboard |

---

## Project structure

```text
stillwise/
├── public/art/                 18 generated original SVGs
├── scripts/generate-art.mjs     deterministic artwork generator
├── src/
│   ├── components/             QuoteStage, translation control, layout, artwork figure, toast
│   ├── context/AppContext.tsx  hydration, preferences, current quote, sync
│   ├── data/catalog.ts          authors, sources, categories, quotes, artwork metadata
│   ├── lib/                     engine, repo, db, text, languages, translate, format, sync
│   ├── pages/                   route components
│   ├── styles/app.css           design tokens and responsive layout
│   └── types.ts                 domain model
├── supabase/migrations/         relational schema and RLS
├── e2e/                         Playwright scenarios
├── .env.example                 configuration template
└── package.json
```

---

## Core mechanisms

### Non-repetition

`src/lib/engine.ts` selects from eligible, verified, rights-cleared, published quotations and excludes every canonical ID already served to the guest. `src/lib/repo.ts` serializes writes, treats request IDs idempotently, and records history before returning a quotation. Favorites and filters never reset history. Exhaustion returns `exhausted` or `filtered-exhausted` instead of silently repeating.

### Publication gates

`canPublish()` requires a source record, a primary image, verified attribution, cleared/public-domain rights, and the published workflow stage. The SQL migration enforces the same rule in `public_discoverable_quotes` for future server-side queries.

### Local privacy

All personal data stays in the browser unless a backend is intentionally connected. Settings provides JSON export and typed `ERASE` confirmation. Clearing browser data removes guest history; the Privacy page says so plainly.

### Translation

The old Dose of Quotes translation behaviour is retained: the reader can choose from 33 languages, select “Auto” from browser preferences, type any other language name, and the chosen language is pinned and remembered. Translations are cached per quotation and language in IndexedDB, so revisiting a quotation does not call the service again. The original quotation and verified author/source stay dominant; the translation is labelled as machine-assisted and not editorially verified.

### Artwork

Artwork is stable metadata, not generated during reading. Each quote records whether its image is direct, metaphorical, or emotionally matched. If an image fails, the UI renders a calm typographic fallback instead of a broken image. Images are for reading only; the downloadable-artwork feature was removed from the primary screen.

---

## Editorial dashboard

Open `/admin` and enter the editorial key. The default local key is `timeless-wisdom-quotes-local-editor`; set `VITE_EDITORIAL_KEY` to override it.

Tabs:

- **Overview** — approved content, pending reviews, missing images, representation.
- **Library** — searchable quote table.
- **Review** — stage-by-stage workflow controls.
- **Editor** — edit attribution, source, rights, image, categories, and moods.
- **Import** — CSV/JSON draft import with duplicate detection.
- **Audit** — local editorial action log.

The local gate is for demonstration only. A hosted deployment must use server-side admin authorization.

To regenerate demonstration artwork:

```bash
node scripts/generate-art.mjs
```

---

## Environment

Copy `.env.example` to `.env.local` only if you are connecting optional services.

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_EDITORIAL_KEY=timeless-wisdom-quotes-local-editor
VITE_TRANSLATION_API_URL=
```

The local app runs with all values empty. Translation defaults to the public MyMemory endpoint; set `VITE_TRANSLATION_API_URL` to a MyMemory-compatible proxy if you prefer. Never place a `service_role` key or database password in a `VITE_` variable.

---

## Optional Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/0001_stillwise_core.sql` in the SQL editor or via the Supabase CLI.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`.
4. Enable email magic-link and/or Google auth in Supabase Auth.
5. Assign `app_metadata.role = 'editor'` to editorial users.
6. Replace the informational Login page with a real auth flow.
7. Wire the React repository layer to `public.next_quote()` and the private tables.
8. Test RLS as both anonymous and authenticated roles.

The migration includes:

- `profiles`, `authors`, `quotes`, `quote_variants`, `sources`, `categories`, `quote_categories`, `images`, `quote_images`, `quote_history`, `favorites`, `discovery_state`, `notes`, `editorial_audit`.
- Mandatory uniqueness on `(user_id, quote_id)`, `(user_id, request_id)`, and `(quote_id, category_id)`.
- RLS policies for public discovery and private user records.
- `next_quote(request_id, category_ids)` for idempotent, serialized discovery.
- `merge_guest_data(history, favorites)` for account migration.

These services are **not activated** in the current build.

---

## Testing

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Current results:

- TypeScript strict typecheck: passed.
- Vitest: 15/15 passed.
- Production build: passed.
- Playwright: 9/9 passed, including translation persistence and cache coverage.
- Axe serious/critical checks on `/`, `/favorites`, `/settings`: no violations.

The entrance animation is transform-only so reading text stays at full contrast during page transitions.

---

## Deployment

The app is a static Vite build. Deploy `dist/` to any static host with SPA fallback routing, or run `npm run preview` locally. To publish through WorkBuddy, use the built-in site publishing flow after building.

Before a public deployment:

- Set a strong `VITE_EDITORIAL_KEY` or remove the local dashboard gate in favor of server auth.
- Connect Supabase if cross-device history, auth, or hosted editorial access is required.
- Add rate limiting at the API layer.
- Measure LCP, INP, CLS, and Lighthouse scores on a real mobile profile.
- Confirm all public-domain and rights notes with an editor.

---

## Maintenance

- Add quotations through the editorial workflow, never directly as “verified” text.
- Preserve canonical IDs when editing; changing a quote ID breaks history continuity.
- Keep `sourceId`, `verificationNote`, `rightsStatus`, and `workflowStage` complete.
- Re-run the full test suite before every release.
- Review image matching whenever a quotation’s meaning or translation changes.
- Keep motion transform-only to avoid transient contrast failures.

---

## Incomplete or external dependencies

Not implemented as live integrations:

- Supabase project connection and applied migration.
- Email magic-link / Google authentication and cross-device sync.
- Guest-to-account merge at runtime.
- Server-side admin authorization and API rate limiting.
- Hosted media storage or AVIF/WebP derivatives.
- Production deployment and lab performance measurements.
- Editorially reviewed canonical translation variants (machine translation itself is implemented and labelled).
- User-created collections, reminders, offline saved-quote sync, and text-to-speech.
- Expansion from 31 verified quotes to the blueprint’s 500/1,000/10,000 targets.
- Real-device responsive QA beyond the automated width and landscape sweep.

See `../docs/stillwise/RESEARCH_AND_GAP_ANALYSIS.md` for the full traceability matrix and acceptance-criteria status.
