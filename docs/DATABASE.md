# Database & Schema Management

## Overview

The CosyLanguages ecosystem (`COSYplatform`, `COSYevents`, and `COSYmanuals`) shares a single Supabase backend project.

To maintain a strict single source of truth and eliminate schema drift across repositories, all database migrations are centralized in this repository (`COSYplatform`) within the [`supabase/migrations/`](../supabase/migrations/) directory.

## Applying Migrations

Apply every file in [`supabase/migrations/`](../supabase/migrations/) in filename order. The timestamp prefix is the order; do not apply only the older `0001`-`0005` files.

```bash
supabase db push
```

For a disposable test database:

```bash
supabase test db
```

The files under [`supabase/legacy-source/`](../supabase/legacy-source/) are historical. They document how the hosted project was first assembled and are **not** part of the migration chain. A fresh environment must not run them; the timestamped migrations already contain the current definitions.

## Workspace Baseline

`20261201000000_workspace_tables.sql` closes the gap between the pages and the migration chain. It adds the objects the teacher, student, founder and profile pages already use:

- `public.teacher_students` - teacher to student links. The founder portal's `Teacher–Student Links` section writes and removes them. A teacher sees no students until a link exists; COSYevents session bookings still need their own sync if they should create links.
- `public.lesson_progress` - per-student, per-lesson aggregates, maintained by a trigger on `public.lesson_answers`.
- `public.daily_challenge_completions` - one row per student, day, product selection and slot. Students write their own rows; linked teachers read them; the founder has full access. The student Today strip upserts on completion and deletes on undo, and the teacher dashboard shows today, seven-day activity and streak.
- `public.lesson_submissions` - essay and audio submissions, with teacher review fields.
- `public.lesson_authors` - founder-granted lesson authoring rights.
- `public.lesson_notes` - shared classroom notes and the `join_lesson_note` / `save_lesson_note` RPCs.
- `public.cms_page_overrides` - founder CMS overrides.
- `public.session_content` - COSYevents session notes and recordings.
- `public.profiles.hosted_sessions` / `enrolled_sessions` and the `auth.users` onboarding trigger.
- The private `submissions` storage bucket and its student/teacher/founder policies.

It also adds the profile policies the teacher and student workspaces need: a teacher can read a linked student's profile, a student can read a linked teacher's profile, and a user can update their own display name and UI language. A trigger keeps `role`, `language_access`, `course_level` and session assignments founder-only.

`public.can_author_lessons()` now checks `lesson_authors`, so a teacher needs an explicit founder grant to create Studio drafts or lesson media. If `lesson_authors` was empty when the migration ran, existing teachers were backfilled, preserving the earlier "every teacher can author" behaviour until the founder revokes a grant.

`20261201001000_legacy_lesson_content_compat.sql` adds the two compatibility tables the old resolver and publisher still use: `public.lesson_content` (full XML, teacher/founder only) and `public.student_lesson_content` (sanitised body, students included). `student_lesson_content` is read-only for `authenticated`; `lesson_content` is writable by authors (`can_author_lessons()`) because the legacy teacher creator still upserts it. The service role writes both. They do not grant access to canonical lessons.

## Entitlements

`public.access_grants` is the authoritative entitlement table for the canonical lesson tables (`lessons`, `lesson_student_content`, `lesson_protected`). A grant names a course and an optional validity window.

`public.profiles.language_access` and `course_level` are the older UI fields. The legacy `lesson_content` fallback still reads them, but they do not grant access to canonical lessons. New work should write `access_grants`, not widen `language_access`.

The founder portal mirrors a teacher's `language_access` into `teacher_languages` when the profile is saved, because canonical teacher lesson access reads `teacher_languages`. The migration backfills existing teacher assignments from `profiles.language_access`, and a wildcard `*` expands to every language the static manifest publishes. The table also carries a legacy `teacher_id` column, and the canonical policies honour it; the founder portal writes `user_id`, and `teacher.html` reads both columns. Student canonical access is granted per course from the founder portal's `Schedules & Course Access` panel. The panel writes `access_grants` with `user_id`/`student_id`, `course_id`/`course`, `valid_from`, and an optional `valid_until`; `granted_by` is stamped from `auth.uid()` by `access_grants_set_granted_by`, not trusted from the browser. Revoking stamps `revoked_at` and keeps the row for audit. `public.has_active_course_grant(course_id)` is the single date-window predicate used by lessons, student bodies, courses, placements and both Studio RPCs; `public.list_my_active_course_grants()` returns the signed-in student's active course ids for `CosyAuth.grantedCourseIds`. `profiles.language_access` and `course_level` alone still do not grant a course. The founder policy on `access_grants` is the write gate; `GRANT SELECT, INSERT, UPDATE` is the browser path, and `DELETE` is reserved for the service role. Revoking is an update: `20261201004000_access_grant_lifecycle.sql` adds `revoked_at`, `revoked_by` and `revoke_reason`, stamps the actor from `auth.uid()`, and excludes revoked rows from the active predicate and the student RPC. Clearing `revoked_at` reactivates the same row; the grant history is not deleted. `public.course_access_requests` is the student-initiated path: a student may insert a pending request for their own id, read their own requests and cancel a pending one; a founder sees and reviews all requests. `approve_course_access_request(request_id, valid_until)` closes the request and writes or reactivates the matching `access_grants` row in one transaction; `decline_course_access_request(request_id, note)` closes it without a grant. The review trigger stamps `reviewed_at`/`reviewed_by` from `auth.uid()`. The student catalog renders an `Ask to join a course` card and the learner's request list; the founder `Schedules & Course Access` panel renders the pending queue and calls the two RPCs.

`public.admin_audit_log` is the append-only record of founder actions that change access. `profiles_log_access_change` logs role, `language_access`, `course_level` and `hosted_sessions` changes; `teacher_students_log_change` logs link creation, status changes and deletion. Both triggers stamp `actor_id` from `auth.uid()` and store `before_state`/`after_state`; the browser has `SELECT` only, and the founder RLS policy is the read gate. The founder `Admin change log` panel renders the latest 50 entries and refreshes after a profile save or teacher-link change. Grants keep their own `granted_by`/`revoked_by`; the generic log does not duplicate them. A student update on `course_access_requests` is guarded: the only allowed transition is `pending -> cancelled`, and the trigger restores `request_id`, `student_id`, `course_id`, `note` and `created_at` and clears the review fields. A pending row cannot carry a reviewer.

`public.moderation_reports` is the reporting primitive. A reporter creates a report about a profile, lesson, room, message or magazine comment; the insert trigger forces `open` and clears the review fields. A reporter reads only their own reports; a founder reads and updates all of them. `priority` is generated from the category (`adult_teen_contact`, `self_harm` and `threat` are urgent), and a founder update to `triaged`, `resolved` or `dismissed` stamps the reviewer and time. `moderation_report.created` / `.triaged` / `.resolved` / `.dismissed` / `.open` are written to `admin_audit_log`.

`public.user_blocks` is the first community-safety primitive. A user inserts their own block, reads only their own rows, and can delete only their own row; a founder can read all rows but cannot edit someone else's block. `is_blocked_between(a,b)` treats a block as mutual for future room and message policies, and `i_blocked_user(b)` answers the blocker-side question. The student teacher card can create a block, and the student workspace lists the caller's blocks with an unblock action. A unique index on the unordered pair rejects the reciprocal duplicate. Block create and delete write `user_block.created` / `user_block.deleted` to `admin_audit_log`. The student catalog merges a granted course from `courses` when the static manifest lacks it, and an active grant overrides the coarse profile language/level filter.

`lessons.body` is read by the resolver for teachers and founders only. The ingest scripts do not populate it and the student `lessons` policy is row-level, so a populated `body` would be reachable through the REST API even though the row is metadata-only. Keep the column empty or sanitized, or move the teacher body to a separate teacher-only table before adding content; the resolver now refuses the `lessons` path for students.

## Content Publishing Policy

A lesson is published only when a roadmap lists it with a lessonFile. To publish a draft, add it to a roadmap.

## Shared Repositories

- **`COSYplatform`**: owns the canonical schema and the migration chain.
- **`COSYevents` & `COSYmanuals`**: must not maintain separate `schema.sql` files. They apply the migrations from this repository.
