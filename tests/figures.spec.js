// Drawn maths questions, Classes 4-8 (js/gen-figs.js): every one has a labelled svg, shows up in chapter practice, and
// its labels stay inside the picture without running into each other. (What each figure shows is re-measured by
// scripts/audit-figs.js, run by node scripts/validate.js.)
const { test, expect, seed } = require("./helpers");

const names = (page) => page.evaluate(() => Gen.names.filter((n) => /^fig[A-Z]/.test(n)));

test("every drawn generator gives a labelled svg", async ({ page }) => {
  await page.goto("/#/");
  const all = await names(page);
  expect(all.length).toBeGreaterThanOrEqual(16);
  for (const name of all) {
    const q = await page.evaluate((n) => Gen.make(n, 12345), name);
    expect(q, name).toBeTruthy();
    expect(q.pic, name).toMatch(/^<svg[\s\S]*aria-label="[^"]+"[\s\S]*<\/svg>$/);
    expect(q.picAlt.length, name).toBeGreaterThan(10);
  }
});

for (const [cls, chapter] of [[5, "fractions"], [7, "parallel-and-intersecting-lines"]]) {
  test(`Class ${cls} ${chapter} practice shows a drawn question`, async ({ page }) => {
    await seed(page, { name: "Anu", cls });
    await page.goto(`/#/chapter/${cls}/maths/${chapter}/practise`);
    const svg = page.locator("#gen-mount article .q-pic svg").first();
    await expect(svg).toBeVisible();
    expect((await svg.getAttribute("aria-label")) || "").not.toBe("");
    expect((await svg.boundingBox()).width).toBeGreaterThan(240);
  });
}

test("labels stay inside the figure and do not overlap, over 40 seeds of each generator", async ({ page }) => {
  await page.goto("/#/");
  const problems = await page.evaluate(() => {
    const host = document.createElement("div");
    host.style.width = "300px";
    document.body.appendChild(host);
    const out = [];
    for (const name of Gen.names.filter((n) => /^fig[A-Z]/.test(n))) {
      for (let s = 1; s <= 40; s++) {
        const q = Gen.make(name, s * 7919);
        host.innerHTML = q.pic;
        const svg = host.querySelector("svg");
        const [, , w, h] = svg.getAttribute("viewBox").split(" ").map(Number);
        // clock numerals sit inside Pics.clock's own scaled group; every other text is in viewBox units.
        // getBBox is the font's line box, taller than the glyphs: trim it before comparing.
        const boxes = [...svg.querySelectorAll("text")].filter((t) => !t.closest("[transform]")).map((t) => {
          const b = t.getBBox();
          return { s: t.textContent, l: b.x, r: b.x + b.width, t: b.y + b.height * 0.18, b: b.y + b.height * 0.82 };
        });
        boxes.forEach((a, i) => {
          if (a.l < -0.5 || a.r > w + 0.5 || a.t < -0.5 || a.b > h + 0.5) out.push(`${name} ${s}: "${a.s}" leaves the figure`);
          for (const c of boxes.slice(i + 1)) if (a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b) out.push(`${name} ${s}: "${a.s}" overlaps "${c.s}"`);
        });
      }
    }
    host.remove();
    return out;
  });
  expect(problems.slice(0, 10)).toEqual([]);
});
