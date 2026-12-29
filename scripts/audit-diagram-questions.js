#!/usr/bin/env node
// Checks the "Look at the diagram" questions (data/class{N}/diagram-questions/{subject}.js, drawn by js/diagramq.js):
// the diagram and the label exist, the letter is used once and only for the marked part, no option (and no word of the right
// answer) is still written on the drawing, and the usual rules for a multiple-choice question.
//   node scripts/audit-diagram-questions.js [6/science ...] [--read]
//     --read  also lists the questions with read: true, whose options stay visible, for a person to check
// Exit code 1 on any problem; also run by scripts/validate.js. The layout (nothing cut off) is checked in tests/diagram-questions.spec.js.

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.join(__dirname, "..");
const args = process.argv.slice(2);
const main = require.main === module;
const only = main ? args.filter((a) => !a.startsWith("--")) : [];

let problems = 0, total = 0;
const bad = (msg) => { problems++; if (problems <= 80) console.log("  ✗ " + msg); };
const ctx = vm.createContext({ console });
ctx.globalThis = ctx;
const run = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
run("data/registry.js");
run("js/diagramq.js");
const { D, DQ } = vm.runInContext("({ D: StudyData, DQ: DiagramQ })", ctx);
const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const isStr = (s) => typeof s === "string" && s.trim().length > 0;
const counts = [];

for (const [cls, subjects] of Object.entries(D.diagramQuestionCatalog))
  for (const subj of subjects) {
    if (only.length && !only.includes(`${cls}/${subj}`)) continue;
    const file = `data/class${cls}/diagram-questions/${subj}.js`;
    if (!fs.existsSync(path.join(root, file))) { bad(`${file} is missing (listed in diagramQuestionCatalog)`); continue; }
    let raw = null;
    const real = D.addDiagramQuestions;
    try {
      for (const f of [`data/class${cls}/${subj}.js`, `data/class${cls}/diagrams/${subj}.js`]) run(f);
      vm.runInContext(`StudyData.addDiagramQuestions = (c, s, d) => { globalThis.__raw = d; globalThis.__at = c + "/" + s; }`, ctx);
      run(file);
      raw = ctx.__raw;
      if (ctx.__at !== `${cls}/${subj}`) bad(`${file}: registers ${ctx.__at}`);
    } catch (e) { bad(`${file}: ${e.message}`); }
    D.addDiagramQuestions = real;
    if (!raw) continue;
    const ids = new Set(D.content[cls][subj].chapters.map((c) => c.id)), seen = new Set(), pos = [0, 0, 0, 0];
    let n = 0, longest = 0;
    for (const [ch, list] of Object.entries(raw)) {
      if (!ids.has(ch)) { bad(`${file}: "${ch}" is not a chapter`); continue; }
      list.forEach((x, i) => {
        const at = `${cls}/${subj} ${ch}[${i}] "${String(x.q).slice(0, 60)}"`;
        n++;
        const d = D.diagramsFor(cls, subj, ch).find((y) => y.title === x.d);
        if (!d) return bad(`${at}: no diagram titled "${x.d}" in this chapter`);
        if (D.diagramsFor(cls, subj, ch).filter((y) => y.title === x.d).length > 1) bad(`${at}: two diagrams have that title`);
        if (!isStr(x.q) || !isStr(x.explain)) bad(`${at}: q and explain are required`);
        if (!Array.isArray(x.options) || x.options.length !== 4 || !x.options.every(isStr) || new Set(x.options.map(norm)).size !== 4) return bad(`${at}: needs 4 different options`);
        if (![0, 1, 2, 3].includes(x.answer)) return bad(`${at}: answer must be 0-3`);
        if (![1, 2, 3].includes(x.level)) bad(`${at}: level must be 1, 2 or 3`);
        if (/[<$]|\\frac/.test(x.q + x.explain + x.options.join(""))) bad(`${at}: plain text only`);
        if (/\b(all|none|both) of (these|the above)\b|\boption [A-D]\b/i.test(x.options.join("|") + x.explain)) bad(`${at}: options are shuffled, so no "all of these" or "option B"`);
        const key = norm(x.q);
        if (seen.has(ch + key)) bad(`${at}: the same question text twice in a chapter (say which diagram and which letter)`);
        seen.add(ch + key);
        pos[x.answer]++;
        const len = x.options.map((o) => o.length);
        if (len.every((l, k) => k === x.answer || l < len[x.answer])) longest++;
        const before = DQ.labels(d.svg);
        if ((x.at === undefined) !== (x.as === undefined)) bad(`${at}: "at" and "as" go together`);
        if (x.as !== undefined) {
          if (!/^[A-Z]$/.test(x.as)) bad(`${at}: "as" must be one capital letter`);
          else if (before.some((l) => l.split(/[^\p{L}\p{N}]+/u).includes(x.as))) bad(`${at}: the diagram already uses the letter ${x.as}`);
          if (!new RegExp(`\\b${x.as}\\b`).test(x.q)) bad(`${at}: the question does not mention ${x.as}`);
        }
        const svg = DQ.svg(d, x, x.read ? [] : x.options);
        if (!svg) return bad(`${at}: a label in "at" or "hide" is not in the diagram, or "at" fits two places. Labels: ${before.join(" | ")}`);
        const left = DQ.labels(svg), joined = norm(left.join(" "));
        const answer = norm(x.options[x.answer]);
        if (x.read) { if (main && args.includes("--read")) console.log(`  read: ${at} -> ${x.options[x.answer]}`); }
        else {
          x.options.forEach((o) => { if (left.some((l) => norm(l) === norm(o))) bad(`${at}: the option "${o}" is still written on the diagram`); });
          if (answer.length > 2 && ` ${joined} `.includes(` ${answer} `)) bad(`${at}: the right answer "${x.options[x.answer]}" can still be read on the diagram`);
        }
        if (answer.length > 2 && ` ${norm(x.q)} `.includes(` ${answer} `)) bad(`${at}: the question contains its answer`);
        if (x.crop && !(Array.isArray(x.crop) && x.crop.length === 4 && x.crop.every(Number.isFinite) && x.crop[2] >= 120)) bad(`${at}: crop must be [x, y, width, height], at least 120 wide`);
      });
    }
    if (n >= 12 && Math.max(...pos) / n > 0.45) bad(`${file}: the right answer is too often in the same place (${pos.join(", ")})`);
    if (n >= 12 && longest / n > 0.4) bad(`${file}: the right answer is the longest option in ${Math.round((100 * longest) / n)}% of questions`);
    total += n;
    counts.push(`${cls}/${subj} ${n}`);
  }
console.log(`Diagram questions: ${total} (${counts.join(", ")})${problems ? "" : " OK"}`);
module.exports = { problems };
if (main) process.exit(problems ? 1 : 0);
