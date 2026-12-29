# Content Guide

All study material lives in plain JavaScript files under `data/class1/` … `data/class12/`,
one file per subject, named after the subject id (`maths.js`, `physics.js`, `evs.js` …).
`data/registry.js` lists which subjects each class has (`catalog`). The app loads a class's small
`index.js` first, then each subject's file only when a page needs it, with `<script>` tags, so it
works offline and even from `file://`.

**`data/class{N}/index.js` is generated. Never edit it.** It holds, per subject, the syllabus and each
chapter's id, title, section, summary and number of flashcard terms (no notes or questions), which is all
the home screen and subject lists need. After you add or change a subject file (or a chapter's id, title,
section, summary or terms), run:

```
node scripts/build-index.js          # rewrite every class's index.js (npm run sync runs it too)
node scripts/build-index.js --check  # list stale ones without writing
```

`node scripts/validate.js` (with no arguments) fails with an error if any index no longer matches its subject files.

Check any file you write with:

```
node scripts/validate.js data/class10/maths.js
```

(Run it with no arguments to check every data file.)

## File shape

```js
StudyData.add(10, "maths", {
  syllabus: {                             // REQUIRED. What this file follows; shown on the subject page
    board: "CBSE",
    match: "textbook",                    // "textbook" (current NCERT book), "older-book", or "topic" (arranged by topic)
    books: ["Mathematics"],               // NCERT book title(s); [] for "topic"
    note: "Optional extra line, e.g. 'A selection of lessons, not every chapter.'",
    reviewed: false,                      // after a teacher checks it: "2026-11-15, Mrs Kaur (TGT Maths)"
    status: "draft"                       // OPTIONAL review state, see "Review and sources". Leave it out and
                                          // reviewed: false means "draft", a review date means "published"
  },
  chapters: [
    {
      id: "real-numbers",                 // kebab-case, unique within this file
      title: "Real Numbers",              // NCERT chapter name
      section: "Algebra",                 // group label shown in the chapter list
      summary: "One or two sentences on what this chapter is about.",
      source: "Mathematics (2023 reprint) Ch 1, pp. 1–14",  // OPTIONAL. Book, edition/year, chapter and pages it was checked against
      scope: "formative",                 // OPTIONAL. "formative": internal assessment only, not in the board exam; "outside": not in the
                                          // current syllabus (kept for extra reading). The chapter page says so; sample papers leave it out.

      notes: [                            // 3–6 topics, the core revision notes
        {
          heading: "Fundamental Theorem of Arithmetic",
          points: [                       // 3–6 short, exam-focused points each
            "Every composite number can be written as a product of primes in **exactly one way**, apart from the order of the factors.",
            "Example: 140 = 2² × 5 × 7."
          ]
        }
      ],

      formulas: [                         // OPTIONAL. Key formulas / laws / dates / facts to memorise
        "HCF(a, b) × LCM(a, b) = a × b"
      ],

      terms: [                            // 4–6 items. These become flashcards.
        { term: "Prime factorisation", meaning: "Writing a number as a product of prime numbers." }
      ],

      examples: [                         // OPTIONAL (use for Maths and numericals in Science). 1–2 solved examples
        {
          q: "Find the HCF of 96 and 404 by prime factorisation.",
          steps: ["96 = 2⁵ × 3", "404 = 2² × 101", "Common factor with smallest power: 2²"],
          answer: "HCF = 4"
        }
      ],

      qa: [                               // 2–3 board-exam style short-answer questions with model answers
        { q: "Why is 6ⁿ never ending with the digit 0?", a: "For a number to end in 0 it must be divisible by 2 and 5. 6ⁿ = 2ⁿ × 3ⁿ has no factor 5, so it can never end in 0." }
      ],

      quiz: [                             // 5–6 multiple-choice questions
        {
          q: "The HCF of two consecutive natural numbers is always:",
          options: ["0", "1", "2", "The smaller number"],   // exactly 4 distinct options
          answer: 1,                                        // index (0–3) of the correct option
          explain: "Consecutive numbers share no common factor other than 1."
        }
      ]
    }
  ]
});
```

## Writing for each class

Same format for every class, but match the depth and language to the age.

| Classes | Notes | Terms | Quiz | Style |
|---|---|---|---|---|
| 1–2 | 2–3 topics × 2–4 points | 3–5 | 5 very easy | Very short, simple sentences a parent can read aloud. Small numbers, everyday Indian examples (roti, mango, rupee coins, cricket). `qa`: 2 simple questions. |
| 3–5 | 3–4 topics × 3–5 points | 4–5 | 5 | Simple and friendly. One idea per point. |
| 6–8 | 3–5 topics × 3–5 points | 4–6 | 5–6 | Like Class 9–10 but gentler. |
| 9–10 | 3–6 topics × 3–6 points | 4–6 | 5–6 | Board-exam focused. |
| 11–12 | 4–6 topics × 3–6 points | 5–6 | 6 | Board-exam depth, with entrance-exam (JEE/NEET/CUET) flavoured questions where natural. Thorough `formulas`, 2 solved `examples` for numerical subjects, 3 `qa`. |

Textbooks: follow the current NCERT book for that class. NCERT replaced the Class 1–8 books between 2023 and 2025;
if you are not sure of a new book's exact chapter list, organise chapters by the standard syllabus topics for that class
and title them by topic (e.g. "Fractions"), rather than guessing a textbook chapter name.

Literature (English, Hindi, Punjabi stories and poems): only write about chapters you know well. Summarise in your own
words; never reproduce the text.

## Saved progress and editing

The app remembers a student's mistakes by each question's text **and** options, and "known" flashcards by the term.
So you can reorder, add or remove questions freely. Rewording a question, changing its options, or renaming a term
makes it a new item, and any saved mistake or "known" mark for the old version is dropped. That's fine for real fixes,
just don't reword things for no reason. Two questions in one chapter can't have identical text and options.

## Review and sources

All content is a revision aid and must be checked against the textbook before it's relied on. When a teacher
reviews a file, set `syllabus.reviewed` to the date and their name, and add `source` to each chapter they checked.
The validator checks structure, duplicates and formatting. It **cannot** tell whether a fact or answer is correct.

### Review states

`syllabus.status` says where a subject file is in review (optional; the subject page shows it to the student):

| status | meaning | `reviewed` |
|---|---|---|
| `draft` | written, not checked by a teacher | `false` |
| `subject-review` | a subject teacher is checking facts and answers | `false` |
| `curriculum-review` | being checked against the syllabus / book | `false` |
| `language-review` | being checked for language (Punjabi, Hindi, English) | `false` |
| `approved` | all checks passed, waiting to be released | the date, reviewer |
| `published` | released as checked content | the date, reviewer |
| `needs-revision` | a check found problems | any |

Without `status`, `reviewed: false` is `draft` and a date is `published`, so existing files need no change. The validator rejects an unknown status, and `approved` / `published` without a review date. Only approved content should be presented as complete syllabus content; draft files say "Draft — not yet checked by a teacher" on the subject page.

## Rules

- **Accuracy first.** Follow the current (rationalised) NCERT textbooks. If you are not sure about a fact, leave it out. Never invent quotes, dates or statistics.
- **Plain text only**, no HTML. You may use `**bold**` inside notes points, `meaning`, `a`, and `explain` to highlight key words.
- **Maths and science notation uses Unicode**, not LaTeX: x², x³, √2, π, θ, ≤, ≥, ≠, ×, ÷, ±, °, ∠ABC, △ABC, ∥, ⊥, H₂O, CO₂, →, ⇌, Δ, Ω, μ, λ.
- **Quiz options are shuffled by the app**, so never write options like "All of the above", "None of these", "Both A and B", or "(a) and (c)". Every option must make sense on its own.
- Wrong options should be plausible (common student mistakes), not silly.
- Keep each `points` entry to one or two sentences. Students read this on a phone.
- Language: English for every subject except Hindi (written fully in Devanagari) and Punjabi (written fully in Gurmukhi). Chapter `id`s are always ASCII kebab-case.
- Use Indian spellings and context where natural (₹, metres, lakh/crore, Indian examples).

## Practice banks (extra questions)

Each chapter's own `quiz` and `qa` are the core set. For a full year of practice, a class can also have practice
banks: `data/class{N}/practice/{subject}-{part}.js` (part = 1, 2, … so two writers can split a subject).
List the number of parts in `practiceCatalog` in `data/registry.js`, e.g. `10: { maths: 2, science: 2 }`.
They load only when a student opens a quiz, practice tab, mock test or practice sheet.

```js
StudyData.addPractice(10, "maths", {
  "real-numbers": {                      // chapter id from data/class10/maths.js
    mcq: [
      { q: "…", options: ["…", "…", "…", "…"], answer: 2, explain: "…", level: 1 },   // level: 1 easy, 2 medium, 3 hard
      {                                   // assertion–reason: fixed options, so set keepOrder
        q: "Assertion (A): …\nReason (R): …",
        options: [
          "Both A and R are true, and R is the correct explanation of A.",
          "Both A and R are true, but R is not the correct explanation of A.",
          "A is true, but R is false.",
          "A is false, but R is true."
        ],
        answer: 0, explain: "…", level: 2, keepOrder: true
      }
    ],
    written: [
      { q: "…", a: "Model answer, step by step for numericals.", marks: 2 },   // marks: 1, 2, 3, 4 or 5
      { q: "Case study: <short passage>\n(i) …\n(ii) …\n(iii) …", a: "(i) …\n(ii) …\n(iii) …", marks: 4, type: "case" }
    ]
  }
});
```

- `type` is optional: "short", "long", "case", "hots".
- Pictures (Classes 1-3 only, from the picture dictionary in `js/picdict.js`): they are added automatically. Two
  optional flags turn them off for one question. `noPic: true` means no picture at all. `noQPic: true` keeps the
  picture answer cards but shows nothing above the question -- use it when a word in the question means something
  else than the thing that would be drawn ("jag" the world, not a jug; the key of a pictograph, not a door key; the
  boxes of hopscotch, not a carton), or when the drawing would hand over the answer ("What is in a matchbox?").
  The common cases need no flag: counting questions, singular/plural and pronoun questions, "how did it look or
  feel" questions, drawings of people, and the sky, fruit, family and marbles drawings are all left out already.
- `keepOrder: true` is only for questions whose options must stay in order (assertion–reason). Only these may use
  "Both A and R…" style options.
- Maths and physics chapters also get unlimited generated questions from `js/gen.js` (same formula, new numbers).
  Write the bank for what generators can't do: concepts, proofs, word problems, case studies, "show that" questions.
- Model answers should be what earns full marks in a board exam: key steps, units, and the final answer.

## Diagrams

Labelled diagrams live in `data/class{N}/diagrams/{subject}.js`, one file per subject, and appear in a chapter's
Notes after the topic cards. Add the subject to `diagramCatalog` in `data/registry.js` so the file loads.

```js
// Class 10 Science diagrams. Format: see "Diagrams" in CONTENT_GUIDE.md.
StudyData.addDiagrams(10, "science", {
  "light-reflection-and-refraction": [
    {
      title: "Convex lens: object beyond 2F₁",
      caption: "One or two sentences on what the diagram shows. **bold** allowed.",
      svg: `<svg viewBox="0 0 560 250" xmlns="http://www.w3.org/2000/svg" font-size="13" fill="currentColor"> … </svg>`,
    },
  ],
});
```

Rules (the validator checks most of them):
- Draw the diagrams students are expected to **draw or label in the exam**: ray diagrams, circuits, apparatus, cell
  and organ outlines, cycles and flowcharts, geometry figures, graphs, supply–demand curves. Skip chapters that don't need one.
- Clear schematic line drawings, like a neat textbook or board-answer diagram. No decoration, no realistic shading.
- Colours only from the theme: `currentColor` for lines and text, `var(--dg-accent)` for rays/arrows/highlights,
  `var(--dg-fill)` for light fills, `var(--dg-muted)` for secondary labels and dashed axes. Never hex or named colours.
- Every part the exam asks for is labelled with `<text>` (font-size 12–14). Labels must not overlap lines or each other.
- `viewBox` about 560 wide; no `width`/`height` on `<svg>`. Give marker and gradient ids a unique suffix
  (e.g. `ar-l10-2`) because many diagrams share one page.
- Accuracy first: compute coordinates (ray diagrams to scale, angles correct, graphs through the right points).
  If you can't draw something correctly as a simple schematic, leave it out.
- No `<script>`, event handlers, `<image>`, `<foreignObject>` or links. Keep each SVG under about 10 KB.

## Diagram questions

`data/class{N}/diagram-questions/{subject}.js` (Classes 6–10 Science; listed in `diagramQuestionCatalog` in `data/registry.js`).
They reuse the chapter's own diagrams: one label becomes a letter, and the labels that give the answer away disappear
(`js/diagramq.js`). They join the chapter's practice bank as ordinary questions, so no drawing goes into this file.

```js
StudyData.addDiagramQuestions(10, "science", {
  "life-processes": [
    {
      d: "Human heart (schematic)",          // the diagram's exact title
      at: ["Left", "ventricle"],             // the label to replace: a string, or a list when it is written on several lines
      as: "P",                               // the letter shown there: P, Q, R, S, T ... never one the diagram already uses
      hide: ["(to body)"],                   // optional: other labels that give the answer away
      crop: [140, 120, 280, 240],            // optional [x, y, w, h]: show only this part of the diagram, larger
      q: "Look at the diagram of the human heart. Which chamber is marked P?",
      options: ["Left ventricle", "Right ventricle", "Left atrium", "Right atrium"], answer: 0,
      explain: "P opens into the aorta, so it is the left ventricle.",
      level: 1,
    },
  ],
});
```

- Labels that match an option are taken out by themselves. A question without `at`/`as` can ask about the whole diagram.
- `read: true` keeps the options' labels on the drawing, for a question answered by reading it ("Which animal here eats the grass?").
- Question texts must differ inside a chapter, so name the diagram and use a new letter for each part.
- Check with `node scripts/audit-diagram-questions.js 10/science`.

## Practice by topic (data/paths)

One file per subject: `data/paths/{subject}.js` where subject is `maths`, `science`, `english` or `punjabi`. Check with `node scripts/validate.js data/paths/maths.js`.

```js
StudyData.addPath("maths", {
  title: "Maths",
  titleLocal: "ਗਣਿਤ / गणित",            // optional
  topics: [{
    id: "fractions", title: "Fractions, decimals and percentages", icon: "½", summary: "One line.",
    levels: [{
      id: "fractions-0",                // kebab-case, unique in the file; "find-my-level" is reserved
      level: 0,                         // 0 = before Class 1, then 1-12; never decreasing inside a topic
      title: "Halves and quarters",
      goal: "One sentence: what the student can do after this level.",
      from: [                           // existing chapters this level uses
        { cls: 3, subject: "maths", chapter: "fractions" },
        { cls: 6, subject: "mathspb", chapter: "fractions", board: "pseb" }   // board "cbse" or "pseb": only that board's students
      ],
      gens: ["fracOf"],                 // optional extra generators from js/gen.js
      own: null                         // or a chapter object (normal chapter format) where no existing chapter fits
    }]
  }]
});
```

- Each level needs at least 10 multiple-choice questions for each board: own quiz + referenced chapters' quiz + their practice banks. A generator that fits counts as plenty. Refs without `board` are used for both boards.
- References may name any class's chapter, whatever the student's board; the loader fetches `data/class{N}/{subject}.js` and its practice banks directly.
- `own` is stored as a normal chapter under class `0`, subject `path-{subject}`, chapter id = the level id. Keys therefore look like `0/path-maths/fractions-0/q1x2y3z`. `id` is set to the level id, and `title`, `section`, `summary` default to the level's title, the topic's title and the level's goal if left out. It must still pass the normal chapter checks (notes, 3+ terms, 5+ quiz, no HTML or LaTeX).
- Practice shows the level's own chapter notes, or the first referenced chapter's first two note topics.

## Drawn maths questions (js/gen-figs.js)

Classes 4–8 maths generators whose names start with `fig` draw a figure from the same random numbers as the question.

- The figure must be true to scale and must never print or read out (`picAlt`) a value marked "?".
- Lines and text use `currentColor` (light, dark and print); fills are mid-tones; never rely on colour alone.
- At most 2 steps: the "Put in order" game shows a question without its picture and needs 3.
- A new generator needs a reader in `scripts/audit-figs.js` that re-measures the answer from the svg (run by `node scripts/validate.js`).
- Map it only to chapters that teach it, with `MAPS` at the end of the file.

## How the games read content

Games (see "Games" in README.md) are built from existing chapters; there is nothing extra to write, but what you write decides what they offer:
- **Match pairs** uses `terms` ({ term, meaning }). A chapter needs at least 4; short, self-contained meanings play best (they are shown on cards next to each other).
- **Label the diagram** uses the `<text>` labels of the chapter's diagrams. A diagram needs at least 3 usable labels. Left out: numbers (axis ticks), single characters, text over 28 characters, text starting with "(", text with `fill="var(--dg-muted)"`, and any label that appears twice in a diagram. So give each part its own short `<text>`, keep `dg-muted` for notes, and keep labels clear of lines so a blank can be drawn over them.
- **Quick-fire** uses the chapter `quiz` and the practice-bank `mcq`, plus generated questions where `js/gen.js` has a generator. Set `level` (1 easy, 2 medium, 3 hard) on questions: the game asks harder ones as the streak grows (no `level` counts as 2).
- **Sort into groups** uses the notes: each `heading` is a group, and an item is a phrase set in bold at the very start of a point (`**Lustre**: shiny surface…`, optionally with a matching `terms` entry as the explanation) that does not appear under any other heading in the chapter. So give each point a bold lead word that belongs to its heading only, and avoid repeating that word in other sections. Needs 2 groups with 2+ items and 6+ in all. Not offered for language subjects.
- **Put in order** uses `examples[].steps` (and generator steps). A solution is used when it has 3–6 steps and each step works from the result of the one before it (a number or symbol it found, or "so", "hence", "="). Steps labelled "(i)", "(ii)" are skipped, so write sub-parts as separate examples.
- **Timeline** uses `data/games/timelines.js`: `StudyData.addTimelines([{ cls, subject, chapter, events: [{ year, label, when? }] }])`; at least 5 events with distinct whole-number years (BCE is negative), labels up to 60 characters, only facts from the chapter's own notes. `node scripts/validate.js` checks it.

## Learning objectives (data/class{N}/objectives.js)

Every chapter has learning objectives. By default they are DERIVED automatically: one objective per `notes` topic
(heading), statement "Understand: <heading>". Hand-written objectives override that for a chapter. They live in one
file per class, loaded with that class's subject files, and the class must be listed in `objectivesCatalog` in
`data/registry.js` (the validator reports a file that is not listed).

```js
StudyData.addObjectives(10, {
  maths: {                                   // subject id
    "quadratic-equations": [                 // chapter id (must exist)
      {
        id: "standard-form",                 // kebab-case, unique within the chapter; stable forever (progress keys use it)
        text: "Recognise a quadratic equation and write it in the form ax² + bx + c = 0 (a ≠ 0).",  // "can …" statement, student-friendly
        topics: ["Quadratic Equations"],     // notes headings this objective covers (exact heading text); used to map notes, quiz and practice questions
        level: "understand",                 // remember | understand | apply | analyse
        prereq: ["10/maths/polynomials#zeroes"],  // optional: "cls/subject/chapter#objectiveId" (objective id may be omitted = whole chapter)
        mistakes: [                          // optional: common mistakes / misconceptions, short, each with the fix
          { id: "a-zero", text: "Calling it quadratic when a = 0.", fix: "If a = 0 the x² term disappears, so it is linear." }
        ]
      }
    ]
  }
});
```

Rules
- 3–6 objectives per chapter; together their `topics` should cover every notes heading of the chapter (the validator warns about any left out).
- Language of `text` and `mistakes` = the chapter's language (Punjabi chapters in Gurmukhi, Hindi in Devanagari); the validator checks the script.
- Questions are mapped to an objective by the engine (by `topics` heading match and word similarity); a question may also carry `obj: "<id>"` to name its objective explicitly.
- Never change an objective's `id` once students may have used it: their progress is saved against `class/subject/chapter#id`. Derived objectives take their id from the heading, so renaming a notes heading starts that derived objective afresh; hand-write the objectives of chapters where that would matter.
- Check the mapping with `node scripts/check-objectives.js 10 maths quadratic-equations --show 20`, which prints each objective with the questions that landed on it.
