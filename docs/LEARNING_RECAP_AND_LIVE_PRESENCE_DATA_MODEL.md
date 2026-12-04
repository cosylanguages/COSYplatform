# Learning recap, homework and live presence data model

This is the database slice behind the remaining cockpit surfaces: the student recap and homework
inbox, the founder live floor, and persisted classroom help. It is additive; no existing table,
policy or column changes.

Migrations:

| Migration | Tables | Read RPCs |
| --- | --- | --- |
| `20261202005000_classroom_live_presence.sql` | `classroom_sessions`, `classroom_presence` | `list_live_rooms()`, `list_session_participants()` |
| `20261202006000_lesson_recaps_homework.sql` | `lesson_recaps`, `homework_assignments` | `list_my_lesson_recaps()`, `list_my_homework()`, `list_my_learning_path()` |
| `20261202007000_classroom_help_history.sql` | `classroom_help_requests` | `list_session_help_requests()` |
| `20261202008000_teaching_sessions.sql` | `teaching_sessions` | `list_my_teaching_sessions()`, `next_teaching_session()`, `list_my_scheduled_sessions()` |

## Scheduled teaching sessions

`teaching_sessions` is the plan behind the teacher next-lesson hero and the student upcoming strip:
teacher, student, enrollment, course, lesson, room, `starts_at`, `duration_minutes`, `status`
(`scheduled`, `completed`, `cancelled`, `no_show`). `teacher_id` is stamped from `auth.uid()`.
A teacher may schedule only for a student they teach or an enrollment they can view; a student may
read their own sessions but cannot write one. `next_teaching_session()` returns the next scheduled
session for the teacher, and `list_my_scheduled_sessions()` returns the student's upcoming sessions.
The live `classroom_sessions` row is the room that was actually opened; this table is the plan.

## Live sessions and presence

`classroom_sessions` is one live room. `room_id` is the value the classroom already uses; `host_id`
is the teacher or founder who started it. A partial unique index allows one live session per room.
`last_heartbeat_at` is the liveness signal; `list_live_rooms()` ignores a session older than ten
minutes, so a crashed tab falls off the floor without a manual close.

`classroom_presence` is one row per person per session, with `role` (`teacher`, `student`, `founder`,
`observer`) and `status` (`active`, `left`, `removed`). `last_seen_at` moves on every heartbeat.
The live counts and the participant predicate ignore a row whose last heartbeat is older than two
minutes, so a crashed tab stops counting without a manual cleanup.

Writes go through SECURITY DEFINER RPCs:

- `start_classroom_session(room_id, course_id, lesson_id, lesson_title, provider, max_participants)`
- `join_classroom_session(room_id, role)`
- `heartbeat_classroom_session(session_id)`
- `leave_classroom_session(session_id)`
- `end_classroom_session(session_id)`

The host leaving ends the session and marks every active presence left. A different teacher cannot
end a room they do not host. `authenticated` has SELECT on both tables and no direct write grant.

`classroom.html` starts a PeerJS room for a teacher or founder when they launch a video call, records
the host when the room opens, and records a participant after the data channel connects. The page
heartbeats every minute and on return to a visible tab; `pagehide` attempts a leave, while the
heartbeat expiry remains the fallback for abrupt tab or browser termination. Tracking failures are
shown to the user but do not prevent the lesson from continuing. The founder live floor is read-only:
it does not expose a room link because the room key is required to join.

## Lesson recaps

`lesson_recaps` stores the end-of-class object the classroom already sends as a live packet:

- `covered`, `new_words`, `corrections` — JSON arrays;
- `skills` — JSON object keyed by `speaking`, `listening`, `reading`, `writing`, `vocabulary`,
  `grammar`;
- `homework_note`, `next_lesson_id`, `next_lesson_title`, `teacher_note`;
- `shared_at` — the student sees the row only when this is set;
- `enrollment_id`, `course_id`, `lesson_id`, `classroom_session_id`.

A teacher can create one recap per `(student, enrollment, lesson, session)`. A standalone recap
(no live session) is one per `(student, enrollment, lesson)`. `teacher_id` is stamped from
`auth.uid()`; the enrollment trigger fills `course_id` and rejects a foreign or inactive enrollment.

## Homework inbox

`homework_assignments` is the due/overdue/done object:

- `title`, `instructions`, `skill`, `due_at`, `status`;
- `status` is `assigned`, `submitted`, `reviewed`, `done` or `cancelled`;
- `student_note`, `feedback`, `completed_at`;
- optional `recap_id` and `submission_id` links.

A student may mark their own row `assigned`, `submitted` or `done` and write `student_note`; the
update guard refuses a title, due-date, skill or identity change. Marking `done` records
`completed_at`; undoing clears it. A teacher who can view the enrollment may assign and review.

`list_my_homework()` returns the inbox. The UI can derive due/overdue from `due_at` and `status`
without a second query.

## Learning path

`list_my_learning_path()` returns every enrollment with language, CEFR, course type, title, status and
validity, ordered A1 to C2. It is the A1 → A2 → B1 → B2 → C1 → C2 path without a new table.

## Classroom help history

`classroom_help_requests` stores one student request:

- `session_id`, `student_id`, `enrollment_id`, `course_id`, `room_id`;
- `message`, `context` (for example `{"slide": 5}`);
- `status` (`pending`, `acknowledged`, `resolved`, `cancelled`);
- `teacher_id`, `requested_at`, `acknowledged_at`, `resolved_at`.

`request_classroom_help()` is the student write. `acknowledge_classroom_help()` and
`resolve_classroom_help()` are the host or enrollment teacher's writes. A student may only cancel a
pending request. The update guard refuses a message rewrite, a student acknowledgement, or a teacher
cancelling.

## Integration still to do

The models are not yet called by the pages:

- `classroom.html` still sends the live help packet and the live recap note. It should call
  `start_classroom_session` / `join_classroom_session`, send a heartbeat, call
  `request_classroom_help` on the help button, and save the recap through `lesson_recaps`.
- `teacher.html` should call `next_teaching_session()` for the hero and
  `list_my_teaching_sessions()` for the week, instead of the demo `eventsByDay` list.
- `student.html` should render `list_my_scheduled_sessions()` in the upcoming strip,
  `list_my_lesson_recaps()` in a recap panel, `list_my_homework()` in a homework inbox, and
  `list_my_learning_path()` in the path view.
- `founder.html` should call `list_live_rooms()` for the live floor and `list_session_help_requests()`
  for the drill-down.
- `teacher.html` can use `list_session_help_requests()` for the persisted help history and
  `homework_assignments` for the review queue.

Until then, the live classroom and the dashboards keep working exactly as they do today.
