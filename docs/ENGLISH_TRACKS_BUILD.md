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

So `scripts/grammar-ids/en_track_concepts.py` is a **concept table, not a matcher**: 97 ordered patterns, each
with the page that carries the concept at each level. A course cites the page at its own level and falls back to
the nearest level below, so a B2 lesson about hedging cites `b2/hedging-and-diplomatic-stance`, and a C1 lesson
about nominalisation cites the C2 page, because that is where nominalisation lives.

- **356 of 617 phrases** resolve through the table; the rest describe an exam skill rather than a structure
  (`Error categories and rubric self-audit`, `Connected speech patterns`) and land on the level's grammar map —
  `b1/confusing-grammar-guide`, `b2/master-review-and-examination`, that kind of page. The count per course is
  in the table at the end.
- Patterns are anchored where a short word would otherwise match inside a longer one: the first draft had
  `can` matching *American*, and `all` matching *small*.

The table is ordered, so the narrow entries come first: `present perfect continuous` before `present perfect`,
`mixed conditional` before `conditional`, `ego`-free `polite request` before the bare `question`.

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
| exam B1 | 25 | 22 | 4 | 7 |
| exam B2 | 25 | 23 | 5 | 6 |
| exam C1 | 25 | 23 | 7 | 10 |
| exam C2 | 25 | 16 | 5 | 8 |
| professional B1 | 32 | 22 | 1 | 5 |
| professional B2 | 32 | 22 | 2 | 10 |
| professional C1 | 24 | 14 | 3 | 18 |
| professional C2 | 24 | 16 | 6 | 5 |
| travelling A1 | 20 | 10 | 2 | 0 |
| travelling A2 | 20 | 10 | 2 | 15 |
| travelling B1 | 20 | 11 | 3 | 1 |
| spoken C2 | 30 | 18 | 1 | 10 |

"Ids below level" are deliberate spirals — a C1 professional lesson that re-uses a B1 passive page cites the B1
page, not a C1 page that does not carry the structure.

## What is still open

1. **The 261 phrases that land on a grammar map** deserve a second pass, phrase by phrase, the way the French
   rule file works. The page is honest but general: a learner who clicks *Error categories and rubric self-audit*
   gets the B2 grammar map, not a page about proofreading.
2. **English A2 leaves 81 of its 141 curriculum lessons unscheduled**, and its shelf has 25 stub pages — 6 of the
   travelling A2 lessons would improve if those pages were written.
3. **Discussion's vocabulary is still in Title Case** (`Synaptic Plasticity`, `Energy Efficiency`), since the pass
   skipped it deliberately. Its decks are published, so it needs a deck-and-curriculum pass like the French A1–B2
   one.
4. **Relocation** stays hidden until the curriculum has more than two lessons per level.
