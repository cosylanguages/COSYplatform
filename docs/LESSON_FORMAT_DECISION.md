# Lesson format: why there are two, which one wins, how to cut over

> **Outcome (2026-12-12):** lessons stay in GitHub and are not published to Supabase. All XML lessons were renamed to `.json` decks (PR #228); the `supersedes`/publisher opt-in and the cutover runbook described below were removed as obsolete. See `RENAME_PROGRESS_REKEY.sql` for server-side progress.

Status: decision + plan. Nothing in `lessons/` or the roadmaps has been moved yet.

## Why two formats exist

- **XML (`cosy-*` tags)** is the original authoring format: 456 lessons (spoken-en 443, spoken-fr 5,
  spoken-ru 4, and one each in discussion-en, english-b2, english-c1, introductory). Each file is one
  lesson: `cosy-lesson` > `cosy-slide` > instruction / blockquote / a few widgets.
- **JSON decks** came later with the curriculum model: 3,487 decks. Same shape (lesson > slides >
  elements) but typed, with room for can-do, unit, theme, grammar ids and teacher notes.
- Nobody retired the XML, so the roadmaps still point at both (`docs/ROADMAP_DECK_AUDIT.md`: 1708 JSON,
  455 `.xml`), and every page carries two renderers.

## Decision: JSON deck is the one format

A lesson is an ordered list of cards; a card is an ordered list of typed blocks. That is also how
Skyeng and Edvibe present lessons (a card list beside the lesson, blocks such as vocabulary, dialogue,
exercise and games inside each card), and it is what lets a block be edited, reordered, translated and
audited one at a time.

| | XML | JSON deck |
|---|---|---|
| typed blocks (wordlist, wheel, choose-card, lead-in...) | no, free-form tags | yes, `elements[].type` |
| metadata (can-do, unit, theme, grammar ids) | none | yes |
| teacher notes, answer keys kept apart from student body | by tag removal | by key removal, same contract |
| audits (can-do, coverage, recycling, language identity) | cannot see it | yes |
| one renderer per page | no (two) | yes |
| studio / editor can open it | no | yes |

## What was measured (trial on a throwaway copy)

`scripts/xml-lesson-to-json.py` converts all 456 files with character-exact text parity.
Placing the converted copies beside the XML:

- `npm run check:content`, `npm run check:languages`, roadmap audit: unchanged.
- `tests/platform-stats.test.js` fails until the committed stats are regenerated (lesson counts grow).
- 3 of the 456 target names already exist as hand-built JSON: `english-b2/relaxation-and-hygge`,
  `english-c1/opposites-attract`, `introductory/introductory-b1`. The converter used to overwrite
  them silently. It now skips and reports (exit code 2); `--force` is explicit.
- Those same three, plus `discussion-en/4-day-work-week`, are the only XML files with widgets
  (`cosy-vocabulary`, `cosy-record`, quiz tags). The first three already have a hand-built interactive
  JSON version. `4-day-work-week` had a vocabulary list and a voice-recording task; the converter now
  maps them to `vocab-cards` and `record` blocks. The `record` block keeps the XML page's saved-field key
  (`slide_1_cosy-record_1`), so a recording a student already submitted stays attached. Student pages draw
  the real recorder; classroom and teacher pages show a display-only "Voice task" note.

## Why the cutover is not a rename

Progress is keyed by the lesson path string. `lesson_id` in the taught-lesson rows
(`tests/student-taught-lessons.test.js`), saved answers (`cosy_ans_<path>`), the roadmap entries and the
Supabase tables `lessons`, `lesson_student_content` and `lesson_content` all use the `.xml` path.
Renaming 455 roadmap entries to `.json` would orphan every "taught" mark and every saved answer, and
students would lose access to lessons they were already given.

**Plan: keep the id, change the body.** The path stays the lesson's id; what is stored under it becomes
a JSON deck.

1. Loaders choose the parser from the content (`<` means XML, otherwise JSON), not from the file
   extension. Today `classroom.html`, `student.html` and `teacher.html` each test
   `lessonPath.endsWith('.xml')`. This is backward compatible and has to ship first.
2. Convert with `python3 scripts/xml-lesson-to-json.py --beside`. It never overwrites (the 3 name clashes are
   skipped and reported) and stamps each deck `"supersedes": "lessons/<course>/<name>.xml"`.
3. (done in the converter) widgets of `discussion-en/4-day-work-week` map to `vocab-cards` and `record`.
4. Publish. `scripts/publish_to_supabase.js` now stores a stamped deck's body under the XML lesson's own id
   (`findSupersedingDeck`): same `lesson_id`, same level and language, JSON body, sanitised as JSON for
   students. A deck without the stamp is ignored, so the 3 hand-built clashes are unaffected, and a deck
   whose id or level differs from the XML's is refused. Needs the Supabase service key, so an owner runs it.
   Verify one course end to end (teacher, student, saved answers, taught marks) before the rest.
5. Regenerate platform stats; author can-do / unit / theme / grammar ids per course (conversion is the
   floor, not the finish line).
6. Only when step 4 is verified for every course: retire the `cosy-*` renderers and the XML files, and
   rename ids in one migration that also rewrites the progress tables.

The look is already shared: `shared/js/lesson-skin.js` styles XML and JSON lessons the same way, so
learners see no difference while this happens.
