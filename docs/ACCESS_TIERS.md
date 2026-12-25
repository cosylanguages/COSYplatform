# Access tiers: what stays open, what needs an account

This is the working inventory behind the "free for visitors, everything else behind a
student, teacher or founder account" decision. It records what the code and the database
allow today, then proposes the split.

Status: proposal. Nothing here is implemented yet except where it says "today".

## 1. How authentication works today

- One Supabase project (`iajkejcmoykubthlwfra`) serves COSYplatform, COSYevents and
  COSYmanuals, and the other sites use it for SSO and CMS editing (`docs/DATABASE.md`).
- One `profiles` table: `id`, `role` (`student` | `teacher` | `founder`), `display_name`,
  `language_access[]`, `course_level`, `ui_lang`, `hosted_sessions`, `enrolled_sessions`.
  A trigger on `auth.users` creates the row; a guard trigger keeps `role`,
  `language_access` and `course_level` founder-only.
- There is no sign-up. `login.html` calls `signInWithPassword` and nothing else; COSYevents
  signs in with an email one-time code. Accounts are created by the founder.
- Client gates: `shared/js/auth-guard.js` (`requireRole`, `getAuthAndProfile`, the grant and
  enrollment caches) and `shared/js/access-rules.js` (role normalisation and the
  "students go to their workspace" redirect).
- Server truth: 147 `create policy` statements over 35 public tables in
  `supabase/migrations/`.

## 2. What each role can reach in the database

| Role | Reachable | Not reachable |
|---|---|---|
| anon | `courses`, `course_lessons` and `lessons` **metadata** where `is_public_preview = true`; `course_preview` view; `cms_page_overrides` | lesson bodies, profiles, progress, everything else |
| student | own grants and enrollments, own `lesson_answers`, `lesson_progress`, `lesson_submissions`, `homework_assignments`, shared `lesson_recaps`, `daily_challenge_completions`, `study_events`, `vocabulary_lists`, `course_access_requests`, `user_blocks`, `moderation_reports`; `classroom_presence` and `classroom_help_requests`; own `teaching_sessions`; linked teachers' profiles | `lessons.body`, other students, courses without a grant |
| teacher | `lessons.body` for assigned languages, `lesson_protected` answer keys, `lesson_content`, linked students only (`teacher_students`, `teacher_student_enrollments`, `teacher_course_scopes`), their progress and submissions, `homework_assignments` and `lesson_recaps` they author, sessions they host, Studio drafts when `lesson_authors` grants authoring | students outside their scope, other languages, founder tables |
| founder | everything, plus role changes, grant lifecycle, teacher–student links, moderation triage, `admin_audit_log`, live floor (`list_live_rooms`), CMS overrides, `session_content` | — |

Two details worth fixing regardless of the tier decision:

- `20261031000000_lesson_answer_persistence.sql` grants `SELECT` on `lesson_answers` to
  `anon`. RLS still returns no rows, but the grant should not exist.
- The `student_lesson_content` policy treats `p.language_access IS NULL` as **all
  languages**. If null ever means "not assigned yet", that is a hole.

## 3. Pages today

### COSYplatform

| Page | Gate today | Gate for a visitor after this proposal |
|---|---|---|
| `index.html` (catalog) | redirects to `login.html` | open: catalog and course roadmaps |
| `hub.html` | login required, staff only | unchanged (staff tool) |
| `login.html` | public | unchanged |
| `profile.html` | login required | unchanged |
| `student.html` | `requireRole(['student','founder'])` | unchanged |
| `teacher.html` | `requireRole(['teacher','founder'])` | unchanged |
| `founder.html` | `requireRole(['founder'])` | unchanged |
| `classroom.html` | any authenticated role | unchanged |
| `homework.html` | authenticated | unchanged |
| `lesson-studio.html`, `studio-results.html` | teacher + founder | unchanged |
| `404.html` | public | unchanged |

### The rest of the ecosystem

| Site | Gate today |
|---|---|
| COSYlanguages (index, placement quiz, privacy) | public; `login.html` is the ecosystem sign-in |
| COSYevents (876 pages, localised landings, `account.html`) | public; account page shows passes |
| COSYmagazine (131 pages) | public; `editor.html` and the CMS need a founder session |
| COSYmanuals (4,866 pages), COSYgames, COSYtools, COSYpractice, COSYdictionary, COSYworld | public, no gate |

## 4. What is already public whether we like it or not

This is the finding that shapes the proposal. Three doors are open:

1. **Static content.** GitHub Pages serves the whole repository. The 3,593 deck files under
   `lessons/`, the 4,866 manual pages, the magazine issues and the `data/` JSON are all
   fetchable by URL with no session. `shared/js/lesson-resolver.js` even falls back to
   `fetch(lessonPath)` when the database has no row.
2. **Catalog metadata.** Every seeded row in `courses` has `is_public_preview = true`, and
   `anon` is granted `SELECT` on `courses`, `course_lessons`, `lessons` and
   `course_preview`. The database was built for a public catalog.
3. **CMS copy.** `cms_page_overrides` is readable by `anon`.

So the platform today is closed to prospects by a single redirect in `index.html`, while the
content behind it is readable by anyone who knows a path. The tier decision is therefore less
"what do we unlock" and more "which of these three doors do we close, and which do we make
official".

## 5. Proposed split

### Visitor, no account

| Surface | Why |
|---|---|
| COSYlanguages marketing, placement quiz, price calculator | top of funnel, already open |
| COSYevents calendar, past events, speaking clubs | already open; booking asks for an account at the last step |
| COSYmagazine issues, COSYmanuals reference pages, COSYgames, COSYtools, COSYdictionary | crawlable, and they are the reason people find the brand |
| Platform catalog: language, track, level, lesson titles, can-do objectives, duration, mode | exactly what `course_preview` already exposes |
| Course roadmap page (lesson list with published / taught-live / planned states) | the syllabus is the sales argument |
| First lesson of each course in full, plus a few slides of any other lesson | the decks are already fetchable; making it explicit costs nothing and is honest |
| Daily challenge, progress kept in `localStorage`, one CTA to create an account | the prompt banks are static JSON in `data/daily/` and `COSYpractice/data/daily/` |

### Student account

Enrollment-scoped lesson bodies, answers and progress, homework and submissions, recaps,
upcoming sessions, the teacher card, synced streaks, vocabulary lists, "Ask to join a
course", blocking and reporting, classroom participation.

### Teacher account

Roster and progress, submissions to review, recaps and homework authoring, schedule,
classroom hosting, Lesson Studio (authoring still needs the separate `lesson_authors` grant),
protected answer keys.

### Founder account

User and role management, grant and revocation lifecycle, teacher–student links, moderation
queue, audit log, live floor, CMS overrides.

## 6. Changes needed, in order

1. **Visitor state in `index.html`.** Stop redirecting anonymous visitors. Render the catalog
   with `role: 'visitor'`; keep the existing sign-in CTA; send lesson links to
   `login.html?redirect=…`; keep signed-in students going to `student.html`.
   *Done: `CosyAccess.catalogRoute` in `shared/js/access-rules.js` owns the decision and
   `tests/catalog-access.test.js` covers the visitor, student and staff paths.*
2. **Make `is_public_preview` a real switch.** Row level security already hides a
   `false` row from anon, but nothing read the flag, so it could not be used. The catalog now
   calls `hidden_course_ids()` (`20261208000000_public_catalog_switch.sql`), a
   security-definer function that returns ids only, and `CosyAccess.visibleCourses` drops
   those courses from a visitor's catalog and refuses their roadmap. `rls_policies.test.sql`
   proves the flag hides metadata from anon and still shows it to a granted student.
   *Caveat: the flag only reaches the 31 of 85 published courses that have a `courses` row.
   Run the roadmap ingest for the rest before relying on it as a per-course paywall.*
3. **Hygiene.** *Done for `lesson_answers`: the stray `anon` grant is revoked and the test now
   asserts the privilege is absent.* Still open: decide the meaning of
   `language_access IS NULL` and align the policies with it. Today `'{}'` means "no
   restriction" in `check_lesson_answer` but "no access" in the legacy
   `student_lesson_content` policy, which is a contradiction worth resolving before a new
   student hits it.
4. **Self-serve sign-up.** *Done, with password sign-up rather than OTP, because the
   existing sign-in form is password-based and a student needs a password to come back.*
   `signup.html` creates the account; the `handle_new_user` trigger writes the `student`
   profile with `language_access = '{}'` and no `course_level`, so the new account can read
   the catalog and nothing else. A session lands on `student.html`, which already carries the
   request panel and the founder queue behind it. A project with email confirmation on shows
   "check your email" and the link returns to `student.html`.

   Three things must be true in the hosted project before the page does anything: email
   sign-ups enabled, `https://<site>/student.html` in the redirect allowlist, and SMTP
   configured if confirmations are on. When sign-ups are closed the page says so instead of
   failing silently (`signup.errClosed`).

   The request panel now lists `public.courses` rows with `is_public_preview = true`, because
   a request row has a foreign key into that table. Before this, a new student could pick one
   of the 55 published courses with no `courses` row and get a raw `23503` from Postgres. The
   same read drops courses the founder hid, so the two switches agree. `rls_policies.test.sql`
   TC-36 and TC-37 hold the policy the panel depends on: a student with no grants reads
   exactly the public preview.
5. **Decide the deck question** (see below), because it decides whether step 1 is honest.

## 7. Open decisions

1. **Are the decks the free textbook, or the product?** Gating them today is cosmetic: the
   JSON is served statically. Either accept them as free and gate the teacher layer (answer
   keys and notes already live in `lesson_protected` and `lesson_notes`), or move `lessons/`
   out of the static site into a storage bucket with signed URLs. The first matches the
   "40% speaking" pitch and works with the current hosting.
2. **Do visitors get the daily challenge with local-only progress?** `daily_challenge_completions`
   is `authenticated`-only; `shared/js/student-daily.js` already has a local cache, so a
   guest path is a UI decision, not a schema one.
3. **Does the visitor catalog show courses marked `not_yet_available`?** Today
   `catalogIsPublished` hides them from everyone except the founder path.

## 8. How to verify the current behaviour

```bash
# anonymous cannot reach the catalog: index.html redirects to login.html
grep -n "if (!authState.authenticated)" index.html

# lesson bodies are gated in the database but reachable as static files
grep -n "Fallback static fetch" shared/js/lesson-resolver.js

# anon metadata grants
grep -n "GRANT SELECT ON public.courses" supabase/migrations/*.sql
```

SQL tests for the role boundaries live in `supabase/tests/`; `npm run check:workspace-schema`
and `npm run validate` cover the table definitions and the client rules.
