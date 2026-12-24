# COSY lesson XML v1: one dialect for materials and Studio

Status: **draft for decision**. Everything marked *proven* was run; everything marked *proposal* was not.

## 1. Why this exists

Today the repo has four content vocabularies that cannot talk to each other.

| Vocabulary | Where | Count |
|---|---|---|
| JSON slide elements | `lessons/**/*.json` | 4,042 lessons |
| `<cosy-*>` XML | `lessons/**/*.xml` | 118 decks (111 when first measured) |
| `<lesson>` XML | `public/data/lessons/demo-en-b1.xml` | 1 file |
| Studio blocks (JSON, Supabase) | `lesson-studio.js` | n/a |

v1 is a single XML format that is a **superset** of all four, so that the curriculum, the classroom and the
Studio read and write the same thing.

## 2. What was proven

| Claim | How | Result |
|---|---|---|
| Every legacy deck fits v1 | `scripts/xml-v1/convert_legacy_deck.py` on all 118 decks | 118/118 convert, validate, and keep identical text and attribute payload |
| Every Studio block fits v1 | `scripts/xml-v1/studio_to_xml.py`, all block types except media | valid |
| The schema is not vacuous | `scripts/xml-v1/test_schema.py` | 12/12 invalid mutations rejected |
| Authoring rules XSD 1.0 can't express | `scripts/xml-v1/lint_lesson.py authoring` | 0 errors on all 118 (45 warnings: dialogue blanks whose answer is not recorded) |
| The student-safe profile is not met today | `scripts/xml-v1/lint_lesson.py student` | **118/118 fail** |

| Every JSON lesson fits v1 | `scripts/xml-v1/convert_json_lesson.py` on all 4,042 lessons | **4,030 (99.7%)** convert, validate and keep the same words; 12 do not, see section 9 |
| An authoring lesson can be split into student file + key and merged back losslessly | `scripts/xml-v1/test_compile.py` on 120 lessons | 120/120; a perfect student scores 100% on 5,582 graded units |
| The compiled student file resists guessing | 7 informed attackers (first option, grouped sort, as-listed order, and 4 that read the ids) | all at chance (33-47%); the same attacks on a file with only the flags stripped score 65-100% |
| Roadmaps + curriculums merge into `course.xml` and the manifest into `product.xml` without loss | `scripts/xml-v1/test_course.py` | 159/159 courses and every manifest entry round-trip exactly; 10 invalid mutations rejected |
| The parity check can fail | 5 injected faults (delete an option, alter a word, delete a note, ...) | 5/5 caught |

Limit: parity compares the multiset of words, so it would not notice two blocks being reordered. Order is preserved
by construction, not independently verified.

## 3. Root, slide, stages

```xml
<lesson format="cosy-lesson/1" id="en-a1-w1-l3-my-family" lang="en" level="A1" track="general"
        title="..." kind="lesson|homework" order="2" duration="50" audience="authoring|student">
  <meta unit="Week 1"> <can-do/> <objective/> <links>...</links> </meta>
  <slide id="..." title="..." stage="warm-up" duration="5" mode="pair" homework="false"> blocks... </slide>
</lesson>
```

- Units: lesson and slide `duration` are **minutes** (as in the JSON lessons); `timer` and record `time` are **seconds**.
- `audience="authoring"` carries answer keys and teacher notes. `audience="student"` must carry none (answers live in
  Supabase `lesson_protected`, seeded from the git-ignored `student-workbooks/`).
- `lang` is the language product; `ui-lang` (optional) is the instruction language.
- Blocks sit directly in the slide, **in author order** (legacy decks interleave instruction and task).
- `stage` is the repo's own canonical list (25 values, `docs/lesson-stage-taxonomy.md` section 3), enforced by the XSD.
  The XSD mirrors that document; it does not define a second list.
- Every id in a lesson is unique (enforced by the XSD).
- `meta` is where the metadata that the earlier XML to JSON migration dropped (can-do, unit, grammar links)
  now has a home.

Legacy XML stage mapping, applied by the converter: practice to controlled-practice, reading to reading-listening,
wrap-up to cool-down. In the JSON lessons 98.6% of the 38,641 slides already use a canonical stage; the remainder is
21 display-name values such as "Warm-up & Context" (about 57 lessons), mapped in step 2.

## 4. Block mapping

| v1 block | Replaces |
|---|---|
| `instruction`, `p`, `ul`/`ol`, `heading`, `credit` | cosy-instruction, `<p>`, `<ul>`, Studio text/heading, `<p class="lesson-credit">` |
| `dialogue` with `turn@speaker`, blanks as `<gap>` | cosy-blockquote with `<cosy-gap/>` (JSON `blockquote` is a generic text block, split into `p` / `ul` / `ol` / `dialogue`) |
| `reading`, `image`, `audio`, `video`, `pdf`, `embed`, `link` | cosy-reading, cosy-image, cosy-link, JSON image / iframe / video-embed (`video@provider`+`ref`), Studio media |
| `vocab-list`, `grammar`, `table` | cosy-vocabulary / JSON vocab-cards / Studio vocab_list; cosy-table; JSON grammar-focus / Studio grammar_focus |
| `input`, `essay`, `record`, `speaking`, `discussion` | cosy-input/essay/record; `<speaking>`; JSON discussion-prompts / Studio discussion |
| `quiz` | cosy-test, cosy-select, Studio quiz (three representations of one thing) |
| `gap-fill` with inline `gap` | `<gap-fill>`; Studio fill_blank; cosy-table `gap=` |
| `matching`, `memory` | cosy-match (picture), cosy-pairs (text), Studio matching / memory_match |
| `sort`, `order`, `word-order`, `true-false`, `correction` | cosy-sort, cosy-order (word order), Studio sort_columns / put_in_order / word_order / true_false, JSON error-correction |
| `flashcards`, `hangman`, `anagram`, `word-search`, `crossword` | Studio games (no curriculum equivalent) |
| `teacher-note` | JSON `teacher_notes`, Studio teacher_note, `<teacher-note>` |

Differences from the existing `<lesson>` demo dialect (the React parser must follow): `<warmup>` is dropped
(the slide `stage` already says it); `<FollowUp>` becomes `<follow-up>`; `<matching>` and `<gap-fill>` keep their
shape; `<teacher-note>` is a slide-level block next to the task it explains instead of nesting inside blocks.

## 5. The answer-key problem is structural

The guard today only looks for three literal keys. Measured on the 118 legacy decks (clean run):

| Leak | Count | Why it leaks |
|---|---|---|
| `option@correct` | 1,867 | marks the answer |
| `item@box` (sort) | 880 | the key is the structure |
| `gap@answer` | 286 | marks the answer |
| matching blocks | 292 | the pair adjacency is the answer |
| sort blocks | 112 | item to box |
| word-order blocks | 5 | the sentence text is the answer |

So stripping attributes is **not enough**: in matching, sort, order, word-order and memory the structure itself is
the key. A student file therefore has to be *compiled* (shuffled, keys removed, key stored separately), not
just filtered. `lint_lesson.py student` (or `auto` with `audience="student"`) flags both kinds and refuses a block that lacks `compiled="true"`.
The compile step is built (section 10).

**The legacy dialect is still changing.** While this analysis ran, `main` went from 111 to 118 decks and gained
`<cosy-order>` (word order), `<cosy-gap/>` blanks inside dialogue lines (PR #262), and the `recycling` stage. A converter
written against a snapshot goes stale within days; the parity check caught the dropped dialogue blanks, which is why
it exists. Practical consequence: freeze changes to the legacy dialect, or convert once and cut over.

## 6. Where files live (dry-run validated, nothing moved)

```
materials/
  <lang>/                       one product per language
    product.xml                 the catalogue for that language (cosy-product/1)
    <track>/<level>/            a "group": lang + track + level
      course.xml                the main course (cosy-course/1): plan + sequence
      course.<variant>.xml      alternative sequences over the same lesson pool (foundations, inspired ...)
      lessons/<file>            the lesson pool of the group
  _shared/{media,schemas}/
```

`scripts/xml-v1/plan_layout.py` computes the move without doing it: **4,151 lesson files, 8 languages, 93 groups, 0 destination
name collisions, 0 ambiguous owners** (one file is used by courses of two groups; its owner is chosen by folder-name match).
Variants share their group's pool, which removes the need for per-variant lesson copies.

## 7. What XSD 1.0 cannot enforce (done in `lint_lesson.py`)

one of `left | image` per pair; at least one correct option per question; non-empty gap answers; gaps only in
gap-fill/table; grammar needs `ref` or `explanation`; duplicate matching answers; the student profile.

## 8. Open decisions (need you)

1. **Private source of truth.** Answers cannot be both editable in the repo and hidden if the repo is public.
   Recommended: authoring XML in a private location, compiled student XML plus key published separately.
2. **Stable ids.** The migration generated positional ids for blocks that had none. That is fine once; for
   authored content ids must be assigned by the Studio and never renumbered, or saved student answers break.
   The same applies to the compiler: option, item and choice ids are derived from the shuffle salt, and saved
   answers refer to them. **Changing the salt, or recompiling a lesson with a different one, orphans every saved
   answer for that lesson.** Treat the salt like a key you cannot rotate casually.
3. **Teacher notes adjacent, not nested.** Simpler schema and simpler stripping; it changes the demo dialect.
4. **`format` attribute vs XML namespace.** I used the attribute (no namespace) because the browser parser and
   CSS selectors stay simple. A namespace is more standard but costs author convenience.
5. **Stage mapping + `assessment`.** The converter's provisional `STAGE_MAP` and the 11 lessons using `assessment`
   (no canonical equivalent) need your call.
5b. **Stage taxonomy cleanup.** The canonical list itself has overlaps (`lead-in` vs `warm-up`, `grammar` vs
   `grammar-practice`, `input` vs `listening` vs `reading-listening`) and `docs/lesson-stage-taxonomy.md` refers to a
   `schemas/lesson.schema.json` that does not exist. This XSD can serve as that missing XML half. Merging the overlapping
   values is a content decision for you; v1 does not change them.
6. **Which `<meta>` fields are teacher-only?** (see section 10)
7. **Games stay public by design?** Confirm, or name the ones that must be assessed.
8. **Who holds the shuffle salt and the keys**, and where are keys stored and served from? (Supabase `lesson_protected` is the obvious home.)
9. **Duplicate lesson ids.** 58 ids name two different lessons. Prefix ids with the product/course, or rename one side? Verify first whether `lesson_protected` is keyed by id.
10. **Catalogue source of truth.** `product.xml` is ready, but `auth-guard.js` and the manifest still hold the list. Switching is a front-end change, not done here.
11. **Unbuilt content.** 15 placeholder catalogue entries and 1,625 planned lessons in plan-only courses: keep listed, hide, or archive?
12. **The Studio needs a stage per slide.** It has none today, and the schema requires one.

## 9. JSON lessons: measured conversion (4,042 lessons)

`convert_json_lesson.py` is strict: an unknown lesson key, slide key, element type or field makes the lesson
UNMAPPED instead of being dropped. Result: **4,030 ok**, 12 not converted.

| Not converted | Count | Cause | Needs |
|---|---|---|---|
| `stage: "assessment"` | 11 lessons | the taxonomy has no equivalent | **your decision** |
| lesson id with a non-ASCII letter (`fr-pron-b2-07-mots-rares-littéraires`) | 1 | ids must be ASCII (URLs, git quoting) | rename the lesson id |

Choices the converter made that are lossy but **traced** (nothing silent):

| Choice | Count | Where it is visible |
|---|---|---|
| Display-name stage mapped to a canonical one (e.g. "Warm-up & Context" to warm-up) | 496 slides | `slide@legacy-stage` keeps the original |
| `<span style="color:...">` flattened (always wrapped a pronunciation answer) | 259 | counted in the report |
| JSON image without alt text | 2 | `alt=""` plus a lint warning |
| language not in the JSON, derived from folder (`science-en`) | 61 lessons | counted in the report |
| `usesChunk` moved to `meta/links/uses` (position inside the lesson not kept) | 14 elements | |
| `blockquote` split into `p` / `ul` / `ol` / `dialogue` | n/a | JSON blockquote is a generic text block, not a dialogue |

The stage mapping (section 8, decision 5) is **provisional**: it is a content judgment, shown in `STAGE_MAP` at the top of
the converter, and applied only to display-name values from two templates (57 science lessons, 4 others).

### What the student-safe lint finds in the public JSON

Run on the converted corpus (`lint_lesson.py auto`): **139 of 4,030 lessons carry student-visible secrets**:
4,264 teacher notes (the repo's own audit lists this as an open P0) and 57 lessons whose `error-correction` blocks include
the corrected sentences.

**Correction to an earlier version of this document.** It said the 17,000+ JSON `test` quizzes were "already safe"
because they carry no `correct` flag. That is not established. In the XML decks the correct option is first in 95%
of questions, and every JSON quiz I inspected follows the same convention ("mother" before "airport" and "umbrella").
If the JSON quizzes do too, "always pick option 1" scores about 95% from the public files. I cannot measure it
exhaustively because the real keys are not in the repo (they live in the git-ignored `student-workbooks/`).

## 10. The compile step: student file + private key

```
authoring lesson ──compile(salt)──▶ <id>.student.xml   publishable
                                    <id>.key.xml       PRIVATE (answers, teacher notes)
                 ◀──merge(student, key)── (used by the tests to prove nothing is lost)
```

| Block | What the student file gets | What goes to the key |
|---|---|---|
| quiz | options shuffled, `@correct` removed, opaque option ids | `quiz-key` with the correct option ids |
| true-false | `@correct` removed | `truth-key` |
| gap-fill / table | `@answer` removed | `gap-key` |
| matching | two independent lists (`prompt`, `choice`), choices shuffled | `match-key` prompt to choice |
| sort | items shuffled, `@box` removed | `sort-key` item to box |
| order | items shuffled (never left in the right order) | `order-key` |
| word-order | the sentence's words shuffled and joined by ` | ` | `sentence-key` |
| correction | `@correct` removed | `correction-key` |
| teacher notes | removed | `teacher-note` with its original position |
| memory, flashcards, hangman, anagram, word-search, crossword | **unchanged** | none |

Design points that came from measuring, not from assumption:

1. **Shuffling is mandatory.** Removing `@correct` leaves "pick option 1" at 93%.
2. **Ids must be opaque.** My first version used positional ids (`...-o1`), and the id suffix gave the answer away
   (93% on quizzes, 100% on ordering and matching). Ids on shuffled elements are now keyed hashes. The test-suite has
   attackers that read ids specifically so this cannot regress.
3. **The salt is a secret.** A shuffle seeded from public ids can be recomputed and undone. The salt comes from
   `COSY_SHUFFLE_SALT` (or `--random-salt`), has no default, and must never be committed. Same salt gives
   byte-identical output; keep it with the key, or builds are not reproducible.
4. **The key is bound to one student file** by SHA-256 of its canonical XML. A key cannot be paired with another build,
   and a tampered student file is rejected.
5. **The classroom must grade on the server, from the key.** `grade_lesson.py` is a reference for that; the key must never
   be sent to the browser.

Limits (not solved here):

- **Client-side games are public by design.** Hangman's word or a crossword's answers are in the file because the browser needs
  them to play. If any of these should be assessed, they need a server-checked variant.
- **True-false order is not shuffled.** There is no legacy data to show whether authors bias it. Cheap to add once measured.
- **Content bias cannot be compiled away.** If the right option is consistently the longest, no shuffle fixes that.
- **`<meta>` is copied to the student file as is.** It holds `assessment`, `differentiation`, `materials`, `recycling`
  and objectives. Some of that is probably teacher-facing. That is a decision for you, not for the compiler.
- **JSON lessons cannot be compiled from the repo alone**: their keys are in `student-workbooks/`.

## 11. Courses, products and the per-language layout

`course.xml` merges `roadmaps/<course>.json` (the **sequence**: ordered lesson files and their flags) and
`curriculums/<lang>/<track>/<level>.json` (the **plan**: units, and what each lesson should teach). `product.xml`
replaces the course list in `public/data/course-manifest.json` and the one inside `shared/js/auth-guard.js`.

**Proof (`test_course.py`, 14 checks): all 159 courses convert, validate, and round-trip exactly.** The XML is turned back into
the original roadmap and curriculum JSON and compared structurally; the manifest round-trips for every entry. The public build moves
5,116 curriculum teacher notes out and restores them exactly. 10 invalid mutations are rejected.

Roadmaps and curriculums share no key. They agree by position (title similarity >= 0.6 at >= 90% of positions, in all 82 comparable
courses), so the link is now explicit (`slot/@plan`), by one of four rules recorded on the course: explicit (1 course), positional (80),
title (7), none (2). 3,737 of 4,583 slots are linked. The roadmap title is stored only when it differs from the plan title.

### What the structure exposed in the existing data

| Finding | Count | Why it matters |
|---|---|---|
| Lesson ids that point at **two different files with different content** (`science-en` / `spoken-en`, 57; `discussion-en` / `spoken-en`, 1) | 58 | Not copies: titles, can-dos, durations differ. Anything keyed by lesson id (e.g. `lesson_protected`) can collide. **Check your database.** |
| A lesson id with a non-ASCII letter | 1 | `fr-pron-b2-07-mots-rares-littéraires`; also fails the lesson schema |
| Slot numbers that do not run 1..n | 1 | `general-en-a2` is numbered 5..97 |
| Courses where the delivery list and the plan diverge | 7 of 90 | Five A1 courses have 19 more lessons than their plan (37 in French): the newer XML week decks exist only in the roadmap. `general-en-a2` has 83 planned lessons with no file |
| Plan-only courses (curriculum, no roadmap) | 43 | 1,625 planned lessons not yet built |
| Courses with a roadmap but no curriculum | 26 | free-standing products (cinema, vocabulary, grammar ...) |
| Orphan lesson files (no course points at them) | 10 | dead content |
| Catalogue entries that are placeholders (`content="none"`) | 15 | listed, nothing behind them |
| `teacher_notes` in public curriculum files | 5,116 | a text blob with structured data inside (`code:`, `cando:`); moved to the private side by the public build |

Limits: lesson-level extras with irregular shapes (`growingTask`, `exampleTask`, `assessments`, `orientation`) are kept as typed
`<data>` entries, which is lossless but is schema debt. Plan-lesson ids are positional (`p1..pn`), fine for a one-time conversion
but they need to be stable once authors edit courses (decision 2). The `introductory-english` diagnostic spans several levels, so a
course `level` is optional and each slot carries its own.

## 12. Commands

Needs Python 3 with `lxml` (`pip install lxml`) and `xmllint` (libxml2-utils).

```bash
xmllint --noout --schema schemas/xml/cosy-lesson.xsd path/to/lesson.xml
python3 scripts/xml-v1/lint_lesson.py authoring path/to/lesson.xml
python3 scripts/xml-v1/lint_lesson.py student   path/to/lesson.xml   # fails today for every legacy deck
python3 scripts/xml-v1/test_schema.py                                 # 12 negative tests
COSY_SHUFFLE_SALT=<secret> python3 scripts/xml-v1/compile_lesson.py lesson.xml --out-dir build/   # student file + PRIVATE key
python3 scripts/xml-v1/test_compile.py lessons                        # compile, round trip, grading, 7 attackers
python3 scripts/xml-v1/convert_course.py .                            # 159 courses + 13 products, exact round trip
python3 scripts/xml-v1/test_course.py .                               # 14 checks (positive + 10 negative)
python3 scripts/xml-v1/lint_materials.py .                            # repo-level defects (exits 1 while the 3 error classes exist)
python3 scripts/xml-v1/plan_layout.py . --map /tmp/layout-map.tsv     # dry run of the per-language layout
python3 scripts/xml-v1/convert_legacy_deck.py lessons /tmp/cosy-xml-converted   # 118/118 expected
python3 scripts/xml-v1/convert_json_lesson.py lessons [--out /tmp/json-xml]       # 4,030/4,042 expected, report of the rest
python3 scripts/xml-v1/studio_demo.py /tmp/studio-demo.json && python3 scripts/xml-v1/studio_to_xml.py /tmp/studio-demo.json /tmp/out.xml
```

The 118 converted decks are generated output and deliberately **not** committed; regenerate them with the converter.
