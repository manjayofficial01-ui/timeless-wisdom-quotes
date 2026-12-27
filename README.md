# Timeless Wisdom Quotes

[![MITNC-1.0 License](https://img.shields.io/badge/license-MITNC--1.0-blue.svg)](LICENSE)
[![Web App](https://img.shields.io/badge/web-live-brightgreen.svg)](https://timeless-wisdom-quotes.vercel.app)

🇳🇵 Made in Nepal by ViboCoder — Manjay Dongol

- **Author / VibeCoder:** Manjay Dongol
- **Country:** Nepal 🇳🇵
- **GitHub Profile:** <https://github.com/manjayofficial01-ui>
- **Web App:** <https://timeless-wisdom-quotes.vercel.app>
- **Repository:** <https://github.com/manjayofficial01-ui/dose-of-quotes>

Timeless Wisdom Quotes is a quiet home for verified wisdom. Open it and one thought is already waiting — no onboarding, no feed, no streak, and no pressure to keep scrolling. The web app keeps history, favorites, translation cache, and preferences on the device; the Chrome extension stays fully offline; and the Anna App adds AI curation plus translation through Anna's built-in AI.

## Features

- One verified quotation at a time, with a permanent canonical ID and no repeats in normal discovery.
- Favorites library with search, filters, sorting, notes, and export.
- Translation into 33 languages plus free-text languages, with a remembered default and per-quotation cache.
- Original editorial artwork with meaningful image pairing and graceful typographic fallback.
- Local-first privacy: guest identity, history, favorites, notes, and preferences live in IndexedDB.
- Light, dark, and automatic themes; three text sizes; image-free mode; reduced motion.
- Local editorial dashboard with workflow stages, publication gates, duplicate detection, and representation reports.
- Chrome extension: offline mood-aware quotes, saved quotes, and a floating window.
- Anna App: mood-aware AI curation, translation, writer portraits, atmospheric backgrounds, and durable APS storage.

## Screenshots

![Timeless Wisdom Quotes discovery view](docs/screenshots/01-discover-desktop.png)
![Timeless Wisdom Quotes mobile discovery](docs/screenshots/02-discover-mobile.png)
![Timeless Wisdom Quotes dark theme](docs/screenshots/03-dark-theme.png)
![Timeless Wisdom Quotes favorites](docs/screenshots/04-favorites.png)
![Timeless Wisdom Quotes editorial dashboard](docs/screenshots/05-editorial-dashboard.png)

## Installation

### Web

Open the hosted app at <https://timeless-wisdom-quotes.vercel.app>. No install, account, or API key is required.

### Chrome extension

1. Download or clone this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the `chrome-extension/` folder.
4. Pin **Timeless Wisdom Quotes** and click the toolbar icon.

The extension is MV3, uses only the `storage` permission, and works offline.

### Anna App

Open Anna, search for **Timeless Wisdom Quotes**, and launch the app. Core curation and translation use Anna's built-in AI; no personal API key is needed.

### From source

```bash
git clone https://github.com/manjayofficial01-ui/dose-of-quotes.git
cd dose-of-quotes
cd stillwise
npm install
npm run dev
```

Then open <http://127.0.0.1:4173>. The production build is generated with `npm run build`.

## Usage

1. Open the app and read the quotation already on screen.
2. Use **Translate**, **Copy**, **Share**, or **Save** — the reading screen has only those four actions.
3. Press **Next wisdom** or the right arrow for a previously unseen quotation.
4. Open **Favorites** to revisit saved thoughts, search them, add notes, or export the library.
5. Use **Settings** for theme, text size, image-free reading, reduced motion, preferred themes, data export, and erasure.

## Build from source

```bash
cd stillwise
npm install
npm run typecheck
npm test
npm run build
```

Anna App validation:

```bash
cd dose-of-quotes
anna-app validate --strict
anna-app dev --mock-llm fixtures/replies.jsonl
```

## Project structure

```text
.
├── stillwise/                 # React + TypeScript + Vite web app
├── chrome-extension/           # MV3 offline popup and floating window
├── dose-of-quotes/             # Anna App bundle and store metadata
├── docs/
│   ├── stillwise/              # Blueprint research and gap analysis
│   ├── screenshots/            # App-only repository screenshots
│   └── icon-concepts/          # New Timeless Wisdom Quotes icon assets
├── LICENSE                     # MITNC-1.0 attribution
└── README.md
```

## Tests

```bash
cd stillwise
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Current web results: strict typecheck passed, 15 unit tests passed, production build passed, and 9 Playwright e2e tests passed, including translation persistence, accessibility, and responsive checks.

Anna App validation passes with `anna-app validate --strict`. The Chrome extension is verified by loading the unpacked folder in Chrome.

## Privacy

The web app is local-first. Guest identity, history, favorites, notes, translation cache, and preferences are stored in IndexedDB on the device. Translation calls go to the configured translation provider only when a user explicitly requests a translation; the original quotation and its verified attribution remain unchanged. No reading history is sold or shared.

The Chrome extension saves quotes and history locally with `chrome.storage.local` and makes no network requests. The Anna App uses APS storage with explicit app scope and Anna's built-in AI for optional curation and translation.

## Documentation

- [Stillwise blueprint research and gap analysis](docs/stillwise/RESEARCH_AND_GAP_ANALYSIS.md)
- [Web app setup and maintenance](stillwise/README.md)
- [Icon concepts](docs/icon-concepts/)

## License

[MITNC-1.0](LICENSE) © 2026 Manjay Dongol (ViboCoder), Nepal 🇳🇵
