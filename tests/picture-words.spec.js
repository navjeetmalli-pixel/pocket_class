// The batch 5 words (answer cards for Classes 1-3, js/picdict.js): each new drawing shows for its word in each language,
// words with two meanings draw nothing, and real questions from the books now show four picture cards.
const { test, expect, seed } = require("./helpers");

async function start(page, cls) {
  await seed(page, { name: "Kabir", cls });
  await page.goto("/#/progress");
  await expect(page.locator("body")).toHaveAttribute("data-band", /\d/);
}

// picture name -> [English, Hindi, Punjabi] ("" = no word on purpose)
const WORDS = {
  calf: ["calf", "बछड़ा", "ਵੱਛਾ"], kitten: ["kitten", "", "ਬਲੂੰਗੜਾ"], foal: ["foal", "बछेड़ा", "ਵਛੇਰਾ"], flour: ["flour", "आटा", "ਆਟਾ"],
  utensils: ["utensils", "बर्तन", "ਭਾਂਡੇ"], clothes: ["clothes", "कपड़े", "ਕੱਪੜੇ"], "safety-pin": ["a pin", "", ""], feather: ["feather", "", ""],
  "spinning-top": ["spinning top", "लट्टू", "ਲਾਟੂ"], night: ["night", "रात", "ਰਾਤ"], day: ["day", "दिन", "ਦਿਨ"], fair: ["mela", "मेला", "ਮੇਲਾ"],
  nest: ["nest", "घोंसला", "ਆਲ੍ਹਣਾ"], beehive: ["beehive", "छत्ता", "ਛੱਤਾ"], burrow: ["burrow", "", "ਖੁੱਡ"], cave: ["cave", "गुफा", "ਗੁਫਾ"],
  postman: ["postman", "डाकिया", "ਡਾਕੀਆ"], shop: ["shop", "दुकान", "ਦੁਕਾਨ"], swing: ["swing", "झूला", "ਝੂਲਾ"], biscuits: ["biscuits", "बिस्कुट", "ਬਿਸਕੁਟ"],
  jam: ["jam", "", ""], curd: ["curd", "दही", "ਦਹੀਂ"], wheel: ["wheel", "पहिया", "ਪਹੀਆ"], paper: ["paper", "कागज़", "ਕਾਗਜ਼"],
  wood: ["wood", "लकड़ी", "ਲੱਕੜ"], stick: ["stick", "छड़ी", "ਸੋਟੀ"], cage: ["cage", "पिंजरा", "ਪਿੰਜਰਾ"], newspaper: ["newspaper", "अखबार", "ਅਖ਼ਬਾਰ"],
  plant: ["plant", "पौधा", "ਪੌਦਾ"], desert: ["desert", "रेगिस्तान", "ਮਾਰੂਥਲ"], wall: ["wall", "दीवार", "ਕੰਧ"], corn: ["maize", "भुट्टा", "ਛੱਲੀ"],
  bowl: ["bowl", "कटोरी", "ਕਟੋਰਾ"], sharpener: ["sharpener", "", ""], litchi: ["litchi", "लीची", "ਲੀਚੀ"], pill: ["pill", "", ""],
  chess: ["chess", "शतरंज", "ਸ਼ਤਰੰਜ"], sick: ["sick", "बीमार", "ਬੀਮਾਰ"], sea: ["sea", "समुद्र", "ਸਮੁੰਦਰ"],
};

test("the new words draw their own picture in English, Hindi and Punjabi", async ({ page }) => {
  await start(page, 1);
  const bad = await page.evaluate((words) => {
    const out = [];
    for (const [name, list] of Object.entries(words)) {
      if (!Pics.names.includes(name)) out.push(`${name} is not drawn`);
      for (const w of list.filter(Boolean)) {
        const p = PicDict.forText(w);
        if (!p || p.key !== "item:" + name) out.push(`${w} -> ${p && p.key}, not ${name}`);
      }
    }
    return out;
  }, WORDS);
  expect(bad).toEqual([]);
});

test("words with two meanings draw nothing, and the new words never sit above a question", async ({ page }) => {
  await start(page, 2);
  const r = await page.evaluate(() => {
    const k = (w, q) => { const p = PicDict.forText(w, { context: q }); return p ? p.key : null; };
    const above = (q, options) => { const p = PicDict.forQuestion({ q, options, answer: 0 }); return p ? p.key : null; };
    return {
      skipped: ["सोना", "bat", "मन", "cut", "wet", "warm", "sister", "close"].map((w) => k(w, "")),
      topUp: k("top", "what is the opposite of up?"),
      topRhyme: k("top", "which word rhymes with 'tree'?"),
      topToy: k("top", "which thing does the child fly?"),
      rainyDay: k("A Rainy Day", "which is the best title?"),
      everyDay: k("Brushing every day", "which habit keeps our teeth clean?"),
      nest: above("What does the bird make in a nest?", ["a song", "an egg", "a tune", "a noise"]),
      babyCat: above("A cat's baby is called a ___.", ["kitten", "puppy", "lamb", "calf"]),
    };
  });
  expect(r.skipped).toEqual(Array(8).fill(null));
  expect(r.topUp).toBeNull();
  expect(r.topRhyme).toBeNull();
  expect(r.topToy).toBe("item:spinning-top");
  expect(r.rainyDay).toBeNull();
  expect(r.everyDay).toBeNull();
  expect(r.nest).not.toBe("item:nest");
  expect(r.babyCat).not.toBe("item:kitten");
});

for (const [cls, subject, question] of [
  [1, "punjabi", "ਭੇਡ ਦਾ ਬੱਚਾ ਕਿਹੜਾ ਹੈ?"],
  [1, "hindi", "रोटी बनाने के लिए क्या लगता है?"],
  [3, "evs", "Which of these is a shelter for an animal?"],
]) {
  test(`Class ${cls} ${subject}: "${question}" has four picture cards`, async ({ page }) => {
    await start(page, cls);
    const found = await page.evaluate(async ([cls, subject, question]) => {
      await StudyData.load(cls); await StudyData.loadSubjects(cls, [subject]); await StudyData.loadPractice(cls, subject);
      for (const ch of StudyData.content[cls][subject].chapters) {
        const pr = StudyData.practiceFor(cls, subject, ch.id);
        const q = [...(ch.quiz || []), ...((pr && pr.mcq) || [])].find((x) => x.q === question);
        if (!q) continue;
        const el = document.createElement("div");
        el.id = "pw-test";
        document.querySelector("#app").appendChild(el);
        Quiz.mount(el, { items: [{ ...q, ref: { key: null, from: "test" } }], instant: true, title: "t" });
        return true;
      }
      return false;
    }, [cls, subject, question]);
    expect(found).toBe(true);
    await expect(page.locator("#pw-test .option.pic-opt .pic-art svg")).toHaveCount(4);
  });
}

test("which word is plural / singular: no picture answers (one drawn boy must not stand for लड़के)", async ({ page }) => {
  await start(page, 2);
  const r = await page.evaluate(() => ({
    hi: PicDict.forOptions(["घोड़ा", "चिड़िया", "पतंग", "लड़के"], { q: "इनमें से बहुवचन कौन-सा है?" }),
    pa: PicDict.forOptions(["ਪੱਖੇ", "ਕੁਰਸੀਆਂ", "ਕੁੱਤੇ", "ਪੱਤਾ"], { q: "ਇਹਨਾਂ ਵਿੱਚੋਂ ਇੱਕ ਵਚਨ ਸ਼ਬਦ ਕਿਹੜਾ ਹੈ?" }),
    en: PicDict.forOptions(["cats", "bus", "train", "bag"], { q: "Which one has a plural made with 's'?" }),
    ordinary: !!PicDict.forOptions(["घोड़ा", "चिड़िया", "पतंग", "गाय"], { q: "कौन दूध देती है?" }),
  }));
  expect(r).toEqual({ hi: null, pa: null, en: null, ordinary: true });
});
