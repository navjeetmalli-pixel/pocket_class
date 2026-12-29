// Drawn maths questions for Classes 4-8: every figure is drawn from the same random numbers as its question, so it cannot
// disagree with the answer. Registered with Gen.add / Gen.mapChapters (js/gen.js), so it loads after gen.js. Figures are
// svg built through Pics.svg: lines and text use currentColor (light and dark themes, greyscale print), fills are mid-tones,
// and nothing depends on colour alone. Every generator gives at most 2 steps, so the "Put in order" game (which shows the
// question text without its picture) never takes them. scripts/audit-figs.js re-measures every figure independently.
(() => {
  if (typeof Gen === "undefined" || !Gen.add) return;

  const kit = () => { if (typeof Pics === "undefined" || !Pics || !Pics.svg) throw new Error("no picture kit"); return Pics; };
  const BLUE = "#4a8fd9", ORANGE = "#e08a2e", GREEN = "#3fa66a", PURPLE = "#9b6cc9";
  const r1 = (x) => Math.round(x * 100) / 100;
  const RAD = Math.PI / 180;
  const M = (x) => (x < 0 ? "−" : "") + Math.abs(x);
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const shuffle = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- drawing ----------
  const attr = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${v}"`).join("");
  const pts = (p) => p.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
  const line = (a, b, o = {}) => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"${attr(o)}/>`;
  const poly = (p, o = {}) => `<polygon points="${pts(p)}"${attr(o)}/>`;
  const open = (p, o = {}) => `<polyline points="${pts(p)}"${attr(o)}/>`;
  const rect = (x, y, w, h, o = {}) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${attr(o)}/>`;
  const dot = (p, r, o = {}) => `<circle cx="${r1(p[0])}" cy="${r1(p[1])}" r="${r}" fill="currentColor"${attr(o)}/>`;
  const text = (x, y, s, o = {}) => {
    const { size = 14, anchor = "middle", ...rest } = o;
    return `<text x="${r1(x)}" y="${r1(y)}" dy=".35em" text-anchor="${anchor}" font-size="${size}" font-weight="700" fill="currentColor" stroke="none"${attr(rest)}>${s}</text>`;
  };
  const fill = (c, op = 0.6) => ({ fill: c, "fill-opacity": op });
  const faint = { "stroke-opacity": 0.3, "stroke-width": 1, class: "grid" };
  const at = (c, r, deg) => [c[0] + r * Math.cos(deg * RAD), c[1] - r * Math.sin(deg * RAD)]; // degrees anticlockwise, y up
  const arcPts = (c, r, a0, a1) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 6)); return Array.from({ length: n + 1 }, (_, i) => at(c, r, a0 + ((a1 - a0) * i) / n)); };
  const arc = (c, r, a0, a1, o = {}) => open(arcPts(c, r, a0, a1), { class: "arc", ...o });
  const square = (v, d1, d2, s = 11, o = {}) => open([at(v, s, d1), [v[0] + s * (Math.cos(d1 * RAD) + Math.cos(d2 * RAD)), v[1] - s * (Math.sin(d1 * RAD) + Math.sin(d2 * RAD))], at(v, s, d2)], { class: "sq", ...o });
  // A label inside the angle from a0 to a1 at vertex v: far enough out to clear both arms.
  const inAngle = (v, a0, a1, s, o = {}) => {
    const half = Math.abs(a1 - a0) / 2, w = s.length * 8.4, d = Math.min(78, Math.max(44, (Math.hypot(w, 14) / 2 + 1) / Math.sin(Math.min(half, 80) * RAD)));
    const p = at(v, d, (a0 + a1) / 2);
    return text(p[0], p[1], s, o);
  };
  // A label beside the segment a-b, pushed out along the unit normal n.
  const beside = (a, b, n, s, o = {}) => {
    const w = s.length * 8.4, off = Math.abs(n[0]) * (w / 2) + Math.abs(n[1]) * 7 + 7;
    return text((a[0] + b[0]) / 2 + n[0] * off, (a[1] + b[1]) / 2 + n[1] * off, s, o);
  };
  const figure = (alt, h, body, extra = "") => {
    const P = kit();
    return { picAlt: alt, pic: P.svg(`${extra}<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" font-family="system-ui,-apple-system,Segoe UI,Arial,sans-serif">${body}</g>`, { w: 300, h, label: alt }) };
  };

  // Three wrong options: candidates are [value, kind, text?]; no two options (the answer included) may be the same value.
  function wrongs(ans, cands, fmt, step = 1, min = 0) {
    const seen = [ans], out = [], kinds = [];
    const take = (v, k) => {
      if (out.length >= 3 || !Number.isFinite(v) || v < min || seen.some((s) => Math.abs(s - v) < 1e-9)) return;
      seen.push(v); out.push(fmt(v)); kinds.push(k);
    };
    for (const [v, k] of cands) take(v, k);
    for (let i = 1; i < 30 && out.length < 3; i++) { take(ans + i * step, "slip"); take(ans - i * step, "slip"); }
    return { wrong: out, kinds };
  }
  const num = (x) => M(+x.toFixed(3));

  const gens = {};

  // =====================================================================================================================
  // FRACTIONS, DECIMALS, PERCENT
  // =====================================================================================================================
  const bar = (x, y, w, h, parts, shaded, id) => Array.from({ length: parts }, (_, i) => rect(x + (w / parts) * i, y, w / parts, h, { class: `cell ${id}${i < shaded ? " on" : ""}`, ...(i < shaded ? fill(BLUE, 0.75) : {}) })).join("");
  const frac = (x, y) => `${x}/${y}`;
  // Wrong fractions, none with the same value as the answer or as each other.
  function wrongFracs(n, d, cands) {
    const seen = [n / d], wrong = [], kinds = [];
    for (const [a, b, k] of [...cands, [n + 1, d, "slip"], [n - 1, d, "slip"], [n, d + 1, "slip"], [n + 2, d, "slip"], [n, d + 2, "slip"]]) {
      if (wrong.length >= 3 || a <= 0 || b <= 0 || a > b * 3 || seen.some((s) => Math.abs(s - a / b) < 1e-9)) continue;
      seen.push(a / b); wrong.push(frac(a, b)); kinds.push(k);
    }
    return { wrong, kinds };
  }

  gens.figFracBar = (R) => {
    const circle = R.next() < 0.5, d = R.pick([3, 4, 5, 6, 8, 10]), k = R.int(1, d - 1), not = R.next() < 0.4, n = not ? d - k : k;
    const thing = circle ? "roti" : "chocolate bar";
    let body;
    if (circle) {
      const c = [150, 85];
      body = Array.from({ length: d }, (_, i) => poly([c, ...arcPts(c, 72, 90 - (360 / d) * i, 90 - (360 / d) * (i + 1))], { class: `cell w${i < k ? " on" : ""}`, ...(i < k ? fill(ORANGE, 0.75) : {}) })).join("");
    } else body = bar(20, 40, 260, 70, d, k, "w");
    return {
      q: `Look at the figure of a ${thing}. What fraction of it is ${not ? "NOT " : ""}shaded?`,
      a: frac(n, d),
      ...wrongFracs(n, d, [[d - n, d, "method"], [n, d - n, "method"], [d, n, "method"]]),
      steps: [`The ${thing} has ${d} equal parts, and ${n} of them ${n === 1 ? "is" : "are"} ${not ? "not " : ""}shaded.`, `The fraction is ${frac(n, d)}.`],
      ...figure(`A ${thing} cut into ${d} equal parts. ${k} ${k === 1 ? "part is" : "parts are"} shaded.`, circle ? 170 : 150, body),
    };
  };

  gens.figFracCompare = (R) => {
    let n1, d1, n2, d2;
    do { d1 = R.int(2, 8); d2 = R.int(2, 8); n1 = R.int(1, d1 - 1); n2 = R.int(1, d2 - 1); } while (Math.abs(n1 / d1 - n2 / d2) < 0.1);
    const first = n1 / d1 > n2 / d2, ans = first ? "Bar A" : "Bar B";
    const body = text(18, 40, "A") + bar(40, 20, 240, 40, d1, n1, "A") + text(18, 100, "B") + bar(40, 80, 240, 40, d2, n2, "B");
    return {
      q: "Look at the two bars of the same length. Which bar shows the greater fraction?",
      a: ans,
      wrong: [first ? "Bar B" : "Bar A", "Both are equal", "Cannot tell"],
      kinds: ["method", "slip", "method"],
      steps: [`Bar A shows ${frac(n1, d1)} and bar B shows ${frac(n2, d2)}.`, `The shaded part of ${ans.toLowerCase()} is longer, so it is greater.`],
      ...figure(`Two bars of the same length. Bar A has ${d1} equal parts with ${n1} shaded. Bar B has ${d2} equal parts with ${n2} shaded.`, 140, body),
    };
  };

  gens.figFracEquiv = (R) => {
    const [d, m] = R.pick([[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [4, 2], [4, 3], [5, 2], [6, 2]]), k = R.int(1, d - 1), d2 = d * m, ans = k * m;
    const body = text(18, 40, "A") + bar(40, 20, 240, 40, d, k, "A") + text(18, 100, "B") + bar(40, 80, 240, 40, d2, 0, "B");
    return {
      q: `Look at the figure. Bar B is cut into ${d2} equal parts. How many parts of bar B must be shaded to show the same amount as bar A?`,
      a: String(ans),
      ...wrongs(ans, [[k, "method"], [k + (d2 - d), "method"], [d2 - ans, "method"], [ans + 1, "slip"], [ans - 1, "slip"]], String, 1, 1),
      steps: [`Bar A shows ${frac(k, d)}. Each part of bar A is as long as ${m} parts of bar B.`, `So shade ${k} × ${m} = ${ans} parts: ${frac(k, d)} = ${frac(ans, d2)}.`],
      ...figure(`Two bars of the same length. Bar A has ${d} equal parts with ${k} shaded. Bar B has ${d2} equal parts, none shaded yet.`, 140, body),
    };
  };

  // 100 small squares, shaded column by column
  const hundred = (n) => Array.from({ length: 100 }, (_, i) => rect(60 + Math.floor(i / 10) * 18, 10 + (i % 10) * 18, 18, 18, { class: `cell${i < n ? " on" : ""}`, "stroke-width": 1.2, ...(i < n ? fill(GREEN, 0.75) : {}) })).join("");
  const gridAlt = (n) => `A square cut into 100 equal small squares in 10 columns of 10. Shaded: ${Math.floor(n / 10)} full columns and ${n % 10} more small squares.`;
  const gridSteps = (n) => `Count the shaded squares: ${Math.floor(n / 10)} columns of 10 and ${n % 10} more make ${n} out of 100.`;
  const swapDigits = (n) => (n % 10) * 10 + Math.floor(n / 10);
  const gridN = (R) => { let n; do n = R.int(11, 97); while (n === 50); return n; };

  gens.figDecGrid = (R) => {
    const n = gridN(R);
    return {
      q: "Look at the big square. It stands for 1 whole. Which decimal shows the shaded part?",
      a: num(n / 100),
      ...wrongs(n / 100, [[n / 10, "scale"], [(100 - n) / 100, "method"], [swapDigits(n) / 100, "slip"], [n / 1000, "scale"]], num, 0.01),
      steps: [gridSteps(n), `${n} hundredths = ${num(n / 100)}`],
      ...figure(gridAlt(n), 200, hundred(n)),
    };
  };

  gens.figPctGrid = (R) => {
    const n = gridN(R);
    return {
      q: "Look at the big square made of small equal squares. What percent of it is shaded?",
      a: `${n}%`,
      ...wrongs(n, [[100 - n, "method"], [n / 10, "scale"], [swapDigits(n), "slip"], [n + 10, "slip"]], (v) => `${num(v)}%`),
      steps: [gridSteps(n), `${n} out of 100 = ${n}%`],
      ...figure(gridAlt(n), 200, hundred(n)),
    };
  };

  // =====================================================================================================================
  // TIME AND NUMBER LINES
  // =====================================================================================================================
  gens.figClockGap = (R) => {
    const P = kit(), h = R.int(1, 12), m = 5 * R.int(0, 11), gap = 5 * R.int(4, 34);
    const end = (h % 12) * 60 + m + gap, h2 = Math.floor(end / 60) % 12 || 12, m2 = end % 60;
    const t = (hh, mm) => `${hh}:${String(mm).padStart(2, "0")}`;
    const dur = (v) => (v < 60 ? `${v} min` : v % 60 ? `${Math.floor(v / 60)} h ${v % 60} min` : `${v / 60} h`);
    const what = R.pick(["a kabaddi match", "a music class", "a bus journey", "a school programme"]);
    const clocks = P.clock({ x: 75, y: 70, s: 135, h, m }) + P.clock({ x: 225, y: 70, s: 135, h: h2, m: m2 });
    const flip = (m2 - m + 60) % 60;
    return {
      q: `Look at the clocks. They show when ${what} started and ended on the same day. How long did it last?`,
      a: dur(gap),
      ...wrongs(gap, [[gap + 60, "slip"], [gap - 60, "slip"], [Math.abs((h2 - h + 12) % 12) * 60 + Math.abs(m2 - m), "method"], [gap + 5, "slip"], [gap - 5, "slip"], [flip, "method"]], dur, 5, 5),
      steps: [`It started at ${t(h, m)} and ended at ${t(h2, m2)}.`, `From ${t(h, m)} to ${t(h2, m2)} is ${dur(gap)}.`],
      ...figure(`Two clocks. The start clock shows ${t(h, m)}. The end clock shows ${t(h2, m2)}.`, 165, text(75, 150, "Start") + text(225, 150, "End"), clocks),
    };
  };

  // ticks from x0 to x1 with labels under some of them
  const scale = (x0, x1, count, labels, y = 60) => {
    const gap = (x1 - x0) / count;
    return line([x0 - 10, y], [x1 + 10, y], { class: "axis" }) + Array.from({ length: count + 1 }, (_, i) => line([x0 + gap * i, y - 7], [x0 + gap * i, y + 7], { class: "tick" }) + (labels[i] === undefined ? "" : text(x0 + gap * i, y + 24, labels[i], { class: "val", "data-i": i }))).join("");
  };
  const arrowDown = (x, y) => line([x, y - 36], [x, y - 11], { class: "pointer", "stroke-width": 3 }) + poly([[x, y - 8], [x - 6, y - 18], [x + 6, y - 18]], { class: "head", fill: "currentColor" });

  gens.figNumLine = (R) => {
    const step = R.pick([1, 10, 100]), S = step * 10 * R.int(step === 100 ? 1 : 2, step === 100 ? 8 : 40);
    const i = R.pick([1, 2, 3, 4, 6, 7, 8, 9]), ans = S + i * step, at5 = S + 5 * step, end = S + 10 * step;
    return {
      q: "Look at the number line. Which number is the arrow pointing to?",
      a: String(ans),
      ...wrongs(ans, [[ans + step, "slip"], [ans - step, "slip"], [S + (10 - i) * step, "method"], [step > 1 ? S + i : ans + 2, "scale"]], String, step),
      steps: [`There are 10 equal gaps from ${S} to ${end}, so each gap is ${step}.`, `The arrow is ${i} ${i === 1 ? "gap" : "gaps"} after ${S}: ${ans}.`],
      ...figure(`A number line from ${S} to ${end} with 10 equal gaps. ${at5} is in the middle. An arrow points to the mark ${i} ${i === 1 ? "gap" : "gaps"} after ${S}.`, 100, scale(30, 270, 10, { 0: S, 5: at5, 10: end }) + arrowDown(30 + 24 * i, 60)),
    };
  };

  gens.figNumLineDec = (R) => {
    const S = R.int(0, 8), i = R.int(1, 9), ans = S + i / 10;
    return {
      q: "Look at the number line. Which decimal number is the arrow pointing to?",
      a: num(ans),
      ...wrongs(ans, [[S + (i === 9 ? i - 1 : i + 1) / 10, "slip"], [S + i / 100, "scale"], [S + (10 - i) / 10, "method"], [S + i, "method"]], num, 0.1),
      steps: [`The gap from ${S} to ${S + 1} is cut into 10 equal parts, so each part is 0.1.`, `The arrow is ${i} ${i === 1 ? "part" : "parts"} after ${S}: ${num(ans)}.`],
      ...figure(`A number line from ${S} to ${S + 1} with 10 equal gaps. An arrow points to the mark ${i} ${i === 1 ? "gap" : "gaps"} after ${S}.`, 100, scale(30, 270, 10, { 0: S, 10: S + 1 }) + arrowDown(30 + 24 * i, 60)),
    };
  };

  gens.figIntLine = (R) => {
    let v;
    do v = R.next() < 0.7 ? -R.int(1, 7) : R.int(1, 7); while (v % 4 === 0);
    const x = 22 + 16 * (v + 8), gaps = Math.abs(v);
    const mark = 4 * Math.round(v / 4), off = Math.abs(v - mark);
    const near = `The point P is ${off} ${off === 1 ? "gap" : "gaps"} to the ${v < mark ? "left" : "right"} of ${M(mark)}.`;
    return {
      q: "Look at the number line. Which integer is at the point P?",
      a: M(v),
      ...wrongs(v, [[-v, "sign"], [v < 0 ? v - 1 : v + 1, "slip"], [v < 0 ? v + 1 : v - 1, "slip"], [v + 8, "method"]], M, 1, -20),
      steps: [`Each gap is 1. P is ${gaps} ${gaps === 1 ? "gap" : "gaps"} to the ${v < 0 ? "left" : "right"} of 0.`, `So P is ${M(v)}.`],
      ...figure(`A number line with marks one apart. The labelled marks are −8, −4, 0, 4 and 8. ${near}`, 95, scale(22, 278, 16, { 0: "−8", 4: "−4", 8: "0", 12: "4", 16: "8" }, 50) + dot([x, 50], 6, { class: "point" }) + text(x, 26, "P")),
    };
  };

  // =====================================================================================================================
  // ANGLES AND LINES
  // =====================================================================================================================
  gens.figAngleType = (R) => {
    const kind = R.int(0, 3), th = [R.int(4, 14) * 5, 90, R.int(22, 32) * 5, 180][kind], names = ["Acute angle", "Right angle", "Obtuse angle", "Straight angle"];
    const rot = kind === 3 ? R.pick([0, 15, -15, 30]) : R.pick([0, 10, 20, -10, (180 - th) / 2]);
    const v = [kind === 3 ? 150 : 150 - 45 * Math.cos((rot + th / 2) * RAD), 0];
    const ends = [at([0, 0], 110, rot), at([0, 0], 110, rot + th)], ys = [0, ends[0][1], ends[1][1], at([0, 0], 30, rot + th / 2)[1]], xs = [0, ends[0][0], ends[1][0]];
    const h = 170;
    v[0] = 150 - (Math.min(...xs) + Math.max(...xs)) / 2;
    v[1] = h / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
    const mark = kind === 1 ? square(v, rot, rot + th, 18) : arc(v, 28, rot, rot + th);
    const body = line(v, at(v, 110, rot), { class: "arm" }) + line(v, at(v, 110, rot + th), { class: "arm" }) + mark + dot(v, 3.5);
    return {
      q: "Look at the angle in the figure. What type of angle is it?",
      a: names[kind],
      wrong: names.filter((_, i) => i !== kind),
      kinds: ["method", "method", "method"],
      steps: ["An acute angle is less than 90°, a right angle is 90°, an obtuse angle is between 90° and 180°, and a straight angle is 180°.", `The angle drawn is ${th}°, so it is ${/^[AO]/.test(names[kind]) ? "an" : "a"} ${names[kind].toLowerCase()}.`],
      ...figure(`An angle made by two arms from one point. It opens ${th} degrees.`, h, body),
    };
  };

  gens.figProtractor = (R) => {
    // Odd tens only, so that the arm passes between the printed numbers.
    const th = R.pick([30, 50, 70, 90, 110, 130, 150]), fromLeft = R.next() < 0.5, c = [150, 158];
    const dir = (a) => (fromLeft ? 180 - a : a);
    let body = open(arcPts(c, 124, 0, 180), { class: "rim" });
    for (let a = 0; a <= 180; a += 10) body += line(at(c, a % 20 ? 118 : 115, a), at(c, 124, a), { class: "tick", "stroke-width": 1.4 });
    for (let a = 0; a <= 180; a += 20) {
      const lab = (r, value, name) => { const p = at(c, r, a); return text(p[0], a % 180 ? p[1] : c[1] - 10, value, { size: 13, class: name }); };
      body += lab(101, 180 - a, "outer") + lab(76, a, "inner");
    }
    body += line(c, at(c, 138, dir(0)), { class: "arm base", "stroke-width": 3 }) + line(c, at(c, 142, dir(th)), { class: "arm other", "stroke-width": 3 }) + dot(c, 4);
    const tens = th / 10;
    return {
      q: "Look at the angle on the protractor. How many degrees does it measure?",
      a: `${th}°`,
      ...wrongs(th, [[180 - th, "method"], [th + 10, "slip"], [th - 10, "slip"], [th + 20, "slip"]], (v) => `${v}°`, 10, 10),
      steps: [`Start from the 0 that lies on the arm along the base (the ${fromLeft ? "outer" : "inner"} scale).`, `Count up along the same scale to the other arm: ${th}°.`],
      ...figure(`A protractor marked every 10 degrees. One arm lies along the zero line on the ${fromLeft ? "left" : "right"}. The other arm is ${tens} small marks away from it, counting from the zero.`, 175, body),
    };
  };

  gens.figTriAngle = (R) => {
    let A, B, C;
    do { A = 5 * R.int(7, 19); B = 5 * R.int(7, 19); C = 180 - A - B; } while (C < 35 || C > 95);
    const angs = [A, B, C], single = [0, 1, 2].filter((i) => angs.filter((x) => x === angs[i]).length === 1);
    const hide = single.length ? R.pick(single) : 0; // never ask for an angle that is also printed (all three equal cannot happen: 60 would be 3 × 60)
    if (!single.length) angs.splice(0, 3, 50, 60, 70);
    [A, B, C] = angs;
    // base AB of length 1, apex C from the angles at A and B
    const b = Math.sin(B * RAD) / Math.sin(C * RAD), cx = b * Math.cos(A * RAD), cy = b * Math.sin(A * RAD);
    const minX = Math.min(0, cx), maxX = Math.max(1, cx), k = Math.min(270 / (maxX - minX), 175 / cy);
    const x0 = 150 - ((minX + maxX) / 2) * k, base = 195;
    const p = [[x0, base], [x0 + k, base], [x0 + cx * k, base - cy * k]];
    const dirs = [[0, A], [180 - B, 180], [180 + A, 360 - B]];
    const body = poly(p, { class: "tri", ...fill(BLUE, 0.14) }) + dirs.map(([a0, a1], i) => arc(p[i], 17, a0, a1, { "data-v": i }) + inAngle(p[i], a0, a1, i === hide ? "?" : `${angs[i]}°`, { class: i === hide ? "lbl q" : "lbl", "data-v": i })).join("");
    const ans = angs[hide], given = angs.filter((_, i) => i !== hide);
    return {
      q: "Look at the triangle. What is the size of the angle marked\u00a0?",
      a: `${ans}°`,
      ...wrongs(ans, [[given[0] + given[1], "method"], [180 - given[0], "method"], [180 - given[1], "method"], [ans + 10, "slip"], [ans - 10, "slip"]], (v) => `${v}°`, 5, 5),
      steps: [`The three angles of a triangle add up to 180°.`, `? = 180° − ${given[0]}° − ${given[1]}° = ${ans}°`],
      ...figure(`A triangle. Two of its angles are ${given[0]} degrees and ${given[1]} degrees. The third angle is marked with a question mark.`, 210, body),
    };
  };

  gens.figAngleLine = (R) => {
    if (R.next() < 0.5) {
      let th;
      do th = 5 * R.int(7, 29); while (th >= 80 && th <= 100);
      const o = [150, 120], right = R.next() < 0.5, x = 180 - th;
      const body = line([20, 120], [280, 120], { class: "ln" }) + line(o, at(o, 105, th), { class: "ln" }) + dot(o, 3.5)
        + arc(o, 22, 0, th, { "data-r": right ? "given" : "q" }) + arc(o, 27, th, 180, { "data-r": right ? "q" : "given" })
        + inAngle(o, 0, th, right ? `${th}°` : "?", { class: right ? "lbl given" : "lbl q" }) + inAngle(o, th, 180, right ? "?" : `${x}°`, { class: right ? "lbl q" : "lbl given" });
      const given = right ? th : x, ans = 180 - given;
      return {
        q: "Look at the figure. A ray stands on a straight line. What is the angle marked\u00a0?",
        a: `${ans}°`,
        ...wrongs(ans, [[given, "method"], [Math.abs(90 - given), "method"], [ans + 10, "slip"], [ans - 10, "slip"]], (v) => `${v}°`, 5, 5),
        steps: [`Angles on a straight line add up to 180°.`, `? = 180° − ${given}° = ${ans}°`],
        ...figure(`A straight line with a ray from one point on it, making two angles. One is ${given} degrees. The other is marked with a question mark.`, 145, body),
      };
    }
    let th;
    do th = 5 * R.int(8, 28); while (th >= 80 && th <= 100);
    const o = [150, 105], opp = R.next() < 0.6, d1 = 0, d2 = th, give = R.int(0, 1); // the four angles: [0,th] [th,180] [180,180+th] [180+th,360]
    const sec = [[d1, d2], [d2, 180], [180, 180 + th], [180 + th, 360]], qi = opp ? (give + 2) % 4 : (give + 1) % 4;
    const size = (i) => sec[i][1] - sec[i][0], given = size(give), ans = size(qi);
    const body = line([20, 105], [280, 105], { class: "ln" }) + line(at(o, 100, th), at(o, 100, th + 180), { class: "ln" }) + dot(o, 3.5)
      + [give, qi].map((i) => arc(o, 20, ...sec[i], { "data-r": i === give ? "given" : "q" }) + inAngle(o, ...sec[i], i === give ? `${given}°` : "?", { class: i === give ? "lbl given" : "lbl q" })).join("");
    return {
      q: "Look at the two straight lines crossing each other. What is the angle marked\u00a0?",
      a: `${ans}°`,
      ...wrongs(ans, [[opp ? 180 - given : given, "method"], [Math.abs(90 - given), "method"], [ans + 10, "slip"], [ans - 10, "slip"]], (v) => `${v}°`, 5, 5),
      steps: opp ? [`The ${given}° angle and the ? angle are vertically opposite.`, `Vertically opposite angles are equal, so ? = ${ans}°.`] : [`The ${given}° angle and the ? angle sit next to each other on a straight line.`, `? = 180° − ${given}° = ${ans}°`],
      ...figure(`Two straight lines cross. One angle is ${given} degrees. The angle ${opp ? "opposite to it" : "next to it"} is marked with a question mark.`, 210, body),
    };
  };

  gens.figParallel = (R) => {
    const th = 5 * R.pick([9, 10, 11, 12, 13, 14, 15, 22, 23, 24, 25, 26, 27]); // the angle between the lines and the transversal
    const y1 = 60, y2 = 165, dx = (y2 - y1) / Math.tan(th * RAD), P1 = [150 + dx / 2, y1], P2 = [150 - dx / 2, y2];
    // sectors at a crossing: 0 upper right, 1 upper left, 2 lower left, 3 lower right
    const sec = [[0, th], [th, 180], [180, 180 + th], [180 + th, 360]];
    const kind = R.pick(["corresponding", "alternate interior", "co-interior"]);
    let s1, s2;
    if (kind === "corresponding") s1 = s2 = R.int(0, 3);
    else { s1 = R.pick([2, 3]); s2 = kind === "alternate interior" ? (s1 === 2 ? 0 : 1) : s1 === 2 ? 1 : 0; }
    const size = (i) => sec[i][1] - sec[i][0], swap = R.next() < 0.5;
    const spots = [[P1, s1], [P2, s2]], [g, q] = swap ? [spots[1], spots[0]] : spots;
    const given = size(g[1]), ans = size(q[1]);
    const chevron = (y) => open([[244, y - 7], [255, y], [244, y + 7]], { class: "par" });
    const top = at(P1, 45, th), bottom = at(P2, 45, th + 180);
    const body = line([20, y1], [280, y1], { class: "ln" }) + line([20, y2], [280, y2], { class: "ln" }) + chevron(y1) + chevron(y2) + line(top, bottom, { class: "trans" })
      + arc(g[0], 16, ...sec[g[1]], { "data-r": "given", "data-v": g[0] === P1 ? 0 : 1 }) + arc(q[0], 16, ...sec[q[1]], { "data-r": "q", "data-v": q[0] === P1 ? 0 : 1 })
      + inAngle(g[0], ...sec[g[1]], `${given}°`, { class: "lbl given" }) + inAngle(q[0], ...sec[q[1]], "?", { class: "lbl q" });
    const rule = kind === "co-interior" ? `They are co-interior angles (same side, between the lines), which add up to 180°.` : `They are ${kind} angles, which are equal.`;
    return {
      q: "Look at the figure. The two lines marked with arrows are parallel. What is the angle marked\u00a0?",
      a: `${ans}°`,
      ...wrongs(ans, [[180 - ans, "method"], [Math.abs(90 - given), "method"], [ans + 10, "slip"], [ans - 10, "slip"]], (v) => `${v}°`, 5, 5),
      steps: [rule, kind === "co-interior" ? `? = 180° − ${given}° = ${ans}°` : `? = ${ans}°`],
      ...figure(`Two parallel lines cut by a slanting line. One angle is ${given} degrees. The angle marked with a question mark is at the other crossing; the two are ${kind} angles.`, 225, body),
    };
  };

  // =====================================================================================================================
  // AREA, PERIMETER, VOLUME, RIGHT TRIANGLES, SYMMETRY
  // =====================================================================================================================
  gens.figRectGrid = (R) => {
    const W = R.int(4, 9), H = R.int(3, 6), L = R.next() < 0.55, cw = L ? R.int(1, W - 2) : 0, ch = L ? R.int(1, H - 2) : 0;
    const area = W * H - cw * ch, per = 2 * (W + H), askArea = R.next() < 0.5, s = 26, x0 = 150 - (W * s) / 2, y0 = 16;
    let body = "";
    for (let i = 0; i <= W; i++) body += line([x0 + i * s, y0 - 8], [x0 + i * s, y0 + H * s + 8], faint);
    for (let j = 0; j <= H; j++) body += line([x0 - 8, y0 + j * s], [x0 + W * s + 8, y0 + j * s], faint);
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (!(i >= W - cw && j < ch)) body += rect(x0 + i * s, y0 + j * s, s, s, { class: "cell on", "stroke-width": 0.8, "stroke-opacity": 0.55, ...fill(ORANGE, 0.45) });
    const P = (i, j) => [x0 + i * s, y0 + j * s];
    body += poly(L ? [P(0, 0), P(W - cw, 0), P(W - cw, ch), P(W, ch), P(W, H), P(0, H)] : [P(0, 0), P(W, 0), P(W, H), P(0, H)], { class: "outline", "stroke-width": 3 });
    const ans = askArea ? area : per, unit = askArea ? "cm²" : "cm";
    return {
      q: `Look at the shaded shape on the grid. Each small square is 1 cm long and 1 cm wide. What is the ${askArea ? "area" : "perimeter"} of the shape?`,
      a: `${ans} ${unit}`,
      ...wrongs(ans, [[askArea ? per : area, "method"], [askArea ? W * H : W + H, "method"], [ans + 1, "slip"], [ans - 2, "slip"]], (v) => `${v} ${unit}`, 1, 1),
      steps: askArea ? ["Area is the number of 1 cm squares inside the shape.", `There are ${area} shaded squares, so the area is ${area} cm².`] : ["Perimeter is the distance all round the edge. Count the unit sides.", `Going once round the shape gives ${per} cm.`],
      ...figure(`A shape on a grid of 1 cm squares. ${L ? `It is a ${W} by ${H} rectangle (width by height) with a ${cw} by ${ch} rectangle cut out of its top right corner.` : `It is a rectangle ${W} squares wide and ${H} squares high.`}`, H * s + 32, body),
    };
  };

  gens.figCubes = (R) => {
    const l = R.int(2, 6), b = R.int(2, 4), h = R.int(2, 4), s = 28, dx = 14, dy = 12;
    const width = l * s + b * dx, x0 = 150 - width / 2 + 4, y0 = 16 + b * dy;
    const X = (i, j, k) => [x0 + i * s + j * dx, y0 + (h - k) * s - j * dy]; // i along length, j back, k up
    let body = "";
    for (let i = 0; i < l; i++) for (let k = 0; k < h; k++) body += poly([X(i, 0, k), X(i + 1, 0, k), X(i + 1, 0, k + 1), X(i, 0, k + 1)], { class: "face front", ...fill(BLUE, 0.45) });
    for (let i = 0; i < l; i++) for (let j = 0; j < b; j++) body += poly([X(i, j, h), X(i + 1, j, h), X(i + 1, j + 1, h), X(i, j + 1, h)], { class: "face top", ...fill(BLUE, 0.2) });
    for (let j = 0; j < b; j++) for (let k = 0; k < h; k++) body += poly([X(l, j, k), X(l, j + 1, k), X(l, j + 1, k + 1), X(l, j, k + 1)], { class: "face side", ...fill(BLUE, 0.7) });
    const n = Math.hypot(dx, dy);
    body += beside(X(0, 0, 0), X(l, 0, 0), [0, 1], `${l} cm`, { class: "dim len" }) + beside(X(0, 0, 0), X(0, 0, h), [-1, 0], `${h} cm`, { class: "dim hei" }) + beside(X(l, 0, 0), X(l, b, 0), [dy / n, dx / n], `${b} cm`, { class: "dim bre" });
    const ans = l * b * h;
    return {
      q: "Look at the solid block built from 1 cm cubes. What is its volume?",
      a: `${ans} cm³`,
      ...wrongs(ans, [[2 * (l * b + b * h + l * h), "method"], [l * h + l * b + b * h, "method"], [l + b + h, "method"], [l * b, "method"], [ans + l, "slip"]], (v) => `${v} cm³`, 2, 1),
      steps: [`One layer has ${l} × ${b} = ${l * b} cubes, and there are ${h} layers.`, `Volume = ${l * b} × ${h} = ${ans} cm³`],
      ...figure(`A solid block of 1 cm cubes: ${l} cm long, ${b} cm wide and ${h} cm high.`, y0 + h * s + 28, body),
    };
  };

  gens.figPythag = (R) => {
    const [a, b, c] = R.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]]);
    const flat = R.next() < 0.5, p = flat ? b : a, q = flat ? a : b; // base p, upright q
    const k = Math.min(180 / p, 150 / q), mirror = R.next() < 0.5, x0 = 150 - (p * k) / 2, y0 = 20 + q * k;
    const O = [mirror ? x0 + p * k : x0, y0], E = [mirror ? x0 : x0 + p * k, y0], T = [O[0], y0 - q * k];
    const hide = R.pick(["base", "up", "hyp", "hyp"]), val = { base: p, up: q, hyp: c }, lab = (n) => (n === hide ? "?" : `${val[n]} cm`);
    const sx = mirror ? 1 : -1, len = Math.hypot(p, q);
    const body = poly([O, E, T], { class: "tri", ...fill(GREEN, 0.16) }) + square(O, mirror ? 180 : 0, 90, 12)
      + beside(O, E, [0, 1], lab("base"), { class: "lbl base" }) + beside(O, T, [sx, 0], lab("up"), { class: "lbl up" }) + beside(E, T, [(-sx * q) / len, -p / len], lab("hyp"), { class: "lbl hyp" });
    const ans = val[hide], legs = [p, q];
    const given = ["base", "up", "hyp"].filter((n) => n !== hide).map((n) => val[n]);
    const other = hide === "base" ? q : p;
    return {
      q: "Look at the right-angled triangle. Find the length of the side marked\u00a0?",
      a: `${ans} cm`,
      ...wrongs(ans, hide === "hyp" ? [[p + q, "method"], [Math.abs(p - q), "method"], [ans + 1, "slip"], [ans + 2, "slip"]] : [[c - other, "method"], [c + other, "method"], [ans + 1, "slip"], [ans + 2, "slip"]], (v) => `${v} cm`, 1, 1),
      steps: hide === "hyp" ? [`Pythagoras: ?² = ${legs[0]}² + ${legs[1]}² = ${c * c}`, `? = √${c * c} = ${c} cm`] : [`Pythagoras: ?² = ${c}² − ${other}² = ${ans * ans}`, `? = √${ans * ans} = ${ans} cm`],
      ...figure(`A right-angled triangle with sides of ${given[0]} cm and ${given[1]} cm. The third side, ${hide === "hyp" ? "opposite the right angle" : "one of the sides beside the right angle"}, is marked with a question mark.`, y0 + 30, body),
    };
  };

  // Shapes with a height, to scale. The height is measured by a dimension line outside the shape, on the left.
  function areaShape(kind, R) {
    let b, h, a = 0, off;
    if (kind === "tri") { do { b = R.int(4, 16); h = R.int(3, 10); } while ((b * h) % 2); off = b * R.pick([0.25, 0.4, 0.6, 0.75]); }
    else if (kind === "para") { b = R.int(5, 14); h = R.int(3, 9); off = Math.round(h * R.pick([0.35, 0.5, 0.7])) || 1; }
    else { do { a = R.int(4, 9); b = a + R.int(2, 8); h = R.int(3, 8); } while (((a + b) * h) % 2); off = (b - a) * R.pick([0.3, 0.5, 0.7]); }
    const span = kind === "para" ? b + off : b, k = Math.min(190 / span, 130 / h), x0 = 175 - (span * k) / 2, y1 = 34, y2 = y1 + h * k;
    const X = (u, y) => [x0 + u * k, y];
    const shape = kind === "tri" ? [X(0, y2), X(b, y2), X(off, y1)] : kind === "para" ? [X(0, y2), X(b, y2), X(b + off, y1), X(off, y1)] : [X(0, y2), X(b, y2), X(off + a, y1), X(off, y1)];
    const foot = X(off, y2), dim = x0 - 14;
    const body = poly(shape, { class: "shape", ...fill(PURPLE, 0.2) })
      + line(X(off, y1), foot, { class: "height", "stroke-dasharray": "6 5" }) + square(foot, 0, 90, 9)
      + line([dim, y1], [dim, y2], { class: "dimline", "stroke-width": 1.4 }) + line([dim - 5, y1], [dim + 5, y1], { class: "dimtick", "stroke-width": 1.4 }) + line([dim - 5, y2], [dim + 5, y2], { class: "dimtick", "stroke-width": 1.4 })
      + text(dim - 8, (y1 + y2) / 2, `${h} cm`, { anchor: "end", class: "dim hei" })
      + text(x0 + (b * k) / 2, y2 + 18, `${b} cm`, { class: "dim base" })
      + (kind === "trap" ? text(X(off + a / 2, 0)[0], y1 - 16, `${a} cm`, { class: "dim top" }) : "");
    return { a, b, h, body, height: y2 + 32 };
  }
  const areaQ = (name, s, ans, cands, steps, alt) => ({
    q: `Look at the ${name}. Find its area.`,
    a: `${num(ans)} cm²`,
    ...wrongs(ans, cands, (v) => `${num(v)} cm²`, 2, 1),
    steps,
    ...figure(alt, s.height, s.body),
  });
  gens.figAreaTri = (R) => {
    const s = areaShape("tri", R), { b, h } = s, ans = (b * h) / 2;
    return areaQ("triangle", s, ans, [[b * h, "method"], [b + h, "method"], [2 * (b + h), "method"], [ans + b, "slip"]], [`Area of a triangle = ½ × base × height`, `= ½ × ${b} × ${h} = ${ans} cm²`], `A triangle with base ${b} cm and height ${h} cm. The height is drawn at a right angle to the base.`);
  };
  gens.figAreaPara = (R) => {
    const s = areaShape("para", R), { b, h } = s, ans = b * h;
    return areaQ("parallelogram", s, ans, [[(b * h) / 2, "method"], [2 * (b + h), "method"], [b + h, "method"], [ans + b, "slip"]], [`Area of a parallelogram = base × height`, `= ${b} × ${h} = ${ans} cm²`], `A parallelogram with base ${b} cm and height ${h} cm. The height is drawn at a right angle to the base.`);
  };
  gens.figAreaTrap = (R) => {
    const s = areaShape("trap", R), { a, b, h } = s, ans = ((a + b) * h) / 2;
    return areaQ("trapezium", s, ans, [[(a + b) * h, "method"], [b * h, "method"], [a * h, "method"], [ans + h, "slip"]], [`Area of a trapezium = ½ × (sum of the parallel sides) × height`, `= ½ × (${a} + ${b}) × ${h} = ${ans} cm²`], `A trapezium with parallel sides ${a} cm at the top and ${b} cm at the bottom, and height ${h} cm.`);
  };

  // Lines of symmetry. Tick marks show equal sides.
  const ticks = (p, pairs) => pairs.map(([i, count]) => {
    const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return Array.from({ length: count }, (_, j) => { const c = [(a[0] + b[0]) / 2 + u[0] * (j - (count - 1) / 2) * 5, (a[1] + b[1]) / 2 + u[1] * (j - (count - 1) / 2) * 5]; return line([c[0] - u[1] * 6, c[1] + u[0] * 6], [c[0] + u[1] * 6, c[1] - u[0] * 6], { class: "mark", "stroke-width": 1.8 }); }).join("");
  }).join("");
  const NAMES = { 3: "triangle", 4: "square", 5: "pentagon", 6: "hexagon", 8: "octagon" };
  function symmetry(R, choices) {
    const kind = R.pick(choices);
    let p, marks, ans, alt, why;
    if (kind === "rectangle") {
      const w = R.pick([190, 210, 230]), h = R.pick([90, 100, 110]);
      p = [[150 - w / 2, 95 - h / 2], [150 + w / 2, 95 - h / 2], [150 + w / 2, 95 + h / 2], [150 - w / 2, 95 + h / 2]];
      marks = [[0, 1], [2, 1], [1, 2], [3, 2]];
      ans = 2; alt = "A rectangle that is clearly longer than it is high. Opposite sides are equal."; why = "A rectangle folds onto itself along the two lines joining the middles of opposite sides, not along its diagonals.";
    } else if (kind === "isosceles") {
      const w = R.pick([90, 100, 110]);
      p = [[150, 14], [150 + w / 2, 176], [150 - w / 2, 176]];
      marks = [[0, 1], [2, 1]];
      ans = 1; alt = "A tall triangle with two equal long sides and a shorter base."; why = "Only the line from the top point to the middle of the base makes two matching halves.";
    } else {
      const n = kind, rot = 90 + (n % 2 ? 0 : 180 / n) + (n > 4 ? R.pick([0, 180 / n]) : 0);
      const rr = n === 3 ? 100 : 84;
      p = Array.from({ length: n }, (_, i) => at([150, n === 3 ? 118 : 95], rr, rot + (360 / n) * i));
      marks = p.map((_, i) => [i, 1]);
      ans = n; alt = `A shape with ${n} equal sides and ${n} equal angles.`; why = `A regular ${NAMES[n]} has as many lines of symmetry as it has sides.`;
    }
    return {
      q: "Look at the shape. Equal marks show equal sides. How many lines of symmetry does it have?",
      a: String(ans),
      ...wrongs(ans, kind === "rectangle" ? [[4, "method"], [1, "slip"], [0, "slip"]] : kind === "isosceles" ? [[3, "method"], [2, "slip"], [0, "slip"]] : [[ans * 2, "method"], [ans - 1, "slip"], [ans + 1, "slip"], [ans / 2, "method"]], String),
      steps: [why, `The shape has ${ans} ${ans === 1 ? "line" : "lines"} of symmetry.`],
      ...figure(alt, 190, poly(p, { class: "shape", ...fill(ORANGE, 0.2) }) + ticks(p, marks)),
    };
  }
  gens.figSymmetryEasy = (R) => symmetry(R, ["rectangle", "isosceles", 3, 4]);
  gens.figSymmetry = (R) => symmetry(R, ["rectangle", "isosceles", 3, 4, 5, 6, 8]);

  // =====================================================================================================================
  // DATA AND GRAPHS
  // =====================================================================================================================
  const FRUITS = { Mango: "mangoes", Apple: "apples", Banana: "bananas", Guava: "guavas" };
  const BARS = [
    { title: "Fruit sold", unit: "fruits", names: ["Mango", "Apple", "Banana", "Guava"], one: (n) => `How many ${FRUITS[n]} were sold`, more: (x, y) => `How many more ${FRUITS[x]} than ${FRUITS[y]} were sold`, all: "How many fruits were sold altogether" },
    { title: "Favourite game (children)", unit: "children", names: ["Kabaddi", "Cricket", "Hockey", "Kho-kho"], one: (n) => `How many children like ${n}`, more: (x, y) => `How many more children like ${x} than ${y}`, all: "How many children are shown in the graph altogether" },
    { title: "Trees planted", unit: "trees", names: ["Mon", "Tue", "Wed", "Thu"], one: (n) => `How many trees were planted on ${DAY[n]}`, more: (x, y) => `How many more trees were planted on ${DAY[x]} than on ${DAY[y]}`, all: "How many trees were planted in the four days altogether" },
  ];
  const DAY = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday" };

  gens.figBarGraph = (R) => {
    const set = R.pick(BARS), step = R.pick([1, 2, 5, 10]);
    const levels = shuffle(R, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4), vals = levels.map((v) => v * step);
    const x0 = 44, y0 = 200, u = 20, names = set.names;
    let body = text(150, 14, set.title, { size: 14, class: "title" });
    for (let i = 0; i <= 8; i++) {
      if (i) body += line([x0, y0 - i * u], [292, y0 - i * u], faint);
      body += text(x0 - 8, y0 - i * u, i * step, { size: 13, anchor: "end", class: "val", "data-i": i });
    }
    body += names.map((nm, i) => rect(x0 + 12 + i * 61, y0 - levels[i] * u, 40, levels[i] * u, { class: "bar", "data-i": i, ...fill([BLUE, ORANGE, GREEN, PURPLE][i], 0.7) }) + text(x0 + 32 + i * 61, y0 + 18, nm, { size: 13, class: "cat", "data-i": i })).join("");
    body += line([x0, y0], [292, y0], { class: "axis" }) + line([x0, y0], [x0, 34], { class: "axis" });
    const type = R.pick(["value", "value", "more", "total"]);
    let q, ans, steps, cands;
    const i = R.int(0, 3);
    if (type === "value") {
      q = set.one(names[i]); ans = vals[i];
      cands = [[levels[i] === ans ? ans + 1 : levels[i], "scale"], [ans + step, "slip"], [ans - step, "slip"], [vals[(i + 1) % 4], "slip"]];
      steps = [`Find the bar for ${names[i]} and follow its top across to the numbers on the left.`, `It reaches ${ans}.`];
    } else if (type === "more") {
      let j = (i + R.int(1, 3)) % 4;
      const [hi, lo] = vals[i] > vals[j] ? [i, j] : [j, i];
      q = set.more(names[hi], names[lo]); ans = vals[hi] - vals[lo];
      cands = [[vals[hi] + vals[lo], "method"], [vals[hi], "method"], [step > 1 ? ans / step : ans + 2, "scale"], [ans + step, "slip"]];
      steps = [`${names[hi]} is ${vals[hi]} and ${names[lo]} is ${vals[lo]}.`, `${vals[hi]} − ${vals[lo]} = ${ans}`];
    } else {
      q = set.all; ans = vals.reduce((s, v) => s + v, 0);
      cands = [[ans - vals[i], "slip"], [ans + step, "slip"], [ans - step, "slip"], [Math.max(...vals), "method"]];
      steps = [`Read each bar: ${names.map((n, j) => `${n} ${vals[j]}`).join(", ")}.`, `${vals.join(" + ")} = ${ans}`];
    }
    return {
      q: `Look at the bar graph. ${q}?`,
      a: String(ans),
      ...wrongs(ans, cands, String, step, 0),
      steps,
      ...figure(`A bar graph called ${set.title}. The scale goes up in steps of ${step} from 0 to ${8 * step}. ${names.map((n, j) => `${n}: the bar is ${levels[j]} ${levels[j] === 1 ? "step" : "steps"} high`).join("; ")}.`, 232, body),
    };
  };

  const PIES = [
    { what: "how a family spends its money in a month", total: (R) => 1000 * R.pick([8, 10, 12, 16, 20]), unit: "₹", names: ["Food", "Rent", "Fees", "Travel"], ask: (x) => `How much is spent on ${x}?` },
    { what: "the grain grown on a farm", total: (R) => 20 * R.int(5, 25), unit: "kg", names: ["Wheat", "Rice", "Maize", "Bajra"], ask: (x) => `How much ${x} is grown?` },
    { what: "the favourite fruit of the students of a school", total: (R) => 20 * R.int(6, 30), unit: "students", names: ["Mango", "Apple", "Guava", "Banana"], ask: (x) => `How many students chose ${x}?` },
  ];
  gens.figPie = (R) => {
    const set = R.pick(PIES), n = R.pick([3, 4]);
    let pct;
    do { pct = Array.from({ length: n - 1 }, () => 5 * R.int(3, 11)); pct.push(100 - pct.reduce((s, v) => s + v, 0)); } while (pct[n - 1] < 15 || pct[n - 1] > 55);
    const i = R.int(0, n - 1);
    let total;
    do total = set.total(R); while (pct.includes((pct[i] * total) / 100)); // the amount asked for is never one of the printed numbers
    const ans = (pct[i] * total) / 100;
    const say = (v) => (set.unit === "₹" ? (typeof Money !== "undefined" ? Money.fmt(v) : `₹${v.toLocaleString("en-IN")}`) : `${v.toLocaleString("en-IN")} ${set.unit}`);
    const c = [150, 122], names = set.names.slice(0, n), cols = [BLUE, ORANGE, GREEN, PURPLE];
    let a0 = 90, body = "";
    const labels = [];
    for (let j = 0; j < n; j++) {
      const a1 = a0 - pct[j] * 3.6, mid = (a0 + a1) / 2, p = at(c, pct[j] < 25 ? 80 : 68, mid);
      body += poly([c, ...arcPts(c, 116, a0, a1)], { class: "sector", "data-i": j, ...fill(cols[j], 0.3) });
      labels.push(text(p[0], p[1] - 8, names[j], { size: 13, class: "cat", "data-i": j }) + text(p[0], p[1] + 9, `${pct[j]}%`, { size: 13, class: "pct", "data-i": j }));
      a0 = a1;
    }
    return {
      q: `The pie chart shows ${set.what}. The total is ${say(total)}. ${set.ask(names[i].toLowerCase())}`,
      a: say(ans),
      ...wrongs(ans, [[pct[i], "method"], [total - ans, "method"], [Number.isInteger(total / n) ? total / n : NaN, "method"], [ans + total / 20, "slip"], [ans - total / 20, "slip"]], say, total / 20, 1),
      steps: [`${names[i]} is ${pct[i]}% of ${say(total)}.`, `${pct[i]}/100 × ${total} = ${ans}, that is ${say(ans)}.`],
      ...figure(`A pie chart. ${names.map((nm, j) => `${nm} ${pct[j]} percent`).join(", ")}.`, 244, body + labels.join("")),
    };
  };

  gens.figCoord = (R) => {
    let x, y;
    do { x = R.int(1, 7); y = R.int(1, 7); } while (x === y);
    const u = 26, x0 = 46, y0 = 240;
    let body = "";
    for (let i = 1; i <= 8; i++) body += line([x0 + i * u, y0], [x0 + i * u, y0 - 8 * u], faint) + line([x0, y0 - i * u], [x0 + 8 * u, y0 - i * u], faint);
    body += line([x0, y0], [x0 + 8 * u + 12, y0], { class: "axis x" }) + line([x0, y0], [x0, y0 - 8 * u - 12], { class: "axis y" });
    for (let i = 1; i <= 8; i++) body += text(x0 + i * u, y0 + 16, i, { size: 13, class: "xv" }) + text(x0 - 13, y0 - i * u, i, { size: 13, class: "yv" });
    body += text(x0 - 13, y0 + 16, "0", { size: 13, class: "origin" }) + text(x0 + 8 * u + 24, y0, "x", { class: "name" }) + text(x0, y0 - 8 * u - 24, "y", { class: "name" });
    const p = [x0 + x * u, y0 - y * u];
    body += dot(p, 6, { class: "point" }) + text(p[0] + 13, p[1] - 13, "P");
    const pair = (a, b) => `(${a}, ${b})`;
    const wrong = [], kinds = [];
    for (const [a, b, k] of [[y, x, "method"], [x + 1, y, "slip"], [x, y + 1, "slip"], [x - 1, y, "slip"]]) if (wrong.length < 3 && !(a === x && b === y)) { wrong.push(pair(a, b)); kinds.push(k); }
    return {
      q: "Look at the grid. What are the coordinates of the point P?",
      a: pair(x, y), wrong, kinds,
      steps: [`Go across first: P is ${x} units along the x-axis. Then go up: ${y} units.`, `So P is ${pair(x, y)}.`],
      ...figure(`A grid with an x-axis going across and a y-axis going up, both numbered 0 to 8. Point P is ${x} squares to the right of the y-axis and ${y} squares above the x-axis.`, 268, body),
    };
  };

  for (const [name, fn] of Object.entries(gens)) Gen.add(name, fn);

  // =====================================================================================================================
  // WHICH CHAPTER GETS WHICH GENERATORS
  // =====================================================================================================================
  const FRAC = ["figFracBar", "figFracEquiv", "figFracCompare"];
  const ANGLE7 = ["figAngleLine", "figParallel"];
  const MAPS = {
    maths: {
      4: {
        "numbers-up-to-9999": ["figNumLine"], fractions: FRAC, "introduction-to-decimals": ["figNumLineDec"], "perimeter-and-area": ["figRectGrid"],
        time: ["figClockGap"], "patterns-and-symmetry": ["figSymmetryEasy"], "data-handling": ["figBarGraph"],
      },
      5: {
        "large-numbers": ["figNumLine"], fractions: FRAC, decimals: ["figDecGrid", "figNumLineDec"], percentage: ["figPctGrid"], angles: ["figAngleType", "figProtractor"],
        "perimeter-and-area": ["figRectGrid"], volume: ["figCubes"], time: ["figClockGap"], "data-handling": ["figBarGraph"],
      },
      6: {
        "lines-and-angles": ["figAngleType", "figProtractor"], "data-handling-and-presentation": ["figBarGraph"], "perimeter-and-area": ["figRectGrid", "figAreaTri"],
        fractions: FRAC, symmetry: ["figSymmetry"], "the-other-side-of-zero": ["figIntLine"],
      },
      7: { "a-peek-beyond-the-point": ["figNumLineDec", "figDecGrid"], "parallel-and-intersecting-lines": ANGLE7, "a-tale-of-three-intersecting-lines": ["figTriAngle"] },
      8: { "fractions-in-disguise": ["figPctGrid"], "the-baudhayana-pythagoras-theorem": ["figPythag"], "proportional-reasoning-2": ["figPie"], area: ["figAreaTri", "figAreaPara", "figAreaTrap"] },
    },
    mathspb: {
      6: {
        "whole-numbers": ["figNumLine"], fractions: FRAC, decimals: ["figDecGrid", "figNumLineDec"], integers: ["figIntLine"], "understanding-elementary-shapes": ["figAngleType", "figProtractor"],
        "data-handling": ["figBarGraph"], mensuration: ["figRectGrid"], symmetry: ["figSymmetry"],
      },
      7: {
        integers: ["figIntLine"], "data-handling": ["figBarGraph"], "lines-and-angles": ANGLE7, "triangle-and-its-properties": ["figTriAngle", "figPythag"],
        "comparing-quantities": ["figPctGrid"], "perimeter-and-area": ["figAreaPara", "figAreaTri"], symmetry: ["figSymmetry"],
      },
      8: {
        "data-handling": ["figPie"], "squares-and-square-roots": ["figPythag"], "comparing-quantities": ["figPctGrid"], mensuration: ["figAreaTrap", "figCubes"],
        "introduction-to-graphs": ["figCoord"],
      },
    },
  };
  for (const [subject, byClass] of Object.entries(MAPS)) {
    Gen.mapChapters(subject, byClass);
    // Practice asks only a few questions and cycles through a chapter's list: alternate old and drawn ones so both appear.
    for (const [cls, chapters] of Object.entries(byClass))
      for (const id of Object.keys(chapters)) {
        const list = Gen.MAP[subject][cls][id], old = list.filter((n) => !/^fig[A-Z]/.test(n)), drawn = list.filter((n) => /^fig[A-Z]/.test(n));
        Gen.MAP[subject][cls][id] = Array.from({ length: Math.max(old.length, drawn.length) }, (_, i) => [old[i], drawn[i]]).flat().filter(Boolean);
      }
  }
})();
