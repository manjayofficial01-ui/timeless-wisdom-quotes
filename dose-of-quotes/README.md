# Timeless Wisdom Quotes (Anna App)

One quote, tuned to your mood and this moment. Choose your moods (or type them
in your own words) → Anna's AI curates **one** quote using your mood, the local
moment (time of day, weekday, timezone), your quiet history of doses and saves,
and one rotating interpretive lens (stoic · poetic · scientific · humorous ·
spiritual · literary · minimalist · rebel). Save what lands with ♥.

## Layout

```
manifest.json    Anna App manifest (schema 4, bundle-only)
app.json         store listing
bundle/          static SPA (index.html · app.js · style.css · icon.svg)
fixtures/        mock LLM replies for `anna-app dev --mock-llm`
```

## Local development

```bash
anna-app validate --strict
anna-app dev --mock-llm fixtures/replies.jsonl   # deterministic, offline
anna-app dev --storage aps                       # real AI + durable APS storage
```

Harness serves http://localhost:5180/ (hot reload).

## Design notes

- Durable state lives in APS `storage.*` **app scope** (explicit `scope` on
  every call); localStorage is only an instant-boot mirror.
- Location = IANA timezone (no permission prompts); the AI brief passes the
  raw tz, which pins the country truthfully.
- If the AI is unreachable/over quota, a built-in public-domain deck serves an
  "offline dose" — same typography, honest label.
- Type/graphics: display serif (system stack, CSP-safe), golden-section
  placement, 8-pt grid, WCAG 2.2 AA contrast, host-driven light/dark.

Project docs: `../docs/product/` (CONCEPT · SKETCH · ROADMAP · VALIDATION · PROGRESS).
