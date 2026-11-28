# English tracks: exam, professional, travelling and spoken C2 published

Twelve courses, **309 decks**: exam B1–C2 (25 lessons each), professional B1–C2 (32/32/24/24), travelling A1–B1
(20 each), spoken C2 (30). Platform totals after them: **87/169 courses, 3721/4165 lesson slots, 3538 lesson
files**.

English now runs in six tracks: general A1–C2 (673 decks), discussion A2–C1 (58, built earlier), spoken A1–C2
(277), exam (100), professional (112) and travelling (60).

## The blocker was the ids, not the builder

Every English track lesson carries a `grammar` list — three phrases in exam, two in professional, two in
travelling — but **none of the 300 lessons had a `grammarIds` field**, so nothing could be built. French was easy
because its tracks had been wired; English had to be wired first.

The phrases are not the shelf's own words. `Cardinal and ordinal numbers / dates`, `Modal verbs for demands (I
would appreciate a refund)`, `Where is...?` — a title matcher scores these against the 269 pages of the English
shelf and confidently returns *Would Rather and Would Sooner* for the first. On the exam set it put 145 of 181
phrases below 0.34 with plainly wrong answers.

So `scripts/grammar-ids/en_track_concepts.py` is a **concept table, not a matcher**: 147 ordered patterns, each
with the page that carries the concept at each level. A course cites the page at its own level and falls back to
the nearest level below, so a B2 lesson about hedging cites `b2/hedging-and-diplomatic-stance`, and a C1 lesson
about nominalisation cites the C2 page, because that is where nominalisation lives.

- **433 of 617 phrases** resolve through the table. The 184 that do not describe an exam skill rather than a
  structure (`Error categories and rubric self-audit`, `Connected speech patterns`, `Comprehensive review of C1
  listening structures`) and land on the level's grammar map — `b1/confusing-grammar-guide`,
  `b2/master-review-and-examination`, that kind of page. **30 of the 309 lessons** end up there, and most of them
  are the mock-exam and review lessons, where the map is the right link.
- Patterns are anchored where a short word would otherwise match inside a longer one: the first draft had
  `can` matching *American*, and `all` matching *small*.

The table is ordered, so the narrow entries come first: `present perfect continuous` before `present perfect`,
`mixed conditional` before `conditional`, `ego`-free `polite request` before the bare `question`.

## The second pass

The first wiring left 41 lessons on a grammar map. A second pass added forty patterns for the phrases that were
addressable after all — the A-level function formulas (`Demonstratives`, `Possessive 's`, `Play + sports / Do +
activities`, `Days of the week`, `by + transport`, `Going to`, `Have got`), the B-level ones (`If I were you, I
would...`, `Past narrative`, `Would like`), and the C-level register vocabulary (`Concessive clauses`, `Theme and
rheme`, `Dense Nominal Structures`, `Golden Parachute, Clawback, and Non-Compete Clauses`).

Two things that pass caught:

- `sport` matched inside **passport**, so *Ticket / Passport / Luggage* cited the page about `play / do / go`.
  Anchored, and the phrase now falls where it belongs.
- `would like` had a B1 target only, so at A2 the nearest-level search found nothing and four travel lessons
  (car rental, billing disputes, photography etiquette, lost property) dropped to the map. The entry now covers
  A1, A2 and B1, and the request and complaint patterns moved in front of it — `Would you mind taking a picture
  of us?` is a request, not a preference.

Travelling A2 went from 2 lessons on the map to none; the total is 30 of 309.

## Three to five pages per course, not two

The builder already looped over `pages`, so no change was needed here — the French lesson (one id in 33 spoken
lessons) had no English counterpart. Lessons come out with one to three ids after de-duplication, because a
lesson's two phrases are often the same page twice (`Modals of deduction in past and present` and `Modals of
deduction (must be, might be)`).

## One builder, six tracks

`build_en_b2_decks.py` knew `general-en-<level>` and nothing else. It now takes `--track
general|exam|professional|relocation|travelling|spoken|discussion` and derives the course id, folder, deck prefix
and code prefix from a small config. Rebuilding general C2 through it is **byte-identical**.

## The vocabulary was in Title Case

Exam, professional and travelling list every word capitalised: `Airport`, `Boarding pass`, `Irony`, `To contend`.
English writes common nouns lowercase, so `normalize_en_vocabulary.py` lowers the first character of **1712
items** and leaves the rest, which keeps `a walk in Central Park` intact.

A capital survives for a place, a language or nationality, a day, a month, a festival, a brand or an acronym.
English capitalises far more than French, so that list is longer — 60 words, built from the words these
curricula actually use — and one item is exempted outright: `Use of English`, the name of an exam paper.

The pass covers the tracks built here only. Spoken A1–C1 and discussion A2–C1 are already published from their
own decks, and rewriting their curricula would leave those decks describing text that no longer matches, so their
vocabulary is untouched and the curriculum still describes what is on the shelf.

## The spoken and discussion vocabulary

Exam, professional and travelling only capitalise the first word, so lowering one character was enough there.
The spoken and discussion lists capitalise **every** word — `Synaptic Plasticity`, `Cognitive Reserve ≠ Cognitive
Vulnerability`, `Active ≠ Passive` — so the pass now considers each word on its own: **1342 curriculum items**.

What keeps its capital:

| kept | why | example |
|---|---|---|
| the pronoun `I` and its contractions | always capital in English | `I think` |
| acronyms and anything with a digit | they are not words | `AI`, `PIN`, `ROI`, `KPI` |
| nationalities, languages, days, months, places | proper nouns | `global English`, `May` |
| brands | trade names | `LinkedIn`, `WiFi`, `ChatGPT` |
| lone capitals that are labels, not articles | `vitamin A`, `plan B`, `Q&A` | kept, because lowercasing breaks the term |
| multiword place names | `Central Park`, `New York` | protected as a phrase, so `Park` is not lowered |

The 22 capitals left in the spoken and discussion curricula are exactly those cases, and re-running the pass
changes nothing.

### The decks are XML, and only the headword moved

The spoken and discussion decks are hand-authored XML, not the JSON the builders emit, and each vocabulary entry
is a headword–definition pair:

```xml
<cosy-text type="strong">diagnosis</cosy-text> – The identification of the nature of an illness...
```

`normalize_en_deck_vocabulary.py` rewrites **3845 headwords** across 424 files, and only when the tag is followed
by a dash — a `<cosy-text>` used for emphasis inside a sentence is left alone, and no definition or example was
touched. Every file still parses as XML and `npm run validate` stays at 127 tests.

Three rules the pass needed, each found by a wrong output first:

- `WiFi` became `wiFi`, because the word pass split it at the first capital. Brand spellings are now protected.
- `Q&A session` became `q&A session`, because `Q` and `A` are separate tokens for the regex. A lone capital inside
  a symbol cluster is a label.
- `Vitamin A` became `vitamin a`, and `A walk in Central Park` became `a walk in central park`. A lone capital is
  a label unless it opens the item; place names are protected as phrases.

## What was left hidden

**Relocation** (A2 2 lessons, B1 2, B2 2, C1 1) is built but not published. Seven lessons spread over four
courses would put four nearly empty entries in the catalogue; the decks are on disk, wired and tested, and the
courses stay `not_yet_available` until the curriculum grows.

**Discussion C2 and A1, spoken A1's empty unit** — the curricula are empty files, so there is nothing to build.

## Build

```bash
python3 scripts/grammar-ids/wire_en_tracks.py --write
python3 scripts/content/normalize_en_vocabulary.py --write
for lv in b1 b2 c1 c2; do python3 scripts/lesson-build/build_en_b2_decks.py --track exam --level $lv --write; done
for lv in b1 b2 c1 c2; do python3 scripts/lesson-build/build_en_b2_decks.py --track professional --level $lv --write; done
for lv in a1 a2 b1; do python3 scripts/lesson-build/build_en_b2_decks.py --track travelling --level $lv --write; done
for lv in a2 b1 b2 c1; do python3 scripts/lesson-build/build_en_b2_decks.py --track relocation --level $lv --write; done
python3 scripts/lesson-build/build_en_b2_decks.py --track spoken --level c2 --write
npm run stats:build && npm run validate
```

## Verification

- **0 empty elements** across all 309 new decks; `npm run validate` 127 tests, 0 fail.
- Rebuilding general C2 through the refactored builder changed nothing.
- Every id resolves to a page that exists; **none of the 956 mapped ids points at one of the A2 stub pages**.

| course | lessons | pages used | lessons on the grammar map | ids below level |
|---|---|---|---|---|
| exam B1 | 25 | 21 | 4 | 7 |
| exam B2 | 25 | 24 | 5 | 6 |
| exam C1 | 25 | 21 | 7 | 10 |
| exam C2 | 25 | 18 | 4 | 8 |
| professional B1 | 32 | 21 | 0 | 5 |
| professional B2 | 32 | 22 | 2 | 10 |
| professional C1 | 24 | 13 | 2 | 18 |
| professional C2 | 24 | 16 | 3 | 5 |
| travelling A1 | 20 | 12 | 1 | 0 |
| travelling A2 | 20 | 9 | 0 | 15 |
| travelling B1 | 20 | 14 | 1 | 1 |
| spoken C2 | 30 | 18 | 1 | 10 |

"Ids below level" are deliberate spirals — a C1 professional lesson that re-uses a B1 passive page cites the B1
page, not a C1 page that does not carry the structure.

## What is still open

1. **The spoken A1–C1 roadmaps and curricula are two different syllabi.** 336 XML decks are wired (song and
   episode lessons: *California Dreaming*, *It's Getting Better*), while the curricula describe 382 lessons about
   opinions, monologues and debate tasks. **0 of 336 titles match.** The vocabulary pass had to fix both sides
   because they are both live: the decks are what learners see, the curricula are what a rebuild would use.
   Reconciling them is a curriculum decision, not a mapping one.
2. **The 30 lessons that still land on a grammar map** are mostly mock exams and reviews, where that is the
   right link; the handful that are not (*Error categories and rubric self-audit*, *Self-repair and clarification
   formulas*) would need a page about proofreading that the shelf does not have yet — a COSYmanuals page, not a
   mapping.
3. **Spoken A1–C1 and discussion A1–C1 are now wired but not rebuilt.** Their curricula carry ids (the same table
   applies), while the published decks were built by an earlier pipeline and keep their own grammar links. A
   rebuild would change both the links and the template, so it is a separate decision.
4. **English A2 leaves 48 of its 141 curriculum lessons unscheduled** (46 of them the *Additional Legacy Topics &
   Draft Lessons* unit), and the shelf pages that used to be stubs are now written — 6 of the
   travelling A2 lessons would improve if those pages were written.
5. **Discussion's shared science decks embed vocabulary in prose** (`Synaptic Plasticity`, `Energy Efficiency`), since the pass
   skipped it deliberately. Its decks are published, so it needs a deck-and-curriculum pass like the French A1–B2
   one.
5. **Relocation** stays hidden until the curriculum has more than two lessons per level.
