# Prototypes

Three static surfaces, built to test the direction in
[`docs/CLASSROOM_UX_BRAINSTORM.md`](../docs/CLASSROOM_UX_BRAINSTORM.md). They are not wired to
Supabase, `auth-guard.js` or any production route.

| File | Surface | What it tests |
| --- | --- | --- |
| `student-home.html` | Student | one Continue hero, Today strip, focus mode, recap |
| `student-continue-preview.html` | Student | the real production continue band in resume, start, course and mobile states |
| `teacher-cockpit.html` | Teacher | named queue, prep card, live room, wrap-up |
| `teacher-attention-preview.html` | Teacher | the real production “Needs you” queue in mixed, all-clear and mobile states |
| `teacher-next-preview.html` | Teacher | the real production next-lesson hero in in-12-minutes, review-waiting, no-session and mobile states |
| `founder-ops.html` | Founder | live floor, capacity, queue, observer mode, audit trail |
| `founder-attention-preview.html` | Founder | the real production “Needs a founder” queue in mixed, all-clear and mobile states |
| `classroom-journey-preview.html` | Classroom | the real production lesson path in first, mid, last, phone, live teacher-control, live student-help, live teacher-alert, whiteboard-alert, stage-timer, teacher-wrap-up, student-recap-note, recap-ack, session-profile and breakout-control states |
| `media-check-preview.html` | Classroom | the real before-class media check: camera preview, microphone meter, device selectors, speaker test and the three join choices |
| `session-clock-preview.html` | Classroom | the real session clock: host controls, planned breaks, warnings and a student card that mirrors the broadcast |
| `breakout-panel-preview.html` | Classroom | the real breakout panel against a mock Jitsi adapter: create, auto-assign, move, close, held seats, return to room, visit/leave a room and the shared countdown |
| `live-sync-preview.html` | Classroom | teacher-authoritative page sync and the live student-answer feed, using the real live-answer module |

Run them from the repository root:

```bash
python3 -m http.server 12000
# /prototypes/student-home.html
# /prototypes/student-continue-preview.html
# /prototypes/teacher-cockpit.html
# /prototypes/teacher-attention-preview.html
# /prototypes/teacher-next-preview.html
# /prototypes/homework-preview.html
# /prototypes/founder-ops.html
# /prototypes/founder-attention-preview.html
# /prototypes/classroom-journey-preview.html
# /prototypes/session-clock-preview.html
# /prototypes/breakout-panel-preview.html
# /prototypes/live-sync-preview.html
```

`student-continue-preview.html`, `teacher-attention-preview.html`,
`teacher-next-preview.html`, `homework-preview.html`, `founder-attention-preview.html` and
`classroom-journey-preview.html` are different from the other
three: they load the real production modules and stylesheets with sample data. They are the visual
review pages for the production integrations described in
[`docs/STUDENT_CONTINUE_HERO_PLAN.md`](../docs/STUDENT_CONTINUE_HERO_PLAN.md),
[`docs/TEACHER_ATTENTION_QUEUE_PLAN.md`](../docs/TEACHER_ATTENTION_QUEUE_PLAN.md),
[`docs/FOUNDER_ATTENTION_QUEUE_PLAN.md`](../docs/FOUNDER_ATTENTION_QUEUE_PLAN.md) and
[`docs/CLASSROOM_JOURNEY_PLAN.md`](../docs/CLASSROOM_JOURNEY_PLAN.md) and
[`docs/HOMEWORK_PAGES.md`](../docs/HOMEWORK_PAGES.md).

The production surfaces are on by default now. Each keeps a `?name=0` query switch as the escape
hatch; `?teacherNext=1` also forces the demo schedule for review.

## i18n staging

The prototypes load the real [`shared/js/i18n.js`](../shared/js/i18n.js) with a local dictionary at
`prototypes/shared/i18n/en.json`. UI chrome carries `data-i18n` keys; sample lesson, person and room
data does not, because that text comes from the database on integration.

- `?ui=pseudo` renders the keyed chrome as `⟦proto.*⟧`, which is how a missing key is found.
- `?ui=fr` (and `ru`, `it`, `el`) falls back to English until a native review fills the locale file.
- `proto.*` is a staging namespace. On integration the keys move into `shared/i18n/<lang>.json`, the
  `window.COSY_BASE_PATH` shim is removed, and `prototypes/shared/` is deleted.

Do not copy the staging dictionary into `shared/i18n` without translating all five locales: the
`i18n-keys` test requires every locale to carry the same key set.
