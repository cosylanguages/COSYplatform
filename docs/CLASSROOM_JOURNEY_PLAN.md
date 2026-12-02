# Classroom lesson path

Status: implemented behind `?classroomJourney=1`. The classroom page is unchanged without the flag.

The first version is read-only for both roles. Two role-specific controls now sit on the same bar under the
same flag: the teacher can jump the class to a stage, and a student in the main room can send the
existing call-teacher signal without leaving the lesson.

## The problem

A live lesson has ten slides and six or seven named stages. The classroom shows one slide at a time,
with a small `4 / 10` counter in the bottom bar. Neither the teacher nor the student can see the shape
of the lesson from that counter: how much is left, which stage is next, or whether the current slide
is the grammar block or the free practice. The deck already knows all of it; the page does not show it.

## The slice

A slim, read-only bar between the top bar and the workspace:

- the lesson title, read from the deck the classroom already loaded;
- one segment per slide, with done, current and future states;
- the current position and stage, plus the next stage.

It is not a control. The teacher keeps the existing slide arrows and the existing broadcast; students
follow the teacher. Nothing is clickable, so a student cannot move the class.

## Data

It reads only `dynamicSlides`, the array the classroom already fills when it parses an XML or JSON
lesson. When no dynamic lesson is loaded, it reads the three static sample slides from the DOM. No
query, no realtime message, no new permission.

The title comes from `currentLessonTitle`, set by `parseXmlLessonToSlides` and
`parseJsonLessonToSlides`. It falls back to `Live lesson`.

## States

- **First slide**: no done segments, the current segment is dark, the next stage is named.
- **Mid-lesson**: done segments are pale, the current segment is dark, the next stage is named.
- **Last slide**: every earlier segment is done and the next line is omitted.
- **Whiteboard**: the bar hides while the centre stage shows the board, and returns with the lesson.
- **Phone**: the title and the current stage truncate, the `Next` line hides, and all ten segments stay
  visible.

## Teacher controls

`canJumpClassroomStage()` is true for the teacher, the room host and a founder. When it is true, the
segments render as `<button>` elements with a 24 px hit area and an `aria-label`; when it is false, they
render as non-interactive `<span>` elements inside an `aria-hidden` rail.

Clicking a segment calls `goToSlide(target, true)`, the same path the arrows use, so the teacher's move
is broadcast. Clicking the current segment is ignored. A student has no buttons, so a student cannot
move the class.

The preview's **Teacher controls** section is live: click any segment and the bar and the slide line
follow. The other preview sections stay read-only.

## Student help

A student in the main room gets one extra control, `✋ Need help?`. It calls `callTeacherHelp()`, which
sends the existing `call-teacher` packet with `roomName: 'Main Room'`; the teacher already handles that
packet with a toast and a chat line. The only new packet is the teacher's small `help-ack` reply, which
closes the loop for the student who asked. No new query, table or permission is added.

The button is hidden for teachers and founders, and for a student inside a breakout room, because the
breakout banner already carries its own **Call Teacher** button. `joinBreakoutRoom` and
`returnToMainRoom` call `updateClassroomJourney()`, so the control follows the room change.

The label is `classroom.needHelp` in all five locale files. The preview's **Student help** section is
live: click the button and the sample slide line confirms the signal.

## Teacher help badge

When a `call-teacher` packet arrives, the teacher, host or founder records the room in
`pendingHelpRequests` and the path renders an amber `✋ Help: <room>` badge instead of the stage-jump
help control. The badge is a button:

- clicking it clears every pending room, sends `help-ack` with the room list, and writes a system chat
  line;
- a student who asked sees `classroom.teacherComing` and a toast, so the request has a visible answer;
- a second request from the same room updates the entry instead of duplicating it, and requests from
  other rooms add `+N` to the label;
- the badge is rebuilt on the next `updateClassroomJourney()`, so a room change or a return from the
  whiteboard brings it back.

The badge is a live nudge, not a record: it disappears on acknowledgement and is not persisted.

## Help badge on the whiteboard

`stageView === 'board'` hides the lesson path, so the pending request would otherwise become a toast
the teacher can miss. `updateClassroomJourney()` now computes the alert label before that early return
and paints the same label into `#classroom-help-alert`, a fixed amber pill at the bottom centre of the
stage. Clicking the pill runs the same `acknowledgeHelpRequests()` as the path badge, so the packet,
chat line and student confirmation are identical.

The pill is hidden whenever the path is visible, the caller is a student, or there is no pending room.
It is not a second notification system: one function paints both surfaces.

## Stage timer

A slide may carry an optional `duration` in seconds; the lesson JSONs already do. For a teacher, host
or founder, `getJourneySlides()` keeps that field and the path renders a compact `⏱ 1:00` chip with a
play/pause button beside the position. Students never see it: pacing is a teacher tool, and the chip is
rendered only when `canJumpClassroomStage()` is true.

The timer is local state in `classroom.html` (`stageTimerDuration`, `stageTimerRemaining`,
`stageTimerSlide`, `stageTimerLesson`), not a realtime message. It resets when the slide changes or a
new lesson loads, keeps counting if the bar re-renders for a help request, and pauses when the teacher
opens the whiteboard. At zero the chip turns red and the button restarts the same stage. A slide without
a `duration` simply has no chip.

The labels are `classroom.stageTimer`, `classroom.startStageTimer` and `classroom.pauseStageTimer` in all
five locale files. The preview's **Stage timer** section is live: press play, wait, pause, then jump to
another segment to see the reset.

## Teacher wrap-up

On the last slide a teacher gets a `✓ Wrap up` button in the path. It opens a local timeline of the
stages the class actually visited, with the time spent in each, the total, how many of the lesson's
stages were visited, and the longest stage. A skipped stage is simply absent: the recap shows the path
the class took, not a completion score.

The history is local state (`stageHistory`, `stageHistoryLesson`, `stageHistorySlide`,
`stageHistoryEnteredAt`) and is built by `recordStageVisit()` from the same slide changes that move the
path. `buildStageHistorySnapshot()` closes the current entry with its live elapsed time when the panel
opens. `renderRecap()` in the shared module draws the summary chips and the timeline bars; the panel
itself is `#classroom-recap` in `classroom.html`, with Escape, backdrop click and a Back to lesson button.

It is teacher-only twice over: the button is rendered only when `canJumpClassroomStage()` is true and
only on the last slide, and `openClassroomRecap()` checks the same predicate. A new lesson resets the
history.

The panel also carries a short **Send to students** form. `sendClassroomRecapNote()` builds a live
`recap-note` packet from the same snapshot, with the optional teacher note and the stage names, and
`sendRecapNote()` delivers it once to each open student connection. It deliberately does not send the
per-stage timings. `showStudentRecapNote()` renders the packet with `renderRecapNote()` into
`#classroom-recap-note`, a dismissible fixed card. A student without `classroomJourney=1` ignores the
packet; the host rejects a `recap-note` packet from a participant, because it is not in
`allowedTypesOnHost`. The note is a live nudge, not a stored record.

The student sends a `recap-ack` packet when the card appears. The host accepts that type from a
participant and records the display name against the current note id, so the teacher's send form can
show `Seen by 2: Mina, Marco` without a database. An ack for an older note id is ignored, and a name is
counted once. The ack list is teacher-only and disappears when the teacher sends a new note.

The labels are `classroom.wrapUp`, `classroom.recapKicker`, `classroom.recapHint`, `classroom.recapEmpty`,
`classroom.recapTotal`, `classroom.recapVisited`, `classroom.recapLongest`, `classroom.recapNow`,
`classroom.recapClose`, `classroom.recapBack`, `classroom.recapNoteTitle`, `classroom.recapNoteSummary`,
`classroom.recapNoteStages`, `classroom.recapSendLabel`, `classroom.recapSendPlaceholder`,
`classroom.recapSend`, `classroom.recapSent`, `classroom.recapNoStudents`, `classroom.recapNoteToast`,
`classroom.recapAcksNone` and `classroom.recapAcks` in all five locale files. The preview's **Teacher
wrap-up** and **Student recap note** sections show the last-slide bar, the send form, the ack line and
the student card.

## Files

- `shared/js/classroom-journey.js` — `render`, `mount`, `stageLabel`, `formatDuration`, `renderRecap`,
  `renderRecapNote`.
- `shared/css/classroom-journey.css` — the bar, rail, phone rules, stage timer, whiteboard pill, wrap-up
  panel, send form and student note card.
- `classroom.html` — flag, container, script, stylesheet, `currentLessonTitle`, `getJourneySlides`,
  `updateClassroomJourney`, `updateFloatingHelpAlert`, `syncStageTimer`, `toggleStageTimer`,
  `recordStageVisit`, `buildStageHistorySnapshot`, `openClassroomRecap`, `closeClassroomRecap`,
  `sendClassroomRecapNote`, `sendRecapNote`, `showStudentRecapNote`, `updateRecapAckStatus`, calls from `goToSlide`,
  `renderDynamicSlideContainers`, `setStageView` and the `DOMContentLoaded` block.
- `prototypes/classroom-journey-preview.html` — the real module and stylesheet in first, mid, last,
  360 px, live teacher-control, live student-help, live teacher-alert, whiteboard-alert, stage-timer,
  teacher-wrap-up and student-recap-note states.
- `tests/classroom-journey.test.js` — 27 tests.

## What is deliberately out of scope

- **Student stage jumps.** A student clicking a segment would move the class without the teacher. The
  teacher-only buttons are the answer; the student rail stays read-only.
- **Per-student progress.** The bar shows the class position, not whether one learner finished the
  exercise. That needs a different data source and belongs beside the student's saved answers.
- **A shared countdown.** The stage timer is a teacher pacing tool, not a classroom clock: students do
  not see it and it is not broadcast. A shared timer needs a realtime packet and a late-join rule.
- **A help history.** The call-teacher packet is a live nudge, not a record. Persisting requests needs a
  table and a teacher-side queue, which is a separate slice.
- **A persisted recap.** Sending is a live packet. Writing the note to the lesson record needs a table,
  a consent decision and a delivery path.
- **Per-student time.** The timeline measures the class's stages, not one learner's attention. That
  needs answer timestamps and a different report.

## Next classroom candidates

1. **Persisted help history** for the teacher, which needs a table and a queue rather than a live nudge.
2. **A persisted recap**, so the acknowledgement survives the room and reaches the student review page.
3. **A stage checklist for the student**, so the rail can show which task inside the current stage is done.
