// Timeless Wisdom Quotes — one quote, tuned to your mood and this moment.
// Bundle-only Anna App. Durable state: APS storage, app scope (explicit on
// every call); localStorage is a boot-speed mirror only.
// The SDK is imported dynamically so a no-host environment (plain browser
// preview) can still fall back to the offline deck.

/* ============================================================
   Data
   ============================================================ */

const MOODS = [
  ["happy", "Happy"],
  ["calm", "Calm"],
  ["hopeful", "Hopeful"],
  ["grateful", "Grateful"],
  ["motivated", "Motivated"],
  ["restless", "Restless"],
  ["tired", "Tired"],
  ["anxious", "Anxious"],
  ["overwhelmed", "Overwhelmed"],
  ["lonely", "Lonely"],
  ["sad", "Sad"],
  ["nostalgic", "Nostalgic"],
];

const LENSES = ["stoic", "poetic", "scientific", "humorous", "spiritual", "literary", "minimalist", "rebel"];

const LENS_LABEL = {
  stoic: "A stoic take",
  poetic: "A poetic note",
  scientific: "Through science",
  humorous: "A wry smile",
  spiritual: "A quiet whisper",
  literary: "From literature",
  minimalist: "A minimal truth",
  rebel: "A gentle push",
};

const LENS_HUE = {
  stoic: "#6B7D6A",
  poetic: "#A26E7C",
  scientific: "#5E7E97",
  humorous: "#C08A3E",
  spiritual: "#8B6FA0",
  literary: "#7C6455",
  minimalist: "#8A8A8A",
  rebel: "#B0503F",
};

const VALENCE = {
  happy: "high", hopeful: "high", grateful: "high", motivated: "high",
  calm: "calm", restless: "seeking", nostalgic: "seeking",
  tired: "low", anxious: "low", overwhelmed: "low", lonely: "low", sad: "low",
};

// Offline deck — public-domain / classic lines, tagged by valence + time fit.
// Used when Anna's AI is unreachable, over quota, or returns garbage.
const DECK = [
  { q: "The wound is the place where the Light enters you.", a: "Rumi", v: "low", t: "any", l: "spiritual" },
  { q: "Even the darkest night will end and the sun will rise.", a: "Victor Hugo", v: "low", t: "evening", l: "literary" },
  { q: "This too shall pass.", a: "Persian proverb", v: "low", t: "any", l: "stoic" },
  { q: "The best way out is always through.", a: "Robert Frost", v: "low", t: "any", l: "literary" },
  { q: "Fall seven times, stand up eight.", a: "Japanese proverb", v: "low", t: "morning", l: "stoic" },
  { q: "You do not have to be good. You only have to let the soft animal of your body love what it loves.", a: "Mary Oliver", v: "low", t: "any", l: "poetic" },
  { q: "Almost everything will work again if you unplug it for a few minutes, including you.", a: "Anne Lamott", v: "low", t: "evening", l: "humorous" },
  { q: "The impediment to action advances action. What stands in the way becomes the way.", a: "Marcus Aurelius", v: "low", t: "morning", l: "stoic" },
  { q: "He who has a why to live can bear almost any how.", a: "Friedrich Nietzsche", v: "low", t: "any", l: "literary" },
  { q: "Everything can be taken from a man but one thing: the last of the human freedoms.", a: "Viktor Frankl", v: "low", t: "any", l: "stoic" },
  { q: "In the middle of winter, I found there was, within me, an invincible summer.", a: "Albert Camus", v: "low", t: "evening", l: "poetic" },

  { q: "Happiness depends upon ourselves.", a: "Aristotle", v: "high", t: "morning", l: "stoic" },
  { q: "Joy is not in things; it is in us.", a: "Richard Wagner", v: "high", t: "any", l: "poetic" },
  { q: "Wherever you go, go with all your heart.", a: "Confucius", v: "high", t: "any", l: "spiritual" },
  { q: "Start where you are. Use what you have. Do what you can.", a: "Arthur Ashe", v: "high", t: "morning", l: "minimalist" },
  { q: "Do small things with great love.", a: "Mother Teresa", v: "high", t: "any", l: "spiritual" },
  { q: "Let us be grateful to people who make us happy.", a: "Marcel Proust", v: "high", t: "any", l: "literary" },
  { q: "Every morning we are born again. What we do today is what matters most.", a: "Buddha", v: "high", t: "morning", l: "spiritual" },
  { q: "The future belongs to those who believe in the beauty of their dreams.", a: "Eleanor Roosevelt", v: "high", t: "morning", l: "rebel" },
  { q: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", a: "Will Durant", v: "high", t: "morning", l: "scientific" },
  { q: "Whether you think you can or you think you can't, you're right.", a: "Henry Ford", v: "high", t: "morning", l: "rebel" },
  { q: "Nothing is impossible; the word itself says 'I'm possible'.", a: "Audrey Hepburn", v: "high", t: "any", l: "humorous" },

  { q: "Adopt the pace of nature: her secret is patience.", a: "Ralph Waldo Emerson", v: "calm", t: "morning", l: "poetic" },
  { q: "Within you, there is a stillness and a sanctuary to which you can retreat at any time.", a: "Hermann Hesse", v: "calm", t: "evening", l: "spiritual" },
  { q: "Nature does not hurry, yet everything is accomplished.", a: "Lao Tzu", v: "calm", t: "any", l: "stoic" },
  { q: "Smile, breathe and go slowly.", a: "Thich Nhat Hanh", v: "calm", t: "any", l: "minimalist" },
  { q: "Silence is a source of great strength.", a: "Lao Tzu", v: "calm", t: "evening", l: "stoic" },
  { q: "Rest is not idleness.", a: "John Lubbock", v: "calm", t: "evening", l: "minimalist" },

  { q: "Not all those who wander are lost.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "literary" },
  { q: "The cure for boredom is curiosity. There is no cure for curiosity.", a: "Dorothy Parker", v: "seeking", t: "any", l: "humorous" },
  { q: "I have not failed. I've found ten thousand ways that won't work.", a: "Thomas Edison", v: "seeking", t: "morning", l: "scientific" },
  { q: "No man ever steps in the same river twice.", a: "Heraclitus", v: "seeking", t: "any", l: "stoic" },
  { q: "The only true wisdom is in knowing you know nothing.", a: "Socrates", v: "seeking", t: "any", l: "stoic" },
  { q: "Memory is the diary we all carry about with us.", a: "Oscar Wilde", v: "seeking", t: "evening", l: "literary" },
  { q: "Life can only be understood backwards; but it must be lived forwards.", a: "Søren Kierkegaard", v: "seeking", t: "any", l: "literary" },
  { q: "What you seek is seeking you.", a: "Rumi", v: "seeking", t: "morning", l: "spiritual" },
  { q: "A ship in harbor is safe, but that is not what ships are built for.", a: "John A. Shedd", v: "seeking", t: "morning", l: "rebel" },
  { q: "Yesterday I was clever, so I wanted to change the world. Today I am wise, so I am changing myself.", a: "Rumi", v: "seeking", t: "any", l: "spiritual" },

  { q: "You have power over your mind — not outside events. Realize this, and you will find strength.", a: "Marcus Aurelius", v: "any", t: "morning", l: "stoic" },
  { q: "It is not the event, but our opinion about it, that upsets us.", a: "Epictetus", v: "any", t: "any", l: "stoic" },
  { q: "When you arise in the morning, think what a precious privilege it is to be alive.", a: "Marcus Aurelius", v: "any", t: "morning", l: "stoic" },
    { q: "The soul becomes dyed with the color of its thoughts.", a: "Marcus Aurelius", v: "any", t: "any", l: "stoic" },

    { q: "Know thyself.", a: "Inscription at Delphi", v: "any", t: "any", l: "stoic" },
    { q: "The journey of a thousand miles begins with a single step.", a: "Lao Tzu", v: "high", t: "morning", l: "minimalist" },
    { q: "That which does not kill us makes us stronger.", a: "Friedrich Nietzsche", v: "low", t: "any", l: "stoic" },
    { q: "The mind is everything. What you think you become.", a: "Buddha", v: "seeking", t: "any", l: "spiritual" },
    { q: "Peace comes from within. Do not seek it without.", a: "Buddha", v: "calm", t: "any", l: "spiritual" },
    { q: "Turn your face to the sun and the shadows fall behind you.", a: "Maori proverb", v: "high", t: "any", l: "poetic" },
    { q: "A smooth sea never made a skilled sailor.", a: "Proverb", v: "low", t: "any", l: "rebel" },
    { q: "Little by little, one travels far.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "poetic" },
    { q: "All we have to decide is what to do with the time that is given us.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "literary" },
    { q: "It always seems impossible until it is done.", a: "Nelson Mandela", v: "high", t: "any", l: "rebel" },
    { q: "The best time to plant a tree was twenty years ago. The second best time is now.", a: "Proverb", v: "high", t: "morning", l: "rebel" },
    { q: "Every storm runs out of rain.", a: "Maya Angelou", v: "low", t: "any", l: "poetic" },
    { q: "You are the sky. Everything else is just the weather.", a: "Pema Chödrön", v: "calm", t: "any", l: "spiritual" },
    { q: "Do what you can, with what you have, where you are.", a: "Theodore Roosevelt", v: "high", t: "any", l: "minimalist" },
    { q: "Believe you can and you're halfway there.", a: "Theodore Roosevelt", v: "high", t: "morning", l: "rebel" },
    { q: "Keep your face always toward the sunshine, and shadows will fall behind you.", a: "Walt Whitman", v: "high", t: "morning", l: "poetic" },
    { q: "Happiness is not something ready made. It comes from your own actions.", a: "Dalai Lama", v: "high", t: "any", l: "spiritual" },
    { q: "Out of suffering have emerged the strongest souls.", a: "Kahlil Gibran", v: "low", t: "any", l: "poetic" },
    { q: "The deeper that sorrow carves into your being, the more joy you can contain.", a: "Kahlil Gibran", v: "low", t: "any", l: "poetic" },
    { q: "Tough times never last, but tough people do.", a: "Robert H. Schuller", v: "low", t: "any", l: "rebel" },
    { q: "If you are going through hell, keep going.", a: "Winston Churchill", v: "low", t: "any", l: "rebel" },
    { q: "Success is not final, failure is not fatal: it is the courage to continue that counts.", a: "Winston Churchill", v: "low", t: "any", l: "stoic" },
    { q: "Optimism is the faith that leads to achievement. Nothing can be done without hope and confidence.", a: "Helen Keller", v: "high", t: "morning", l: "literary" },
    { q: "We may encounter many defeats but we must not be defeated.", a: "Maya Angelou", v: "low", t: "any", l: "literary" },
    { q: "Never confuse a single defeat with a final defeat.", a: "F. Scott Fitzgerald", v: "low", t: "any", l: "literary" },
    { q: "Courage does not always roar. Sometimes courage is the quiet voice at the end of the day saying, I will try again tomorrow.", a: "Mary Anne Radmacher", v: "low", t: "evening", l: "literary" },
    { q: "Alone we can do so little; together we can do so much.", a: "Helen Keller", v: "low", t: "any", l: "literary" },
];

const CURATOR = [
  "You are the curator of Timeless Wisdom Quotes, choosing ONE quote for ONE person, right now.",
  'Answer with ONLY compact JSON, no markdown, no commentary: {"quote":"...","author":"...","lens":"..."}.',
  "lens must be the requested lens verbatim.",
  "The quote must be real and attributable (public-domain literature, philosophy, poetry preferred) and at most 28 words.",
  'In author give the bare name (e.g. "Marcus Aurelius"); use "Unknown" only if truly unattributable.',
  "Meet the mood honestly — never force positivity on pain; meet them where they are, then move one degree toward light.",
  "Never reuse anything from the RECENT list.",
].join(" ");

const KEY_HIST = "dose/history";
const KEY_SAVED = "dose/saved";
const KEY_PORT = "dose/portraits";
const KEY_BG = "dose/backgrounds";
const KEY_PREFS = "dose/prefs";
const KEY_SEEN = "dose/seen";
const LS_HIST = "doq/history";
const LS_SAVED = "doq/saved";
const LS_PORT = "doq/portraits";
const LS_BG = "doq/backgrounds";
const LS_PREFS = "doq/prefs";
const LS_SEEN = "doq/seen";
const HIST_CAP = 60;
const SAVED_CAP = 100;
const PORTRAIT_CAP = 40;
const BG_CAP = 48;
const SEEN_CAP = 400;
const RECENT_BRIEF = 12; // entries passed to the AI as do-not-repeat
const AI_TIMEOUT = 20000; // app-side bound on a single llm.complete

const LOW_RX = /\b(sad|down|low|blue|tired|exhaust|drain|anxi|panic|scare|afraid|fear|worry|worr|stress|overwhelm|lonely|alone|lost|broken|heavy|hurt|numb|cry|cried|grief|grieving|dread|hopeless)\b/i;
const HIGH_RX = /\b(happy|joy|joyful|excit|grateful|thankful|love|loved|proud|amazing|great|wonderful|glad|cheer|delight|thrill|peaceful|calm|good)\b/i;

/* ============================================================
   State
   ============================================================ */

const state = { history: [], saved: [], portraits: {}, backgrounds: {}, prefs: {}, seen: [] }; // durable
let anna = null;                            // host runtime; null = standalone
let connected = false;
let hostThemeSet = false;
let current = null;                         // dose on screen
let saveTimer = 0;
let lensBag = [];
let noteTimer = 0;
let dosing = false;
let doseGen = 0;                            // stale-dose guard
let aiFailStreak = 0;                       // diagnostics: consecutive AI failures
let portraitBusy = false;                   // one image generation at a time
let bgBusy = false;
let translating = false;                    // one translation at a time
const translationCache = new Map();         // per dose: language key → {name, text}
let translationVisible = false;             // is a translation currently displayed
const portraitUrls = new Map();             // author → fresh signed url (this session)
const bgUrls = new Map();                   // cacheKey → fresh signed url (this session)

const selected = new Set();

const $ = (id) => document.getElementById(id);
const el = {
  savedBtn: $("saved-btn"), savedCount: $("saved-count"),
  chips: $("chips"), custom: $("custom-mood"), doseBtn: $("dose-btn"),
  backBtn: $("back-btn"), loading: $("dose-loading"), card: $("quote-card"),
  lensDot: $("lens-dot"), lensLabel: $("lens-label"),
  quoteText: $("quote-text"), quoteAuthor: $("quote-author"),
  portraitMono: $("portrait-mono"), portraitImg: $("portrait-img"),
  translateBtn: $("translate-btn"), translationBox: $("translation-box"),
  translationLang: $("translation-lang"), quoteTranslation: $("quote-translation"),
  langSelect: $("lang-select"), langOther: $("lang-other"), langPicker: $("lang-picker"),
  langChangeBtn: $("lang-change"),
  doseBg: $("dose-bg"),
  momentLine: $("moment-line"), heartBtn: $("heart-btn"),
  anotherBtn: $("another-btn"), saveNote: $("save-note"),
  savedLayer: $("saved-layer"), savedBackdrop: $("saved-backdrop"),
  savedClose: $("saved-close"), savedList: $("saved-list"), savedEmpty: $("saved-empty"),
};

/* ============================================================
   Small helpers
   ============================================================ */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clip = (q, n) => String(q).split(/\s+/).slice(0, n).join(" ");
const norm = (q) => String(q).toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim().slice(0, 30);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nextLens() {
  if (!lensBag.length) lensBag = shuffle(LENSES);
  return lensBag.pop();
}

  function seenRecently(quote) {
    const k = norm(quote);
    return state.seen.includes(k) || state.history.some((e) => norm(e.q) === k);
  }

/* ============================================================
   Storage — APS app scope is truth, localStorage is a mirror
   ============================================================ */

async function apsGet(key) {
  if (!connected || !anna?.storage?.get) return undefined;
  try {
    const r = await anna.storage.get({ key, scope: "app" });
    if (r == null) return undefined;
    if (typeof r === "object" && "value" in r) return r.exists === false ? undefined : r.value;
    return r;
  } catch {
    return undefined;
  }
}

async function apsSet(key, value) {
  if (!connected || !anna?.storage?.set) return false;
  try {
    await anna.storage.set({ key, value, scope: "app" });
    return true;
  } catch {
    return false;
  }
}

function mirrorSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function mirrorGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

// Persisted values are treated as untrusted input: wrong shapes must never
// reach the render/dose paths (a bad shape could wedge the app permanently).
function sanitizeEntries(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((e) => e && typeof e.q === "string" && typeof e.a === "string" && typeof e.t === "number")
    .slice(-HIST_CAP);
}

function sanitizeItems(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((i) => i && typeof i.q === "string" && typeof i.a === "string")
    .slice(0, SAVED_CAP);
}

function sanitizePortraits(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out = {};
  let n = 0;
  for (const [k, val] of Object.entries(v)) {
    if (n >= PORTRAIT_CAP) break;
    if (typeof k === "string" && k.length > 0 && k.length <= 80 && typeof val === "string" && val.length <= 200) {
      out[k] = val;
      n += 1;
    }
  }
  return out;
}

function sanitizeBackgrounds(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out = {};
  let n = 0;
  for (const [k, val] of Object.entries(v)) {
    if (n >= BG_CAP) break;
    if (typeof k === "string" && k.length > 0 && k.length <= 100 && typeof val === "string" && val.length <= 200) {
      out[k] = val;
      n += 1;
    }
  }
  return out;
}

function sanitizePrefs(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const lang = v.lang;
  if (!lang || typeof lang !== "object") return {};
  const key = typeof lang.key === "string" ? lang.key.slice(0, 80) : "";
  const name = typeof lang.name === "string" ? lang.name.slice(0, 60) : "";
  return key ? { lang: { key, name } } : {};
}

function sanitizeSeen(v) {
  const keys = Array.isArray(v) ? v : (Array.isArray(v?.keys) ? v.keys : []);
  const out = [];
  for (const k of keys) {
    if (typeof k === "string" && k.length > 0 && k.length <= 40) out.push(k);
    if (out.length >= SEEN_CAP) break;
  }
  return out;
}

function readMirror() {
  const h = sanitizeEntries(mirrorGet(LS_HIST)?.entries);
  const s = sanitizeItems(mirrorGet(LS_SAVED)?.items);
  const p = sanitizePortraits(mirrorGet(LS_PORT)?.map);
  const b = sanitizeBackgrounds(mirrorGet(LS_BG)?.map);
  const pr = sanitizePrefs(mirrorGet(LS_PREFS));
  const sn = sanitizeSeen(mirrorGet(LS_SEEN)?.keys);
  if (h.length) state.history = h;
  if (s.length) state.saved = s;
  if (Object.keys(p).length) state.portraits = p;
  if (Object.keys(b).length) state.backgrounds = b;
  if (pr.lang) state.prefs = pr;
  if (sn.length) state.seen = sn;
  // migrate: seed the ledger from history so pre-ledger doses still count
  state.seen = [...new Set([...state.seen, ...state.history.map((e) => norm(e.q))])].slice(-SEEN_CAP);
}

// Debounced write-through for routine updates (history logging).
function persistSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    mirrorSet(LS_HIST, { v: 1, entries: state.history });
    mirrorSet(LS_SAVED, { v: 1, items: state.saved });
    mirrorSet(LS_PORT, { v: 1, map: state.portraits });
    mirrorSet(LS_BG, { v: 1, map: state.backgrounds });
    mirrorSet(LS_PREFS, state.prefs);
    mirrorSet(LS_SEEN, { v: 1, keys: state.seen });
    apsSet(KEY_HIST, { v: 1, entries: state.history });
    apsSet(KEY_SAVED, { v: 1, items: state.saved });
    apsSet(KEY_PORT, { v: 1, map: state.portraits });
    apsSet(KEY_BG, { v: 1, map: state.backgrounds });
    apsSet(KEY_PREFS, state.prefs);
    apsSet(KEY_SEEN, { v: 1, keys: state.seen });
  }, 250);
}

// Last-moment flush so a quick window close doesn't drop the newest entry.
addEventListener("pagehide", () => {
  clearTimeout(saveTimer);
  mirrorSet(LS_HIST, { v: 1, entries: state.history });
  mirrorSet(LS_SAVED, { v: 1, items: state.saved });
  mirrorSet(LS_PORT, { v: 1, map: state.portraits });
  mirrorSet(LS_BG, { v: 1, map: state.backgrounds });
  mirrorSet(LS_PREFS, state.prefs);
  mirrorSet(LS_SEEN, { v: 1, keys: state.seen });
  if (connected) {
    apsSet(KEY_HIST, { v: 1, entries: state.history });
    apsSet(KEY_SAVED, { v: 1, items: state.saved });
    apsSet(KEY_PORT, { v: 1, map: state.portraits });
    apsSet(KEY_BG, { v: 1, map: state.backgrounds });
    apsSet(KEY_PREFS, state.prefs);
    apsSet(KEY_SEEN, { v: 1, keys: state.seen });
  }
});

// Immediate write-through for user-visible saves — the note must tell the truth.
async function commitNow() {
  const m1 = mirrorSet(LS_HIST, { v: 1, entries: state.history });
  const m2 = mirrorSet(LS_SAVED, { v: 1, items: state.saved });
  const m3 = mirrorSet(LS_PORT, { v: 1, map: state.portraits });
  const m4 = mirrorSet(LS_BG, { v: 1, map: state.backgrounds });
  const m5 = mirrorSet(LS_PREFS, state.prefs);
  const m6 = mirrorSet(LS_SEEN, { v: 1, keys: state.seen });
  const mirrored = m1 && m2 && m3 && m4 && m5 && m6;
  const durable = (await apsSet(KEY_HIST, { v: 1, entries: state.history }))
    && (await apsSet(KEY_SAVED, { v: 1, items: state.saved }))
    && (await apsSet(KEY_PORT, { v: 1, map: state.portraits }))
    && (await apsSet(KEY_BG, { v: 1, map: state.backgrounds }))
    && (await apsSet(KEY_PREFS, state.prefs))
    && (await apsSet(KEY_SEEN, { v: 1, keys: state.seen }));
  return { durable, mirrored };
}

async function hydrate() {
  readMirror(); // instant paint
  renderSavedBadge();
  const h = sanitizeEntries((await apsGet(KEY_HIST))?.entries);
  const s = sanitizeItems((await apsGet(KEY_SAVED))?.items);
  const p = sanitizePortraits((await apsGet(KEY_PORT))?.map);
  const b = sanitizeBackgrounds((await apsGet(KEY_BG))?.map);
  const pr = sanitizePrefs(await apsGet(KEY_PREFS));
  const sn = sanitizeSeen((await apsGet(KEY_SEEN))?.keys);
  // Merge APS (truth) into live state instead of overwriting it — mutations
  // made while this fetch was in flight must not be silently reverted.
  if (h.length) {
    const seen = new Set(state.history.map((e) => `${e.t}|${norm(e.q)}`));
    for (const e of h) if (!seen.has(`${e.t}|${norm(e.q)}`)) state.history.push(e);
    state.history.sort((a, b) => (a.t || 0) - (b.t || 0));
    if (state.history.length > HIST_CAP) state.history = state.history.slice(-HIST_CAP);
  }
  if (s.length) {
    const seen = new Set(s.map((i) => norm(i.q)));
    const localOnly = state.saved.filter((i) => !seen.has(norm(i.q)));
    state.saved = [...s, ...localOnly];
    if (state.saved.length > SAVED_CAP) state.saved.length = SAVED_CAP;
  }
  if (Object.keys(p).length) state.portraits = { ...state.portraits, ...p };
  if (Object.keys(b).length) state.backgrounds = { ...state.backgrounds, ...b };
  if (pr.lang) state.prefs = { ...state.prefs, ...pr };
  if (sn.length) state.seen = [...new Set([...sn, ...state.seen])].slice(-SEEN_CAP);
  // migrate: the seen-ledger must always cover the history's quotes
  state.seen = [...new Set([...state.seen, ...state.history.map((e) => norm(e.q))])].slice(-SEEN_CAP);
  mirrorSet(LS_HIST, { v: 1, entries: state.history });
  mirrorSet(LS_SAVED, { v: 1, items: state.saved });
  mirrorSet(LS_PORT, { v: 1, map: state.portraits });
  mirrorSet(LS_BG, { v: 1, map: state.backgrounds });
  mirrorSet(LS_PREFS, state.prefs);
  mirrorSet(LS_SEEN, { v: 1, keys: state.seen });
  renderSavedBadge();
  renderSavedSheet();
}

/* ============================================================
   Context — the moment (no permissions: timezone + clock only)
   ============================================================ */

function momentContext() {
  const now = new Date();
  const hour = now.getHours();
  const part = hour < 5 ? "deep night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
  let weekday = "";
  let timeStr = "";
  try {
    weekday = now.toLocaleDateString(undefined, { weekday: "long" });
    timeStr = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  } catch {
    weekday = now.toDateString().slice(0, 3);
    timeStr = `${hour}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* keep "" */ }
  // City from the IANA zone (e.g. Asia/Kathmandu → Kathmandu). Country is NOT
  // derived from locale — the browser locale is a language preference, not a
  // location; the AI brief passes the raw tz, which pins the country truthfully.
  const city = tz.includes("/") ? tz.split("/").pop().replace(/_/g, " ") : "";
  return { part, weekday, timeStr, tz, city };
}

function placeText(ctx) {
  return ctx.city || "";
}

/* ============================================================
   Personalization — a quiet pattern summary
   ============================================================ */

function patternSummary() {
  const h = state.history;
  if (!h.length) return "This is their first dose.";
  const week = h.filter((e) => Date.now() - (e.t || 0) < 7 * 864e5);
  const counts = {};
  for (const e of week) for (const m of e.m || []) counts[m] = (counts[m] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([m, c]) => `${m} ×${c}`).join(", ");
  const n = state.saved.length;
  let s = `${h.length} dose${h.length === 1 ? "" : "s"} so far.`;
  if (top) s += ` This week they often felt: ${top}.`;
  if (n) s += ` They have saved ${n} quote${n === 1 ? "" : "s"}`;
  const last = state.saved[0];
  if (last) s += `, most recently "${clip(last.q, 7)}" by ${last.a}`;
  if (n) s += ".";
  return s;
}

function recentClips() {
  return state.history.slice(-RECENT_BRIEF).map((e) => clip(e.q, 7));
}

/* ============================================================
   Dose engine
   ============================================================ */

function buildBrief(moods, custom, ctx, lens) {
  const L = [];
  if (moods.length) L.push(`MOODS: ${moods.join(", ")}`);
  if (custom) L.push(`THEIR WORDS: "${custom}"`);
  L.push(`MOMENT: ${ctx.weekday} ${ctx.part}, ${ctx.timeStr}${ctx.tz ? ` (${ctx.tz})` : ""}`);
  L.push(`PATTERN: ${patternSummary()}`);
  L.push(`LENS: ${lens}`);
  const recent = recentClips();
  if (recent.length) L.push(`RECENT (never repeat): ${recent.map((r) => `"${r}"`).join(" | ")}`);
  L.push(`Return only: {"quote":"...","author":"...","lens":"${lens}"}`);
  return L.join("\n");
}

function parseQuote(text) {
  if (!text || typeof text !== "string") return null;
  let t = text.trim().replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  const s = t.indexOf("{");
  const e = t.lastIndexOf("}");
  if (s === -1 || e <= s) return null;
  try {
    const o = JSON.parse(t.slice(s, e + 1));
    let quote = String(o.quote || "").trim();
    quote = quote.replace(/^[\u201C\u201D"']+\s*/, "").replace(/\s*[\u201C\u201D"']+$/, "").trim();
    const author = String(o.author || "").trim() || "Unknown";
    let lens = String(o.lens || "").toLowerCase().trim();
    if (!quote || quote.split(/\s+/).length > 60) return null;
    if (!LENSES.includes(lens)) lens = "poetic";
    return { quote, author, lens };
  } catch {
    return null;
  }
}

function reportAiTrouble() {
  // Minimal field diagnostics: surface repeated AI failure once per failure cycle.
  if (aiFailStreak === 3 && connected && anna?.window?.report_error) {
    try { anna.window.report_error({ message: "AI curation failing repeatedly — serving offline doses." }); } catch { /* diagnostics only */ }
  }
}

async function tryAi(brief) {
  if (!connected || !anna?.llm?.complete) return null;
  try {
    const res = await Promise.race([
      anna.llm.complete({
        systemPrompt: CURATOR,
        messages: [{ role: "user", content: brief }],
        temperature: 0.85,
        maxTokens: 320,
      }),
      wait(AI_TIMEOUT).then(() => null),
    ]);
    if (!res || res.stopReason === "maxTokens") {
      aiFailStreak += 1;
      reportAiTrouble();
      return null; // truncated JSON is garbage / timed out
    }
    const q = parseQuote(res?.content?.text);
    if (q) aiFailStreak = 0;
    else aiFailStreak += 1;
    reportAiTrouble();
    return q;
  } catch {
    aiFailStreak += 1;
    reportAiTrouble();
    return null;
  }
}

function guessLens(vals) {
  if (vals.has("low")) return "stoic";
  if (vals.has("high")) return "poetic";
  if (vals.has("calm")) return "minimalist";
  return "literary";
}

function offlinePick(moods, custom, ctx) {
  const vals = new Set((moods || []).map((m) => VALENCE[m]).filter(Boolean));
  if (custom && !vals.size) {
    if (LOW_RX.test(custom)) vals.add("low");
    else if (HIGH_RX.test(custom)) vals.add("high");
    else vals.add("seeking");
  }
  if (!vals.size) vals.add("seeking");
  const tFit = ctx.part === "morning" ? "morning" : (ctx.part === "afternoon" ? "any" : "evening");
  let pool = DECK.filter((d) => vals.has(d.v) || d.v === "any");
  const timePool = pool.filter((d) => d.t === "any" || d.t === tFit);
  if (timePool.length) pool = timePool;
  const fresh = pool.filter((d) => !seenRecently(d.q));
  const from = fresh.length ? fresh : pool;
  const pick = from[Math.floor(Math.random() * from.length)];
  return { quote: pick.q, author: pick.a, lens: pick.l || guessLens(vals) };
}

async function fetchDose(moods, custom) {
  const lens = nextLens();
  const ctx = momentContext();
  const brief = buildBrief(moods, custom, ctx, lens);
  let dose = await tryAi(brief);
  if (!dose) {
    dose = await tryAi(brief + '\nIMPORTANT: reply with raw JSON only — no markdown fence, no commentary.');
  }
  if (dose && seenRecently(dose.quote)) {
    dose = await tryAi(brief + '\nThe quote you would give was already shown. Choose a clearly different one.');
    // still a repeat after the nudge? serve a fresh offline dose so the promise holds
    if (dose && seenRecently(dose.quote)) dose = null;
  }
  if (dose) return { ...dose, source: "ai", moods, custom, ctx };
  return { ...offlinePick(moods, custom, ctx), source: "offline", moods, custom, ctx };
}

/* ============================================================
   Rendering
   ============================================================ */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
}

function renderSavedBadge() {
  el.savedCount.textContent = String(state.saved.length);
  el.savedBtn.hidden = state.saved.length === 0;
}

function renderChips() {
  el.chips.innerHTML = "";
  for (const [id, label] of MOODS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = label;
    b.dataset.mood = id;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      if (on) selected.add(id); else selected.delete(id);
      refreshPrimary();
    });
    el.chips.appendChild(b);
  }
}

function refreshPrimary() {
  el.doseBtn.disabled = !(selected.size > 0 || el.custom.value.trim());
}

function setScreen(name) {
  $("screen-mood").hidden = name !== "mood";
  $("screen-dose").hidden = name !== "dose";
  $("app").dataset.screen = name;
}

function setLoading(on) {
  el.loading.hidden = !on;
  el.card.hidden = on;
  if (on) {
    el.quoteText.textContent = "";
    el.quoteAuthor.textContent = "";
    el.momentLine.textContent = "";
  }
}

function renderDose(dose) {
  // log to history first so the *next* dose can avoid repeating this one
  const entry = {
    t: Date.now(), m: dose.moods, c: dose.custom || null,
    q: dose.quote, a: dose.author, l: dose.lens, s: false,
  };
  state.history.push(entry);
  while (state.history.length > HIST_CAP) state.history.shift();
  state.seen = [...new Set([...state.seen, norm(dose.quote)])].slice(-SEEN_CAP);
  persistSoon();

  current = { ...dose, entry };

  el.lensDot.style.background = LENS_HUE[dose.lens] || "var(--ink-3)";
  el.lensLabel.textContent = LENS_LABEL[dose.lens] || dose.lens;
  const already = state.saved.some((i) => norm(i.q) === norm(dose.quote));
  entry.s = already;
  el.heartBtn.setAttribute("aria-pressed", String(already));
  el.heartBtn.setAttribute("aria-label", already ? "Remove from saved" : "Save this quote");
  el.quoteText.textContent = "";
  const open = document.createElement("span");
  open.className = "hq";
  open.textContent = "\u201C";
  const close = document.createElement("span");
  close.className = "tq";
  close.textContent = "\u201D";
  el.quoteText.append(open, document.createTextNode(dose.quote), close);
  el.quoteAuthor.textContent = `\u2014 ${dose.author}`;
  resetTranslationUI();
  setPortraitFor(dose.author);
  setBackgroundFor(dose.moods, dose.lens);
  const place = placeText(dose.ctx);
  el.momentLine.textContent =
    `${dose.ctx.weekday} ${dose.ctx.part} \u00B7 ${dose.ctx.timeStr}` +
    (place ? ` \u00B7 ${place}` : "") +
    (dose.source === "offline" ? " \u00B7 offline dose" : "");
  el.card.classList.remove("reveal");
  void el.card.offsetWidth; // restart the reveal animation
  el.card.classList.add("reveal");
}

function renderSavedSheet() {
  el.savedList.innerHTML = "";
  el.savedEmpty.hidden = state.saved.length > 0;
  for (const item of state.saved) {
    const li = document.createElement("li");
    li.className = "saved-row";
    const body = document.createElement("div");
    body.className = "saved-body";
    const q = document.createElement("p");
    q.className = "saved-q";
    q.textContent = `\u201C${item.q}\u201D`;
    const a = document.createElement("p");
    a.className = "saved-a";
    a.textContent = `\u2014 ${item.a}`;
    body.append(q, a);
    const rm = document.createElement("button");
    rm.type = "button";
    rm.className = "unsave";
    rm.textContent = "\u00D7";
    rm.setAttribute("aria-label", "Remove from saved");
    rm.addEventListener("click", async () => {
      state.saved = state.saved.filter((i) => i !== item);
      const h = state.history.find((e) => norm(e.q) === norm(item.q));
      if (h) h.s = false;
      if (current && norm(current.quote) === norm(item.q)) {
        el.heartBtn.setAttribute("aria-pressed", "false");
        el.heartBtn.setAttribute("aria-label", "Save this quote");
      }
      renderSavedBadge();
      renderSavedSheet();
      const { durable, mirrored } = await commitNow();
      if (!durable && !mirrored) {
        state.saved = [item, ...state.saved]; // roll back — nothing stuck
        renderSavedBadge();
        renderSavedSheet();
        flashNote("Couldn't remove just now");
      }
    });
    li.append(body, rm);
    el.savedList.appendChild(li);
  }
}

function flashNote(text) {
  clearTimeout(noteTimer);
  el.saveNote.textContent = text;
  el.saveNote.classList.add("show");
  noteTimer = setTimeout(() => el.saveNote.classList.remove("show"), 2600);
}

/* ============================================================
   Writer's portrait — AI-generated line-art with medallion fallback
   ============================================================ */

function initialsOf(author) {
  const words = String(author).replace(/\(.*?\)/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "\u2014";
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

function sanitizeForPrompt(author) {
  return String(author).replace(/[^a-zA-Z\s.'\u2014-]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

function isPortraitWorthy(author) {
  const name = sanitizeForPrompt(author);
  return Boolean(name) && !/unknown|proverb|anonymous|attributed|traditional|saying/i.test(name);
}

function resetPortrait(author) {
  el.portraitMono.textContent = initialsOf(author);
  const img = el.portraitImg;
  img.classList.remove("show");
  img.removeAttribute("src");
  img.hidden = true;
}

function showPortrait(url) {
  if (!url) return;
  const img = el.portraitImg;
  img.onload = () => img.classList.add("show");
  img.onerror = () => { // CSP or dead URL — the initials medallion remains
    img.classList.remove("show");
    img.hidden = true;
  };
  img.hidden = false;
  img.src = url;
}

function setPortraitFor(author) {
  resetPortrait(author);
  const cached = portraitUrls.get(author);
  if (cached) {
    showPortrait(cached);
    return;
  }
  const r2Key = state.portraits[author];
  if (r2Key) {
    resignAndShow(author, r2Key); // signed urls expire; re-sign the stored key
    return;
  }
  ensurePortrait(author);
}

function trimPortraits() {
  const keys = Object.keys(state.portraits);
  for (const k of keys.slice(0, Math.max(0, keys.length - PORTRAIT_CAP))) {
    delete state.portraits[k];
  }
}

async function resignAndShow(author, r2Key) {
  try {
    if (!connected || !anna?.image?.resign) return;
    const r = await anna.image.resign({ r2Keys: [r2Key] });
    const u = r?.urls?.find((x) => x.r2Key === r2Key)?.url || r?.urls?.[0]?.url;
    if (!u) throw new Error("no signed url");
    portraitUrls.set(author, u);
    if (current && current.author === author) showPortrait(u);
  } catch {
    delete state.portraits[author]; // expired/invalid key — stop retrying it
    persistSoon();
  }
}

async function ensurePortrait(author) {
  if (!connected || !anna?.image?.generate || portraitBusy) return;
  if (!isPortraitWorthy(author)) return;
  portraitBusy = true;
  try {
    // Real-world generations can exceed 90 s; bound at 150 s (SDK default 180).
    const res = await anna.image.generate({
      prompt: `Minimalist single continuous line drawing portrait of ${sanitizeForPrompt(author)}, elegant editorial ink illustration, thin dark ink lines on plain warm cream paper background, head and shoulders composition, generous negative space, no text, no signature, no border`,
      n: 1,
      aspect_ratio: "1:1",
    }, { timeoutMs: 150000 });
    const im = res?.images?.[0];
    if (!im?.url) return;
    portraitUrls.set(author, im.url);
    if (im.r2Key) {
      state.portraits[author] = im.r2Key;
      trimPortraits();
      persistSoon();
    }
    if (current && current.author === author) showPortrait(im.url);
  } catch {
    // quota, offline, content-rejected — the initials medallion remains
  } finally {
    portraitBusy = false;
  }
}

/* ============================================================
   Background — atmospheric art per (moods + lens), r2Key cached
   ============================================================ */

const MOOD_AIR = {
  happy: "light airy warmth, gentle morning glow",
  calm: "still water surface, soft mist",
  hopeful: "first light over a horizon, soft amber haze",
  grateful: "warm afternoon glow, soft golden dust",
  motivated: "clean rising light, fresh morning air",
  restless: "drifting shapes in a shifting breeze",
  tired: "soft dusk haze, grey-gold heaviness",
  anxious: "fine rain on glass, static softening into calm",
  overwhelmed: "layered fog slowly folding into quiet",
  lonely: "one small cloud in a wide empty sky",
  sad: "quiet rain-washed grey, melancholic stillness",
  nostalgic: "faded sepia memory, soft film grain",
};

const LENS_MEDIUM = {
  stoic: "marble-and-ink wash",
  poetic: "watercolor bloom",
  scientific: "faint graph-paper grid ghost",
  humorous: "light playful ink splashes",
  spiritual: "soft incense mist",
  literary: "vintage paper grain",
  minimalist: "a few bare brush strokes on empty paper",
  rebel: "soft charcoal streaks",
};

function bgCacheKey(moods, lens) {
  const m = (moods || []).slice().sort().join("-") || "custom";
  return `${m}|${lens}`;
}

function resetBackground() {
  el.doseBg.classList.remove("show");
  el.doseBg.removeAttribute("src");
  el.doseBg.hidden = true;
}

function showBackground(url) {
  if (!url) return;
  const img = el.doseBg;
  img.onload = () => img.classList.add("show");
  img.onerror = () => { // CSP or dead URL — plain paper + veil remains
    img.classList.remove("show");
    img.hidden = true;
  };
  img.hidden = false;
  img.src = url;
}

function trimBackgrounds() {
  const keys = Object.keys(state.backgrounds);
  for (const k of keys.slice(0, Math.max(0, keys.length - BG_CAP))) {
    delete state.backgrounds[k];
  }
}

function setBackgroundFor(moods, lens) {
  resetBackground();
  const key = bgCacheKey(moods, lens);
  const gen = doseGen;
  const cached = bgUrls.get(key);
  if (cached) {
    showBackground(cached);
    return;
  }
  const r2Key = state.backgrounds[key];
  if (r2Key) {
    resignAndShowBg(key, r2Key, gen);
    return;
  }
  ensureBackground(key, moods, lens, gen);
}

/* ============================================================
   Translation — the dose in ANY language, via Anna's AI
   ============================================================ */

// first non-English browser preference (used for the "Auto" default)
function targetLanguage() {
  const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"])
    .filter(Boolean);
  for (const l of langs) {
    if (!l.toLowerCase().startsWith("en")) return l; // first non-English preference
  }
  return langs[0] || "en";
}

function langDisplayName(code) {
  try {
    return new Intl.DisplayNames([code], { type: "language" }).of(code) || code;
  } catch {
    return code;
  }
}

const LANGS = [
  ["en", "English"],
  ["ne", "नेपाली Nepali"],
  ["hi", "हिन्दी Hindi"],
  ["bn", "বাংলা Bengali"],
  ["ur", "اردو Urdu"],
  ["ta", "தமிழ் Tamil"],
  ["mr", "मराठी Marathi"],
  ["pa", "ਪੰਜਾਬੀ Punjabi"],
  ["gu", "ગુજરાતી Gujarati"],
  ["te", "తెలుగు Telugu"],
  ["ml", "മലയാളം Malayalam"],
  ["newari", "नेपाल भाषा Newari"],
  ["es", "Español Spanish"],
  ["fr", "Français French"],
  ["de", "Deutsch German"],
  ["pt", "Português Portuguese"],
  ["it", "Italiano Italian"],
  ["nl", "Nederlands Dutch"],
  ["ru", "Русский Russian"],
  ["pl", "Polski Polish"],
  ["ar", "العربية Arabic"],
  ["fa", "فارسی Persian"],
  ["tr", "Türkçe Turkish"],
  ["he", "עברית Hebrew"],
  ["zh", "中文 Chinese"],
  ["ja", "日本語 Japanese"],
  ["ko", "한국어 Korean"],
  ["th", "ไทย Thai"],
  ["vi", "Tiếng Việt Vietnamese"],
  ["id", "Bahasa Indonesia"],
  ["el", "Ελληνικά Greek"],
  ["sw", "Kiswahili Swahili"],
  ["am", "አማርኛ Amharic"],
  ["__other", "Other language…"],
];

function buildLangSelect() {
  const prefs = state.prefs.lang; // the user's remembered language — pinned to the top
  const auto = targetLanguage();
  const autoName = langDisplayName(auto);
  el.langSelect.innerHTML = "";
  const seen = new Set();
  if (prefs && prefs.key) {
    const o = document.createElement("option");
    o.value = prefs.key;
    o.textContent = `${prefs.name} — yours`;
    el.langSelect.appendChild(o);
    seen.add(prefs.key);
  }
  const optAuto = document.createElement("option");
  optAuto.value = "auto";
  optAuto.textContent = `Auto — ${autoName}`;
  el.langSelect.appendChild(optAuto);
  seen.add("auto");
  for (const [code, label] of LANGS) {
    if (seen.has(code)) continue;
    const o = document.createElement("option");
    o.value = code;
    o.textContent = label;
    el.langSelect.appendChild(o);
    seen.add(code);
  }
  const o = document.createElement("option");
  o.value = "__other";
  o.textContent = "Other language…";
  el.langSelect.appendChild(o);
  // preselect the remembered language, else Auto
  if (prefs && prefs.key) el.langSelect.value = prefs.key;
  else el.langSelect.value = "auto";
  el.langOther.hidden = el.langSelect.value !== "__other";
}

// resolve the picker to { key, name } for the AI brief
function selectedLanguage() {
  const sel = el.langSelect.value;
  if (sel === "__other") {
    const t = el.langOther.value.trim();
    if (!t) return null;
    return { key: "n:" + t.toLowerCase(), name: t };
  }
  if (sel === "auto") {
    const code = targetLanguage();
    return { key: code, name: langDisplayName(code) };
  }
  const label = [...el.langSelect.options].find((o) => o.value === sel)?.textContent || sel;
  return { key: sel, name: label };
}

let pickerOpen = false;

function openPicker() {
  pickerOpen = true;
  el.langPicker.hidden = false;
  el.langChangeBtn.hidden = true;
  // the remembered language is preselected every time the picker opens
  const prefs = state.prefs.lang;
  if (prefs && [...el.langSelect.options].some((o) => o.value === prefs.key)) {
    el.langSelect.value = prefs.key;
  }
  el.langOther.hidden = el.langSelect.value !== "__other";
  if (el.langOther.hidden === false) el.langOther.focus();
}

function closePicker() {
  pickerOpen = false;
  el.langPicker.hidden = true;
  el.langOther.hidden = true;
}

function saveLangPref(lang) {
  state.prefs.lang = { key: lang.key, name: lang.name };
  persistSoon();
  buildLangSelect(); // re-pin the choice to the top of the list
}

function resetTranslationUI() {
  translationCache.clear();
  translating = false;
  translationVisible = false;
  el.translationBox.hidden = true;
  el.translateBtn.disabled = false;
  el.translateBtn.textContent = "Translate";
  el.langChangeBtn.hidden = true;
  closePicker();
}

// the pinned language's translation, once it exists in this dose's cache
function pinnedEntry() {
  const key = state.prefs.lang?.key;
  return key && translationCache.has(key) ? { key, entry: translationCache.get(key) } : null;
}

function applyTranslationVisibility(visible) {
  const p = pinnedEntry();
  if (!p) return;
  translationVisible = visible;
  el.translationLang.textContent = p.entry.name;
  el.quoteTranslation.textContent = p.entry.text;
  el.translationBox.hidden = !visible;
  el.translateBtn.textContent = visible ? "Hide translation" : "Show translation";
  el.langChangeBtn.hidden = visible; // the language chip only shows while hidden
}

async function translateInto(lang) {
  if (translating) return false;
  translating = true;
  el.translateBtn.disabled = true;
  el.translateBtn.textContent = "Translating…";
  try {
    if (!connected || !anna?.llm?.complete) throw new Error("no host");
    const res = await Promise.race([
      anna.llm.complete({
        systemPrompt: "You are a literary translator. Translate the user's quote faithfully and beautifully, preserving its voice. Reply with ONLY the translated quote text — no quotation marks, no author name, no commentary.",
        messages: [{
          role: "user",
          content: `Translate this quote into ${lang.name}:\n\n"${current.quote}"\n— ${current.author}`,
        }],
        temperature: 0.3,
        maxTokens: 700,
      }),
      wait(20000).then(() => null),
    ]);
    const text = res && res.stopReason !== "maxTokens"
      ? String(res?.content?.text || "").trim().replace(/^["\u201C\u201D']+|["\u201C\u201D']+$/g, "")
      : "";
    // guard against degenerate output (JSON, curator echoes) — never show it
    if (!text || text.startsWith("{") || /^```/.test(text)) throw new Error("bad translation");
    translationCache.set(lang.key, { name: lang.name, text });
    saveLangPref(lang);
    return true;
  } catch {
    flashNote("Translation unavailable right now");
    el.translateBtn.textContent = "Translate"; // never leave the button stuck in Translating…
    return false;
  } finally {
    el.translateBtn.disabled = false;
  }
}

async function onTranslateClick() {
  if (!current || dosing) return;
  const pinned = pinnedEntry();

  // your language's translation already exists → the button simply toggles it
  if (pinned) {
    applyTranslationVisibility(!translationVisible);
    return;
  }

  // picker open → confirm the chosen language
  if (pickerOpen) {
    const lang = selectedLanguage();
    if (!lang) { el.langOther.focus(); return; }
    const ok = await translateInto(lang);
    if (ok) {
      closePicker();
      applyTranslationVisibility(true);
    }
    return;
  }

  // nothing translated yet: go straight to your remembered language,
  // or open the picker on first-ever use
  const prefs = state.prefs.lang;
  if (prefs) {
    const ok = await translateInto({ key: prefs.key, name: prefs.name });
    if (ok) applyTranslationVisibility(true);
    return;
  }
  openPicker();
}

async function resignAndShowBg(key, r2Key, gen) {
  try {
    if (!connected || !anna?.image?.resign) return;
    const r = await anna.image.resign({ r2Keys: [r2Key] });
    const u = r?.urls?.find((x) => x.r2Key === r2Key)?.url || r?.urls?.[0]?.url;
    if (!u) throw new Error("no signed url");
    bgUrls.set(key, u);
    if (doseGen === gen) showBackground(u);
  } catch {
    delete state.backgrounds[key]; // expired/invalid key — stop retrying it
    persistSoon();
  }
}

async function ensureBackground(key, moods, lens, gen) {
  if (!connected || !anna?.image?.generate || bgBusy) return;
  bgBusy = true;
  try {
    const air = (moods || []).map((m) => MOOD_AIR[m]).filter(Boolean).join(", ")
      || MOOD_AIR.restless;
    const medium = LENS_MEDIUM[lens] || "soft ink wash";
    const prompt = `Abstract atmospheric background texture: ${air}. Medium: ${medium}. Muted warm neutral palette on cream paper, extremely subtle, calm, low contrast, generous empty space, no text, no people, no objects, no border`;
    const res = await anna.image.generate({ prompt, n: 1, aspect_ratio: "1:1" }, { timeoutMs: 150000 });
    const im = res?.images?.[0];
    if (!im?.url) return;
    bgUrls.set(key, im.url);
    if (im.r2Key) {
      state.backgrounds[key] = im.r2Key;
      trimBackgrounds();
      persistSoon();
    }
    if (doseGen === gen) showBackground(im.url);
  } catch {
    // quota/offline/rejected — plain paper + veil remains
  } finally {
    bgBusy = false;
  }
}

/* ============================================================
   Actions
   ============================================================ */

async function startDose() {
  if (dosing) return;
  const moods = [...selected];
  const custom = el.custom.value.trim();
  if (!moods.length && !custom) return;
  dosing = true;
  const gen = ++doseGen;
  el.doseBtn.disabled = true;
  el.heartBtn.disabled = true;
  el.anotherBtn.disabled = true;
  setScreen("dose");
  setLoading(true);
  try {
    const dose = await fetchDose(moods, custom);
    await wait(650); // never flash the loader
    if (gen === doseGen) {
      setLoading(false);
      renderDose(dose); // user may have re-dosed or backed out mid-flight
    }
  } catch {
    if (gen === doseGen) setLoading(false); // never wedge the app on an unexpected throw
  } finally {
    if (gen === doseGen) {
      dosing = false;
      el.anotherBtn.disabled = false;
      el.heartBtn.disabled = !current;
      el.doseBtn.disabled = !(selected.size > 0 || el.custom.value.trim());
    }
  }
}

async function toggleSave() {
  if (!current) return;
  const entry = current.entry;
  const wasSaved = !!entry.s;
  entry.s = !wasSaved;
  el.heartBtn.setAttribute("aria-pressed", String(entry.s));
  el.heartBtn.setAttribute("aria-label", entry.s ? "Remove from saved" : "Save this quote");
  if (entry.s) {
    state.saved.unshift({ t: entry.t, q: entry.q, a: entry.a, l: entry.l });
    if (state.saved.length > SAVED_CAP) state.saved.length = SAVED_CAP;
  } else {
    state.saved = state.saved.filter((i) => norm(i.q) !== norm(entry.q));
  }
  renderSavedBadge();
  renderSavedSheet();
  const { durable, mirrored } = await commitNow();
  if (durable) {
    flashNote(entry.s ? "Saved to your library" : "Removed from your library");
  } else if (mirrored) {
    // APS unreachable: the mirror is overwritten from APS on next boot, so be
    // honest — this does not survive reopening.
    flashNote("Saved for this session only");
  } else {
    entry.s = wasSaved; // nothing stuck — roll back
    el.heartBtn.setAttribute("aria-pressed", String(wasSaved));
    el.heartBtn.setAttribute("aria-label", wasSaved ? "Remove from saved" : "Save this quote");
    if (wasSaved) state.saved.unshift({ t: entry.t, q: entry.q, a: entry.a, l: entry.l });
    else state.saved = state.saved.filter((i) => norm(i.q) !== norm(entry.q));
    renderSavedBadge();
    renderSavedSheet();
    flashNote("Couldn't save just now");
  }
}

function openSaved() {
  renderSavedSheet();
  el.savedLayer.hidden = false;
  el.savedClose.focus();
}

function focusAfterClose() {
  if (!el.savedBtn.hidden) return el.savedBtn;
  return current ? el.heartBtn : el.custom; // opener may have vanished (last item removed)
}

function closeSaved() {
  el.savedLayer.hidden = true;
  focusAfterClose().focus();
}

/* ============================================================
   #mention payload
   ============================================================ */

function applyPayload(p) {
  if (!p || typeof p !== "object") return;
  let changed = false;
  if (Array.isArray(p.moods)) {
    for (const raw of p.moods) {
      const id = String(raw).toLowerCase().trim();
      if (MOODS.some(([m]) => m === id) && !selected.has(id)) {
        selected.add(id);
        const b = el.chips.querySelector(`[data-mood="${id}"]`);
        if (b) b.setAttribute("aria-pressed", "true");
        changed = true;
      }
    }
  }
  if (typeof p.text === "string" && p.text.trim() && !el.custom.value.trim()) {
    el.custom.value = p.text.trim().slice(0, 90);
    changed = true;
  }
  refreshPrimary();
  // "dose" is an explicit instruction — run it whenever a dose is possible,
  // even if the payload only repeated what was already selected.
  if (p.dose && !dosing) startDose();
}

/* ============================================================
   Boot
   ============================================================ */

function wireEvents() {
  el.doseBtn.addEventListener("click", startDose);
  el.custom.addEventListener("input", refreshPrimary);
  el.custom.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !el.doseBtn.disabled) startDose();
  });
  el.backBtn.addEventListener("click", () => setScreen("mood"));
  el.anotherBtn.addEventListener("click", () => startDose());
  el.heartBtn.addEventListener("click", toggleSave);
  el.translateBtn.addEventListener("click", onTranslateClick);
  el.langChangeBtn.addEventListener("click", openPicker);
  el.langSelect.addEventListener("change", () => {
    el.langOther.hidden = el.langSelect.value !== "__other";
    if (!el.langOther.hidden) el.langOther.focus();
  });
  el.langOther.addEventListener("keydown", (e) => {
    if (e.key === "Enter") onTranslateClick();
  });
  el.savedBtn.addEventListener("click", openSaved);
  el.savedClose.addEventListener("click", closeSaved);
  el.savedBackdrop.addEventListener("click", closeSaved);
  document.addEventListener("keydown", (e) => {
    if (el.savedLayer.hidden) return;
    if (e.key === "Escape") { closeSaved(); return; }
    if (e.key !== "Tab") return;
    // modal focus trap — keep keyboard focus cycling inside the sheet
    const focusables = [...el.savedLayer.querySelectorAll("button:not([disabled])")];
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const inside = el.savedLayer.contains(document.activeElement);
    if (e.shiftKey && (!inside || document.activeElement === first)) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
      first.focus();
      e.preventDefault();
    }
  });
}

async function main() {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  applyTheme(mq.matches ? "dark" : "light");
  mq.addEventListener?.("change", (e) => {
    if (!hostThemeSet) applyTheme(e.matches ? "dark" : "light");
  });

  renderChips();
  wireEvents();
  readMirror();
  renderSavedBadge();
  refreshPrimary();

  try {
    // dynamic import: if the SDK itself is unavailable (true no-host case),
    // the module still runs and the offline deck / mirror storage engage.
    const mod = await import("/static/anna-apps/_sdk/latest/index.js");
    anna = await mod.AnnaAppRuntime.connect();
    connected = true;
  } catch {
    anna = null; // standalone preview: offline deck + device-only storage
    return;
  }

  try { anna.onThemeChange?.(({ theme }) => { hostThemeSet = true; applyTheme(theme); }); } catch { /* optional */ }
  try { anna.window?.set_title && (await anna.window.set_title({ title: "Timeless Wisdom Quotes" })); } catch { /* non-fatal */ }
  try { anna.window?.ready && (await anna.window.ready()); } catch { /* non-fatal */ }

  await hydrate();
  buildLangSelect();
  if (anna.entryPayload) applyPayload(anna.entryPayload);
  try { anna.on?.("entry_payload", applyPayload); } catch { /* optional */ }
}

main();
