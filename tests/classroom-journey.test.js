'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/classroom-journey.js');
const { render, mount, stageLabel, renderRecap, renderRecapNote } = global.window.CosyClassroomJourney;

const ROOT = path.join(__dirname, '..');

const slides = [
  { stage: 'warm-up', title: 'Objective and overview' },
  { stage: 'recycling', title: 'Recycling and link to what you know' },
  { stage: 'input', title: 'Core vocabulary and expressions' },
  { stage: 'pronunciation', title: 'Pronunciation and rhythm' },
  { stage: 'grammar', title: 'Grammar focus and guided practice' },
  { stage: 'reading-listening', title: 'Reading, listening and comprehension' },
  { stage: 'freer-practice', title: 'Freer practice' },
  { stage: 'adaptation', title: 'Frequent errors and correction' },
  { stage: 'adaptation', title: 'Adapting the task' },
  { stage: 'cool-down', title: 'Review and homework' }
];

test('known stages get a readable label and unknown stages fall back to the slug', () => {
  assert.equal(stageLabel('reading-listening', 5), 'Reading & listening');
  assert.equal(stageLabel('cool-down', 9), 'Cool-down');
  assert.equal(stageLabel('something-new', 2), 'Something New');
  assert.equal(stageLabel('', 2), 'Step 3');
});

test('the rail marks done, current and future steps', () => {
  const html = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.equal((html.match(/is-done/g) || []).length, 3);
  assert.equal((html.match(/is-current/g) || []).length, 1);
  assert.match(html, /4 \/ 10/);
  assert.match(html, /Pronunciation/);
  assert.match(html, /Next: Grammar/);
  assert.match(html, /A Budget You Can Defend/);
});

test('the first slide has no done steps and the last slide has no next line', () => {
  const first = render({ slides, currentSlide: 1, lessonTitle: 'A Budget You Can Defend' });
  assert.equal((first.match(/is-done/g) || []).length, 0);
  assert.match(first, /Next: Recycling/);

  const last = render({ slides, currentSlide: 10, lessonTitle: 'A Budget You Can Defend' });
  assert.equal((last.match(/is-done/g) || []).length, 9);
  assert.doesNotMatch(last, /Next:/);
});

test('a slide number outside the lesson is clamped', () => {
  const html = render({ slides, currentSlide: 99, lessonTitle: 'A Budget You Can Defend' });
  assert.match(html, /10 \/ 10/);
  assert.doesNotMatch(html, /Next:/);
});

test('the title falls back and is escaped', () => {
  const fallback = render({ slides, currentSlide: 1 });
  assert.match(fallback, /Live lesson/);

  const escaped = render({
    slides: [{ stage: 'warm-up', title: '<script>alert(1)</script>' }],
    currentSlide: 1,
    lessonTitle: 'A & B'
  });
  assert.match(escaped, /A &amp; B/);
  assert.doesNotMatch(escaped, /<script>/);
});

test('no slides hides the container instead of rendering an empty bar', () => {
  const container = { hidden: false, innerHTML: 'old' };
  mount({ container, slides: [], currentSlide: 1 });
  assert.equal(container.hidden, true);
  assert.equal(container.innerHTML, '');
});

test('mount unhides the container and renders the path', () => {
  const container = { hidden: true, innerHTML: '' };
  mount({ container, slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /classroom-journey/);
  assert.match(container.innerHTML, /4 \/ 10/);
});

test('the rail is read-only unless the caller asks for teacher controls', () => {
  const readOnly = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.doesNotMatch(readOnly, /<button/);
  assert.match(readOnly, /aria-hidden="true"/);

  const interactive = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend', interactive: true });
  assert.equal((interactive.match(/<button/g) || []).length, 10);
  assert.match(interactive, /data-journey-slide="4"/);
  assert.match(interactive, /aria-current="step"/);
  assert.doesNotMatch(interactive, /aria-hidden="true"/);
});

test('teacher controls call back with the zero-based slide index', () => {
  let selected = null;
  const button = {
    dataset: { journeySlide: '4' },
    addEventListener: (type, handler) => { if (type === 'click') button.click = handler; }
  };
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: selector => selector === '[data-journey-slide]' ? [button] : []
  };
  mount({
    container,
    slides,
    currentSlide: 1,
    lessonTitle: 'A Budget You Can Defend',
    interactive: true,
    onSelect: index => { selected = index; }
  });
  button.click();
  assert.equal(selected, 3);
});

test('no callback is attached when the caller does not ask for controls', () => {
  let calls = 0;
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => { calls += 1; return []; }
  };
  mount({ container, slides, currentSlide: 1, lessonTitle: 'A Budget You Can Defend' });
  assert.equal(calls, 0);
});

test('the help button is opt-in and escapes its label', () => {
  const without = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.doesNotMatch(without, /data-journey-help/);

  const withHelp = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend', help: 'Need <help>?' });
  assert.match(withHelp, /data-journey-help/);
  assert.match(withHelp, /Need &lt;help&gt;\?/);
  assert.doesNotMatch(withHelp, /Need <help>\?/);
});

test('the help callback fires from the mounted bar', () => {
  let helped = 0;
  const button = {
    addEventListener: (type, handler) => { if (type === 'click') button.click = handler; }
  };
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: selector => selector === '[data-journey-help]' ? button : null
  };
  mount({
    container,
    slides,
    currentSlide: 4,
    lessonTitle: 'A Budget You Can Defend',
    help: 'Need help?',
    onHelp: () => { helped += 1; }
  });
  button.click();
  assert.equal(helped, 1);
});

test('the alert button is opt-in, escapes its label and wins over help', () => {
  const without = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.doesNotMatch(without, /data-journey-alert/);

  const withAlert = render({
    slides,
    currentSlide: 4,
    lessonTitle: 'A Budget You Can Defend',
    help: 'Need help?',
    alert: 'Help: Room <4821>'
  });
  assert.match(withAlert, /data-journey-alert/);
  assert.match(withAlert, /Help: Room &lt;4821&gt;/);
  assert.doesNotMatch(withAlert, /data-journey-help/);
});

test('the alert callback fires from the mounted bar', () => {
  let acknowledged = 0;
  const button = {
    addEventListener: (type, handler) => { if (type === 'click') button.click = handler; }
  };
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: selector => selector === '[data-journey-alert]' ? button : null
  };
  mount({
    container,
    slides,
    currentSlide: 4,
    lessonTitle: 'A Budget You Can Defend',
    alert: 'Help: Room 4821',
    onAlert: () => { acknowledged += 1; }
  });
  button.click();
  assert.equal(acknowledged, 1);
});

test('a slide duration adds a teacher-only stage timer', () => {
  const timed = slides.map((slide, index) => index === 3 ? { ...slide, duration: 75 } : slide);

  const teacher = render({
    slides: timed,
    currentSlide: 4,
    lessonTitle: 'A Budget You Can Defend',
    interactive: true,
    timerLabel: 'Stage timer'
  });
  assert.match(teacher, /data-journey-timer/);
  assert.match(teacher, /data-duration="75"/);
  assert.match(teacher, /1:15/);
  assert.match(teacher, /data-journey-timer-toggle/);

  const student = render({ slides: timed, currentSlide: 4, lessonTitle: 'A Budget You Can Defend' });
  assert.doesNotMatch(student, /data-journey-timer/);
});

test('formatDuration renders minutes and padded seconds', () => {
  assert.equal(global.window.CosyClassroomJourney.formatDuration(0), '0:00');
  assert.equal(global.window.CosyClassroomJourney.formatDuration(45), '0:45');
  assert.equal(global.window.CosyClassroomJourney.formatDuration(75), '1:15');
  assert.equal(global.window.CosyClassroomJourney.formatDuration(600), '10:00');
});

test('the timer toggle callback fires from the mounted bar', () => {
  let toggled = 0;
  const button = {
    addEventListener: (type, handler) => { if (type === 'click') button.click = handler; }
  };
  const timed = slides.map((slide, index) => index === 3 ? { ...slide, duration: 60 } : slide);
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: selector => selector === '[data-journey-timer-toggle]' ? button : null
  };
  mount({
    container,
    slides: timed,
    currentSlide: 4,
    lessonTitle: 'A Budget You Can Defend',
    interactive: true,
    onTimerToggle: () => { toggled += 1; }
  });
  button.click();
  assert.equal(toggled, 1);
});


test('the wrap-up button appears only for a teacher at the end of the lesson', () => {
  const teacher = render({ slides, currentSlide: 10, lessonTitle: 'A Budget You Can Defend', interactive: true, recap: true, recapLabel: 'Wrap up' });
  assert.match(teacher, /data-journey-recap/);
  assert.match(teacher, /Wrap up/);

  const student = render({ slides, currentSlide: 10, lessonTitle: 'A Budget You Can Defend' });
  assert.doesNotMatch(student, /data-journey-recap/);

  const middle = render({ slides, currentSlide: 4, lessonTitle: 'A Budget You Can Defend', interactive: true, recap: false });
  assert.doesNotMatch(middle, /data-journey-recap/);
});

test('the wrap-up callback fires from the mounted bar', () => {
  let opened = 0;
  const button = {
    addEventListener: (type, handler) => { if (type === 'click') button.click = handler; }
  };
  const container = {
    hidden: true,
    innerHTML: '',
    querySelectorAll: () => [],
    querySelector: selector => selector === '[data-journey-recap]' ? button : null
  };
  mount({
    container,
    slides,
    currentSlide: 10,
    lessonTitle: 'A Budget You Can Defend',
    interactive: true,
    recap: true,
    recapLabel: 'Wrap up',
    onRecap: () => { opened += 1; }
  });
  button.click();
  assert.equal(opened, 1);
});

test('the recap summarises total time, stages visited and the longest stage', () => {
  const html = renderRecap({
    entries: [
      { slide: 1, stage: 'warm-up', title: 'Objective and overview', seconds: 120 },
      { slide: 2, stage: 'recycling', title: 'Recycling and link to what you know', seconds: 90 },
      { slide: 4, stage: 'pronunciation', title: 'Pronunciation and rhythm', seconds: 210 },
      { slide: 7, stage: 'freer-practice', title: 'Freer practice', seconds: 60 },
      { slide: 10, stage: 'cool-down', title: 'Review and homework', seconds: 30 }
    ],
    totalStages: 10,
    currentSlide: 10
  });
  assert.match(html, /8:30/);
  assert.match(html, /5 \/ 10/);
  assert.match(html, /3:30 · Pronunciation/);
  assert.equal((html.match(/classroom-recap__row/g) || []).length, 5);
  assert.match(html, /classroom-recap__bar/);
  assert.match(html, /is-current/);
});

test('the recap shows now for the current stage with no elapsed time', () => {
  const html = renderRecap({
    entries: [{ slide: 3, stage: 'input', title: 'Core vocabulary', seconds: 0 }],
    totalStages: 10,
    currentSlide: 3
  });
  assert.match(html, />now</);
  assert.match(html, /1 \/ 10/);
});

test('the recap has an empty state and escapes a slide title', () => {
  assert.match(renderRecap({ entries: [] }), /timeline will appear here/);
  const escaped = renderRecap({
    entries: [{ slide: 1, stage: 'warm-up', title: '<script>alert(1)</script>', seconds: 1 }]
  });
  assert.doesNotMatch(escaped, /<script>/);
  assert.match(escaped, /&lt;script&gt;/);
});


test('the student recap note carries the teacher note, totals and visited stages', () => {
  const html = renderRecapNote({
    lessonTitle: 'A Budget You Can Defend',
    note: 'Great work on the budget verbs. Homework: one paragraph.',
    total: 525,
    visited: 3,
    totalStages: 10,
    stages: [
      { slide: 1, stage: 'warm-up', title: 'Objective', seconds: 120 },
      { slide: 4, stage: 'pronunciation', title: 'Rhythm', seconds: 210 },
      { slide: 10, stage: 'cool-down', title: 'Review', seconds: 195 }
    ]
  });
  assert.match(html, /Great work on the budget verbs/);
  assert.match(html, /A Budget You Can Defend/);
  assert.match(html, /3 \/ 10 · 8:45/);
  assert.match(html, /Warm-up · Pronunciation · Cool-down/);
  assert.match(html, /data-recap-note-close/);
});

test('the student recap note falls back to a generated summary and escapes its text', () => {
  const html = renderRecapNote({
    lessonTitle: '<script>alert(1)</script>',
    note: '',
    total: 45,
    visited: 2,
    totalStages: 10,
    stages: [{ slide: 1, stage: 'warm-up', title: 'Objective', seconds: 45 }]
  });
  assert.match(html, /We visited 2 of 10 stages in 0:45\./);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('classroom.html mounts the path by default with an off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /classroomJourney'\) !== '0'/);
  assert.match(html, /id="classroom-journey" hidden/);
  assert.match(html, /classroom-journey\.js\?v=20261207-3/);
  assert.match(html, /classroom-journey\.css\?v=20261207-1/);
  assert.match(html, /function updateClassroomJourney\(\)/);
  assert.match(html, /function canJumpClassroomStage\(\)/);
  assert.match(html, /const interactive = canJumpClassroomStage\(\)/);
  assert.match(html, /timerLabel: stageTimerText\('classroom\.stageTimer'/);
  assert.match(html, /onTimerToggle: toggleStageTimer/);
  assert.match(html, /syncStageTimer\(interactive \? current\.duration : 0\)/);
  assert.match(html, /stageTimerLesson !== currentLessonTitle/);
  assert.match(html, /duration: Number\(slide\.duration \|\| \(slide\.jsonData && slide\.jsonData\.duration\)\) \|\| 0/);
  assert.match(html, /help: helpLabel/);
  assert.match(html, /alert: alertLabel/);
  assert.match(html, /onAlert: acknowledgeHelpRequests/);
  assert.match(html, /pendingHelpRequests/);
  assert.match(html, /classroom\.helpRequest/);
  assert.match(html, /classroom\.teacherComing/);
  assert.match(html, /type: 'help-ack'/);
  assert.match(html, /id="classroom-help-alert"/);
  assert.match(html, /function updateFloatingHelpAlert/);
  assert.match(html, /updateFloatingHelpAlert\(alertLabel\)/);
  assert.match(html, /updateFloatingHelpAlert\(''\)/);
  assert.match(html, /if \(journey && view === 'board'\) journey\.hidden = true;\s*updateClassroomJourney\(\);/);
  assert.match(html, /const canAskForHelp = currentRole === 'student' && !currentBreakoutRoom/);
  assert.match(html, /classroom\.needHelp/);
  assert.match(html, /callTeacherHelp\(\)/);
  assert.match(html, /updateClassroomJourney\(\);/);
  assert.match(html, /stageView === 'board'/);
  assert.match(html, /stopStageTimer\(\);/);
  assert.match(html, /journey\.hidden = true/);
  assert.match(html, /id="classroom-recap"/);
  assert.match(html, /function openClassroomRecap\(\)/);
  assert.match(html, /function closeClassroomRecap\(\)/);
  assert.match(html, /recordStageVisit\(slides\)/);
  assert.match(html, /recap: interactive && atLessonEnd/);
  assert.match(html, /onRecap: openClassroomRecap/);
  assert.match(html, /renderRecap\(/);
  assert.match(html, /stageHistory/);
  assert.match(html, /classroom\.recapBack/);
  assert.match(html, /event\.key !== 'Escape'/);
  assert.match(html, /if \(recap && !recap\.hidden\) closeClassroomRecap\(\)/);
  assert.match(html, /id="classroom-recap-note"/);
  assert.match(html, /id="classroom-recap-note-card"/);
  assert.match(html, /getElementById\('classroom-recap-note-card'\)/);
  assert.match(html, /function sendClassroomRecapNote\(\)/);
  assert.match(html, /function showStudentRecapNote\(data\)/);
  assert.match(html, /type: 'recap-note'/);
  assert.match(html, /case 'recap-note'/);
  assert.match(html, /renderRecapNote\(/);
  assert.match(html, /sendRecapNote\(/);
  assert.match(html, /classroom\.recapSendLabel/);
  assert.match(html, /classroom\.recapNoteToast/);
  assert.match(html, /id="classroom-recap-acks"/);
  assert.match(html, /function updateRecapAckStatus\(\)/);
  assert.match(html, /type: 'recap-ack'/);
  assert.match(html, /case 'recap-ack'/);
  assert.match(html, /allowedTypesOnHost = \[[^\]]*'recap-ack'/);
  assert.match(html, /classroom\.recapAcks/);
  assert.doesNotMatch(html, /allowedTypesOnHost = \[[^\]]*'recap-note'/);
  assert.doesNotMatch(html, /stages: entries\.map\([\s\S]{0,180}?seconds/);
});

test('the classroom markup carries no duplicate element id', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  // Template strings build ids at runtime ("${fKey}"), so only literal ids are comparable.
  const ids = [...html.matchAll(/\bid="([^"$]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  const duplicates = ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
  assert.deepEqual(duplicates, [], `duplicate ids: ${duplicates.join(', ')}`);
});

test('the whiteboard alert is a fixed pill with a hidden state', () => {
  const css = fs.readFileSync(path.join(ROOT, 'shared', 'css', 'classroom-journey.css'), 'utf8');
  assert.match(css, /\.classroom-help-alert\s*\{[^}]*position: fixed/s);
  assert.match(css, /\.classroom-help-alert\[hidden\]\s*\{[^}]*display: none/s);
  assert.match(css, /\.classroom-help-alert--demo\s*\{[^}]*position: absolute/s);
  assert.match(css, /\.classroom-journey__timer\s*\{[^}]*font-variant-numeric: tabular-nums/s);
  assert.match(css, /\.classroom-journey__timer\.is-done\s*\{[^}]*#b91c1c/s);
  assert.match(css, /\.classroom-recap\s*\{[^}]*position: fixed/s);
  assert.match(css, /\.classroom-recap\[hidden\]\s*\{[^}]*display: none/s);
  assert.match(css, /\.classroom-recap__chips\s*\{[^}]*grid-template-columns/s);
  assert.match(css, /\.classroom-recap__bar > span\s*\{[^}]*background/s);
  assert.match(css, /\.classroom-journey__recap\s*\{/);
  assert.match(css, /\.classroom-recap__send\s*\{/);
  assert.match(css, /\.classroom-recap__send-button\s*\{/);
  assert.match(css, /\.classroom-recap__acks\s*\{/);
  assert.match(css, /\.classroom-recap__acks:empty\s*\{[^}]*display: none/s);
  assert.match(css, /\.classroom-recap-note\s*\{[^}]*position: fixed/s);
  assert.match(css, /\.classroom-recap-note\[hidden\]\s*\{[^}]*display: none/s);
  assert.match(css, /\.classroom-recap-note__text\s*\{[^}]*white-space: pre-wrap/s);
  assert.match(css, /\.classroom-recap-note--demo\s*\{[^}]*position: static/s);
});

test('the visual preview loads the real module and renders every state', () => {
  const html = fs.readFileSync(path.join(ROOT, 'prototypes', 'classroom-journey-preview.html'), 'utf8');
  assert.match(html, /shared\/js\/classroom-journey\.js/);
  assert.match(html, /shared\/css\/classroom-journey\.css/);
  assert.match(html, /mount\('journey-mid', 4\)/);
  assert.match(html, /mount\('journey-first', 1\)/);
  assert.match(html, /mount\('journey-last', 10\)/);
  assert.match(html, /mount\('journey-mobile', 4\)/);
  assert.match(html, /journey-teacher/);
  assert.match(html, /mountTeacher\(4\)/);
  assert.match(html, /interactive: true/);
  assert.match(html, /journey-help/);
  assert.match(html, /help: 'Need help\?'/);
  assert.match(html, /Teacher notified/);
  assert.match(html, /journey-alert/);
  assert.match(html, /alert: 'Help: Room 4821'/);
  assert.match(html, /Acknowledged/);
  assert.match(html, /board-help-alert/);
  assert.match(html, /classroom-help-alert--demo/);
  assert.match(html, /floating badge clears/);
  assert.match(html, /journey-timer/);
  assert.match(html, /timerLabel: 'Stage timer'/);
  assert.match(html, /mountTimer\(4\)/);
  assert.match(html, /journey-timer-student/);
  assert.match(html, /id="wrap-up"/);
  assert.match(html, /journey-wrapup/);
  assert.match(html, /mountWrapup\(10\)/);
  assert.match(html, /recap: true/);
  assert.match(html, /recapLabel: 'Wrap up'/);
  assert.match(html, /renderRecap\(/);
  assert.match(html, /recap-demo/);
  assert.match(html, /classroom-recap--demo/);
  assert.match(html, /id="student-recap-note"/);
  assert.match(html, /recap-note-demo/);
  assert.match(html, /renderRecapNote\(/);
  assert.match(html, /recap-note-send-demo/);
  assert.match(html, /lastRecapNote/);
  assert.match(html, /Recap sent to students\./);
  assert.match(html, /Show the note again/);
  assert.match(html, /recap-note-acks-demo/);
  assert.match(html, /Seen by 2: Mina, Marco/);
  assert.match(html, /No one has opened it yet\./);
  assert.match(html, /id="session-profiles"/);
  assert.match(html, /classroom-session-profile\.js/);
  assert.match(html, /CosyClassroomSessionProfile\.resolve/);
  assert.match(html, /Speaking club · 60 min/);
  assert.match(html, /id="breakout-control"/);
  assert.match(html, /Simulate Mina leaving/);
  assert.match(html, /moveBreakoutPerson/);
  assert.match(html, /Ten learners, five pairs/);
});
