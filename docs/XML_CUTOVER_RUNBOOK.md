# XML → JSON deck cutover: first-course runbook (`spoken-fr`, 5 lessons)

> **Superseded (2026-12-12):** lessons are no longer published to Supabase; they live in GitHub only and the `publish-content` workflow was removed. The publish steps below are kept for history and no longer apply.

Background and reasoning: `LESSON_FORMAT_DECISION.md`. The lesson path stays the id; only the stored body becomes a JSON deck, so progress, saved answers, roadmap entries and taught marks keep working.

This was rehearsed on a scratch copy of the repo. Rehearsal results:
- Converter wrote 5 decks, 0 failed, 0 skipped, exit 0.
- `publish_to_supabase.js --dry-run` output was identical with and without the 5 decks (they are recognised as twins, not extra drafts, so the prune figure does not change).
- `findSupersedingDeck` resolved all 5 XML ids to their `.json` twin (8 slides each).
- Nothing was run against the real Supabase.

## Steps

1. **Branch and install**: `git switch lesson-ui-skyeng-rework && npm install --ignore-scripts`
2. **Convert (beside, never overwrite)**:
   `python3 scripts/xml-lesson-to-json.py --convert lessons/spoken-fr/*.xml --beside`
   Expect 5 written, 0 skipped, exit 0. Exit 2 means a target already existed; read the report, do not use `--force` unless you mean to replace that file.
3. **Review** the 5 `lessons/spoken-fr/*.json` files (each has `"supersedes": "lessons/spoken-fr/<name>.xml"`). Open each in the lesson studio preview or classroom.
4. **Checks**: `npm run check:content && npm run check:languages && node --test`
   Known pre-existing failures: 3 (`a session with only a date label and a time still parses`, `course-daily`, `student-daily.render`). `tests/platform-stats` needs step 7 first.
5. **Dry run (no credentials)**: `node scripts/publish_to_supabase.js --dry-run`. Compare to a dry run on `main`: "Draft lessons skipped" and "Rows that would be pruned" must be equal.
6. **Publish (an owner only)**, with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set: `node scripts/publish_to_supabase.js`
   Do not add `--prune` for this rollout. The rows keep their `.xml` ids; only the body is the JSON deck.
7. **Stats**: `npm run stats:build` and commit the regenerated stats with the 5 decks.
8. **Verify end to end** on the live site with the 5 lessons: teacher opens one and sees the new skin; student opens it and an answer saved before the cutover (`cosy_ans_<path>`) is still there; a lesson already marked taught is still marked; the record widget appears where the XML had one.
9. **Rollback**: delete the 5 `.json` twins (or remove their `supersedes` line) and re-run step 6; the publisher then stores the XML body again under the same ids.

## Then the next courses
Repeat with `lessons/spoken-ru/*.xml`, then the four single files, then `spoken-en` in batches. The 3 hand-built clashes (`english-b2/relaxation-and-hygge`, `english-c1/opposites-attract`, `introductory/introductory-b1`) are unstamped and are never taken over.
