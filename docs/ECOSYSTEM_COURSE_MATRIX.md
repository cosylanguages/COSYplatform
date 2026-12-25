# Ecosystem course matrix

Generated 2026-12-05 from the repositories, not from the product brief. Sources:

- `COSYplatform/data/course-family-matrix.json`, `curriculums/`, `roadmaps/`, `shared/js/auth-guard.js`
- `COSYmanuals/manuals/<lang>/<course>/<level>/`
- `COSYlanguages/js/data/languages.js`, `data/course-plan.json`
- `COSYdictionary/vocabulary/`, `COSYpractice/data/daily/`, `COSYtools/catalog.json`
- `COSYevents/data/sessions.json`, `COSYmagazine/content/issues/`, `COSYgames/games/index.json`, `COSYworld/data/languages/languages.json`

## Legend

| Code | Meaning |
| --- | --- |
| `P<n>` | Platform course is active and complete, with `n` lesson files. |
| `p<n>` | Platform course is hidden or not yet available; `n` lesson files exist. |
| `p0*` | Hidden course with no lesson files, but a curriculum/roadmap source exists. |
| `M<n>` | COSYmanuals has `n` derived course-manual pages for that course and level. |
| `G<n>` | Grammar track has `n` topic/generated pages for that level. |
| `V<n>` | Vocabulary track has `n` topic/generated pages for that level. |
| `C<n>` | Communication track has `n` topic/generated pages for that level. |
| `—` | Nothing found in that repository. |

A cell can contain both platform and manuals evidence, separated by `<br>`. `G`/`V`/`C` appear only on general-course rows because those tracks support the general course.

## 1. Product map

| Product line | Repositories | What the learner gets |
| --- | --- | --- |
| Teacher-led courses | COSYplatform, COSYmanuals, COSYtools, COSYdictionary, COSYpractice | Live 1:1/group lessons, lesson decks, manuals, reference tools, vocabulary and practice. |
| Speaking and daily use | COSYevents, COSYdictionary, COSYpractice, COSYlanguages | Speaking clubs, cinema/karaoke/discussion sessions, daily words, prompts and facts. |
| Magazine | COSYmagazine | Articles, long reads, podcast and issue archive. |
| Discovery and support | COSYlanguages, COSYgames, COSYworld, COSYstudio | Course catalogue, placement, games, immersion world and content tooling. |
| Retired | COSYplatform-source | Archived content factory; excluded from delivery counts. |

## 2. Taught-language headline

The product brief promises English, French and Russian at A1–C2 and Italian and Greek at A1–B1, with individual and group formats and six course types: general, spoken, relocation, exam, professional and travelling.

| Language | Promise | Platform active | Platform hidden | Manuals present | Group lessons | Verdict |
| --- | --- | ---: | ---: | ---: | --- | --- |
| English | A1–C2 | 23/36 | 4/36 | 27/36 | yes | Broadly complete. Relocation is written but hidden. |
| French | A1–C2 | 23/36 | 0/36 | 23/36 | yes | Complete except relocation. |
| Russian | A1–C2 | 7/36 | 12/36 | 19/36 | yes | Substantial content exists but is hidden in the platform. |
| Italian | A1–B1 | 3/18 | 0/18 | 3/18 | yes | General A1–B1 is live. Grammar, vocabulary, communication and derived general manuals exist for A1–B1; no other course types. |
| Greek | A1–B1 | 3/18 | 0/18 | 3/18 | no | General A1–B1 is live. Grammar, derived general manuals, vocabulary and communication exist for A1–B1; the other course types are missing; group lessons are off. |

Counts are course-level cells, not lessons. For English, the active 23/36 are general A1–C2, spoken A1–C2, exam B1–C2, professional B1–C2 and travelling A1–B1; relocation A2–C1 is hidden.

## 3. Core course matrix

Rows are the six product course types. Columns are CEFR levels. Each cell shows platform evidence and manuals evidence.

| Language | Course | A1 | A2 | B1 | B2 | C1 | C2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| English | General | P180<br>M4<br>G81<br>V118<br>C30 | P141<br>M4<br>G47<br>V56<br>C10 | P120<br>M4<br>G48<br>V74<br>C49 | P160<br>M4<br>G47<br>V63<br>C10 | P94<br>M4<br>G26<br>V47<br>C10 | P65<br>M4<br>G20<br>V27<br>C5 |
| English | Spoken | P49<br>M4 | P98<br>M4 | P306<br>M4 | P69<br>M4 | P75<br>M4 | P30<br>M4 |
| English | Relocation | — | p2<br>M4 | p2<br>M4 | p2<br>M4 | p1<br>M4 | — |
| English | Exam | — | — | P25<br>M4 | P25<br>M4 | P25<br>M4 | P25<br>M4 |
| English | Professional | — | — | P32<br>M4 | P32<br>M4 | P24<br>M4 | P24<br>M4 |
| English | Travelling | P20<br>M4 | P20<br>M4 | P20<br>M4 | — | — | — |
| French | General | P142<br>M4<br>G194<br>V100<br>C16 | P65<br>M4<br>G203<br>V33<br>C10 | P65<br>M4<br>G246<br>V29<br>C10 | P65<br>M4<br>G209<br>V28<br>C10 | P65<br>M4<br>G129<br>V16<br>C10 | P65<br>M4<br>G121<br>V13<br>C10 |
| French | Spoken | P30<br>M4 | P30<br>M4 | P30<br>M4 | P30<br>M4 | P30<br>M4 | P30<br>M4 |
| French | Exam | — | — | P25<br>M1 | P25<br>M1 | P25<br>M1 | P25<br>M1 |
| French | Professional | — | — | P24<br>M4 | P24<br>M4 | P24<br>M4 | P24<br>M4 |
| French | Travelling | P20<br>M4 | P20<br>M4 | P20<br>M4 | — | — | — |
| Russian | General | P142<br>M4<br>G115<br>V65<br>C12 | P65<br>M4<br>G55<br>V35<br>C10 | P65<br>M4<br>G47<br>V21<br>C10 | P65<br>M4<br>G36<br>V24<br>C10 | P65<br>M4<br>G28<br>V11<br>C11 | P65<br>M4<br>G20<br>V12<br>C11 |
| Russian | Spoken | p0*<br>M4 | p0*<br>M4 | P1<br>M4 | p0*<br>M4 | p0*<br>M4 | p0*<br>M4 |
| Russian | Professional | — | — | p0*<br>M4 | p0*<br>M4 | p0*<br>M4 | p0*<br>M4 |
| Russian | Travelling | p0*<br>M4 | p0*<br>M4 | p0*<br>M4 | — | — | — |
| Italian | General | P65<br>M4<br>G29<br>V56<br>C17 | P65<br>M4<br>G36<br>V32<br>C5 | P65<br>M4<br>G41<br>V23<br>C5 | p0 | p0 | p0 |
| Greek | General | P65<br>M4<br>G56<br>V51<br>C17 | P65<br>M4<br>G45<br>V18<br>C5 | P65<br>M4<br>G26<br>V5<br>C5 | p0 | p0 | p0 |
| Greek | Exam | — | — | — | — | p0<br>M4 | — |

Notes:

- English relocation has one or two lesson files per level (A2–C1) but the manifest hides it.
- Russian spoken, professional and travelling have curricula and derived manuals, but almost no built lesson decks; only Russian spoken B1 has one deck. This is a curriculum/manual library, not a publishable course yet.
- Italian A2/B1 and Greek A2 now have derived general manuals as well as live grammar, vocabulary and communication tracks. Italian B1 has 5 communication topics; Greek A2 has 5.
- Italian and Greek have no spoken, relocation, professional or travelling courses in the platform, and no derived manuals for them. Greek has one legacy exam C1 manual page, but no platform exam course.
- French exam manuals use one page per level (`M1`), not the four-page pattern used elsewhere.
- Cinema and vocabulary were removed from `FULL_MANIFEST` on 2026-12-06. Cinema remains a COSYevents format and vocabulary remains a COSYdictionary/COSYmanuals practice track. Grammar remains a practice track (`grammar-en-*` is hidden) and is not a standalone course.

### Manual track coverage

The platform lesson decks link to grammar topic pages, not only to the derived `M` manuals. This table shows the supporting tracks per level.

| Language | Level | Grammar topics | Vocabulary pages | Communication topics |
| --- | --- | ---: | ---: | ---: |
| English | A1 | 81 | 118 | 30 |
| English | A2 | 47 | 56 | 10 |
| English | B1 | 48 | 74 | 49 |
| English | B2 | 47 | 63 | 10 |
| English | C1 | 26 | 47 | 10 |
| English | C2 | 20 | 27 | 5 |
| French | A1 | 194 | 100 | 16 |
| French | A2 | 203 | 33 | 10 |
| French | B1 | 246 | 29 | 10 |
| French | B2 | 209 | 28 | 10 |
| French | C1 | 129 | 16 | 10 |
| French | C2 | 121 | 13 | 10 |
| Russian | A1 | 115 | 65 | 12 |
| Russian | A2 | 55 | 35 | 10 |
| Russian | B1 | 47 | 21 | 10 |
| Russian | B2 | 36 | 24 | 10 |
| Russian | C1 | 28 | 11 | 11 |
| Russian | C2 | 20 | 12 | 11 |
| Italian | A1 | 29 | 56 | 17 |
| Italian | A2 | 36 | 32 | 5 |
| Italian | B1 | 41 | 23 | 5 |
| Greek | A1 | 56 | 51 | 17 |
| Greek | A2 | 45 | 18 | 5 |
| Greek | B1 | 26 | 5 | 5 |

`Vocabulary pages` counts topic pages plus generated thematic pages. Zero means the track is absent, not that the level has no vocabulary at all.

## 4. Gap summary by course type

| Course type | English | French | Russian | Italian | Greek |
| --- | --- | --- | --- | --- | --- |
| General | Complete A1–C2; manuals A1–C2 | Complete A1–C2; manuals A1–C2 | Complete A1–C2; manuals A1–C2 | Platform A1–B1; grammar/vocabulary/communication and general manuals A1–B1 | Platform A1–B1; grammar and general manuals A1–B1; vocabulary/communication A1–A2; B1 vocabulary/communication missing |
| Spoken | Complete A1–C2; manuals A1–C2 | Complete A1–C2; manuals A1–C2 | Manuals A1–C2; platform only B1 (1 lesson); A1–A2/B2–C2 hidden | Missing | Missing |
| Relocation | Manuals A2–C1; platform hidden A2–C1 | Missing | Missing | Missing | Missing |
| Exam | Complete B1–C2; manuals B1–C2 | Complete B1–C2; manuals B1–C2 | Missing | Missing | Legacy C1 manual only; no platform course |
| Professional | Complete B1–C2; manuals B1–C2 | Complete B1–C2; manuals B1–C2 | Manuals B1–C2; platform hidden B1–C2 | Missing | Missing |
| Travelling | Complete A1–B1; manuals A1–B1 | Complete A1–B1; manuals A1–B1 | Manuals A1–B1; platform hidden A1–B1 | Missing | Missing |

## 5. Speaking clubs and events

Dedicated leveled speaking-club decks exist only for English. The other languages have event material, but it sits mostly in cinema, karaoke, quotes and discussion formats rather than a leveled speaking-club ladder.

| Language | Dedicated speaking clubs | All event sessions |
| --- | --- | ---: |
| English | A2 30, B1–B2 30, Basic 30, C1–C2 30 | 533 |
| French | — | 87 |
| Russian | — | 64 |
| Italian | — | 7 |
| Greek | — | 9 |
| Spanish | — | 5 |

All event sessions by language and level:

| Language | A1 | A2 | B1 | B1–B2 | B2 | C1 | C1–C2 | C2 | Other | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| English | 41 | 61 | 160 | 96 | 83 | 52 | 36 | 1 | 3 | 533 |
| French | 2 | 2 | 56 | 3 | 13 | 11 | 0 | 0 | 0 | 87 |
| Russian | 2 | 3 | 27 | 3 | 20 | 9 | 0 | 0 | 0 | 64 |
| Italian | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| Greek | 0 | 0 | 6 | 0 | 3 | 0 | 0 | 0 | 0 | 9 |
| Spanish | 0 | 0 | 4 | 1 | 0 | 0 | 0 | 0 | 0 | 5 |

`Other` covers combined bands such as A2–C1 and B2–C1.

## 6. Magazine coverage

| Language | Posts | Level bands present |
| --- | ---: | --- |
| English | 33 | A1 / A2, A1–C1, A2–B2, A2–C1, B1–B2, B1–C1, B1–C2 |
| French | 11 | A1 / A2, A2–C1, B1–B2 |
| Russian | 11 | A1 / A2, A2–C1, B1–B2 |
| Greek | 10 | A1 / A2, A2–B2, B1–B2 |
| Italian | 10 | A1 / A2, A2–B2, B1–B2 |
| German | 5 | A1 / A2 |
| Spanish | 5 | A1 / A2 |
| Portuguese | 5 | A1 / A2 |
| Armenian | 5 | A1 / A2 |
| Georgian | 5 | A1 / A2 |
| Bashkir | 5 | A1 / A2 |
| Breton | 5 | A1 / A2 |
| Chuvash | 5 | A1 / A2 |
| Tatar | 5 | A1 / A2 |

Counts exclude drafts; English has six additional drafts. The magazine covers all 14 languages, but English, French, Russian, Greek and Italian have the deepest catalogues. The nine self-study languages have five published posts each.

## 7. Self-study languages

These are the languages outside the five taught languages. They have vocabulary, daily prompts and magazine content, but no teacher-led course matrix.

| Language | Vocabulary levels (entries) | General manuals | Practice prompts | Tools | Games | Magazine | Verdict |
| --- | --- | --- | ---: | --- | ---: | ---: | --- |
| German | A1 851, A2 636, B1 133, B2 90, C1 68, C2 133 | A1–C1 | 92 | 3 (2 stable, 1 beta) | 12/18 | 5 | Strongest self-study language: A1–C1 manuals, 3 tools, 12 games. |
| Spanish | A1 691, A2 572, B1 104, B2 97, C1 66, C2 132 | A1–C1 | 93 | 2 (2 beta) | 12/18 | 5 | Strong vocabulary and manuals; games and tools are beta. |
| Portuguese | A1 682, A2 574, B1 74, B2 80, C1 77, C2 131 | A1–C1 | 92 | 2 (2 beta) | 3/18 | 5 | Good vocabulary and manuals; only 3 games. |
| Armenian | A1 555, A2 18, B1 3, B2 131, C1 90, C2 128 | A1, C1 | 90 | 2 (2 stub) | 1/18 | 5 | A2/B1 vocabulary gap; manuals jump A1 to C1; tools are stubs. |
| Georgian | A1 565, A2 19, B1 2, B2 133, C1 90, C2 126 | A1, C1 | 90 | 2 (2 stub) | 1/18 | 5 | A2/B1 vocabulary gap; manuals jump A1 to C1; tools are stubs. |
| Bashkir | A1 532, A2 19, B1 1, B2 129 | A1, B2 | 90 | 2 (2 stub) | 3/18 | 5 | A2/B1 vocabulary gap; manuals A1 and B2 only; tools are stubs. |
| Breton | A1 555, A2 17, B1 1, B2 144, C1 3 | A1–B2 | 90 | 2 (2 stub) | 2/18 | 5 | A2/B1 vocabulary gap; manuals A1–B2; only 2 games. |
| Chuvash | A1 603, A2 1 | — | 90 | 2 (2 stub) | 0/18 | 5 | Weakest: no general manual, A2 has one entry, no games. |
| Tatar | A1 530, A2 18, B2 126 | A1, B2 | 90 | 2 (2 stub) | 3/18 | 5 | A2/B1 vocabulary gap; manuals A1 and B2 only; tools are stubs. |

`Games` is the number of the 18 games that offer the language in their practice-language menu. It is not the number of translated data rows.

## 8. Daily elements

| Daily surface | Owner | Language coverage |
| --- | --- | --- |
| Word, verb, verb + preposition, phrasal verb, idiom | COSYdictionary | 14 languages; monthly calendars per language. |
| Speaking and writing prompts, Daily Challenge | COSYpractice | 14 languages; 90–170 prompts per language. |
| Fun fact and hub daily strip | COSYlanguages | 14 languages. |
| Cultural spotlights | COSYevents | Event-owned; language coverage is not yet normalized to the same 14-language matrix. |

This is the strongest cross-language layer in the ecosystem: the daily surfaces cover all 14 languages even where teacher-led courses do not.

## 9. Registry drift and source-of-truth conflicts

| Source | Claim | Actual state |
| --- | --- | --- |
| `COSYlanguages/js/data/languages.js` | Italian and Greek A1–B1 | Platform plan, manuals registry, homepage tabs, language pages and structured data now agree on Italian A1–B1 and Greek A1–B1. |
| `COSYmanuals/data/courses/courses.json` | Resolved on 2026-12-06 | The registry now matches the curriculum folders: `ba` A1/B2, `br` A1–B2, `de` A1–C1, `el` A1–B1, `es` A1–C1, `fr` general/spoken/exam/travelling/professional, `it` A1–B1, `pt` A1–C1, `tt` A1/B2. `tests/course-registry.test.mjs` fails if the registry drifts from `curriculums/{iso}/{course_type}/{level}.json`. |
| `COSYplatform/AGENTS.md` | “There is no A0 level and no A0 curriculum file anywhere; the entry band is A1” | Correct after the A0→A1 reclassification. A1 is the entry band and A1 curricula exist. |
| `COSYplatform/shared/js/auth-guard.js` | `general-en-a1-entry` has `"levels":["a1"]` | Resolved: the duplicate A1 token is gone. |
| `COSYdictionary/README.md` | `a1/, a1/` and `A1, A1` | Resolved: the duplicate level tokens are gone. |

These are documentation and registry defects, not missing content, but they make the matrix look inconsistent and will mislead the next content pass.

## 10. Live Supabase state

Checked on 2026-12-06. The catalog sync wrote `courses`, `lessons`, `course_lessons` and `lesson_student_content` with the service role; the checks below use the service role or the public anon key as noted.

| Check | Result | Meaning |
| --- | --- | --- |
| `courses` table | 107 rows total: 88 live manifest courses plus 19 legacy/hidden rows. Every live row has `total_lessons > 0`. | Regenerated on 2026-12-06 from `FULL_MANIFEST` plus `roadmaps/*.json` by `scripts/ingest_roadmaps.js --visible-only`. The 19 extra rows are hidden or unlisted courses; they are not part of the live catalog. |
| A0 rows | 0 rows. `general-en-a0` and `grammar-en-a0` were removed on 2026-12-06. | Production is A0-clean. The migration remains in `supabase/migrations/20261205000000_remove_a0_courses.sql` for local and staging databases. |
| `course_lessons` | 3,897 placements. Every live manifest course has at least one placement. | Populated on 2026-12-06 from the same visible roadmaps. |
| `lessons` | 3,860 unique lesson metadata rows. | Populated with the canonical `language:cefr:slug` ids. |
| `lesson_student_content` | 3,855 canonical student bodies. | Populated from roadmap `lessonFile` references with teacher notes stripped. |
| `lesson_content` | 8,152 rows; 0 A0-like lesson IDs. | Legacy lesson bodies were published on 2026-12-06. |
| `student_lesson_content` | 3,931 rows; 0 A0-like lesson IDs. | Legacy student-facing lesson bodies were published on 2026-12-06. |
| Italian and Greek courses | Italian 3 and Greek 3 live courses are present in `courses`. | Access, enrollment and granted-course joins can now find them. |
| `lessons` and `lesson_student_content` as anon | Permission denied; the policy references `teacher_languages`. | Expected for anonymous access. It still needs a signed-in student test before the lesson path is called healthy. |

The practical consequence: GitHub can be correct while the live site is not. Publishing a course needs three separate states to agree: manifest visibility, lesson bodies in Supabase, and the learner entitlement. The catalog sync now covers the manifest and roadmap metadata; grants remain manual.

The repeatable path is `.github/workflows/sync-course-catalog.yml`, which runs `node scripts/ingest_roadmaps.js --visible-only` and then `node scripts/verify-course-catalog.js`. The verifier checks live-course coverage, non-zero lesson counts, placement coverage, and the absence of A0 rows.

## 11. Priority recommendations

### P0 — publish what already exists

1. **Finish Russian before publishing it.** Russian spoken A1–C2, professional B1–C2 and travelling A1–B1 have curricula and derived manuals, but most lesson decks do not exist. Build the decks first, then seed Supabase while the manifest stays hidden, then flip the manifest. Do not treat the curricula as publishable courses.
2. **Close the remaining Greek manual gap.** Italian A1–B1 and Greek A1–B1 now have grammar, derived general manuals, vocabulary and communication shelves. Greek B1 has 5 vocabulary topics plus a 278-word/24-theme generated lexicon and 5 communication topics.
3. **Greek B1 is built.** The platform has a 13-unit / 65-lesson B1 curriculum; COSYmanuals has 26 grammar topics, 5 vocabulary topics, a 278-word generated lexicon and 5 communication topics. The follow-on work is practice and speaking-club integration.
4. **A0 rows removed from live Supabase.** `general-en-a0` and `grammar-en-a0` were deleted on 2026-12-06. A post-delete check found 0 A0 courses and 0 A0 lessons. The migration remains in `supabase/migrations/20261205000000_remove_a0_courses.sql` for local and staging databases.

### P1 — make the product model consistent

5. **Decide what `courses` is for.** Resolved on 2026-12-06: `FULL_MANIFEST` decides visibility, `roadmaps/*.json` supplies sequence and placement, and `courses` / `lessons` / `course_lessons` are derived from those sources by `scripts/ingest_roadmaps.js --visible-only`. Hidden or unlisted courses can remain as legacy rows, but they are not treated as live catalog entries.
6. **Single-source the level registry.** Partially resolved on 2026-12-06: `COSYmanuals/data/courses/courses.json` now matches the actual curriculum folders and `tests/course-registry.test.mjs` enforces it. Italian and Greek A1–B1 agree across the platform plan, manuals registry and language pages. The remaining work is to decide whether `COSYplatform/data/course-plan.json` should mirror the manifest exactly or stay a broader declared plan.
7. **Decide the scope of relocation, exam, professional and travelling.** English and French have them; Russian has content but hides it; Italian and Greek have none. Either build the missing tracks or state the course-type availability per language.
8. **Resolve Greek group lessons.** The commercial registry says Greek has no group lessons, while the product brief describes group formats. Either add the group product or correct the brief and the Greek page.

### P2 — fill the experience gaps

9. **Add beginner speaking clubs outside English.** Dedicated leveled clubs exist only for English. French, Russian, Italian, Greek and Spanish have event material, but not an A1/A2 speaking-club ladder.
10. **Fix self-study depth.** Chuvash has no general manual and almost no A2 vocabulary. Armenian, Georgian, Bashkir, Breton and Tatar have A2/B1 vocabulary gaps. Portuguese, Chuvash, Armenian, Georgian and Breton have very few games.
11. **Clean the A1/A1 and A0 leftovers.** The `a0-a2` redirect directory, duplicate `["a1","a1"]` tokens and stale “no A1 level” paragraphs are fixed. Add a CI check that fails on A0 content and on duplicate A1/A1 tokens.

## 12. What is already strong

- **English** is the reference implementation: 23 active platform courses, 27 manual course-levels, all six course types represented in the manuals (five active in the platform), A1–C2 general and spoken, and the only complete leveled speaking-club ladder.
- **French** is close behind: 23 active platform courses and 23 manual course-levels; only relocation is missing.
- **Italian and Greek are stronger than the first matrix pass showed.** Italian has grammar topics for A1–B1 (29/36/41), vocabulary pages (25/6/24) and communication topics (17/5/5); Greek has grammar topics for A1–B1 (56/45/26), vocabulary topics (23/4/5 plus a 278-word B1 generated lexicon) and communication topics (17/5/5). Derived general manuals are live for Italian A1–B1 and Greek A1–B1.
- **COSYdictionary** covers 14 languages and 37,656 vocabulary entries; **COSYpractice** has daily speaking and writing prompts in all 14; **COSYmagazine** publishes in all 14.
- **COSYtools** has 33 tools across 14 languages, 16 of them stable; **COSYgames** offers 18 games, with English, French, Russian, Greek and Italian offered in 15–17 games each.
- **COSYevents** has 705 sessions, but the depth is concentrated in English (533 sessions) and in B1–C2 material.

