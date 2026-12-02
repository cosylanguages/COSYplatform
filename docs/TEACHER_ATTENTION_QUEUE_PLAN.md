# Teacher “Needs you” queue — production integration plan

Status: **implemented behind `?teacherAttention=1`; default off**. The production teacher dashboard
is unchanged for everyone else. Visual preview: `prototypes/teacher-attention-preview.html`.

The teacher dashboard already loads the data this queue needs. It shows percentages in “Class health”
and counts in “Teaching snapshot”, but no names. This slice adds the names without adding a query.

## 1. What it shows

Three rows, each linking to the existing section that explains it:

| Row | Source | Rule | Link |
| --- | --- | --- | --- |
| Submissions to review | `window.allTeacherSubmissions` | `status !== 'reviewed'` | `#student-roster-section` |
| Students gone quiet | `window.myStudentsProgressData` | last activity older than 14 days, or no activity | `#my-students-section` |
| Students below 60% | `window.myStudentsProgressData` | at least 10 answers, recent, accuracy below 60% | `#my-students-section` |

A student who is quiet is not also counted as low accuracy: the accuracy is stale. That keeps one
name in one row.

The all-clear state is a positive card, not an empty one: “Nothing needs you right now. Use the time
to prepare the next lesson.”

## 2. What it deliberately does not show

- **Missed sessions** — the dashboard has no persisted attendance table to count them from.
- **Open complaints** — the teacher can read their own reports, not the founder’s triage queue.
- **Slide position or completion** — the database stores neither.

Those are separate data decisions, not rendering work. The queue must not invent them.

## 3. Data flow

`refreshTeacherDashboardMetrics()` already runs when `lesson_progress` or `lesson_submissions`
finishes loading. The queue is mounted from that function:

```js
if (TEACHER_ATTENTION_ENABLED && window.CosyTeacherAttention) {
  window.CosyTeacherAttention.mount({
    container: document.getElementById('teacher-attention'),
    progressRows: window.myStudentsProgressData,
    submissions: window.allTeacherSubmissions,
    profilesMap: window.studentProfilesMap,
    studentLabel: studentLabelFor,
    now: Date.now()
  });
}
```

The module aggregates `lesson_progress` rows per student, so it does not matter that the teacher
table is per lesson. It prefers `student_profile` attached to the progress row, then
`window.studentProfilesMap`, then the short id.

## 4. Files

- `shared/js/teacher-attention.js` — `computeAttention`, `render`, `mount`.
- `shared/css/teacher-attention.css` — the queue styles.
- `teacher.html` — stylesheet link, script tag, `#teacher-attention` container, flag and mount hook.
- `shared/i18n/{en,fr,ru,it,el}.json` — fifteen `teacher.attention.*` keys.
- `tests/teacher-attention.test.js` — grouping, thresholds, quiet/low-accuracy separation, all-clear,
  mixed render, mount, and the static flag guard.
- `prototypes/teacher-attention-preview.html` — real module and stylesheet, sample data, mixed,
  all-clear and 360 px.

## 5. Review notes

The English copy is final enough to review. The French, Italian, Russian and Greek copy is written to
the catalogue pattern and needs a native read before the flag becomes the default.

The next candidate slices are the teacher next-lesson hero and the founder live floor. The founder
queue is the better second slice because it can reuse the same “named queue” component and the
existing access-request and moderation tables.
