// Timeless Wisdom Quotes — Chrome extension popup.
// Fully offline: mood-aware curated deck, remembered history, saved quotes.
// Storage: chrome.storage.local when available, localStorage otherwise.

(function () {
  const { MOODS, VALENCE, LENS_LABEL, LENS_HUE, DECK } = window.DOQ;

  const HIST_CAP = 60;
  const SEEN_CAP = 400;
  const KEY_HIST = "doq_history";
  const KEY_SAVED = "doq_saved";
  const KEY_SEEN = "doq_seen";

  const state = { history: [], saved: [], seen: [] };
  let current = null;
  let lensBag = [];
  const selected = new Set();

  const $ = (id) => document.getElementById(id);
  const el = {
    savedBtn: $("saved-btn"), savedCount: $("saved-count"),
    chips: $("chips"), custom: $("custom-mood"), doseBtn: $("dose-btn"),
    backBtn: $("back-btn"), card: $("quote-card"),
    lensDot: $("lens-dot"), lensLabel: $("lens-label"),
    quoteText: $("quote-text"), quoteAuthor: $("quote-author"),
    portraitMono: $("portrait-mono"),
    momentLine: $("moment-line"), heartBtn: $("heart-btn"),
    anotherBtn: $("another-btn"),
    savedLayer: $("saved-layer"), savedBackdrop: $("saved-backdrop"),
    savedClose: $("saved-close"), savedList: $("saved-list"), savedEmpty: $("saved-empty"),
  };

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
    if (!lensBag.length) lensBag = shuffle(["stoic", "poetic", "scientific", "humorous", "spiritual", "literary", "minimalist", "rebel"]);
    return lensBag.pop();
  }

  /* ---------- storage (chrome.storage.local, localStorage fallback) ---------- */

  const store = {
    async get(key) {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        return new Promise((res) => chrome.storage.local.get(key, (o) => res(o && o[key])));
      }
      try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
    },
    async set(key, value) {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        return new Promise((res) => chrome.storage.local.set({ [key]: value }, () => res(true)));
      }
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
      return true;
    },
  };

  function sanitizeEntries(v) {
    if (!Array.isArray(v)) return [];
    return v.filter((e) => e && typeof e.q === "string" && typeof e.a === "string" && typeof e.t === "number").slice(-HIST_CAP);
  }

  function sanitizeItems(v) {
    if (!Array.isArray(v)) return [];
    return v.filter((i) => i && typeof i.q === "string" && typeof i.a === "string").slice(0, 100);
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

  async function loadState() {
    const h = sanitizeEntries((await store.get(KEY_HIST))?.entries);
    const s = sanitizeItems((await store.get(KEY_SAVED))?.items);
    const sn = sanitizeSeen((await store.get(KEY_SEEN))?.keys);
    if (h.length) state.history = h;
    if (s.length) state.saved = s;
    // migrate: seed the ledger from history so pre-ledger doses still count
    state.seen = [...new Set([...sn, ...state.history.map((e) => norm(e.q))])].slice(-SEEN_CAP);
  }

  async function persist() {
    await store.set(KEY_HIST, { v: 1, entries: state.history });
    await store.set(KEY_SAVED, { v: 1, items: state.saved });
    await store.set(KEY_SEEN, { v: 1, keys: state.seen });
  }

  /* ---------- rendering ---------- */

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

  function initialsOf(author) {
    const words = String(author).replace(/\(.*?\)/g, " ").split(/\s+/).filter(Boolean);
    if (!words.length) return "\u2014";
    if (words.length === 1) return words[0].charAt(0).toUpperCase();
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  }

  function seenRecently(quote) {
    const k = norm(quote);
    return state.seen.includes(k) || state.history.some((e) => norm(e.q) === k);
  }

  function momentLine() {
    const now = new Date();
    const hour = now.getHours();
    const part = hour < 5 ? "deep night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
    let weekday = "", timeStr = "";
    try {
      weekday = now.toLocaleDateString(undefined, { weekday: "long" });
      timeStr = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    } catch { /* keep defaults */ }
    return `${weekday} ${part} \u00B7 ${timeStr} \u00B7 curated`;
  }

  function offlinePick(moods, custom) {
    const vals = new Set((moods || []).map((m) => VALENCE[m]).filter(Boolean));
    if (custom && !vals.size) {
      if (/\b(sad|down|tired|exhaust|anxi|afraid|worry|stress|overwhelm|lonely|lost|broken|heavy|dread|hopeless)\b/i.test(custom)) vals.add("low");
      else if (/\b(happy|joy|excit|grateful|love|proud|amazing|glad|thrill|peaceful|calm|good)\b/i.test(custom)) vals.add("high");
      else vals.add("seeking");
    }
    if (!vals.size) vals.add("seeking");
    const hour = new Date().getHours();
    const tFit = hour < 12 && hour >= 5 ? "morning" : hour >= 21 || hour < 5 ? "evening" : "any";
    let pool = DECK.filter((d) => vals.has(d.v) || d.v === "any");
    const timePool = pool.filter((d) => d.t === "any" || d.t === tFit);
    if (timePool.length) pool = timePool;
    const fresh = pool.filter((d) => !seenRecently(d.q));
    const from = fresh.length ? fresh : pool;
    const pick = from[Math.floor(Math.random() * from.length)];
    return { quote: pick.q, author: pick.a, lens: pick.l };
  }

  function renderDose(dose) {
    const entry = {
      t: Date.now(), m: dose.moods, c: dose.custom || null,
      q: dose.quote, a: dose.author, l: dose.lens, s: false,
    };
    state.history.push(entry);
    while (state.history.length > HIST_CAP) state.history.shift();
    state.seen = [...new Set([...state.seen, norm(dose.quote)])].slice(-SEEN_CAP);
    persist();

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
    el.portraitMono.textContent = initialsOf(dose.author);
    el.quoteAuthor.textContent = `\u2014 ${dose.author}`;
    el.momentLine.textContent = momentLine();
    el.card.classList.remove("reveal");
    void el.card.offsetWidth;
    el.card.classList.add("reveal");
    el.card.hidden = false;
  }

  /* ---------- actions ---------- */

  let dosing = false;

  async function startDose() {
    if (dosing) return;
    const moods = [...selected];
    const custom = el.custom.value.trim();
    if (!moods.length && !custom) return;
    dosing = true;
    el.doseBtn.disabled = true;
    el.heartBtn.disabled = true;
    el.anotherBtn.disabled = true;
    setScreen("dose");
    el.card.hidden = true;
    try {
      const dose = offlinePick(moods, custom);
      await wait(450);
      renderDose(dose);
    } finally {
      dosing = false;
      el.anotherBtn.disabled = false;
      el.heartBtn.disabled = !current;
      el.doseBtn.disabled = !(selected.size > 0 || el.custom.value.trim());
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
      if (state.saved.length > 100) state.saved.length = 100;
    } else {
      state.saved = state.saved.filter((i) => norm(i.q) !== norm(entry.q));
    }
    renderSavedBadge();
    renderSavedSheet();
    const ok = await persist();
    if (!ok) { // storage refused — roll back
      entry.s = wasSaved;
      el.heartBtn.setAttribute("aria-pressed", String(wasSaved));
      flashNote("Couldn't save just now");
    }
  }

  function flashNote(text) {
    let n = document.getElementById("flash-note");
    if (!n) {
      n = document.createElement("p");
      n.id = "flash-note";
      n.className = "save-note";
      el.momentLine.after(n);
    }
    n.textContent = text;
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
        renderSavedBadge();
        renderSavedSheet();
        await persist();
      });
      li.append(body, rm);
      el.savedList.appendChild(li);
    }
  }

  function openSaved() {
    renderSavedSheet();
    el.savedLayer.hidden = false;
    el.savedClose.focus();
  }

  function closeSaved() {
    el.savedLayer.hidden = true;
    if (!el.savedBtn.hidden) el.savedBtn.focus();
    else if (current) el.heartBtn.focus();
    else el.custom.focus();
  }

  /* ---------- boot ---------- */

  function applyTheme() {
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }

  function wireEvents() {
    el.doseBtn.addEventListener("click", startDose);
    el.custom.addEventListener("input", refreshPrimary);
    el.custom.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !el.doseBtn.disabled) startDose();
    });
    el.backBtn.addEventListener("click", () => setScreen("mood"));
    el.anotherBtn.addEventListener("click", startDose);
    el.heartBtn.addEventListener("click", toggleSave);
    el.savedBtn.addEventListener("click", openSaved);
    el.savedClose.addEventListener("click", closeSaved);
    el.savedBackdrop.addEventListener("click", closeSaved);
    document.addEventListener("keydown", (e) => {
      if (el.savedLayer.hidden) return;
      if (e.key === "Escape") { closeSaved(); return; }
      if (e.key !== "Tab") return;
      const focusables = [...el.savedLayer.querySelectorAll("button:not([disabled])")];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const inside = el.savedLayer.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && (!inside || document.activeElement === last)) { first.focus(); e.preventDefault(); }
    });
  }

  async function main() {
    applyTheme();
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
    renderChips();
    wireEvents();
    await loadState();
    renderSavedBadge();
    refreshPrimary();
    // floating window support (Chrome only — hidden elsewhere)
    if (window.chrome && chrome.windows && chrome.windows.create) {
      const fb = document.getElementById("float-btn");
      if (fb) {
        fb.hidden = false;
        fb.addEventListener("click", async () => {
          try {
            const { doq_float_bounds: b } = await chrome.storage.local.get("doq_float_bounds");
            const opts = {
              url: "float.html",
              type: "popup",
              width: (b && b.width) || 400,
              height: (b && b.height) || 640,
            };
            if (b && typeof b.left === "number") { opts.left = Math.round(b.left); opts.top = Math.round(b.top); }
            await chrome.windows.create(opts);
          } catch {
            try { await chrome.windows.create({ url: "float.html", type: "popup" }); } catch { /* ignore */ }
          }
        });
      }
    }
  }

  main();
})();
