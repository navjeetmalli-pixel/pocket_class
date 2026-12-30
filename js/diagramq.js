// "Look at the diagram" questions. They reuse the chapter's own diagrams (data/class{N}/diagrams/{subject}.js): one label is
// replaced by a letter, and every label that would give the answer away is taken out. The questions themselves are short
// entries in data/class{N}/diagram-questions/{subject}.js (format: "Diagram questions" in CONTENT_GUIDE.md) that
// StudyData.addDiagramQuestions adds to the chapter's practice bank, so they are ordinary multiple-choice questions with `pic`.
//
//   DiagramQ.svg(diagram, dia) -> svg string, or null when a label named in `dia` is not in the diagram
//     dia: { at, as, hide, crop }
//       at    the label to replace: its exact text, or a list for a label written on several lines (["Left", "ventricle"])
//       as    the letter shown instead (P, Q, R ...; one the diagram does not use already)
//       hide  more labels to take out, each like `at`; a label that appears more than once goes everywhere
//       crop  [x, y, w, h] in the diagram's own units: show only that part, larger
//     Labels that are among the question's options are always taken out (unless the entry says read: true, for a question
//     answered by reading the labels, e.g. which animal in the food chain eats grass).
//   DiagramQ.labels(svg) -> the text of every label left in a drawing (the checker uses it)
//
// It works on text only (no DOM), so scripts/audit-diagram-questions.js checks exactly what the app draws.

const DiagramQ = (() => {
  const TEXT = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  const ENT = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
  const plain = (s) => String(s).replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENT[e]).replace(/\s+/g, " ").trim();
  const labels = (svg) => [...String(svg).matchAll(TEXT)].map((m) => plain(m[2])).filter(Boolean);
  const list = (x) => (Array.isArray(x) ? x : [x]);
  let uid = 0;

  // Where a label (one or more consecutive <text> lines) sits: a list of start positions.
  function find(texts, want) {
    const w = list(want), out = [];
    for (let i = 0; i + w.length <= texts.length; i++) if (w.every((x, k) => texts[i + k] === x)) out.push(i);
    return out;
  }

  function svg(diagram, dia, options = []) {
    if (!diagram || typeof diagram.svg !== "string") return null;
    const texts = [...diagram.svg.matchAll(TEXT)].map((m) => plain(m[2]));
    const gone = new Set();
    let mark = -1;
    if (dia.at !== undefined) {
      const at = find(texts, dia.at);
      if (at.length !== 1) return null; // missing, or it could mean two places
      mark = at[0];
      for (let k = 1; k < list(dia.at).length; k++) gone.add(mark + k);
    }
    for (const h of dia.hide || []) {
      const at = find(texts, h);
      if (!at.length) return null;
      for (const i of at) for (let k = 0; k < list(h).length; k++) gone.add(i + k);
    }
    // Options: also labels written on two or three lines ("Left" + "ventricle").
    const opts = new Set(options.map((o) => plain(o).toLowerCase()));
    texts.forEach((_, i) => {
      for (let n = 1; n <= 3 && i + n <= texts.length; n++) if (opts.has(texts.slice(i, i + n).join(" ").toLowerCase())) for (let k = 0; k < n; k++) gone.add(i + k);
    });
    let n = -1;
    let out = diagram.svg.replace(TEXT, (all, attrs) => {
      n++;
      if (n === mark) return `<text${attrs.replace(/\s(font-size|font-weight|font-style|fill)="[^"]*"/g, "")} class="dia-mark" font-size="24" font-weight="800">${dia.as}</text>`;
      return gone.has(n) ? "" : all;
    });
    // Own ids for every drawing: a hidden page with the same diagram must not switch off its arrows.
    const ids = [...new Set([...out.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))], sfx = `-q${++uid}`;
    for (const id of ids) out = out.split(`id="${id}"`).join(`id="${id}${sfx}"`).split(`url(#${id})`).join(`url(#${id}${sfx})`).split(`href="#${id}"`).join(`href="#${id}${sfx}"`);
    if (dia.crop) out = out.replace(/viewBox="[^"]*"/, `viewBox="${dia.crop.join(" ")}"`);
    // The title is left out when it holds an option ("Dispersion of white light" for "What is this called?").
    const told = options.some((o) => ` ${plain(diagram.title).toLowerCase()} `.includes(plain(o).toLowerCase()));
    const label = `${told ? "Diagram" : diagram.title}${dia.as ? `, with one part marked ${dia.as}` : ""}`.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    // Tall pictures are made narrower, so that the options stay on the screen (at most 340px high).
    const [, , w, h] = (/viewBox="([^"]*)"/.exec(out) || ["", "0 0 560 300"])[1].trim().split(/[\s,]+/).map(Number);
    const wide = Math.min(560, Math.round((340 * w) / h));
    return out.replace(/<svg\b/, `<svg class="dia-svg" style="max-width:${wide}px" role="img" aria-label="${label}"`);
  }

  return { svg, labels };
})();
