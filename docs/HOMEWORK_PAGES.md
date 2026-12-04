# Homework pages

Every lesson now has a homework page. The page is generated from the lesson deck itself, so a
course cannot ship a lesson without homework and a deck edit reaches the homework without a second
syllabus.

## Routes

| URL | What it shows |
| --- | --- |
| `homework.html` | The learner’s course inbox. A student sees active enrollments; a teacher or founder sees the visible catalog for preview. |
| `homework.html?course=<course-id>` | The lessons of one course, grouped by unit, with the five skill chips and the saved status of each lesson. |
| `homework.html?course=<course-id>&lesson=<lesson-id>` | The five-section homework page for one lesson. `lesson` also accepts a lesson number or a lesson file path. |
| `homework.html?course=<course-id>&lesson=<lesson-id>&homework=<homework-id>` | The lesson page with one specific assignment selected, avoiding ambiguity when a lesson has multiple assignments. |
| `homework.html?course=<course-id>&lesson=<lesson-id>&student=<student-id>` | A teacher’s read-only view of that student’s saved answers and assignment, subject to the existing row-level policies. |

The student workspace links to the inbox in the header, in the “Homework & practice” card, and in
the lesson navigation. The teacher and founder headers link to the same inbox for preview.
The student dashboard also shows the three highest-priority assignments from the student-scoped
`list_my_homework()` RPC, with due/status labels and links into the matching course and lesson.
Cancelled assignments are omitted; loading, empty and unavailable states are distinct.

## Five sections

`shared/js/homework-model.js` reads the deck and builds the five sections;
`shared/js/homework-render.js` turns the model and page state into HTML; `shared/js/homework-page.js`
is the controller that loads data, records audio and submits.

1. **Speaking** — a 60–90 second recording prompt built from the lesson can-do, the success criteria
   from the freer-practice slide, the target words and the pronunciation note.
2. **Writing** — the deck’s `homework` note when it has one, otherwise a structured 8–10 sentence
   task; a short summary of the reading when the deck has a reading text.
3. **Listening** — the reading text is the listening script. The browser speaks it, and the
   comprehension questions come from the reading/listening slide.
4. **Grammar practice** — the grammar tests from the grammar slide, the error pairs from the
   correction slide, and a short production task using the grammar focus.
5. **Vocabulary practice** — gap-fill questions built from sentences that already contain the target
   words, plus a sentence-writing task for the words that did not become a gap.

The model always returns five sections. A legacy deck with no vocabulary, grammar or reading still
gets a speaking prompt, a writing task, a listening note-taking task, a grammar production task and
a vocabulary writing task. A legacy XML deck has no JSON body, so it gets the generic tasks from its
roadmap title until it is converted to JSON.

## Answers

The decks do not carry an answer key. `inferChoiceAnswer()` scores each option by searching the
lesson text for the phrase around the blank, and accepts an answer only when one option is unique.
A question with no inferable answer is still shown, but the page marks it as checked by the teacher
rather than pretending to grade it. The error-pair tasks reveal the corrected sentence on request.

## Persistence

Student answers are saved in `lesson_submissions` with `field_key` values:

- `homework:speaking` (`kind = audio` when a recording was uploaded, otherwise `text`)
- `homework:writing`
- `homework:listening`
- `homework:grammar`
- `homework:vocabulary`
- `homework:progress`

The audio file goes to the private `submissions` bucket at
`<user-id>/<timestamp>-homework-speaking.<ext>`. The teacher submission table formats the JSON
sections and hides `homework:progress` from the review list.

If a teacher assigned the lesson through `homework_assignments`, submitting the page also moves that
row to `submitted`. The page shows the due date and teacher feedback when the assignment has them.
Drafts stay on the device in `localStorage`; the `lesson_submissions` policy only accepts submitted
rows.

The teacher next-lesson card can assign work to its scheduled student, course and lesson. It carries
the session’s `enrollment_id` into `homework_assignments`; the database stamps the teacher and
enforces the existing enrollment or teacher-student link policy. The form supports a title,
instructions, skill and optional due date, and displays database errors instead of reporting a false
success. Its **View student homework** action opens the read-only, student-scoped page; assignments
show their title and instructions there, and student records are loaded through RLS.
The student-progress table offers the same view action and an assignment action for rows with course
and enrollment context, opening the saved work or assignment form for that student and lesson. The
weekly schedule’s session dialog offers the same student homework and assignment actions, and
preserves the session’s course, lesson, enrollment and duration when it opens the related work or
classroom.

## Preview

`prototypes/homework-preview.html` loads the real stylesheet, model and page renderer with a sample
English B2 deck. It is the visual reference for the five sections and the checked state.

## Follow-ups

- Native review of the French, Italian, Russian and Greek interface copy.
- Real recorded audio for listening, instead of browser speech synthesis.
