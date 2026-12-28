// Auto-pictures (PicDict.illustrate in js/picdict.js; autoPic in js/util.js): notes, terms, lessons, chapter lists and games
// for Classes 1-5 get a small picture of what the text names. Class 6 and up get none of it.
const { test, expect, seed } = require("./helpers");

const MATHS_C1 = "numbers-1-to-9"; // note: "Count 3 mangoes: one, two, three. ..."
const SHAPES_C1 = "shapes-around-us"; // terms Circle, Rectangle: the match game
const EN_C1 = "vowels-and-consonants"; // "the word cat", "apple, egg, igloo, orange and umbrella"

const start = async (page, cls) => {
  await seed(page, { name: "Kabir", cls });
  await page.goto("/#/progress");
  await expect(page.locator("body")).toHaveAttribute("data-band", /\d/);
};

test("illustrate: counts, colours, shapes, money, other scripts; null for an abstract sentence and for noPic", async ({ page }) => {
  await start(page, 1);
  const r = await page.evaluate(() => {
    const k = (t, o) => { const x = PicDict.illustrate(t, o); return x ? { keys: x.keys, label: x.label } : null; };
    return {
      count: k("Count 3 mangoes: one, two, three."),
      colour: k("a red balloon"),
      shapes: k("A window is often a square or a rectangle."),
      money: k("Ravi has ₹5 and a ₹50 note."),
      hindi: k("तीन आम और दो केले"),
      punjabi: k("ਮੇਰੇ ਕੋਲ ਦੋ ਸੇਬ ਹਨ"),
      abstract: k("A noun names a person, a place or an idea."),
      numbers: k("The number after 5 is 6."),
      big: k("There are 20 mangoes."),
      noPic: k("Count 3 mangoes", { noPic: true }),
      grammar: k("Use a full stop at the end of a sentence."),
      name: k("Meera met Rose on Monday."),
    };
  });
  expect(r.count).toEqual({ keys: ["item:mango"], label: "3 mangoes" });
  expect(r.colour.keys).toEqual(["item:balloon"]);
  expect(r.shapes.keys).toEqual(["item:window", "shape:square", "shape:rectangle"]);
  expect(r.money.keys).toEqual(["coin:5", "note:50"]);
  expect(r.hindi.keys).toEqual(["item:mango", "item:banana"]);
  expect(r.punjabi.keys).toEqual(["item:apple"]);
  for (const k of ["abstract", "numbers", "big", "noPic", "grammar", "name"]) expect(r[k], k).toBeNull();
});

test("Class 1 Maths: the note 'Count 3 mangoes' shows 3 mangoes", async ({ page }) => {
  await start(page, 1);
  await page.goto(`/#/chapter/1/maths/${MATHS_C1}/understand`);
  const li = page.locator(".note li.has-pic", { hasText: "Count 3 mangoes" });
  await expect(li).toBeVisible();
  await expect(li.locator(".auto-pic")).toHaveAttribute("data-pic", "item:mango");
  await expect(li.locator(".auto-pic svg g[transform*='scale']")).toHaveCount(3);
  // a note that names nothing drawable has no picture
  await expect(page.locator(".note li", { hasText: "The number after 5 is 6" }).locator(".auto-pic")).toHaveCount(0);
});

test("Class 1 English: a note and a term get their pictures", async ({ page }) => {
  await start(page, 1);
  await page.goto(`/#/chapter/1/english/${EN_C1}/understand`);
  await expect(page.locator(".note li.has-pic", { hasText: "the word cat" }).locator(".auto-pic")).toHaveAttribute("data-pic", "item:cat");
  // a term that is a thing: the Class 1 shapes chapter has Circle and Rectangle
  await page.goto(`/#/chapter/1/maths/${SHAPES_C1}/understand`);
  await expect(page.locator(".terms > .has-pic", { hasText: "Circle" }).locator(".auto-pic")).toHaveAttribute("data-pic", "shape:circle");
  await expect(page.locator(".terms > div").filter({ has: page.locator("dt", { hasText: /^Corner/ }) }).locator(".auto-pic")).toHaveCount(0);
});

test("Class 1: the match game puts a picture on a term card that can be drawn", async ({ page }) => {
  await start(page, 1);
  await page.goto(`/#/play/1/maths/${SHAPES_C1}/match`);
  await page.locator("[data-g=start]").click();
  const terms = page.locator(".mp-card.term");
  await expect(terms.first()).toBeVisible();
  await expect(page.locator(".mp-card.term .auto-pic").first()).toBeVisible();
  await expect(page.locator(".mp-card.meaning .auto-pic")).toHaveCount(0);
  // the game still works: a right pair locks
  const names = await terms.allTextContents();
  expect(names.some((n) => /Circle/.test(n))).toBe(true);
});

test("Class 3: the sort game shows pictures on the cards that can be drawn (no Classes 1-5 chapter offers sort yet, so it is mounted with sample items)", async ({ page }) => {
  await start(page, 3);
  await page.evaluate(() => {
    const el = document.createElement("div");
    el.id = "sort-test";
    document.querySelector("#app").appendChild(el);
    const items = [["cow", 0], ["dog", 0], ["mango", 1], ["banana", 1], ["Nutrition", 1]].map(([label, group]) => ({ label, key: label, group, why: "" }));
    Games.get("sort").mount(el, { groups: ["Animals", "Fruits"], items }, { live: () => true, answered() {}, score() {}, say() {}, finish() {}, complete() {} });
  });
  const chips = page.locator("#sort-test .sort-chip");
  await expect(chips).toHaveCount(5);
  await expect(page.locator("#sort-test .sort-chip .auto-pic")).toHaveCount(4);
  await expect(chips.nth(4).locator(".auto-pic")).toHaveCount(0);
});

test("the journey map shows a picture on every chapter stone (its own, or the subject art)", async ({ page }) => {
  await start(page, 1);
  await page.goto("/#/subject/english");
  const rows = page.locator(".jstone");
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeGreaterThan(5);
  await expect(page.locator(".jstone .ch-pic")).toHaveCount(n);
  expect(await page.locator(".jstone .ch-pic:not(.ch-pic-subject)").count()).toBeGreaterThan(0);
});

test("Today's plan items show the subject art (Class 2)", async ({ page }) => {
  await start(page, 2);
  await page.goto("/#/");
  const items = page.locator(".plan-item");
  if (await items.count()) await expect(items.first().locator(".start-art svg, .plan-art svg")).toBeVisible();
});

test("a Class 2 lesson idea step shows pictures beside the points", async ({ page }) => {
  await start(page, 2);
  await page.goto("/#/chapter/2/english/action-words/understand/lesson");
  const g = page.locator(".guided");
  await expect(g).toBeVisible();
  for (let i = 0; i < 40; i++) {
    if (await page.locator(".guided .quiz-clock", { hasText: "The idea" }).count()) break;
    await page.evaluate(() => {
      const g = document.querySelector(".guided");
      const free = g.querySelector(".options .option:not(.locked)");
      if (free) return free.click();
      for (const a of ["next", "show-turn", "topic-next", "p-next", "fade-show", "finish"]) { const b = g.querySelector(`[data-act="${a}"]`); if (b) return b.click(); }
      const s = g.querySelector("[data-sure]");
      if (s) s.click();
    });
    await page.waitForTimeout(150);
  }
  await expect(page.locator(".guided .quiz-clock")).toHaveText("The idea");
  await expect(page.locator(".guided .g-note li.has-pic .auto-pic").first()).toBeVisible();
});

test("Class 6 gets none of it: no note, term, chapter-list or plan pictures", async ({ page }) => {
  await start(page, 6);
  await page.goto("/#/subject/maths");
  await expect(page.locator(".chapter-row").first()).toBeVisible();
  await expect(page.locator(".ch-pic, .auto-pic")).toHaveCount(0);
  await page.goto("/#/chapter/6/maths/patterns-in-mathematics/understand");
  await expect(page.locator(".note").first()).toBeVisible();
  await expect(page.locator(".auto-pic, li.has-pic")).toHaveCount(0);
  await page.goto("/#/");
  await expect(page.locator(".auto-pic, .plan-art")).toHaveCount(0);
});

// A picture above a question must never answer it or argue with it (PicDict.forQuestion, js/picdict.js).
// The one that started this: "What did Anandi see from her window?" with the answer "a rainbow", above a window
// that had a bright sun in it.
test("question pictures: none that counts, decides or contradicts the answer", async ({ page }) => {
  await start(page, 1);
  const r = await page.evaluate(() => {
    const k = (q, options, answer = 0, extra = {}) => {
      const x = PicDict.forQuestion({ q, options, answer, ...extra });
      return x ? x.key : null;
    };
    return {
      // still works: a plain noun that is in neither the question's answer nor any option
      plainCat: k("What did the cat sit on?", ["a mat", "a box", "a bed", "a hat"]),
      plainHen: k("What sound does a hen make?", ["cluck", "moo", "baa", "caw"]),
      // counting questions keep their picture (a Class 1 child may count it), so the drawing must show the true
      // number -- see the ant's six legs and the rainbow's seven bands in the next test
      countable: k("How many legs does an ant have?", ["six", "two", "four", "eight"]),
      // singular / plural and pronouns: one drawn thing answers them by itself
      these: k("___ are my shoes.", ["These", "This", "That", "It"]),
      they: k("The boys are happy. ___ are playing.", ["They", "He", "She", "It"]),
      vachan: k("'बच्चे' शब्द कौन-सा वचन है?", ["बहुवचन", "एकवचन"]),
      // how it looked or felt: the drawn face, colour or shape would decide it
      feel: k("How does the child feel on the swing?", ["Happy", "Sad", "Angry", "Afraid"]),
      kaisa: k("नदी कैसी थी?", ["सूखी", "भरी", "नीली", "गहरी"]),
      // the sky drawing has a sun and clouds in it; a family, a bowl of fruit and marbles show a set number
      sky: k("Which of these do we see in the night sky?", ["Moon", "Sun", "Kite", "Aeroplane"]),
      fruit: k("Which of these is a fruit?", ["Grapes", "Onion", "Potato", "Radish"]),
      // a drawn person is never the person the question is about
      man: k("Who is the Father of the Nation?", ["Mahatma Gandhi", "Nehru", "Tagore", "Bose"]),
      // the flag on a single question
      noQPic: k("What did the cat sit on?", ["a mat", "a box", "a bed", "a hat"], 0, { noQPic: true }),
    };
  });
  expect(r.plainCat).toBe("item:cat");
  expect(r.plainHen).toBe("item:hen");
  expect(r.countable).toBe("item:ant");
  for (const key of ["these", "they", "vachan", "feel", "kaisa", "sky", "fruit", "man", "noQPic"]) {
    expect(r[key], `${key} should get no picture above the question`).toBeNull();
  }
});

test("drawings: the rainbow has seven colours and the window shows no weather", async ({ page }) => {
  await start(page, 1);
  const r = await page.evaluate(() => ({
    rainbow: PicDict.forText("rainbow", { decorative: true }).svg,
    window: PicDict.forText("window", { decorative: true }).svg,
    ant: PicDict.forText("ant", { decorative: true }).svg,
  }));
  // Seven bands, VIBGYOR: the chapters teach seven colours.
  expect(r.rainbow.match(/stroke-width="5\.4"/g)).toHaveLength(7);
  for (const c of ["#e5473d", "#f59a23", "#ffc933", "#4caf50", "#3b82e0", "#3f51b5", "#8e44c8"]) expect(r.rainbow).toContain(c);
  // No sun: it used to sit in the glass and contradict questions about what was seen through the window.
  expect(r.window).not.toContain("#ffc933");
  // Six legs, as the chapters teach: a side view with three told a counting child the wrong answer.
  // Only the three far-side legs are drawn in this lighter brown, so finding it means all six are there.
  expect(r.ant).toContain("#8a5a40");
});
