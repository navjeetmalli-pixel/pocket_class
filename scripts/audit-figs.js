// Independent audit of the drawn maths questions in js/gen-figs.js (used by scripts/check-gen.js).
// Nothing here asks the generator what it drew: the svg is parsed, the right answer is worked out again by counting and
// measuring the shapes, and compared with the marked one. Also: no two options of equal value, everything inside the
// viewBox, labels clear of lines and of each other, and a value marked "?" printed nowhere.
"use strict";

// ---------- reading the svg ----------
function parse(svg) {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  const els = [];
  for (const m of svg.matchAll(/<(line|polygon|polyline|rect|circle|text|path)\b([^>]*?)\/?>(?:([^<]*)<\/text>)?/g)) {
    const a = {};
    for (const kv of m[2].matchAll(/([\w-]+)="([^"]*)"/g)) a[kv[1]] = kv[2];
    const e = { tag: m[1], a, cls: (a.class || "").split(" "), text: m[3] };
    if (e.tag === "line") e.pts = [[+a.x1, +a.y1], [+a.x2, +a.y2]];
    else if (e.tag === "polygon" || e.tag === "polyline") e.pts = a.points.split(" ").map((p) => p.split(",").map(Number));
    else if (e.tag === "rect") e.pts = [[+a.x, +a.y], [+a.x + +a.width, +a.y], [+a.x + +a.width, +a.y + +a.height], [+a.x, +a.y + +a.height]];
    else if (e.tag === "circle") e.pts = [[+a.cx - +a.r, +a.cy - +a.r], [+a.cx + +a.r, +a.cy + +a.r]];
    else if (e.tag === "text") {
      const size = +a["font-size"], w = [...String(e.text)].reduce((s, c) => s + size * (/[ .,:]/.test(c) ? 0.3 : /[°1il]/.test(c) ? 0.45 : /[MW]/.test(c) ? 0.85 : 0.6), 0);
      e.x = +a.x; e.y = +a.y;
      const left = a["text-anchor"] === "end" ? e.x - w : a["text-anchor"] === "start" ? e.x : e.x - w / 2;
      e.box = { l: left, r: left + w, t: e.y - size * 0.38, b: e.y + size * 0.38 };
    }
    els.push(e);
  }
  return { w: box && +box[1], h: box && +box[2], els, label: (/aria-label="([^"]*)"/.exec(svg) || [])[1] || "" };
}
const all = (d, cls) => d.els.filter((e) => e.cls.includes(cls));
const one = (d, cls) => { const l = all(d, cls); if (l.length !== 1) throw new Error(`expected one .${cls}, found ${l.length}`); return l[0]; };
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const dirOf = (v, p) => ((Math.atan2(v[1] - p[1], p[0] - v[0]) * 180) / Math.PI + 360) % 360; // degrees, anticlockwise on screen
const turn = (a, b) => ((b - a + 540) % 360) - 180;
const between = (v, p, q) => Math.abs(turn(dirOf(v, p), dirOf(v, q)));
const shoelace = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const must = (ok, msg) => { if (!ok) throw new Error(msg); };
const whole = (x, tol = 0.15) => { const r = Math.round(x); must(near(x, r, tol), `measured ${x.toFixed(2)} is not a whole number`); return r; };
const n2 = (s) => Number(String(s).replace(/[−]/g, "-").replace(/[^\d.\-]/g, ""));
const num = (x) => (x < 0 ? "−" : "") + Math.abs(+x.toFixed(3));
const M = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

const inside = (v, info, p) => { const t = (((dirOf(v, p) - info.start) * Math.sign(info.sweep)) % 360 + 360) % 360; return t < Math.abs(info.sweep); };

// Start and signed sweep of an arc seen from a vertex.
function from(v, P) {
  let sweep = 0;
  for (let n = 1; n < P.length; n++) sweep += turn(dirOf(v, P[n - 1]), dirOf(v, P[n]));
  return { v, start: dirOf(v, P[0]), sweep };
}
// Where two segments meet (null if parallel or apart).
function cross([a, b], [c, d]) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-6) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > -0.001 && t < 1.001 && u > -0.001 && u < 1.001 ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
}

// Angle arcs between straight lines: each arc must run from one drawn ray to the next one, and its label sit inside it.
function sectors(d) {
  const lines = d.els.filter((e) => e.cls.includes("ln") || e.cls.includes("trans"));
  const crossings = [];
  lines.forEach((a, n) => lines.slice(n + 1).forEach((b) => { const x = cross(a.pts, b.pts); if (x) crossings.push(x); }));
  const out = {};
  for (const e of all(d, "arc")) {
    // the vertex is where two of the drawn lines meet: the one the arc keeps the same distance from
    const spread = (v) => { const r = e.pts.map((p) => dist(v, p)); return Math.max(...r) - Math.min(...r); };
    const snap = crossings.slice().sort((a, b) => spread(a) - spread(b))[0];
    must(snap && spread(snap) < 0.2, "an arc is not centred on a crossing");
    const i = from(snap, e.pts);
    const rays = [];
    for (const l of lines) {
      const [p, q] = l.pts, L = dist(p, q), off = Math.abs((q[0] - p[0]) * (p[1] - snap[1]) - (p[0] - snap[0]) * (q[1] - p[1])) / L;
      if (off > 1.2) continue;
      for (const end of l.pts) if (dist(end, snap) > 6) rays.push(dirOf(snap, end));
    }
    const has = (dir) => rays.some((r) => Math.abs(turn(r, dir)) < 1);
    const end = i.start + i.sweep;
    must(has(i.start) && has(end), "an arc does not end on the drawn lines");
    must(!rays.some((r) => { const t = (((r - i.start) * Math.sign(i.sweep)) % 360 + 360) % 360; return t > 1.5 && t < Math.abs(i.sweep) - 1.5; }), "an arc spans more than one angle");
    out[e.a["data-r"]] = { ...i, size: Math.abs(i.sweep) };
  }
  for (const [role, cls] of [["given", "given"], ["q", "q"]]) {
    const lbl = one(d, cls);
    must(inside(out[role].v, out[role], [lbl.x, lbl.y]), `the ${role} label is not inside its angle`);
  }
  must(n2(one(d, "given").text) === whole(out.given.size, 0.6), "the printed angle is not the drawn angle");
  must(one(d, "q").text === "?", "the unknown is not marked ?");
  return out;
}

// ---------- number lines ----------
function onLine(d, x) {
  const v = all(d, "val").map((e) => ({ x: e.x, v: n2(e.text) })).sort((a, b) => a.x - b.x);
  const a = v[0], b = v[v.length - 1], at = (px) => a.v + ((px - a.x) / (b.x - a.x)) * (b.v - a.v);
  for (const m of v) must(near(at(m.x), m.v, (b.v - a.v) / 500), "number line labels are not evenly placed");
  const ticks = all(d, "tick").map((e) => at(e.pts[0][0]));
  must(ticks.some((t) => near(t, at(x), (b.v - a.v) / 500)), "the marker is not on a tick");
  return +at(x).toFixed(2);
}

const fraction = (d, cls) => {
  const cells = all(d, cls), sizes = cells.map((c) => shoelace(c.pts));
  must(sizes.every((s) => near(s, sizes[0], sizes[0] * 0.02)), "the parts are not equal");
  return { on: cells.filter((c) => c.cls.includes("on")).length, of: cells.length, total: sizes.reduce((s, v) => s + v, 0) };
};
const hundred = (d) => { const f = fraction(d, "cell"); must(f.of === 100, "not 100 squares"); return f.on; };

function areaOf(d) {
  const shape = one(d, "shape").pts, ys = shape.map((p) => p[1]), top = Math.min(...ys), bottom = Math.max(...ys);
  const dim = one(d, "dimline").pts, h = n2(one(d, "hei").text);
  must(near(Math.abs(dim[1][1] - dim[0][1]), bottom - top, 0.3), "the height line does not span the shape");
  const height = one(d, "height").pts;
  must(near(height[0][0], height[1][0], 0.1) && near(Math.abs(height[1][1] - height[0][1]), bottom - top, 0.3), "the dashed height is not upright");
  const k = (bottom - top) / h;
  const low = shape.filter((p) => near(p[1], bottom, 0.1)).map((p) => p[0]), high = shape.filter((p) => near(p[1], top, 0.1)).map((p) => p[0]);
  must(near((Math.max(...low) - Math.min(...low)) / k, n2(one(d, "base").text), 0.05), "the base label does not match the drawing");
  const t = all(d, "top")[0];
  if (t) must(near((Math.max(...high) - Math.min(...high)) / k, n2(t.text), 0.05), "the top label does not match the drawing");
  return `${num(Math.round((shoelace(shape) / k / k) * 2) / 2)} cm²`;
}

function axes(p) {
  const c = M(p), has = (q) => p.some((r) => dist(q, r) < 1);
  const found = [];
  for (const q of p.flatMap((v, i) => [v, M([v, p[(i + 1) % p.length]])])) {
    const a = Math.atan2(q[1] - c[1], q[0] - c[0]);
    const deg = ((a * 180) / Math.PI + 360) % 180;
    if (found.some((f) => Math.min(Math.abs(f - deg), 180 - Math.abs(f - deg)) < 2)) continue;
    const mirror = ([x, y]) => { const dx = x - c[0], dy = y - c[1], co = Math.cos(2 * a), si = Math.sin(2 * a); return [c[0] + dx * co + dy * si, c[1] + dx * si - dy * co]; };
    if (p.every((v) => has(mirror(v)))) found.push(deg);
  }
  return found.length;
}

// Each returns the answer as the drawing shows it.
const READ = {
  figFracBar(d, q) {
    const f = fraction(d, "w");
    return `${/NOT/.test(q.q) ? f.of - f.on : f.on}/${f.of}`;
  },
  figFracCompare(d) {
    const a = fraction(d, "A"), b = fraction(d, "B");
    must(near(a.total, b.total, a.total * 0.01), "the two bars differ in size");
    return a.on * b.of === b.on * a.of ? "Both are equal" : a.on * b.of > b.on * a.of ? "Bar A" : "Bar B";
  },
  figFracEquiv(d, q) {
    const a = fraction(d, "A"), b = fraction(d, "B");
    must(near(a.total, b.total, a.total * 0.01) && b.on === 0, "bar B must be the same length and unshaded");
    must(q.q.includes(`into ${b.of} equal`), "the question does not match bar B");
    return String(whole((a.on * b.of) / a.of, 0));
  },
  figDecGrid: (d) => num(hundred(d) / 100),
  figPctGrid: (d) => `${hundred(d)}%`,
  figClockGap(d, q, svg) {
    const hands = [...svg.matchAll(/d="M50 50L([\d.]+) ([\d.]+)"[^>]*stroke-width="(5\.5|3\.6)"/g)].map((m) => ({ kind: m[3], deg: (Math.atan2(+m[1] - 50, 50 - +m[2]) * 180) / Math.PI }));
    must(hands.length === 4, "two clocks with two hands each expected");
    const xs = [...svg.matchAll(/translate\(([\d.]+) [\d.]+\) scale/g)].map((m) => +m[1]);
    must(xs.length === 2 && xs[0] < xs[1], "the start clock is not on the left");
    const time = (h, m) => {
      const mm = ((Math.round(((m.deg + 360) % 360) / 6) % 60) + 60) % 60, hh = Math.round((((h.deg + 360) % 360) - mm / 2) / 30) % 12;
      return hh * 60 + mm;
    };
    const v = (time(hands[2], hands[3]) - time(hands[0], hands[1]) + 720) % 720;
    return v < 60 ? `${v} min` : v % 60 ? `${Math.floor(v / 60)} h ${v % 60} min` : `${v / 60} h`;
  },
  figNumLine: (d) => String(onLine(d, one(d, "pointer").pts[0][0])),
  figNumLineDec: (d) => num(onLine(d, one(d, "pointer").pts[0][0])),
  figIntLine: (d) => num(onLine(d, +one(d, "point").a.cx)),
  figAngleType(d) {
    const arms = all(d, "arm"), v = arms[0].pts[0], a = between(v, arms[0].pts[1], arms[1].pts[1]);
    must(dist(v, arms[1].pts[0]) < 0.2, "the arms do not meet");
    const isRight = near(a, 90, 0.6);
    must(all(d, "sq").length === (isRight ? 1 : 0) && all(d, "arc").length === (isRight ? 0 : 1), "wrong angle mark");
    if (!isRight) must(near(Math.abs(from(v, all(d, "arc")[0].pts).sweep), a, 0.8), "the arc is on the wrong side");
    must(isRight || near(a, 180, 0.6) || (a >= 19 && a <= 71) || (a >= 109 && a <= 161), `angle ${a} is not clearly acute or obtuse`);
    return isRight ? "Right angle" : near(a, 180, 0.6) ? "Straight angle" : a < 90 ? "Acute angle" : "Obtuse angle";
  },
  figProtractor(d) {
    const base = one(d, "base").pts, other = one(d, "other").pts, v = base[0], zero = dirOf(v, base[1]);
    must(near(zero, 0, 0.2) || near(zero, 180, 0.2), "the base arm is not on the zero line");
    const scale = all(d, near(zero, 0, 0.2) ? "inner" : "outer");
    must(scale.some((t) => t.text === "0" && Math.abs(turn(dirOf(v, [t.x, t.y]), zero)) < 10), "no 0 next to the base arm");
    for (const t of scale) if (+t.text % 180) must(near(Math.abs(turn(dirOf(v, [t.x, t.y]), zero)), +t.text, 0.5), `scale number ${t.text} is in the wrong place`);
    const a = between(v, base[1], other[1]);
    for (const t of all(d, "tick")) must(near(dirOf(v, t.pts[1]) % 10, 0, 0.6) || near(dirOf(v, t.pts[1]) % 10, 10, 0.6), "tick not on a ten");
    return `${whole(a / 10, 0.06) * 10}°`;
  },
  figTriAngle(d) {
    const p = one(d, "tri").pts, angle = (i) => between(p[i], p[(i + 1) % 3], p[(i + 2) % 3]);
    let ans = null;
    for (const t of all(d, "lbl")) {
      const i = +t.a["data-v"], a = angle(i);
      must(between(p[i], p[(i + 1) % 3], [t.x, t.y]) < a && between(p[i], p[(i + 2) % 3], [t.x, t.y]) < a, "label outside its corner");
      if (t.text === "?") ans = whole(a, 0.6);
      else must(n2(t.text) === whole(a, 0.6), "the printed angle is not the drawn angle");
    }
    must(all(d, "lbl").length === 3 && ans !== null, "three labels expected");
    return `${ans}°`;
  },
  figAngleLine(d) {
    return `${whole(sectors(d).q.size, 0.6)}°`;
  },
  figParallel(d, q) {
    for (const l of all(d, "ln")) must(near(l.pts[0][1], l.pts[1][1], 0.01), "the parallel lines are not parallel");
    const s = sectors(d);
    must(dist(s.q.v, s.given.v) > 50, "both angles are at the same crossing");
    // the relation named in the figure's description must be the one drawn
    const kind = /(corresponding|alternate interior|co-interior)/.exec(d.label)[1];
    const [top, bottom] = s.q.v[1] < s.given.v[1] ? [s.q, s.given] : [s.given, s.q];
    const mid = (x) => at(x.start + x.sweep / 2), at = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const [tx, ty] = mid(top), [bx, by] = mid(bottom);
    const trans = one(d, "trans").pts, dir = [Math.cos((dirOf(trans[1], trans[0]) * Math.PI) / 180), Math.sin((dirOf(trans[1], trans[0]) * Math.PI) / 180)];
    const side = (x, y) => Math.sign(dir[0] * y - dir[1] * x);
    if (kind === "corresponding") must(side(tx, ty) === side(bx, by) && Math.sign(ty) === Math.sign(by), "not corresponding angles");
    else must(ty < 0 && by > 0 && (side(tx, ty) === side(bx, by)) === (kind === "co-interior"), `not ${kind} angles`);
    must(near(kind === "co-interior" ? 180 - s.given.size : s.given.size, s.q.size, 0.8), "the drawn angles break the rule");
    return `${whole(s.q.size, 0.6)}°`;
  },
  figRectGrid(d, q) {
    const cells = all(d, "cell"), s = +cells[0].a.width;
    must(cells.every((c) => near(+c.a.width, s, 0.01) && near(+c.a.height, s, 0.01)), "cells are not equal squares");
    const key = new Set(cells.map((c) => `${Math.round(+c.a.x / s * 10)},${Math.round(+c.a.y / s * 10)}`));
    must(key.size === cells.length, "cells repeat");
    let edges = 0;
    for (const k of key) { const [x, y] = k.split(",").map(Number); for (const [dx, dy] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) if (!key.has(`${x + dx},${y + dy}`)) edges++; }
    must(near(shoelace(one(d, "outline").pts) / s / s, cells.length, 0.05), "outline and cells differ");
    return /area of the shape/.test(q.q) ? `${cells.length} cm²` : `${edges} cm`;
  },
  figCubes(d) {
    const F = all(d, "front").length, T = all(d, "top").length, S = all(d, "side").length;
    const l = whole(Math.sqrt((F * T) / S), 0.001), h = F / l, b = T / l;
    must(n2(one(d, "len").text) === l && n2(one(d, "hei").text) === h && n2(one(d, "bre").text) === b, "edge labels do not match the cubes");
    return `${l * b * h} cm³`;
  },
  figPythag(d) {
    const [O, E, T] = one(d, "tri").pts;
    must(near((E[0] - O[0]) * (T[0] - O[0]) + (E[1] - O[1]) * (T[1] - O[1]), 0, 30), "not a right angle");
    const px = { base: dist(O, E), up: dist(O, T), hyp: dist(E, T) };
    const known = Object.keys(px).filter((k) => one(d, k).text !== "?"), hidden = Object.keys(px).filter((k) => one(d, k).text === "?");
    must(known.length === 2 && hidden.length === 1, "one side must be ?");
    const k = px[known[0]] / n2(one(d, known[0]).text);
    must(near(px[known[1]] / k, n2(one(d, known[1]).text), 0.05), "the sides are not to scale");
    return `${whole(px[hidden[0]] / k, 0.05)} cm`;
  },
  figAreaTri: (d) => areaOf(d),
  figAreaPara: (d) => areaOf(d),
  figAreaTrap: (d) => areaOf(d),
  figSymmetry: (d) => String(axes(one(d, "shape").pts)),
  figSymmetryEasy: (d) => String(axes(one(d, "shape").pts)),
  figBarGraph(d, q) {
    const marks = all(d, "val").map((e) => ({ y: e.y, v: +e.text })), lo = marks[0], hi = marks[marks.length - 1];
    const at = (y) => lo.v + ((lo.y - y) / (lo.y - hi.y)) * (hi.v - lo.v);
    for (const m of marks) must(near(at(m.y), m.v, 0.01), "uneven axis");
    must(lo.v === 0, "axis does not start at 0");
    const values = {};
    for (const bar of all(d, "bar")) {
      const name = all(d, "cat").find((c) => c.a["data-i"] === bar.a["data-i"]);
      must(near(name.x, +bar.a.x + +bar.a.width / 2, 1), "a name is not under its bar");
      must(near(+bar.a.y + +bar.a.height, lo.y, 0.1), "a bar does not start at 0");
      values[name.text] = whole(at(+bar.a.y), 0.05);
    }
    const long = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday" };
    const asked = q.q.replace(/^Look at the bar graph\. /, "");
    const named = Object.keys(values).filter((n) => new RegExp(`\\b${long[n] || n.toLowerCase()}`, "i").test(asked)).map((n) => values[n]);
    if (/altogether/.test(asked)) return String(Object.values(values).reduce((s, v) => s + v, 0));
    if (/How many more/.test(asked)) { must(named.length === 2, "two bars should be named"); return String(Math.abs(named[0] - named[1])); }
    must(named.length === 1, "one bar should be named");
    return String(named[0]);
  },
  figPie(d, q) {
    const total = n2(/total is (.*?)\. How (?:much|many)/.exec(q.q)[1]), who = /(?:spent on|How much|students chose) (\w+)(?: is grown)?\?/.exec(q.q)[1];
    let sum = 0, value = null;
    for (const s of all(d, "sector")) {
      const [c, ...rim] = s.pts;
      let sweep = 0;
      for (let i = 1; i < rim.length; i++) sweep += turn(dirOf(c, rim[i - 1]), dirOf(c, rim[i]));
      const pct = whole(Math.abs(sweep) / 3.6, 0.15), i = s.a["data-i"];
      const lbl = (cls) => all(d, cls).find((e) => e.a["data-i"] === i);
      must(n2(lbl("pct").text) === pct, "a printed percent does not match its sector");
      for (const e of [lbl("pct"), lbl("cat")]) { const half = Math.abs(sweep) / 2, mid = dirOf(c, rim[0]) + sweep / 2; must(Math.abs(turn(mid, dirOf(c, [e.x, e.y]))) < half, "a label is outside its sector"); }
      sum += pct;
      if (lbl("cat").text.toLowerCase() === who) value = (pct * total) / 100;
    }
    must(sum === 100 && value !== null, "sectors do not make a whole");
    const unit = /total is ₹/.test(q.q) ? "₹" : "";
    return unit ? `₹${value.toLocaleString("en-IN")}` : `${value.toLocaleString("en-IN")} ${/total is [\d,]+ (\w+)/.exec(q.q)[1]}`;
  },
  figCoord(d) {
    const p = one(d, "point"), xs = all(d, "xv"), ys = all(d, "yv");
    const read = (list, pos, px) => { const a = list[0], b = list[list.length - 1]; return whole(+a.text + ((px - a[pos]) / (b[pos] - a[pos])) * (+b.text - +a.text), 0.05); };
    const origin = [one(d, "x").pts[0][0], one(d, "x").pts[0][1]];
    must(near(read(xs, "x", origin[0]), 0, 0) && near(read(ys, "y", origin[1]), 0, 0), "axes do not start at 0");
    return `(${read(xs, "x", +p.a.cx)}, ${read(ys, "y", +p.a.cy)})`;
  },
};

// Figures whose answer is a number the child has to work out: it must not be printed or read out.
const HIDDEN = new Set(["figTriAngle", "figAngleLine", "figParallel", "figPythag", "figAreaTri", "figAreaPara", "figAreaTrap", "figCubes", "figPie", "figClockGap", "figProtractor"]);

// The value of an option, to catch two right answers written differently (2/4 and 1/2).
function value(s) {
  s = String(s).replace(/−/g, "-");
  let m;
  if ((m = /^(\d+)\/(\d+)$/.exec(s))) return +m[1] / +m[2];
  if ((m = /^(?:(\d+) h)?\s*(?:(\d+) min)?$/.exec(s)) && (m[1] || m[2])) return (+m[1] || 0) * 60 + (+m[2] || 0);
  if (/^₹?-?[\d,]+(\.\d+)?\s*(°|%|cm²|cm³|cm|[a-z]+)?$/.test(s)) return n2(s.replace(/cm[²³]?/, ""));
  return s;
}

// Geometry of labels: inside the viewBox, clear of each other and of every line that is not a faint grid line.
function cuts(box, p, q) {
  let t0 = 0, t1 = 1;
  const d = [q[0] - p[0], q[1] - p[1]];
  for (const [num_, den] of [[box.l - p[0], d[0]], [p[0] - box.r, -d[0]], [box.t - p[1], d[1]], [p[1] - box.b, -d[1]]]) {
    if (den === 0) { if (num_ > 0) return false; continue; }
    const t = num_ / den;
    if (den > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}
function layout(d) {
  const texts = d.els.filter((e) => e.tag === "text" && !e.a.transform && +e.a["font-size"] >= 13);
  for (const e of d.els) for (const [x, y] of e.pts || []) if (e.tag !== "path") must(x >= 0 && x <= d.w && y >= 0 && y <= d.h, `${e.tag} leaves the picture`);
  for (const t of texts) must(t.box.l >= 0 && t.box.r <= d.w && t.box.t >= 0 && t.box.b <= d.h, `label "${t.text}" leaves the picture`);
  texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => must(a.box.r <= b.box.l || b.box.r <= a.box.l || a.box.b <= b.box.t || b.box.b <= a.box.t, `labels "${a.text}" and "${b.text}" overlap`)));
  for (const e of d.els) {
    if (!e.pts || e.cls.includes("grid") || e.tag === "circle") continue;
    const closed = e.tag === "polygon" || e.tag === "rect";
    for (let i = 0; i < e.pts.length - (closed ? 0 : 1); i++)
      for (const t of texts) {
        const box = { l: t.box.l + 0.8, r: t.box.r - 0.8, t: t.box.t + 0.5, b: t.box.b - 0.5 };
        must(!cuts(box, e.pts[i], e.pts[(i + 1) % e.pts.length]), `label "${t.text}" is crossed by a ${e.cls.join(".") || e.tag}`);
      }
  }
}

function audit(Gen, bad, seeds = 300) {
  const names = Gen.names.filter((n) => /^fig[A-Z]/.test(n));
  let done = 0;
  for (const name of Object.keys(READ)) if (!names.includes(name)) bad(`figure audit: ${name} is not registered`);
  for (const name of names) {
    if (!READ[name]) { bad(`figure audit: no check for ${name}`); continue; }
    const fails = new Map();
    for (let seed = 1; seed <= seeds; seed++) {
      const q = Gen.make(name, seed * 2654435761);
      try {
        must(q && q.pic, "no question");
        must(!/NaN|undefined|Infinity/.test(q.pic + q.q + q.options.join(" ")), "NaN or undefined in the text");
        must(q.steps.length <= 2, "more than 2 steps (the Put in order game would show it without its picture)");
        const d = parse(q.pic);
        must(d.w === 300 && d.label && q.picAlt, "no label");
        const got = READ[name](d, q, q.pic);
        must(got === q.options[0], `the picture shows ${got}, the marked answer is ${q.options[0]}`);
        const values = q.options.map(value);
        must(q.options.length === 4 && new Set(values).size === 4, `two options have the same value: ${q.options.join(" | ")}`);
        layout(d);
        if (HIDDEN.has(name)) {
          const ans = n2(q.options[0]);
          // vertically opposite, alternate and corresponding angles equal the one that is printed: that is the rule being asked
          const equalRule = (name === "figAngleLine" || name === "figParallel") && d.els.some((e) => e.cls.includes("given") && n2(e.text) === ans);
          if (!equalRule && name !== "figClockGap") {
            const re = new RegExp(`(^|[^\\d.])${ans}($|[^\\d.]|\\.(?!\\d))`);
            must(!d.els.some((e) => e.tag === "text" && re.test(e.text.replace(/,/g, ""))), `the answer ${ans} is printed in the figure`);
            must(!re.test(d.label.replace(/,/g, "")), `the answer ${ans} is in the aria-label`);
          } else if (name === "figClockGap") must(!d.label.includes(q.options[0]), "the answer is in the aria-label");
        }
        done++;
      } catch (e) {
        const key = e.message.replace(/[\d.]+/g, "#");
        const f = fails.get(key) || { n: 0, first: `seed ${seed * 2654435761}: ${e.message}` };
        f.n++;
        fails.set(key, f);
      }
    }
    for (const f of fails.values()) bad(`${name} ×${f.n}, ${f.first}`);
  }
  return done;
}

module.exports = { audit };
