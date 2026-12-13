# Student “Continue” hero — production integration plan

Status: **implemented and on by default; `?studentContinue=0` is the off switch**. The older
next-course card remains as the fallback for that query. Visual preview:
`prototypes/student-continue-preview.html`.

The prototype in `prototypes/student-home.html` puts one Continue hero above everything else. This
plan maps that idea onto the real `student.html` without inventing data the platform does not store.

## 1. Why `student.html` first

It is the smallest safe surface:

- one page, one inline script, no schema change;
- the data already exists (`lesson_progress`, `activeEnrollments`, `roadmaps/*.json`);
- the page already loads the manifest, the grants and the enrollments before it renders;
- a failure can fall back to the existing “Homework & practice” card with no broken state.

The teacher cockpit and founder live floor now read their own canonical session RPCs; this student
component remains a separate read-only view of the learner's upcoming sessions.

## 2. What the page does today

Anchors in the current file:

| Line | What it is |
| --- | --- |
| 795 | `<section id="student-today">`, filled by `shared/js/student-daily.js` |
| 800 | the existing blue teacher hero (“Assigned Teacher”, “Lessons practised”) |
| 886 | the live-classroom card |
| 1062 | the “Homework & practice” card, with a course-level “Open course” link |
| 1279 | `renderCourseRoadmap` loads `roadmaps/<courseId>.json` and merges Studio lessons |
| 1326 | `renderCourseRoadmap` loads `lesson_progress` for the roadmap view |
| 3470 | `loadStudentStatsSummary` counts practised lessons and submissions |

There is no “last lesson” object and no persisted slide position. `lesson_progress` stores
`answered`, `correct`, `incorrect` and `last_activity`, not “slide 8 of 10” or “12 minutes left”.

## 3. What the hero will say

It is a compact band, not a second gradient hero. It sits above the Today strip.

### 3.1 Resume state

```
┌──────────────────────────────────────────────────────────────────────┐
│ PICK UP WHERE YOU LEFT OFF                                           │
│ Resume Raccontare un episodio                                        │
│ Italian B1 · Unità 1: Raccontare e collegare                         │
│ Answered: 12 · 75% correct · Last activity: 2 Dec                    │
│ [ Resume lesson ]  [ Open course ]              Next: La svolta →     │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.2 Start state

No progress row yet, but an active enrollment exists.

```
START HERE
Start Tempi del passato nel racconto
Italian B1 · Unità 1: Raccontare e collegare
[ Start lesson ]  [ Open course ]
```

### 3.3 Course fallback

Rendered synchronously before the progress query resolves, and kept if the query fails. This is also
the founder view, because a founder has no active enrollments.

```
CONTINUE LEARNING
Open General English B2
[ Open course ]
```

### 3.4 No course

Hide the section. The existing “Homework & practice” card already explains that no published course
is in the access plan. An empty hero is worse than no hero.

## 4. What data can honestly support

| Claim | Source | Status |
| --- | --- | --- |
| Last lesson opened | `lesson_progress.last_activity` | available |
| Questions answered | `lesson_progress.answered` | available |
| Accuracy | `correct / answered` | available |
| Course and enrollment | `lesson_progress.enrollment_id` → `activeEnrollments` | available |
| Lesson title and unit | `roadmaps/<courseId>.json` `sequence[]` | available |
| Next available lesson | roadmap order + `CosyLessons.getLessonState` | available |
| Slide position | none | **not available** |
| “12 minutes left” | none | **not available** |
| Lesson completed | none | **not available** |

The hero therefore says “Resume lesson” and “Answered: 12 · 75% correct”, never “8 of 10 slides” and
never “completed”. If the product wants those claims later, that is a new persisted field
(`lesson_progress.last_slide` or a `lesson_sessions` table), not a UI change.

The student-home prototype also shows skill percentages, weekly lesson/word totals and a streak.
Only the weekly activity shape has a current student-owned source: `daily_challenge_completions`
records completed daily challenge slots by date. `shared/js/student-weekly.js` uses those rows for
seven-day completion bars and labels them as challenge completions; it does not infer lessons or
words learned. Skill proficiency remains unmeasured because progress is not stored by skill.

## 5. Component design

Add a scoped block after `.student-product-card__path` (around line 124). It uses existing tokens
only.

```css
.student-continue {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 18px 24px;
  align-items: center;
  background: var(--cosy-paper-card);
  border: 1px solid var(--cosy-paper-rule);
  border-left: 4px solid var(--student-primary);
  border-radius: 18px;
  padding: 20px 22px;
  margin-bottom: 24px;
  box-shadow: var(--cosy-shadow-paper);
}

.student-continue__kicker {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--student-primary);
}

.student-continue__title {
  font-family: var(--font-serif, Georgia, serif);
  font-size: 1.35rem;
  line-height: 1.25;
  color: var(--cosy-color-ink);
  margin: 4px 0 2px;
}

.student-continue__meta,
.student-continue__progress {
  font-size: 0.84rem;
  color: var(--cosy-color-ink-muted);
}

.student-continue__bar {
  height: 6px;
  border-radius: 999px;
  background: var(--cosy-platform-student-light);
  overflow: hidden;
  margin-top: 10px;
  max-width: 320px;
}

.student-continue__bar > span {
  display: block;
  height: 100%;
  background: var(--student-primary);
}

.student-continue__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.student-continue__next {
  font-size: 0.8rem;
  color: var(--cosy-color-ink-muted);
}

@media (max-width: 640px) {
  .student-continue {
    grid-template-columns: 1fr;
    padding: 18px;
  }
  .student-continue__actions .btn {
    width: 100%;
    text-align: center;
  }
}
```

The bar is labelled in text (“75% correct”); it is `aria-hidden="true"` so a screen reader does not
announce an unlabelled progress bar.

## 6. Data flow

Add a module, modelled on `shared/js/student-daily.js`:

`shared/js/student-continue.js`

```js
window.CosyStudentContinue = { renderFallback, loadState, render, mount };
```

`loadState` is pure except for the injected loader:

```js
async function loadState({
  client, userId, manifest, enrollments, profile,
  loadRoadmap, getLessonState, isCourseAccessible
}) {
  if (!client || !userId) return null;

  const { data: rows, error } = await client
    .from('lesson_progress')
    .select('lesson_id, answered, correct, incorrect, last_activity, enrollment_id')
    .eq('student_id', userId)
    .order('last_activity', { ascending: false })
    .limit(8);

  if (error) throw error;

  for (const row of rows || []) {
    if (!row.enrollment_id || !(row.answered > 0)) continue;

    const enrollment = enrollments.find(e => e.enrollment_id === row.enrollment_id);
    if (!enrollment) continue;

    const course = manifest.find(c => c.id === enrollment.course_id);
    if (!course || !isCourseAccessible(course, profile)) continue;

    let roadmap;
    try { roadmap = await loadRoadmap(course.id); } catch (e) { continue; }

    const sequence = Array.isArray(roadmap.sequence) ? roadmap.sequence : [];
    const index = sequence.findIndex(item => item.lessonFile === row.lesson_id);
    if (index < 0) continue;

    const current = sequence[index];
    const next = sequence
      .slice(index + 1)
      .find(item => getLessonState(item, 'student') === 'available');

    return { mode: 'resume', course, enrollment, roadmap, current, next, progress: row };
  }

  const enrollment = enrollments[0];
  if (!enrollment) return null;

  const course = manifest.find(c => c.id === enrollment.course_id);
  if (!course || !isCourseAccessible(course, profile)) return null;

  const roadmap = await loadRoadmap(course.id);
  const first = (roadmap.sequence || [])
    .find(item => getLessonState(item, 'student') === 'available');
  if (!first) return null;

  return { mode: 'start', course, enrollment, roadmap, current: first, next: null, progress: null };
}
```

Notes:

- rows are ordered by `last_activity`, so the first row whose enrollment is still active wins;
- a row from a revoked enrollment is skipped, not offered;
- `answered = 0` is treated as “not started”;
- `enrollment_id` is written by `fill_learning_record_enrollment()`; legacy rows are backfilled by
  `20261202002000_enrollment_scoped_learning_records.sql`;
- a row whose `lesson_id` is not in the roadmap is skipped rather than guessed;
- a founder has no active enrollments, so `loadState` returns `null` and the course fallback stays.

`mount` renders the fallback synchronously, then hydrates:

```js
function mount({ container, ...options }) {
  if (!container) return;
  container.innerHTML = renderFallback(options.fallbackCourse, t);
  loadState(options)
    .then(state => { if (state) container.innerHTML = render(state, t); })
    .catch(err => console.warn('[StudentContinue]', err));
}
```

The initial fallback is a real “Open course” card, so a slow or failed query never leaves a blank or
a spinner.

## 7. Insertion points in `student.html`

1. **Script include** after `student-daily.js` (line 504):
   ```html
   <script src="shared/js/student-continue.js?v=20261202-1" defer></script>
   ```
2. **Placeholder** before `<section id="student-today">` (line 795):
   ```html
   <section id="student-continue" aria-labelledby="student-continue-title"></section>
   ```
3. **Mount** after `CosyStudentDaily.mount(...)` in `renderStudentCatalog` (around line 1265):
   ```js
   if (window.CosyStudentContinue) {
     window.CosyStudentContinue.mount({
       container: document.getElementById('student-continue'),
       client: window.CosyAuth.client,
       profile,
       manifest: fullManifest,
       enrollments: window.CosyAuth.activeEnrollments || [],
       loadRoadmap: fetchStudentRoadmap,
       getLessonState: window.CosyLessons.getLessonState,
       isCourseAccessible: window.CosyAuth.isCourseAccessible,
       fallbackCourse: nextCourse
     });
   }
   ```
4. **Extract `fetchStudentRoadmap(courseId)`** from `renderCourseRoadmap` (lines 1283-1324). It keeps
   the candidate paths and the Studio merge, throws when no roadmap is found, and is used by both
   `renderCourseRoadmap` and `CosyStudentContinue`. This is a pure extraction: the roadmap view must
   render byte-for-byte the same output.

`nextCourse` already exists in `renderStudentCatalog` (`planCourses[0]`), so the fallback needs no
new query.

## 8. i18n keys

Add these to **all five** `shared/i18n/<lang>.json` files. The parity test requires the same key set
everywhere. `progress.answered`, `progress.correct` and `progress.lastActivity` are reused, so only
ten new keys are needed.

| Key | en | fr | it | ru | el |
| --- | --- | --- | --- | --- | --- |
| `student.continue.kicker` | Pick up where you left off | Reprenez où vous en étiez | Riprendi da dove eri rimasto | Продолжите с того места, где остановились | Συνεχίστε από εκεί που μείνατε |
| `student.continue.startKicker` | Start here | Commencez ici | Inizia qui | Начните здесь | Ξεκινήστε εδώ |
| `student.continue.courseKicker` | Continue learning | Continuez à apprendre | Continua a imparare | Продолжите обучение | Συνεχίστε τη μάθηση |
| `student.continue.resumeTitle` | Resume {lesson} | Reprendre {lesson} | Riprendi {lesson} | Продолжить «{lesson}» | Συνέχεια: {lesson} |
| `student.continue.startTitle` | Start {lesson} | Commencer {lesson} | Inizia {lesson} | Начать «{lesson}» | Έναρξη: {lesson} |
| `student.continue.courseTitle` | Open {course} | Ouvrir {course} | Apri {course} | Открыть «{course}» | Άνοιγμα: {course} |
| `student.continue.resume` | Resume lesson | Reprendre la leçon | Riprendi la lezione | Продолжить урок | Συνέχεια μαθήματος |
| `student.continue.start` | Start lesson | Commencer la leçon | Inizia la lezione | Начать урок | Έναρξη μαθήματος |
| `student.continue.openCourse` | Open course | Ouvrir le cours | Apri il corso | Открыть курс | Άνοιγμα μαθήματος |
| `student.continue.next` | Next: {lesson} | Ensuite : {lesson} | Poi: {lesson} | Далее: {lesson} | Επόμενο: {lesson} |

These are written to the catalogue pattern, but the French, Italian, Russian and Greek values still
need a native read before release. That is a review step, not a code step.

## 9. Upcoming student sessions

The `student-home.html` prototype includes a next-session card, but its teacher, time and lesson are
static examples. Production renders `#student-upcoming` with `shared/js/student-schedule.js`, which
calls `list_my_scheduled_sessions(p_limit: 3)` and shows up to three future sessions with their
course, lesson, teacher and local date/time. The component is read-only: it does not invent a join
link or reuse the prototype's mock message/notes actions. Empty schedules get a positive state;
RPC failures are announced rather than rendered as an empty schedule. Copy is in all five shipped
locales.

## 9. Accessibility and mobile

- The section is a landmark with `aria-labelledby`; the title carries the id.
- The primary action is a real `<a>` to the lesson, not a JS click handler.
- The progress bar is decorative and `aria-hidden`; the text carries the meaning.
- The kicker is not the only label: the title names the lesson.
- At 360 px the card becomes one column and the buttons full width.
- Keyboard order: primary lesson, open course, next lesson.
- No focus trap, no modal, no auto-scroll.

## 10. Failure modes and kill switch

| Failure | Behaviour |
| --- | --- |
| `lesson_progress` query errors | keep the synchronous course fallback |
| roadmap fetch fails | keep the fallback |
| no active enrollment | keep the fallback; for a founder it is the only state |
| no available lesson | keep the fallback |
| i18n dictionary fails | `t()` returns the key; the fallback still links correctly |
| user is on a deep link (`?course=` or `?lesson=`) | hero is not rendered; those views are unchanged |

Add a temporary kill switch:

```js
const STUDENT_CONTINUE_ENABLED =
  urlParams.get('studentContinue') !== '0';
```

During rollout, PR 3 shipped with `?studentContinue=1` required; the default is now on. Keep
`?studentContinue=0` for one release after launch.

## 11. Tests

### 11.1 Unit tests, `tests/student-continue.test.js`

Use fake data, no Supabase:

- most recent row in an active enrollment → `mode: 'resume'`, correct `current`, correct `next`;
- row from a revoked enrollment → skipped, falls through to the next active enrollment;
- unknown `lesson_id` → skipped, falls back to start;
- no progress rows → `mode: 'start'`, first available lesson;
- no enrollments → `null`;
- `answered = 0` → treated as start;
- `render` escapes `<img onerror>` in a lesson title;
- `render` contains no “slides”, “minutes left” or “completed” text;
- `render` has `aria-labelledby` and a real `href`.

### 11.2 Static guard, `tests/student-continue.test.js`

- `student.html` includes `shared/js/student-continue.js`;
- `student.html` includes `id="student-continue"`;
- `student.html` calls `CosyStudentContinue.mount`;
- `fetchStudentRoadmap` is declared once and used by `renderCourseRoadmap`;
- `renderCourseRoadmap` still calls `window.CosyLessons.getLessonState`.

### 11.3 i18n

`tests/i18n-keys.test.js` already enforces key parity. Add the eight keys to all five locales before
running it.

### 11.4 E2E

The Playwright Supabase mock has a `lesson_progress` fixture but no
`list_my_active_enrollments` RPC, so `activeEnrollments` is empty today. To test the resume state:

- add `list_my_active_enrollments` to `e2e/support/supabase-mock.js`;
- align the progress fixture’s `lesson_id` with a real roadmap `lessonFile`;
- assert `#student-continue` shows “Resume lesson” and links to that lesson;
- add a no-progress student and assert “Start lesson”;
- run at 360 px and 1280 px.

The two currently failing tests in this checkout (`course-daily`, `student-daily.render`) fail because
`/workspace/project/COSYpractice/data/daily/en/speaking.json` is absent. They are unrelated to this
plan.

## 12. Rollout sequence

| PR | Change | Visible? |
| --- | --- | --- |
| 1 | Extract `fetchStudentRoadmap`; no behaviour change | no |
| 2 | Add `shared/js/student-continue.js`, unit tests and i18n keys | no (not mounted) |
| 3 | Mount the hero behind `?studentContinue=1` | only with the flag |
| 4 | Default on; keep `?studentContinue=0` for one release | yes |
| 5 | Remove the flag and the old next-course block from “Homework & practice” | cleanup |

PR 1 is the riskiest-looking and the safest: it moves existing code without changing it. PR 2 is
inert. PR 3 is reviewable with one query flag. That is the gradual path.

### 12.1 Implementation status

PR 1 through PR 4 are implemented in this working tree, uncommitted:

- `fetchStudentRoadmap(courseId)` is extracted from `renderCourseRoadmap`; the roadmap view still
  calls `window.CosyLessons.getLessonState`.
- `shared/js/student-continue.js` holds the query, the state builder and the renderer.
- `shared/css/student-continue.css` holds the component styles; `student.html` links it.
- The ten `student.continue.*` keys are in all five locale files.
- `student.html` mounts the band by default; `?studentContinue=0` hides it and restores the older
  next-course card. The card is hidden while the band is on.
- `tests/student-continue.test.js` covers resume, start, revoked enrollment, unknown lesson, zero
  answers, escaping, the static mount guard and the preview page.
- `prototypes/student-continue-preview.html` renders the real module and stylesheet with sample data
  at desktop and 360 px.

Still open: the French, Italian, Russian and Greek copy needs a native read, and the band still needs
a signed-in visual check on the real page.

## 13. What this plan deliberately leaves out

- **Slide progress**: no `last_slide` field exists. Adding one is a separate migration and a lesson
  player change.
- **Completion**: no completion flag exists. “Resume” is the honest verb.
- **A new dashboard**: this is one band on the existing page, not a replacement.
- **Teacher and founder production work**: the prototypes stay prototypes until the student band is
  measured.

## 14. Approval gate

Nothing in `student.html`, `shared/i18n/` or `e2e/` changes until this plan is approved. The next
step after approval is **PR 1 only**: extract `fetchStudentRoadmap` and prove the roadmap view is
unchanged.
