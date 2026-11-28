# French tracks: exam, professional, spoken and travelling published

Seventeen courses, **436 decks**, all of them live: exam B1–C2 (25 lessons each), professional B1–C2 (24 each),
spoken A1–C2 (30 each), travelling A1–B1 (20 each). Platform totals after them: **75/169 courses, 3419/3856
lesson slots, 3229 lesson files**.

French is now published in five tracks: general A1–C2 (467 decks), exam (100), professional (96), spoken (180)
and travelling (60) — 903 French decks in all.

## What stood in the way

**One builder, hard-wired to one track.** `build_fr_c1_c2_decks.py` knew the folder, the course id and the deck
prefix of the general C1 and C2 courses only. It now takes `--track general|exam|professional|spoken|travelling`
and derives all three names from a small config, so `--track exam --levels b1` writes `exam-french-b1/` and
`fr-exam-b1-…` while the general courses keep the ids they had. Rebuilding C1 and C2 after the change produced
**not one byte of difference**, which is the check that the refactor is a refactor.

**Two ids per lesson was an assumption, not a rule.** The builder read `grammarIds[1]` outright; the spoken
course cites one page in 33 lessons and three pages in 3, and travelling one page in 3. A lesson now emits one
`grammar-focus` per id and lists every page it cites, so a single-page lesson still has its grammar block.

**Exam B1 and B2 had a `grammar` list and no ids.** Their C1 and C2 siblings had them, but the two lower levels
had shipped with three phrases per lesson and nothing wired — 50 lessons. The phrases are plain ("Si +
plus-que-parfait → conditionnel passé", "Bien que + subjonctif"), so `wire_fr_exam_b1_b2.py` is a phrase table
over the eight points each level rotates, and each lesson cites the page of its first phrase and of its second:
**100 ids, 16 distinct pages.** The other tracks were already wired, and every id in all five tracks resolves to
a real page.

## The vocabulary was in Title Case

The French curricula list their words the way the source sheets had them: `Centres de langue`, `Bonjour`,
`Passé composé`, `PITCH`, `TOUT le lexique encyclopédique C2`. French writes common nouns lowercase, so
`normalize_fr_vocabulary.py` lowercases the first character and leaves the rest alone — which keeps
`séjours linguistiques en France` intact, because the capital inside the phrase names a country.

It touched **3938 items across the five tracks**. A capital survives only when the first word is a place, a
festival, an institution or a product (`Paris`, `Noël`, `Académie française`, `Navigo`) or an acronym (`UE`,
`SNCF`, `RGPD`); 30 items kept theirs. The list is built from the words these curricula actually use, so it can
be read and argued with.

Three entries were not words at all, and are overridden by level, unit and lesson as in the Russian pass:

| lesson | as written | now |
|---|---|---|
| B2 2.5 *Droits de l'Homme* | `FONDAMENTAL` (a bare adjective in capitals) | `liberté fondamentale` |
| B2 3.5 *Start-up et levées de fonds* | `PITCH` | `pitch` |
| C2 13.2 *Examen de maîtrise* | `TOUT le lexique encyclopédique C2` | six real words of the lesson |

## The four older general levels

A1, A2, B1 and B2 were built before that pass existed, and the builder that made them is no longer in the
repository (`build_decks.py` serves Italian, Greek and Russian only). Rebuilding them was not an option, and
leaving them would have meant a French shelf written two ways.

`normalize_fr_deck_vocabulary.py` therefore edits the four places a deck copies its vocabulary into —
`links.vocabulary`, the objectives line, the revision line on slide 2 and the glossed list on slide 3 — and
nothing else: **1669 edits in 153 of the 337 decks**. The diff of any file shows vocabulary lines and only
vocabulary lines.

## Build

```bash
python3 scripts/grammar-ids/wire_fr_exam_b1_b2.py
python3 scripts/content/normalize_fr_vocabulary.py --write
python3 scripts/content/normalize_fr_deck_vocabulary.py --write         # the four older levels
python3 scripts/lesson-build/build_fr_c1_c2_decks.py --levels c1,c2 --write
python3 scripts/lesson-build/build_fr_c1_c2_decks.py --track exam --levels b1,b2,c1,c2 --write
python3 scripts/lesson-build/build_fr_c1_c2_decks.py --track professional --levels b1,b2,c1,c2 --write
python3 scripts/lesson-build/build_fr_c1_c2_decks.py --track spoken --levels a1,a2,b1,b2,c1,c2 --write
python3 scripts/lesson-build/build_fr_c1_c2_decks.py --track travelling --levels a1,a2,b1 --write
npm run stats:build && npm run validate
```

## Verification

- **0 empty elements** across all 1370 French deck files.
- Every lesson in every French track resolves to a manual page; exam B1 and B2 now use 16 pages between them.
- `npm run validate` — 127 tests, 0 fail.
- Rebuilding general C1/C2 through the refactored builder changed nothing.

## What is still open

1. **French pronunciation A1–B2 have no grammar ids** (18, 10, 10 and 10 lessons). Their decks are built and
   published; C1 and C2 do carry ids. Those pages exist on the shelf, so this is wiring work, not content work.
2. **The English tracks are still unbuilt**: exam B1–C2, professional B1–C2, relocation A2–C1, travelling
   A1–B1, spoken C2, discussion C2 (whose curriculum is empty). None of them has a roadmap, and none of their
   lessons has a grammar id — 300 lessons of mapping before a deck can be built. The English builder and the
   `--track` pattern are now both in place for that.
3. **English vocabulary case is still mixed** (194 of 1203 B2 items capitalised). Unlike French, some of those
   are proper nouns, so it needs an allowlist of its own.
4. **The spoken French folder `lessons/spoken-fr/`** holds decks with no roadmap; the new course writes to
   `lessons/spoken-french-*/`. The old folder is left untouched rather than deleted.
