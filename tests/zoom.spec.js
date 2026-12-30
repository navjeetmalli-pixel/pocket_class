// Tap to enlarge (js/zoom.js): diagrams of the notes and of "Look at the diagram" questions open on the full screen.
const { test, expect } = require("@playwright/test");
const { seed } = require("./helpers");

const NOTES = "/#/chapter/10/science/life-processes/visualise";
const width = (page) => page.locator(".zoom-pane svg").evaluate((s) => s.getBoundingClientRect().width);

// A quiz round of diagram questions, as in the chapter.
async function question(page, match = "") {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto("/#/learn");
  await page.evaluate(async (m) => {
    await StudyData.load(10); await StudyData.loadSubjects(10, ["science"]); await StudyData.loadPractice(10, "science");
    const all = StudyData.content[10].science.chapters.flatMap((ch) => Views.ui.quizItems(10, Views.ui.findChapter(10, "science", ch.id).subj, ch));
    const items = all.filter((q) => q.dia && q.q.includes(m)).slice(0, 2);
    const el = document.createElement("div");
    el.id = "zq";
    document.querySelector("#app").replaceChildren(el);
    Quiz.mount(el, { items, instant: true, title: "t" });
  }, match);
}

test("notes: the button opens the diagram, + and − and a tap zoom it, Close goes back to the same place", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto(NOTES);
  const fig = page.locator("figure.diagram").first();
  const title = await fig.locator(".diagram-art").getAttribute("aria-label");
  const before = await fig.locator(".diagram-art svg").evaluate((s) => s.getBoundingClientRect().width);
  const url = page.url(), steps = await page.evaluate(() => history.length);
  await fig.getByRole("button", { name: "Enlarge" }).click();
  const view = page.getByRole("dialog", { name: title });
  await expect(view).toBeVisible();
  const fit = await width(page);
  expect(fit).toBeGreaterThan(before);
  await expect(view.getByRole("button", { name: "Zoom out" })).toBeDisabled();
  await view.getByRole("button", { name: "Zoom in" }).click();
  expect(await width(page)).toBeCloseTo(fit * 1.5, 0);
  await view.getByRole("button", { name: "Zoom out" }).click();
  expect(await width(page)).toBeCloseTo(fit, 0);

  // A tap zooms in on that spot: the point under the finger stays under it.
  const box = await page.locator(".zoom-pane svg").boundingBox();
  const at = { x: box.x + box.width * 0.6, y: box.y + box.height * 0.5 };
  await page.mouse.click(at.x, at.y);
  const big = await page.locator(".zoom-pane svg").boundingBox();
  expect(big.width).toBeCloseTo(fit * 2.5, 0);
  expect((at.x - big.x) / big.width).toBeCloseTo(0.6, 1);
  await page.mouse.click(at.x, at.y);
  expect(await width(page)).toBeCloseTo(fit, 0);

  await view.getByRole("button", { name: "Close" }).click();
  await expect(page.locator(".zoom-view")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => !!(history.state && history.state.zoom))).toBe(false);
  expect(page.url()).toBe(url);
  await expect(fig).toBeVisible();
  // Opening and closing again and again does not pile up steps.
  await fig.locator(".diagram-art").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".zoom-view")).toHaveCount(0);
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(steps + 1);
});

test("the phone's back button closes the picture and stays on the page", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto(NOTES);
  await page.locator("figure.diagram .diagram-art").first().click();
  await expect(page.locator(".zoom-view")).toBeVisible();
  const url = page.url();
  await page.goBack();
  await expect(page.locator(".zoom-view")).toHaveCount(0);
  expect(page.url()).toBe(url);
  await expect(page.locator("figure.diagram").first()).toBeVisible();
});

test("a question's diagram: same letter and hidden labels, no title that tells, and keys do not answer behind it", async ({ page }) => {
  await question(page, "Which chamber is marked P");
  const pic = page.locator("#zq .q-dia");
  const labels = (sel) => page.locator(sel).evaluate((s) => [...s.querySelectorAll("text")].map((x) => x.textContent));
  const small = await labels("#zq .q-dia > svg");
  await pic.locator("svg.dia-svg").click();
  const view = page.getByRole("dialog", { name: "Diagram" });
  await expect(view).toBeVisible();
  expect(await labels(".zoom-pane svg")).toEqual(small);
  await expect(view.locator(".dia-mark")).toHaveText("P");
  for (const k of ["1", "a", "Enter"]) await page.keyboard.press(k);
  await page.keyboard.press("Escape");
  await expect(page.locator(".zoom-view")).toHaveCount(0);
  await expect(page.locator("#zq .option.correct, #zq .option.wrong")).toHaveCount(0);
  await expect(page.locator("#zq .option").first()).toBeEnabled();
});

test("neither the screen nor a screen reader is told the answer by the diagram's title", async ({ page }) => {
  await question(page, "splitting of light called");
  await expect(page.locator("#zq .q-dia > svg")).toHaveAttribute("aria-label", "Diagram");
  await page.locator("#zq .zoom-btn").click();
  await expect(page.locator("#zoom-h")).toHaveText("Diagram");
});

test("two fingers zoom, and the picture closes when its question goes away", async ({ page }) => {
  await question(page);
  await page.locator("#zq .zoom-btn").click();
  const fit = await width(page);
  await page.locator(".zoom-pane").evaluate((el) => {
    const r = el.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2;
    const fire = (type, d) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: d ? [{ clientX: x - d, clientY: y }, { clientX: x + d, clientY: y }] : [] }));
    fire("touchstart", 40); fire("touchmove", 80); fire("touchend", 0);
  });
  expect(await width(page)).toBeCloseTo(fit * 2, 0);
  await page.evaluate(() => document.querySelector("#zq").remove());
  await expect(page.locator(".zoom-view")).toHaveCount(0);
});

for (const [lang, enlarge, hint, close] of [["pa", "ਵੱਡਾ ਵੇਖੋ", "ਵੱਡਾ ਕਰਨ ਲਈ ਚਿੱਤਰ ਨੂੰ ਛੂਹੋ। ਹਿਲਾਉਣ ਲਈ ਖਿੱਚੋ।", "ਬੰਦ ਕਰੋ"], ["hi", "बड़ा देखें", "बड़ा करने के लिए चित्र को छुएँ। हिलाने के लिए खींचें।", "बंद करें"]]) {
  test(`the view speaks the app's language (${lang})`, async ({ page }) => {
    await seed(page, { name: "Asha", cls: 10 });
    await page.goto(NOTES);
    await page.evaluate((l) => { Store.setLang(l); App.render(); }, lang);
    await page.getByRole("button", { name: enlarge }).first().click();
    await expect(page.locator(".zoom-hint")).toHaveText(hint);
    await page.getByRole("button", { name: close }).click();
    await expect(page.locator(".zoom-view")).toHaveCount(0);
  });
}

test("empty margins are left out, but a cropped picture never shows more than it did", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto(NOTES);
  const open = async (view) => {
    await page.evaluate((v) => {
      const d = document.createElement("div");
      d.innerHTML = `<div class="q-pic q-dia diagram-art"><svg class="dia-svg" viewBox="${v}"><rect x="100" y="50" width="200" height="100"/><rect x="400" y="50" width="50" height="50"/></svg>${zoomBtn()}</div>`;
      document.querySelector("#app").replaceChildren(d);
    }, view);
    await page.locator(".zoom-btn").click();
    const box = await page.locator(".zoom-pane svg").getAttribute("viewBox");
    await page.keyboard.press("Escape");
    await expect(page.locator(".zoom-view")).toHaveCount(0);
    return box;
  };
  expect(await open("0 0 600 400")).toBe("88 38 374 124");
  expect(await open("90 0 250 400")).toBe("90 38 250 124"); // the second box, outside the crop, stays out
});

test("on a printed practice sheet there is no button, and a tap does nothing", async ({ page }) => {
  await seed(page, { name: "Asha", cls: 10 });
  await page.goto(NOTES);
  await page.evaluate(() => {
    const d = document.createElement("div");
    d.className = "ws";
    d.innerHTML = '<div class="q-pic q-dia diagram-art"><svg class="dia-svg" viewBox="0 0 100 50"><rect width="100" height="50"/></svg>' + zoomBtn() + "</div>";
    document.querySelector("#app").replaceChildren(d);
  });
  await expect(page.locator(".ws .zoom-btn")).toBeHidden();
  await page.locator(".ws svg.dia-svg").click();
  await expect(page.locator(".zoom-view")).toHaveCount(0);
});
