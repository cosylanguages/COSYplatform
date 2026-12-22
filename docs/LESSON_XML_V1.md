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

| Every JSON lesson fits v1 | `scripts/xml-v1/convert_json_lesson.py` on all 4,042 lessons | **4,030 (99.7%)** convert, validate and keep the same words; 12 do not, see section 10 |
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
The compile step is **not built**; it is step 3.

**The legacy dialect is still changing.** While this analysis ran, `main` went from 111 to 118 decks and gained
`<cosy-order>` (word order), `<cosy-gap/>` blanks inside dialogue lines (PR #262), and the `recycling` stage. A converter
written against a snapshot goes stale within days; the parity check caught the dropped dialogue blanks, which is why
it exists. Practical consequence: freeze changes to the legacy dialect, or convert once and cut over.

## 6. Where files live (proposal, not validated)

```
materials/
  <lang>/                       one product per language (en, fr, ru, it, el, de, es, pt, ...)
    product.xml                 levels, tracks, status, language-level settings
    <track>/<level>/
      course.xml                replaces curriculums/ + roadmaps/ + data/lesson-index entries for this course
      lessons/NNN-<slug>.xml
      homework/NNN-<slug>.xml
    media/                      owned by the language
  _shared/{media,schemas}/
```

Folder = product, so a language can be shipped, hidden, or sold on its own. `course.xml` and `product.xml` need
their own XSDs (next step). The author-time source should be **private**; the public tree receives only
compiled student files.

## 7. What XSD 1.0 cannot enforce (done in `lint_lesson.py`)

one of `left | image` per pair; at least one correct option per question; non-empty gap answers; gaps only in
gap-fill/table; grammar needs `ref` or `explanation`; duplicate matching answers; the student profile.

## 8. Open decisions (need you)

1. **Private source of truth.** Answers cannot be both editable in the repo and hidden if the repo is public.
   Recommended: authoring XML in a private location, compiled student XML plus key published separately.
2. **Stable ids.** The migration generated positional ids for blocks that had none. That is fine once; for
   authored content ids must be assigned by the Studio and never renumbered, or saved student answers break.
3. **Teacher notes adjacent, not nested.** Simpler schema and simpler stripping; it changes the demo dialect.
4. **`format` attribute vs XML namespace.** I used the attribute (no namespace) because the browser parser and
   CSS selectors stay simple. A namespace is more standard but costs author convenience.
5. **Stage mapping + `assessment`.** The converter's provisional `STAGE_MAP` and the 11 lessons using `assessment`
   (no canonical equivalent) need your call.
5b. **Stage taxonomy cleanup.** The canonical list itself has overlaps (`lead-in` vs `warm-up`, `grammar` vs
   `grammar-practice`, `input` vs `listening` vs `reading-listening`) and `docs/lesson-stage-taxonomy.md` refers to a
   `schemas/lesson.schema.json` that does not exist. This XSD can serve as that missing XML half. Merging the overlapping
   values is a content decision for you; v1 does not change them.
6. **The Studio needs a stage per slide.** It has none today, and the schema requires one.

## 10. JSON lessons: measured conversion (4,042 lessons)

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
the corrected sentences. Quiz options carry no answer: the JSON `test` element has none, so those 17,000+ quizzes are
already safe, and the answer keys live outside the repo.

## 9. Commands

Needs Python 3 with `lxml` (`pip install lxml`) and `xmllint` (libxml2-utils).

```bash
xmllint --noout --schema schemas/xml/cosy-lesson.xsd path/to/lesson.xml
python3 scripts/xml-v1/lint_lesson.py authoring path/to/lesson.xml
python3 scripts/xml-v1/lint_lesson.py student   path/to/lesson.xml   # fails today for every legacy deck
python3 scripts/xml-v1/test_schema.py                                 # 12 negative tests
python3 scripts/xml-v1/convert_legacy_deck.py lessons /tmp/cosy-xml-converted   # 118/118 expected
python3 scripts/xml-v1/convert_json_lesson.py lessons [--out /tmp/json-xml]       # 4,030/4,042 expected, report of the rest
python3 scripts/xml-v1/studio_demo.py /tmp/studio-demo.json && python3 scripts/xml-v1/studio_to_xml.py /tmp/studio-demo.json /tmp/out.xml
```

The 118 converted decks are generated output and deliberately **not** committed; regenerate them with the converter.
