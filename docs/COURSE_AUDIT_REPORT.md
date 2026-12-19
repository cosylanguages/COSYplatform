# Course and lesson audit

Snapshot: 2026-12-19. Generated from the committed manifest, roadmaps,
curricula and decks; the per-topic reports remain the source for detail.

## Current state

| Measure | Value |
| --- | --- |
| Manifest entries | 159 |
| Core courses available | 62/126 (61 complete, 1 partial) |
| Add-on/diagnostic tracks available | 23/33 (19 complete, 4 partial) |
| Lesson slots available | 3,781/4,470 |
| Planned lesson slots | 39 |
| Hidden lesson slots | 395 |
| Unlisted lesson slots | 255 |
| Lesson files on disk | 4,107 |
| Active roadmap entries with a deck | 3,820 |
| Active entries with a missing file | 0 |
| Active decks with an empty element | 0 |
| Active decks missing can-do, title, unit or slides | 0 |

The one partial core course is `spoken-ru-b1` (1 of 31 slots ready). The
partial add-on tracks are Russian pronunciation B2, C1 and C2 (1 of 3, 1 of 2
and 1 of 2 ready). Every one of those gaps is now an announced `planned`
roadmap slot rather than a broken or silent entry.

## What was fixed

- 496 active decks gained the `unit` and `canDo` metadata the roadmap already
  knew, so no active lesson is missing either field.
- `spoken-ru-b1` gained its 30 curriculum lessons as planned roadmap slots.
  The roadmap now has 31 entries (one existing club lesson plus 30 planned).
- Russian pronunciation B2, C1 and C2 gained their announced slots: 2, 1 and
  1 respectively.
- 167 spoken English decks had a `level` that disagreed with the unit that
  contains them (`A1 Spoken English`, `B1 Spoken English`, and so on). The
  deck level and the slide's own `Level:` line now match the unit.
- Three `Session Title` placeholder lessons and their template decks were
  removed from `spoken-en-b1` and its curriculum.
- HTML entities in the four English spoken curricula and roadmaps
  (`&amp;`) were unescaped, so curriculum and roadmap titles compare equal.
- `scripts/audit-coverage.py` now reports announced-but-unbuilt courses
  instead of treating them as delivered. The report lists the four partial
  courses and the summary prints `not delivered 4`.
- Platform stats, family matrix, English plan, lesson index, slot reports,
  theme coverage, unit-size, programme and can-do reports were regenerated.

English is aligned again: 23/23 core English courses complete, 0 unmatched
roadmap entries, 1,657 available lessons.

## Remaining issues, highest priority first

1. **41 club lessons in `spoken-en-b1` are not B1 decks.** They are 36 B2,
   2 A1 and 3 C2 decks in a B1 course. The cause is visible in the
   curriculum: 37 lesson titles repeat because the intermediate and
   upper-intermediate variants of the same club topic are both scheduled in
   B1. Decide whether to move each variant to its own spoken level, keep a
   declared mixed-level club strand, or relabel the course. Do not simply
   rewrite the deck level without deciding what the course promises.
2. **`introductory-english` is a diagnostic set, not a CEFR course.** Its
   six roadmap entries span A1 to C2 while the manifest level is
   `introductory`; the one available deck is B1. The course is visible
   outside the CEFR plan on purpose, but its level metadata should say it is
   a multi-level diagnostic set.
3. **150 active can-dos are form-first.** English B1 26, Greek A1 26, the
   English A2 curriculum 25, Greek B1 17 and Greek A2 16 account for most.
   Greek proposals already exist in `docs/GREEK_CAN_DO_PROPOSALS.md`; the
   English B1 and A2-curriculum lists still need authored replacements.
4. **117 roadmap decks carry no can-do and 126 decks have an empty can-do.**
   All of them are hidden or unlisted, so no learner reaches them, but they
   remain outside the can-do and function audits.
5. **Theme coverage is thin outside the general courses.** 16 of 83 visible
   courses are fully themed and 61 carry no theme. Most are skill tracks
   (professional, exam, spoken, pronunciation), whose units are organised by
   skill; the report should be read with that in mind.
6. **69 lesson files are unlinked.** They are on disk but no visible roadmap
   points at them. This is the pool from which the remaining planned slots
   should be filled before new decks are authored.
7. **Four decks and five deck elements are flagged by the monolingual
   audit.** They are the reviewed Russian C2 legal-register lessons, where
   Latin terms are the subject, plus the reviewed exception set. No
   unreviewed foreign vocabulary list remains.
8. **Five legacy XML lessons are outside the JSON audit.** They load through
   the old content table but carry no can-do, level or theme metadata.
9. **Fourteen unlisted cinema lessons are B2 decks in a B1 roadmap.** They
   are not in the manifest, so no learner reaches them; clean them up when
   the cinema family is either published or retired.
10. **Four duplicate entry-band situations remain in the plan.** English
    carries `general-en-a1-entry` as hidden, and English A2 has both
    `general-en-a2` and `general-en-a2-curriculum`. The curriculum edition is
    published; the older coursebook is still visible. Retiring it is a
    manifest change, not a content rewrite.

## Commands

```bash
npm run validate       # content, workspace schema and JS tests
npm run build          # Vite production build and legacy page copy
npm run stats:build    # data/platform-stats.json
npm run audit:coverage # docs/COURSE_COVERAGE.md
npm run audit:roadmap  # docs/ROADMAP_DECK_AUDIT.md
npm run audit:english  # docs/ENGLISH_COMPLETION_PLAN.md
npm run audit:families # docs/COURSE_FAMILY_MATRIX.md
```

`npm run validate` currently reports 895 passing tests and two failures,
`tests/course-daily.test.js` and `tests/student-daily.render.test.js`, both
because the sibling `/workspace/COSYpractice` checkout is absent. That is the
known environment gap recorded in `AGENTS.md`, not a regression. The
production build succeeds.
