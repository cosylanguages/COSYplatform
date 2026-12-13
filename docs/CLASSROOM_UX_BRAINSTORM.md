# Classroom and dashboard UX — design note

Status: **proposal for the full cockpit direction**. Three static prototypes exist:
`prototypes/teacher-cockpit.html`, `prototypes/student-home.html` and
`prototypes/founder-ops.html`. Four production slices are implemented and on by default: the student
continue band (`?studentContinue=0` off), the teacher “Needs you” queue (`?teacherAttention=0` off),
the founder “Needs a founder” queue (`?founderAttention=0` off) and the classroom lesson path
(`?classroomJourney=0` off, with teacher stage jumps, a student Need help button, a teacher help badge
and a whiteboard help pill). The rest of the
direction has not changed a production page. Their visual
previews are `prototypes/student-continue-preview.html`,
`prototypes/teacher-attention-preview.html`, `prototypes/founder-attention-preview.html` and
`prototypes/classroom-journey-preview.html`.

The benchmark set is Skyeng, ProgressMe, Edvibe and Preply. The question is not "what
features are missing" — the repository already holds whiteboards, WebRTC, breakouts,
Lesson Studio, studio games, daily streaks, dictionary and verb tools. The question is
why the surfaces feel like inventories of capabilities rather than places to do a job.

## 1. Current state (measured)

| Surface | Current shape | What is missing |
|---|---|---|
| `student.html` | Student workspace: course products, assigned teacher, "lessons practised 0", course-access request, report and block | No "continue", no next lesson, no daily reason to return. It reads as a catalogue and an account page. |
| `teacher.html` | "At a glance", "Class health" percentage bars, "Quick actions", student progress table, daily challenges, assignments, class notes | The health card shows percentages with no names behind them. Quick actions are static tiles. There is no next-lesson hero and no prep path. |
| `founder.html` | Stats, Schedules & Course Access, access requests, admin change log, moderation reports, user admin, teacher–student links, language spaces | A stack of forms. No live operations view, no trend, no drill-down from a number to the person who explains it. |
| `classroom.html` | One room, role chip, mode toggles, tab bar (Chat/Timer/Dictionary/Verbs/Notes/Prompts), video column, lesson/whiteboard stage, breakouts | Both roles receive the same chrome. Tools sit in a fixed tab bar regardless of lesson stage. Role is switched with `switchRole()`. |

The design tokens already carry a role accent per surface: `--cosy-platform-student`
(burnt orange), `--cosy-platform-teacher` (sage), `--cosy-platform-founder` (navy).
The visual family exists. What is missing is the information architecture.

## 2. The organising idea

Three cockpits around one shared lesson object.

A lesson is a state machine, not a page:

```
scheduled -> pre-brief -> lobby -> live -> wrap-up -> review -> next
```

- The student asks: *what do I do now?*
- The teacher asks: *what needs my attention now?*
- The founder asks: *what is stuck, and who is at risk?*

The same object is shown at three depths. This is the smallest change that makes all
three surfaces feel designed, because it removes the need for each page to invent its
own notion of "current lesson", "next step" and "progress".

## 3. Principles

1. **Role is a different cockpit, not a shared page with hidden buttons.** Different
   roles need different information architecture. CSS gating is not a design.
2. **One screen, one job.** Teacher: orchestrate. Student: do. Founder: see and unblock.
3. **Time is the spine.** Before, during and after a lesson are three screens, and the
   transition between them is one click.
4. **A tool appears where the job is.** A capability that only exists as a tab is a
   capability nobody uses.
5. **Names, not percentages.** Every aggregate must open the list of people behind it.
6. **The stage wins.** In the classroom, content gets the space and chrome gets out of
   the way. Student layout is phone-first; teacher and founder layouts are desktop-first.
7. **Learning must be visible.** Progress, mastery, streak and next step are product
   objects, not decoration.

## 4. Shared model (build once)

### 4.1 Lesson state machine

One authoritative state per lesson, consumed by all three cockpits:

| State | Student sees | Teacher sees | Founder sees |
|---|---|---|---|
| `scheduled` | Next lesson, date, prep | Today rail, prep card | Capacity and demand |
| `pre-brief` | What we will cover | Plan, materials, last recap | — |
| `lobby` | Join button, device check | Roster forming, join links | Room live, attendance |
| `live` | Focus mode | Director's console | Read-only observer |
| `wrap-up` | Recap, homework, next lesson | Note, homework, capture | Lesson record |
| `review` | Homework status | Review queue, corrections | Quality signals |
| `next` | Continue hero | Next prep suggestion | Retention |

### 4.2 Presence

One roster object: identity, role, mic, camera, hand, answer state, idle time,
connection state. The teacher sees the full roster; the student sees themselves and the
teacher; the founder sees counts and can open a read-only roster.

### 4.3 Recap

Generated at wrap-up, shared with the student, visible to the founder:

- what was covered;
- new words and corrections;
- homework assigned;
- next lesson;
- optional teacher note.

This is the object that closes the loop between the live room and the dashboard. It is
also the highest-leverage missing feature: it makes a lesson feel finished.

### 4.4 Inbox

Messages, homework, review requests, access decisions and moderation outcomes in one
place, filtered by role. The bell is the same component everywhere.

## 5. Student

### 5.1 Dashboard — "My learning home"

```
+--------------------------------------------------------------+
|  Good evening, Mina.                        flame 6-day streak |
+--------------------------------------------------------------+
|  CONTINUE                                                     |
|  Italian B1 / Unit 3 / Lesson 4                               |
|  "Raccontare un episodio"            12 min / 68% complete    |
|  [ Resume lesson ]   [ See what's next ]                      |
+-------------------------------+------------------------------+
|  TODAY (3 small things)       |  YOUR TEACHER                |
|  [ ] 5 words due for review   |  Giulia / next Tue 18:00     |
|  [ ] Daily challenge (2 min)  |  "Great progress on past..." |
|  [x] Lesson with Giulia 18:00 |  [ Message ] [ Notes ]       |
+-------------------------------+------------------------------+
|  SKILLS            speaking ####.  listening ###..            |
|                    reading  #####  writing   ##...            |
|                    vocab    ####.  grammar   ###..            |
+--------------------------------------------------------------+
|  HOMEWORK INBOX     2 due / 1 overdue / 4 done this week      |
|  - Write a 60-word message        due tomorrow   [ Open ]     |
|  - Listening: market dialogue     overdue 2d     [ Open ]     |
+--------------------------------------------------------------+
|  YOUR PATH   A1 ok -- A2 ok -- B1 now -------- B2 ---- C1     |
+--------------------------------------------------------------+
```

Rules:

- One hero "Continue". Course products move to a header switcher.
- The Today strip is the retention engine, built on `student-daily.js` and the existing
  streak storage.
- Skill rings replace the single "lessons practised" counter.
- The teacher card carries the last shared note, because the human relationship is the
  product.
- The path makes a long course legible.

### 5.2 Classroom — "Focus mode"

```
+--------------------------------------------------------------+
|  Lesson 4 / Raccontare un episodio        timer 18:42  hand  |
+--------------------------------------------------------------+
|                                                              |
|                 [ LESSON STAGE / WHITEBOARD ]                |
|                                                              |
|         slide 4 of 10   ####..................               |
|                                                              |
+--------------------------------------------------------------+
|  mic  cam  hand  react  chat  notes  word  verbs  stuck      |
+--------------------------------------------------------------+
```

Rules:

- A personal toolbar, not the teacher's tool inventory.
- "Stuck" sends a private signal to the teacher instead of forcing an interruption.
- Notes auto-capture new words and corrections, with "save to my vocabulary".
- End-of-lesson recap is a first-class screen, not a toast.
- Phone layout keeps the stage and collapses video to a strip.

## 6. Teacher

### 6.1 Dashboard — "Teaching cockpit"

```
+--------------------------------------------------------------+
|  Next: Mina / Italian B1 / in 12 min      [ Start classroom ] |
+--------------------------------------------------------------+
|  TODAY                                                        |
|  17:30  Marco     live now        [ Join ]                    |
|  18:00  Mina      prep ready      [ Open plan ]               |
|  19:00  Group A3  3 students      [ Open room ]               |
+--------------------------------------------------------------+
|  NEEDS YOU (4)                                                |
|  - 2 submissions to review          [ Review queue ]          |
|  - Sara has not practised in 9 days [ Nudge ]                 |
|  - Marco missed Tuesday             [ Reschedule ]            |
|  - 1 concern awaiting triage        [ Open ]                  |
+--------------------------------------------------------------+
|  STUDENTS                                                     |
|  +------------+ +------------+ +------------+                 |
|  | Mina       | | Marco      | | Sara       |                 |
|  | B1 / 68%   | | A2 / 41%   | | A2 / quiet |                 |
|  | streak 6   | | 2 overdue  | | 9d idle    |                 |
|  | next: past | | next: food | | next: ...  |                 |
|  | [ Open ]   | | [ Open ]   | | [ Open ]   |                 |
|  +------------+ +------------+ +------------+                 |
+--------------------------------------------------------------+
|  PREP FOR NEXT LESSON                                         |
|  Suggested: Lesson 4 (past tense) / materials ready           |
|  Why: Mina scored 2/5 on narration last time                  |
|  [ Preview deck ] [ Edit in Studio ] [ Assign homework ]      |
+--------------------------------------------------------------+
```

Rules:

- "Needs you" replaces percentage-only health cards. A percentage is not an action.
- Student cards carry a next step, not only a score.
- The prep card connects the dashboard to Lesson Studio and the lesson generators.
- Quick actions become a command palette (`Ctrl/Cmd-K`).
- The review queue stays visible; grading is the recurring job.

### 6.2 Classroom — "Director's console"

```
+---------------+--------------------------------+--------------+
| ROSTER        |  STAGE: LESSON / BOARD         |  NOW         |
| (o) Mina mic  |                                |  Stage 4/10  |
| (o) Marco hand|   [ slide / whiteboard ]       |  Activity:   |
| ( ) Sara warn |                                |  gap-fill    |
|   idle 3 min  |                                |              |
|               |                                |  Answers 2/3 |
|               |                                |  ok Mina     |
|               |                                |  .. Marco    |
|               |                                |  ! Sara      |
+---------------+--------------------------------+--------------+
|  [ prev ] [ start activity ] [ lock board ] [ push breakout ]  |
|  [ spotlight ] [ mute all ] [ capture moment ] [ wrap up ]     |
+----------------------------------------------------------------+
```

Rules:

- Roster with state, not only video tiles.
- The right panel is contextual: live answers on a grammar slide, a timer and
  speaking turns during speaking, a correction log during review.
- "Capture moment" saves the board or a screenshot into the student record.
- "Wrap up" generates the recap, assigns homework and writes the lesson note.
- Role comes from auth. A "preview as student" mode may exist, but it is explicit and
  read-only.

## 7. Founder

### 7.1 Dashboard — "Operations tower"

```
+--------------------------------------------------------------+
|  LIVE NOW     6 rooms / 5 teachers / 1 student waiting        |
|               ! 1 room dropped / 2 requests pending           |
+--------------------------------------------------------------+
|  THIS WEEK                                                    |
|  Active students 128 up 7   Lessons 214 up 12  Retention 81%  |
|  Utilisation 64%            No-shows 3.1%      NPS 62         |
+--------------------------------------------------------------+
|  SUPPLY / DEMAND            Mon Tue Wed Thu Fri Sat Sun       |
|  Italian B1  #######..   demand high, 1 teacher free          |
|  English A2  ####.....   capacity fine                       |
|  Greek A1    ##.......   demand low, 2 teachers idle          |
+--------------------------------------------------------------+
|  QUALITY WATCH                                                |
|  - Teacher response time > 24h: 2                             |
|  - Students with no lesson in 14 days: 11  [ List ]           |
|  - Moderation queue: 1 urgent  [ Open ]                       |
|  - Access requests: 2 pending  [ Review ]                     |
+--------------------------------------------------------------+
|  AUDIT / SAFEGUARDING       latest 50 / filter by actor       |
+--------------------------------------------------------------+
```

Rules:

- Live operations first, admin forms second.
- Every number opens the list that explains it.
- Supply and demand by language, level and time is the Preply lesson: a school lives or
  dies on matching teacher capacity to learner demand.
- Safeguarding and access queues are elevated, not buried.
- Founder classroom access is read-only observer mode: roster and stage, no controls.

## 8. Tool placement

A tool appears where the job is, not where the code lives.

| Tool | Owner | Where it surfaces |
|---|---|---|
| Daily challenges / streak (`student-daily.js`) | Student | Today strip, weekly recap, teacher student card |
| Dictionary (`vocab-resolver`) | Student | Inline on a word in the stage; saved to "my words" |
| Irregular verbs (`irregular-verbs.js`) | Student | Contextual, only when the lesson uses a past form |
| Notes | Student | Auto-captured corrections; becomes the recap |
| Whiteboard (`whiteboard-core`) | Both | Stage, with teacher lock/clear; student draw-only when allowed |
| Lesson Studio (`lesson-studio.js`) | Teacher | Prep card and "edit this lesson" from the live room |
| Lesson catalog / roadmap | Teacher | Assign and preview, not a separate destination |
| Breakouts / group mode | Teacher | Director's console, gated by real role |
| Assignments / review queue | Teacher | "Needs you" card and student card |
| Class notes | Teacher | Post-lesson wrap-up, shared to student |
| Access grants / requests | Founder | Ops tower and the student "ask to join" card |
| Moderation / blocks | Founder and student | Elevated queue; student sees report status |
| Audit log | Founder | Drill-down from a change, not a raw table |
| Language spaces | Founder | Capacity view, not twelve static cards |

## 9. Component inventory

Reuse the existing tokens in `shared/css/tokens.css`; do not introduce a second palette.

- `role-shell`: page frame with the role accent, header and content width.
- `next-action-hero`: one primary action with context and time.
- `today-rail`: vertical timeline of sessions with status.
- `needs-you-card`: count plus the names behind it.
- `student-card`: goal, level, progress, streak, flag, next step.
- `skill-ring`: six-skill mastery display.
- `path-track`: level progression.
- `status-pill`: scheduled, live, waiting, idle, overdue, resolved.
- `roster-row`: identity plus mic/cam/hand/idle/connection state.
- `context-panel`: the right-hand panel that follows the lesson stage.
- `recap-card`: covered, words, corrections, homework, next lesson.
- `metric-tile`: number, delta, and a link to its list.
- `empty-state`: explains what will appear and why.
- `command-palette`: teacher quick actions.

All components must work at 360 px, 768 px and 1280 px, and must survive the existing
i18n path. No hard-coded English inside a shared component.

## 10. Phases

| Phase | Scope | Exit criterion |
|---|---|---|
| 0 | Role shells, shared lesson state, inbox skeleton | All three pages can render the same lesson state without disagreeing |
| 1 | Student "Continue" home and end-of-lesson recap | A student can resume, finish a lesson and see a recap without visiting the catalogue |
| 2 | Teacher cockpit: today rail, needs-you, student cards, prep card | A teacher can start the next lesson from the dashboard in one click |
| 3 | Classroom role consoles: roster, contextual panel, wrap-up | The teacher and student see different, task-shaped rooms |
| 4 | Founder ops tower: live, supply/demand, drill-down | Every aggregate opens its list; a founder can see live rooms |
| 5 | Quality and retention analytics, observer mode | The Preply layer, after the basics are real |

Phase 0 is the only phase that touches shared code. Phases 1–4 can be delivered one
surface at a time.

## 11. Non-goals

- No marketplace, bidding or commission model. Preply contributes the quality and
  retention lens, not its business model.
- No second design system.
- No new database table in this note. The lesson state machine may be derived from
  existing enrollments, grants, progress and session rows; if it needs persistence, it
  gets its own migration note.
- No change to lesson content or deck format.
- No gamification on the stage. Streaks belong in the Today strip.

## 12. Risks and open decisions

1. **Role gating.** `switchRole()` in `classroom.html` must not remain the source of
   truth for permissions. Decide whether "preview as student" is a supported mode.
2. **Founder observer mode.** Decide whether a founder joins silently by default or is
   announced. Safeguarding policy should decide, not UI convenience.
3. **Lesson state storage.** Derive from existing rows or add a `lesson_sessions` table?
   Answer before Phase 0 code.
4. **Analytics source.** Retention, utilisation and response time need definitions
   before they are drawn. Define each metric in `docs/` first.
5. **Mobile scope.** Student is phone-first; teacher and founder are desktop-first.
   Confirm before layout work.
6. **i18n.** The founder page already uses `CosyI18n`; new components must follow it.

## 13. Prototypes

Two static artefacts are built. Both are unlinked from the application, use
`shared/css/tokens.css`, and load no Supabase client.

### 13.1 Teacher cockpit — `prototypes/teacher-cockpit.html`

What it proves:

- the dashboard reads as a cockpit rather than an admin summary;
- "Needs you" carries names, not only percentages;
- student cards carry a next step;
- the prep card connects to Lesson Studio and the lesson generators;
- "Start classroom" moves to a task-shaped live room with a roster, a contextual
  right-hand panel and a wrap-up recap;
- the command palette and the recap are real interactions, not drawings.

### 13.2 Student home — `prototypes/student-home.html`

What it proves:

- one "Continue" hero replaces the course catalogue as the first thing a learner sees;
- the Today strip turns daily practice, the challenge and the next live lesson into
  three small actions, and can be completed in place;
- skills, path and week give the learner a reason to come back;
- the teacher card carries the last shared note;
- "Resume lesson" opens a phone-shaped focus mode with a personal toolbar (mic, camera,
  hand, chat, notes, dictionary, verbs, "I'm stuck");
- "Finish lesson" opens the same recap the teacher sends, closing the loop between the
  two prototypes.

### 13.3 Founder operations tower — `prototypes/founder-ops.html`

What it proves:

- the founder page reads as an operations tower, not a settings page;
- "Live now" is the first thing on screen, with rooms, teachers, waiting and dropped;
- every number opens the people behind it (live rooms, idle students, access requests,
  moderation, teacher replies);
- supply and demand is a capacity conversation, not a revenue chart;
- founder observer mode is read-only and says so on the surface;
- the audit log is a first-class object, filterable by actor, not a footer.

The founder surface deliberately uses the platform navy and a tabular rhythm. It should
feel calmer and denser than the teacher cockpit and warmer than an admin console.

### 13.4 i18n readiness

The prototypes load the real `shared/js/i18n.js` and carry `data-i18n` keys on the UI chrome.
A local staging dictionary lives at `prototypes/shared/i18n/en.json`; the other locale files are
empty and fall back to English until a native review. `?ui=pseudo` renders the keyed chrome as
`⟦proto.*⟧`, which is the check for a missing key. Sample lesson, person and room data is not
keyed because it comes from the database on integration. When a prototype becomes a production
component, the `proto.*` keys move into `shared/i18n/<lang>.json` and the `COSY_BASE_PATH` shim
is removed.

The first production integration plan is `docs/STUDENT_CONTINUE_HERO_PLAN.md`. It is deliberately
gated: the student page gains one compact resume band, backed only by `lesson_progress` and the
roadmap, and no production file changes until the plan is approved.

What none of the prototypes proves: data wiring, permissions, or mobile behaviour on a real
device. Those are Phase 0 concerns.

Open any prototype from the repository root with any static server, for example:

```bash
python3 -m http.server 12000
# then open /prototypes/teacher-cockpit.html, /prototypes/student-home.html
# or /prototypes/founder-ops.html
```

Acceptance for the next prototype step:

- renders at 360 px, 768 px and 1280 px;
- uses only existing role tokens;
- every card maps to a component in section 9;
- no production file is modified;
- English renders no raw `proto.*` key, and `?ui=pseudo` marks the keyed chrome;
- a reviewer can click from "next lesson" to a mock classroom state.
