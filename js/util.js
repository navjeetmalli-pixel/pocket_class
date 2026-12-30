// Small helpers shared by every view.

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Escapes content text, then allows **bold** and line breaks.
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

// ---------- Pictures for questions and answers (js/pics.js, js/picdict.js) ----------
// Only Classes 1-5 (body[data-band] 1-2 and 3-5) get word pictures. A question can opt out with noPic: true.
const picsOn = () => typeof PicDict !== "undefined" && !!document.body && (document.body.dataset.band === "1-2" || document.body.dataset.band === "3-5");

// "Enlarge" under a labelled diagram; js/zoom.js opens it (and the drawing itself) on the full screen.
const zoomBtn = () => (typeof Zoom !== "undefined" && Zoom.ok() ? `<button class="zoom-btn" type="button">${icon("zoom")} ${t("Enlarge")}</button>` : "");
// A diagram of the notes: title, drawing, caption. `extra` goes beside the title (the read-aloud button).
const diagramFigure = (d, extra = "") =>
  `<figure class="card diagram"><h3>${esc(d.title)}${extra}</h3><div class="diagram-art" role="img" aria-label="${esc(d.title)}">${d.svg}</div>${zoomBtn()}${d.caption ? `<figcaption>${rich(d.caption)}</figcaption>` : ""}</figure>`;

// Picture for a question. A made-up question carries its own svg (it.pic, already labelled); otherwise the picture dictionary
// may give one (a shape named in the question, or the one thing it talks about), never one that is among the options.
const picHTML = (it) => {
  if (it && typeof it.pic === "string" && it.pic) return `<div class="q-pic${it.pic.startsWith('<svg class="dia-svg"') ? " q-dia diagram-art" : ""}">${it.pic}${it.pic.startsWith('<svg class="dia-svg"') ? zoomBtn() : ""}</div>`;
  if (!it || !picsOn()) return "";
  const p = PicDict.forQuestion(it);
  return p ? `<div class="q-pic q-pic-word">${p.svg}</div>` : "";
};

// Auto-pictures from text (PicDict.illustrate): a small strip of what a sentence names ("Count 3 mangoes" shows 3 mangoes). Only for
// Classes 1-5, never when `noPic` is set, and "" when nothing in the text can be drawn. `size` is the strip's height in px.
const autoPic = (text, o = {}) => {
  if (!picsOn() || !text || typeof PicDict === "undefined" || !PicDict.illustrate) return "";
  const p = PicDict.illustrate(text, o);
  return p ? `<span class="auto-pic" data-pic="${esc(p.keys.join(" "))}">${p.svg}</span>` : "";
};
// The kit's picture for a single word (a thing, never an idea or a number), as an inline art span, or "": letters and spelling games show it
// instead of the emoji.
const wordArt = (word, size = 64) => {
  if (!picsOn() || !word || typeof PicDict === "undefined") return "";
  const r = PicDict.forText(word, { decorative: true });
  return r && r.kind === "item" ? `<span class="auto-pic word-art">${r.svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</span>` : "";
};
// The same picture, but also its keys (for callers that need to know what was drawn).
const autoPicOf = (text, o = {}) => (picsOn() && text && typeof PicDict !== "undefined" && PicDict.illustrate ? PicDict.illustrate(text, o) : null);
// A picture for a chapter in a list: from its title, else the subject's own art. (Not from the notes: the first picturable
// thing in a note is often beside the point, e.g. a bed for "Greetings", and a wrong picture is worse than none.)
const chapterPicCache = new WeakMap();
const chapterPic = (subj, ch, size = 48) => {
  if (!picsOn() || typeof Pics === "undefined") return "";
  let html = chapterPicCache.get(ch);
  if (html == null) {
    const p = PicDict.illustrate(ch.title, { max: 1, size, title: true });
    html = p ? p.svg : "";
    chapterPicCache.set(ch, html);
  }
  return html ? `<span class="ch-pic auto-pic" aria-hidden="true">${html}</span>` : `<span class="ch-pic ch-pic-subject" aria-hidden="true">${Pics.subjectSvg(subj.id, size)}</span>`;
};
// The subject's art for a small slot (Today's plan items).
const subjectArt = (subjId, size = 40) => (picsOn() && typeof Pics !== "undefined" ? `<span class="plan-art" aria-hidden="true">${Pics.subjectSvg(subjId, size)}</span>` : "");

// A picture for EVERY option (array in option order), or null: all or nothing, so no single option stands out.
const picAnswers = (it) => (picsOn() && it && !it.noPic && Array.isArray(it.options) ? PicDict.forOptions(it.options, { q: it.q }) : null);

// The options of a multiple-choice question, one shared way for the quiz, lessons, question of the day, quick-fire and
// Practice by topic. `order` lists the original option numbers in the order shown; `btn(orig, k)` gives each button's
// { cls, attr (its data attribute), state (screen-reader text), extra }. With pictures the options become a 2x2 grid of
// picture cards (same buttons, same data attributes, same 1-4 keys); without, the usual text rows.
function optionsHTML(it, { order, btn, attrs = "" }) {
  const pa = picAnswers(it);
  const list = order
    .map((orig, k) => {
      const o = btn(orig, k);
      const letter = `<span class="letter" aria-hidden="true">${"ABCD"[k]}</span>`;
      const word = rich(it.options[orig]);
      const head = `<button class="${o.cls}${pa ? " pic-opt" : ""}" ${o.attr}${o.extra || ""}>${o.state || ""}${letter}`;
      return pa ? `${head}<span class="pic-art">${pa[orig].svg}</span><span class="pic-word">${word}</span></button>` : `${head}<span>${word}</span></button>`;
    })
    .join("");
  return `<div class="options${pa ? " pic-options" : ""}" ${attrs}>${list}</div>`;
}

// Plain text with the **bold** markers removed (for search and snippets).
const plain = (s) => String(s ?? "").replace(/\*\*/g, "");

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

function clock(sec) {
  sec = Math.max(0, Math.round(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function minutesLabel(min) {
  if (min < 60) return t("{n} min", { n: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t("{h}h {m}m", { h, m }) : t("{h}h", { h });
}

function relDate(ts) {
  const d = new Date(ts);
  const today = dayKey();
  if (dayKey(d) === today) return t("Today");
  if (dayKey(d) === dayKey(daysAgo(1))) return t("Yesterday");
  return dateShort(d);
}

// Stable small hash, used to pick the question of the day.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Permanent id for a quiz question or flashcard, taken from its text, so saved
// mistakes and "known" cards stay attached even if content is reordered.
// A question's options count too, since some share wording ("Choose the correct spelling").
const itemId = (prefix, text) => prefix + hash(plain(text).trim().toLowerCase()).toString(36);
const questionId = (q) => itemId("q", [q.q, ...q.options.slice().sort()].join("|"));

// Inside the iOS / Android app (Capacitor) some browser features need native help.
const Native = {
  is: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()),
  // Plugins registered at startup appear in Capacitor.Plugins. The app's own VidyaPrint is registered
  // after that list is built, so it's called directly through the bridge.
  plugin(name) {
    const C = window.Capacitor;
    if (!C) return null;
    if (C.Plugins && C.Plugins[name]) return C.Plugins[name];
    if (!C.nativePromise) return null;
    return new Proxy({}, { get: (_, method) => (method === "then" ? undefined : (options = {}) => C.nativePromise(name, method, options)) });
  },
};

// window.print() does nothing in an app web view, so the app uses a small native print plugin.
function printPage() {
  const p = Native.is && Native.plugin("VidyaPrint");
  if (p) p.print({ title: document.title }).catch(() => toast(t("Printing isn't available on this device")));
  else window.print();
}

// Saves a text file: a download in the browser, the share sheet (Files, Drive, WhatsApp…) in the app.
async function saveTextFile(name, text, type = "application/json") {
  const fsys = Native.is && Native.plugin("Filesystem");
  const share = Native.is && Native.plugin("Share");
  if (fsys && share) {
    const { uri } = await fsys.writeFile({ path: name, data: text, directory: "CACHE", encoding: "utf8" });
    await share.share({ title: name, files: [uri] });
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

// Says something to screen readers without showing it (quiz results, time left). Same text twice still re-reads.
function announce(msg) {
  const el = document.getElementById("live");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => (el.textContent = String(msg || "").replace(/\s+/g, " ").trim()), 60);
}

// Short two-tone beep for timer alerts.
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = t === 0.5 ? 880 : 660;
      g.gain.setValueAtTime(0.18, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.22);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.24);
    });
  } catch (e) {
    /* audio not available */
  }
}

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  test: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="m9 13 2 2 4-4"/>',
  revise: '<path d="M3 12a9 9 0 0 1 15.4-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.4 6.3L3 16"/><path d="M3 21v-5h5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  progress: '<path d="M3 21h18"/><path d="M6 17v-5"/><path d="M11 17V7"/><path d="M16 17v-8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  settings: '<path d="M4 7h9"/><path d="M17 7h3"/><circle cx="15" cy="7" r="2"/><path d="M4 17h3"/><path d="M11 17h9"/><circle cx="9" cy="17" r="2"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  notes: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  cards: '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  practice: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5"/><path d="M12 17.5h.01"/>',
  formula: '<path d="M18 4H6l6 8-6 8h12"/>',
  flame: '<path d="M12 22c3.9 0 7-2.8 7-6.8 0-3.6-2.4-5.6-3.9-8.7-.9 1.8-1.9 2.8-3.5 3 .3-2.6-.3-5.2-2.1-7.5C7.6 5.2 5 8.6 5 15.2 5 19.2 8.1 22 12 22z"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M8 4v16"/><path d="M16 4v16"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  shuffle: '<path d="M3 6h3.5c2 0 3.3 1 4.5 2.8l2 3.4c1.2 1.8 2.5 2.8 4.5 2.8H21"/><path d="M3 18h3.5c1.4 0 2.4-.5 3.3-1.4"/><path d="M14.2 7.4c.9-.9 1.9-1.4 3.3-1.4H21"/><path d="m18 3 3 3-3 3"/><path d="m18 15 3 3-3 3"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  upload: '<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
  speaker: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 9a4 4 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21h4"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  game: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4"/><path d="M6 12.5h4"/><path d="M15.5 11.5h.01"/><path d="M17.5 13.5h.01"/>',
  match: '<rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/><path d="M10 7h2.5a2 2 0 0 1 2 2v1"/><path d="M14 17h-2.5a2 2 0 0 1-2-2v-1"/>',
  label: '<path d="M3 12V4h8l9 9-8 8z"/><path d="M7.5 8.5h.01"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  sort: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M15 6h6"/><path d="M15 9h4"/><path d="M3 15h6"/><path d="M3 18h4"/>',
  order: '<path d="M10 6h11"/><path d="M10 12h11"/><path d="M10 18h11"/><path d="M4 5.5 5.5 4v4"/><path d="M3.5 14h3l-3 3.5h3"/>',
  timeline: '<path d="M12 3v18"/><circle cx="12" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M14 6h6"/><path d="M4 12h6"/><path d="M10 12h.01"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6"/><path d="M18 14.3c1.9.8 3 2.7 3 5.7"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  medal: '<circle cx="12" cy="14" r="6"/><path d="m8.5 9.5-2-6.5h4.2l1.3 3"/><path d="m15.5 9.5 2-6.5h-4.2L12 5.5"/><path d="m12 11.5.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
  sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/><path d="M19 17v4"/><path d="M17 19h4"/>',
  trend: '<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4a3 3 0 0 0-3 0z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
};

// Removes emoji (and the space before them) from a translated string. Lets a screen show an SVG icon where the translation
// still carries a celebration emoji, without touching the Punjabi and Hindi dictionaries.
const stripEmoji = (s) => String(s).replace(/\s*[\u{1F000}-\u{1FFFF}\uFE0F\u200D]+/gu, "").trim();

const icon = (name) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
