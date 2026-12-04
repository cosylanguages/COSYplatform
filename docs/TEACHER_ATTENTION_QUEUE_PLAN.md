# Teacher “Needs you” queue — production integration plan

Status: **implemented and on by default; `?teacherAttention=0` is the off switch**. Visual preview:
`prototypes/teacher-attention-preview.html`.

The teacher dashboard loads progress and submissions for its named follow-up rows, and uses the
teacher-scoped homework policy to include overdue assignments.

## 1. What it shows

Five follow-up types, with direct links where the saved context allows:

| Row | Source | Rule | Link |
| --- | --- | --- | --- |
| Submissions to review | `window.allTeacherSubmissions` | `status !== 'reviewed'` | `#student-roster-section` |
| Students gone quiet | `window.myStudentsProgressData` | last activity older than 14 days, or no activity | `#my-students-section` |
| Students below 60% | `window.myStudentsProgressData` | at least 10 answers, recent, accuracy below 60% | `#my-students-section` |
| Overdue homework | `window.overdueTeacherAssignments` | `status = 'assigned'` and `due_at` is in the past | Exact student assignment when course and lesson context exist |
| Missed session | `window.teacherScheduleRows` | `status = 'no_show'` in the currently displayed schedule week | `#teacher-schedule-section` |

A student who is quiet is not also counted as low accuracy: the accuracy is stale. That keeps one
name in one row. Submitted, reviewed, done and cancelled assignments are not counted as overdue.

When all sources load and no items need attention, the queue shows a positive all-clear card, not an
empty one: “Nothing needs you right now. Use the time to prepare the next lesson.”

## 2. What it deliberately does not show

- **Missed sessions** — the dashboard has no persisted attendance table to count them from.
- **Open complaints** — the teacher can read their own reports, not the founder’s triage queue.
- **Slide position or completion** — the database stores neither.
- **Rescheduling** — this row is a review link only. It leaves the `no_show` record unchanged;
  rescheduling needs an explicit history relationship and action.

Those are separate data decisions, not rendering work. The queue must not invent them.

## 3. Data flow

`refreshTeacherDashboardMetrics()` runs when `lesson_progress` and `lesson_submissions` finish
loading. The assignment query runs alongside the submissions query; row-level security limits it to
assignments in the teacher’s enrollments (or the existing linked-student path for legacy rows). The
schedule RPC already returns teacher-scoped sessions; its normalized rows feed the missed-session
items without another query. Changing the displayed week refreshes those items. If an assignment or
schedule query fails, other attention rows remain visible with an explicit unavailable warning, and
the queue does not report an all-clear while either source is still loading. The queue is mounted
from the shared attention refresh:

```js
if (TEACHER_ATTENTION_ENABLED && window.CosyTeacherAttention) {
  window.CosyTeacherAttention.mount({
    container: document.getElementById('teacher-attention'),
    progressRows: window.myStudentsProgressData,
    submissions: window.allTeacherSubmissions,
    assignments: window.overdueTeacherAssignments,
    assignmentState: teacherAssignmentMetricsState,
    sessions: window.teacherScheduleRows,
    scheduleState: teacherScheduleMetricsState,
    profilesMap: window.studentProfilesMap,
    studentLabel: studentLabelFor,
    now: Date.now()
  });
}
```

The module aggregates `lesson_progress` rows per student, so it does not matter that the teacher
table is per lesson. It prefers `student_profile` attached to the progress row, then
`window.studentProfilesMap`, then the short id.

For teacher accounts, the student table also includes active linked students with no progress row,
labelled “No lesson activity yet.” Those display rows stay separate from
`window.myStudentsProgressData`, so progress KPIs and this queue count only recorded learning
activity. Founder views do not expand into an unbounded no-progress roster.

## 4. Files

- `shared/js/teacher-attention.js` — `computeAttention`, `render`, `mount`.
- `shared/css/teacher-attention.css` — the queue styles.
- `teacher.html` — stylesheet link, script tag, `#teacher-attention` container, flag and mount hook.
- `shared/i18n/{en,fr,ru,it,el}.json` — attention copy, including overdue-homework and unavailable states.
- `tests/teacher-attention.test.js` — grouping, thresholds, quiet/low-accuracy separation, missed
  session status and schedule links, loading/error states, all-clear, mixed render, mount, and the
  static flag guard.
- `prototypes/teacher-attention-preview.html` — real module and stylesheet, sample data, mixed,
  all-clear and 360 px.

## 5. Review notes

The English copy is final enough to review. The French, Italian, Russian and Greek copy is written to
the catalogue pattern and still needs a native read; the surface is on by default in the meantime.

The next candidate slices are the teacher next-lesson hero and the founder live floor. The founder
queue is the better second slice because it can reuse the same “named queue” component and the
existing access-request and moderation tables.
