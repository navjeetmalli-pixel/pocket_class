// "Look at the diagram" questions (js/diagramq.js, data/class6-10/diagram-questions): one label of a chapter diagram becomes a letter,
// the labels that give the answer away are gone, and the questions work like any other saved question.
const { test, expect } = require("@playwright/test");
const { seed } = require("./helpers");

const load = (page, cls, subj) =>
  page.evaluate(async ([c, s]) => { await StudyData.load(c); await StudyData.loadSubjects(c, [s]); await StudyData.loadPractice(c, s); }, [cls, subj]);

test("the marked label becomes a letter; options and hidden notes leave the drawing; ids are its own", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto("/");
  await load(page, 10, "science");
  const r = await page.evaluate(() => {
    const d = StudyData.diagramsFor(10, "science", "life-processes").find((x) => /heart/i.test(x.title));
    const dia = { at: ["Left", "ventricle"], as: "P", hide: ["(to body)"] };
    const opts = ["Left ventricle", "Right ventricle", "Left atrium", "Right atrium"];
    const a = DiagramQ.svg(d, dia, opts), b = DiagramQ.svg(d, dia, opts);
    const ids = (s) => [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    return {
      labels: DiagramQ.labels(a), marks: (a.match(/dia-mark/g) || []).length, original: DiagramQ.labels(d.svg).includes("Left atrium"),
      shared: ids(a).filter((x) => ids(b).includes(x)).length, dangling: [...a.matchAll(/url\(#([^)]+)\)/g)].filter((m) => !ids(a).includes(m[1])).length,
      missing: DiagramQ.svg(d, { at: "No such label", as: "P" }, opts), twice: DiagramQ.svg(d, { at: "ventricle", as: "P" }, opts),
    };
  });
  expect(r.labels).toContain("P");
  expect(r.labels).toContain("Aorta");
  for (const gone of ["Left atrium", "Right atrium", "ventricle", "Left", "Right", "(to body)"]) expect(r.labels).not.toContain(gone);
  expect(r).toMatchObject({ marks: 1, original: true, shared: 0, dangling: 0, missing: null, twice: null });
});

test("a diagram question in a Class 10 quiz shows the diagram, marks a wrong answer and is remembered as a mistake", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto("/");
  await load(page, 10, "science");
  await page.evaluate(() => {
    const f = Views.ui.findChapter ? Views.ui.findChapter(10, "science", "life-processes") : null;
    const items = Views.ui.quizItems(10, f.subj, f.ch).filter((q) => q.dia).slice(0, 1);
    const el = document.createElement("div");
    el.id = "dq-test";
    document.querySelector("#app").appendChild(el);
    Quiz.mount(el, { items, instant: true, title: "t" });
    window.__wrong = items[0].options[(items[0].answer + 1) % 4];
  });
  const box = page.locator("#dq-test");
  await expect(box.locator(".q-dia svg.dia-svg")).toBeVisible();
  await expect(box.locator(".dia-mark")).toHaveCount(1);
  await expect(box.locator(".option")).toHaveCount(4);
  const wrong = await page.evaluate(() => window.__wrong);
  await box.locator(".option", { hasText: wrong }).first().click();
  await expect(box.locator(".option.right, .option.correct")).toHaveCount(1);
  const sure = box.locator("[data-sure]");
  if (await sure.count()) await sure.first().click();
  await box.locator('[data-act="next"]').click(); // the round ends: mistakes are saved then
  await expect.poll(() => page.evaluate(() => JSON.stringify(Store.state.mistakes || {}).includes("life-processes"))).toBe(true);
});

for (const [cls, subj] of [[6, "science"], [6, "sciencepb"], [7, "science"], [7, "sciencepb"], [8, "science"], [8, "sciencepb"], [9, "science"], [9, "sciencepb"], [10, "science"]])
  test(`Class ${cls} ${subj}: every diagram question draws, and its letter is inside the picture`, async ({ page }) => {
    await seed(page, { name: "Asha", cls, board: subj === "sciencepb" ? "pseb" : "cbse" });
    await page.goto("/");
    await load(page, cls, subj);
    const r = await page.evaluate(([c, s]) => {
      const box = document.createElement("div");
      box.style.cssText = "width:340px";
      document.body.appendChild(box);
      const bad = [];
      let n = 0;
      for (const ch of StudyData.content[c][s].chapters)
        for (const q of StudyData.practiceFor(c, s, ch.id).mcq.filter((x) => x.dia)) {
          n++;
          box.innerHTML = picHTML(q);
          const svg = box.querySelector(".q-dia svg.dia-svg");
          if (!svg) { bad.push(`${ch.id}: no picture: ${q.q}`); continue; }
          if (svg.getBoundingClientRect().height > 345) bad.push(`${ch.id}: too tall for a phone: ${q.q}`);
          const m = box.querySelector(".dia-mark");
          if (!m) continue;
          const a = m.getBoundingClientRect(), v = svg.getBoundingClientRect();
          if (a.width < 5 || a.left < v.left - 1 || a.right > v.right + 1 || a.top < v.top - 8 || a.bottom > v.bottom + 8) bad.push(`${ch.id}: letter cut off: ${q.q}`);
        }
      return { n, bad };
    }, [cls, subj]);
    expect(r.bad).toEqual([]);
    expect(r.n).toBeGreaterThan(15);
  });
