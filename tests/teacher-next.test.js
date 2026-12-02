'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/teacher-next.js');
const { parseSessionStart, pickNextSession, computeNext, render, mount } = global.window.CosyTeacherNext;

const ROOT = path.join(__dirname, '..');
const NOW = new Date('2026-12-02T12:00:00Z').getTime();
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

function translate(key, params = {}) {
  const map = {
    'teacher.next.kicker': 'Next lesson',
    'teacher.next.inMinutes': `in ${params.count} min`,
    'teacher.next.startingNow': 'starting now',
    'teacher.next.minutesShort': 'minutes',
    'teacher.next.minuteShort': 'minute',
    'teacher.next.nowShort': 'now',
    'teacher.next.materialsReady': 'Materials ready',
    'teacher.next.materialsPending': `${params.count} materials missing`,
    'teacher.next.startClassroom': 'Start classroom',
    'teacher.next.openPlan': 'Open plan',
    'teacher.next.prepKicker': 'Suggested next',
    'teacher.next.prepTitle': 'Prep for next lesson',
    'teacher.next.lessonLine': `Lesson ${params.number} · ${params.title}`,
    'teacher.next.noLesson': 'Lesson to be chosen',
    'teacher.next.why': 'Why this one:',
    'teacher.next.whyContinue': `Continues after lesson ${params.number}.`,
    'teacher.next.whyContinueTitle': `Continues with ${params.title}.`,
    'teacher.next.whyReviewLast': `Revisits ${params.title}, the last lesson in the roadmap.`,
    'teacher.next.whyStart': 'First lesson of the course; nothing to catch up on yet.',
    'teacher.next.whyReview': `${params.count} submissions from this student are waiting for review.`,
    'teacher.next.whyLowAccuracy': `Last lesson scored ${params.pct}% correct, so this one recycles the same material.`,
    'teacher.next.whyQuiet': `No practice for ${params.days} days; this lesson restarts the routine.`,
    'teacher.next.materialDeck': 'Deck built',
    'teacher.next.materialStudio': 'Lesson Studio ready',
    'teacher.next.materialClassroom': 'Classroom ready',
    'teacher.next.previewDeck': 'Preview deck',
    'teacher.next.editStudio': 'Edit in Studio',
    'teacher.next.noSessionTitle': 'No lesson scheduled next',
    'teacher.next.noSessionHint': 'Open the schedule or the catalog to prepare the next class.',
    'teacher.next.openSchedule': 'Open schedule',
    'teacher.next.openCatalog': 'Open catalog',
    'teacher.next.courseFallback': 'Course',
    'teacher.next.ariaClock': `Lesson starts in ${params.count} minutes`,
    'teacher.next.ariaClockNow': 'Lesson starts now',
    'teacher.next.unknownStudent': 'Student'
  };
  return map[key] || key;
}

function label(profile, id) {
  return (profile && profile.display_name) || `Student ${id}`;
}

const roadmap = {
  sequence: [
    { lessonNumber: 1, title: 'Tempi del passato', unit: 'Unità 1', lessonFile: 'lessons/it-b1/1.json', status: 'drafted' },
    { lessonNumber: 2, title: 'L’anteriorità', unit: 'Unità 1', lessonFile: 'lessons/it-b1/2.json', status: 'drafted' },
    { lessonNumber: 3, title: 'I connettivi', unit: 'Unità 1', lessonFile: 'lessons/it-b1/3.json', status: 'drafted' }
  ]
};

const profilesMap = {
  s1: { display_name: 'Mina', language_access: ['it'], course_level: 'b1' },
  s2: { display_name: 'Marco', language_access: ['en'], course_level: 'a2' }
};

function session(overrides = {}) {
  return {
    studentId: 's1',
    student: 'Mina',
    kind: 'Individual lesson',
    startsAt: new Date(NOW + 12 * MINUTE).toISOString(),
    ...overrides
  };
}

function next(overrides = {}) {
  return computeNext({
    sessions: [session()],
    progressRows: [],
    submissions: [],
    profilesMap,
    roadmap: null,
    studentLabel: label,
    now: NOW,
    ...overrides
  });
}

test('the soonest upcoming session wins and past sessions are ignored', () => {
  const state = next({
    sessions: [
      session({ studentId: 's1', startsAt: new Date(NOW - 10 * MINUTE).toISOString() }),
      session({ studentId: 's2', startsAt: new Date(NOW + 45 * MINUTE).toISOString() }),
      session({ studentId: 's1', startsAt: new Date(NOW + 12 * MINUTE).toISOString() })
    ]
  });

  assert.equal(state.hasSession, true);
  assert.equal(state.studentId, 's1');
  assert.equal(state.minutesUntil, 12);
});

test('a session with only a date label and a time still parses', () => {
  const start = parseSessionStart({ dateLabel: '2 Dec', time: '12:12' }, NOW);
  assert.equal(new Date(start).toISOString(), '2026-12-02T12:12:00.000Z');
});

test('the student profile gives the course and level when the session has none', () => {
  const state = next();
  assert.equal(state.studentName, 'Mina');
  assert.equal(state.courseId, 'general-it-b1');
  assert.equal(state.courseLabel, 'Italian B1');
});

test('the roadmap suggests the lesson after the last studied one', () => {
  const state = next({
    roadmap,
    progressRows: [{
      student_id: 's1',
      lesson_id: 'lessons/it-b1/1.json',
      answered: 10,
      correct: 8,
      last_activity: new Date(NOW - DAY).toISOString()
    }]
  });

  assert.equal(state.lesson.number, 2);
  assert.equal(state.lesson.title, 'L’anteriorità');
  assert.equal(state.lesson.unit, 'Unità 1');
});

test('with no progress the roadmap suggests its first lesson', () => {
  const state = next({ roadmap });
  assert.equal(state.lesson.number, 1);
  assert.equal(state.lesson.title, 'Tempi del passato');
});

test('a low-accuracy last lesson is the reason, before review and quiet', () => {
  const state = next({
    roadmap,
    progressRows: [{
      student_id: 's1',
      lesson_id: 'lessons/it-b1/1.json',
      answered: 10,
      correct: 4,
      last_activity: new Date(NOW - 20 * DAY).toISOString()
    }],
    submissions: [{ student_id: 's1', status: 'submitted' }]
  });

  assert.equal(state.why.key, 'teacher.next.whyLowAccuracy');
  assert.equal(state.why.params.pct, 40);
});

test('the accuracy reason uses the latest lesson, not the all-time total', () => {
  const state = next({
    roadmap,
    progressRows: [
      {
        student_id: 's1',
        lesson_id: 'lessons/it-b1/1.json',
        answered: 10,
        correct: 10,
        last_activity: new Date(NOW - 2 * DAY).toISOString()
      },
      {
        student_id: 's1',
        lesson_id: 'lessons/it-b1/2.json',
        answered: 10,
        correct: 2,
        last_activity: new Date(NOW - DAY).toISOString()
      }
    ]
  });

  assert.equal(state.why.key, 'teacher.next.whyLowAccuracy');
  assert.equal(state.why.params.pct, 20);
});

test('unreviewed submissions are the reason when accuracy is fine', () => {
  const state = next({
    progressRows: [{
      student_id: 's1',
      answered: 10,
      correct: 9,
      last_activity: new Date(NOW - DAY).toISOString()
    }],
    submissions: [
      { student_id: 's1', status: 'submitted' },
      { student_id: 's1', status: 'submitted' },
      { student_id: 's1', status: 'reviewed' }
    ]
  });

  assert.equal(state.why.key, 'teacher.next.whyReview');
  assert.equal(state.why.params.count, 2);
});

test('a quiet student is the reason when there is nothing waiting', () => {
  const state = next({
    progressRows: [{
      student_id: 's1',
      answered: 10,
      correct: 9,
      last_activity: new Date(NOW - 20 * DAY).toISOString()
    }]
  });

  assert.equal(state.why.key, 'teacher.next.whyQuiet');
  assert.equal(state.why.params.days, 20);
});

test('a recent, accurate student gets the continue reason', () => {
  const state = next({
    roadmap,
    progressRows: [{
      student_id: 's1',
      lesson_id: 'lessons/it-b1/1.json',
      answered: 10,
      correct: 9,
      last_activity: new Date(NOW - DAY).toISOString()
    }]
  });

  assert.equal(state.why.key, 'teacher.next.whyContinue');
  assert.equal(state.why.params.number, 2);
});

test('a student with no history gets the first-lesson reason', () => {
  const state = next();
  assert.equal(state.why.key, 'teacher.next.whyStart');
});

test('a student who has finished the roadmap revisits its last lesson', () => {
  const state = next({
    roadmap,
    progressRows: [{
      student_id: 's1',
      lesson_id: 'lessons/it-b1/3.json',
      answered: 10,
      correct: 9,
      last_activity: new Date(NOW - DAY).toISOString()
    }]
  });

  assert.equal(state.lesson.number, 3);
  assert.equal(state.lesson.isReview, true);
  assert.equal(state.why.key, 'teacher.next.whyReviewLast');
  assert.equal(state.why.params.title, 'I connettivi');
});

test('materials report what the roadmap can prove', () => {
  const state = next({ roadmap });
  const byKey = Object.fromEntries(state.materials.map(item => [item.key, item.ready]));

  assert.equal(byKey['teacher.next.materialDeck'], true);
  assert.equal(byKey['teacher.next.materialStudio'], true);
  assert.equal(byKey['teacher.next.materialClassroom'], true);
});

test('links point at the classroom, the deck and Lesson Studio', () => {
  const state = next({ roadmap });

  assert.match(state.links.start, /classroom\.html\?student=s1&lesson=lessons\/it-b1\/1\.json/);
  assert.equal(state.links.deck, 'classroom.html?lesson=lessons/it-b1/1.json');
  assert.match(state.links.studio, /lesson-studio\.html\?course=general-it-b1&lesson=1/);
});

test('the hero renders the student, course, time, lesson, reason and links', () => {
  const html = render(next({
    roadmap,
    progressRows: [{
      student_id: 's1',
      lesson_id: 'lessons/it-b1/1.json',
      answered: 10,
      correct: 4,
      last_activity: new Date(NOW - DAY).toISOString()
    }]
  }), translate, label);

  assert.match(html, /Next lesson/);
  assert.match(html, /in 12 min/);
  assert.match(html, /Mina/);
  assert.match(html, /Italian B1/);
  assert.match(html, /Lesson 2 · L’anteriorità/);
  assert.match(html, /Why this one:/);
  assert.match(html, /Last lesson scored 40% correct/);
  assert.match(html, /Deck built/);
  assert.match(html, /Materials ready/);
  assert.match(html, /href="classroom\.html/);
  assert.match(html, /Preview deck/);
  assert.match(html, /Edit in Studio/);
});

test('no upcoming session renders a positive empty state instead of a blank card', () => {
  const html = render(next({ sessions: [] }), translate, label);
  assert.match(html, /No lesson scheduled next/);
  assert.match(html, /Open schedule/);
  assert.match(html, /Open catalog/);
});

test('a session without a lesson does not claim the materials are ready', () => {
  const html = render(next({ roadmap: null }), translate, label);
  assert.match(html, /Lesson to be chosen/);
  assert.doesNotMatch(html, /Materials ready/);
});

test('one minute uses the singular clock label', () => {
  const html = render(next({
    sessions: [session({ startsAt: new Date(NOW + MINUTE).toISOString() })]
  }), translate, label);
  assert.match(html, /in 1 min/);
  assert.match(html, /teacher-next__clock-cap">minute</);
});

test('mount unhides the container and renders into it', () => {
  const container = { hidden: true, innerHTML: '' };
  mount({
    container,
    sessions: [session()],
    progressRows: [],
    submissions: [],
    profilesMap,
    roadmap,
    studentLabel: label,
    now: NOW,
    translate
  });

  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /Mina/);
  assert.match(container.innerHTML, /Lesson 1/);
});

test('the visual preview loads the real module and renders every state', () => {
  const html = fs.readFileSync(path.join(ROOT, 'prototypes', 'teacher-next-preview.html'), 'utf8');
  assert.match(html, /shared\/js\/teacher-next\.js/);
  assert.match(html, /shared\/css\/teacher-next\.css/);
  assert.match(html, /id="mixed-preview"/);
  assert.match(html, /id="review-preview"/);
  assert.match(html, /id="empty-preview"/);
  assert.match(html, /id="mobile-preview"/);
  assert.match(html, /CosyTeacherNext\.mount/);
  assert.doesNotMatch(html, /\bproto\./);
});

test('teacher.html mounts the hero by default with a demo guard', () => {
  const html = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(html, /shared\/js\/teacher-next\.js/);
  assert.match(html, /shared\/css\/teacher-next\.css/);
  assert.match(html, /id="teacher-next"/);
  assert.match(html, /const TEACHER_NEXT_ENABLED = urlParams\.get\('teacherNext'\) !== '0'/);
  assert.match(html, /const TEACHER_NEXT_FORCE = urlParams\.get\('teacherNext'\) === '1'/);
  assert.match(html, /const hasRealSchedule = sessions\.some/);
  assert.equal((html.match(/CosyTeacherNext\.mount/g) || []).length, 1);
  assert.match(html, /window\.CosyTeacherNext\.computeNext/);
  assert.match(html, /startsAt: new Date\(day\.getFullYear/);
  assert.match(html, /window\.teacherWeekSessions = weekSessions;\s*refreshTeacherNext\(\);/);
  assert.match(html, /refreshTeacherNext\(\);\s*\}\s*window\.refreshTeacherDashboardMetrics/);
});

test('every teacher.next key used by the module exists in all five locales', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'teacher-next.js'), 'utf8');
  const keys = new Set(
    [...source.matchAll(/'teacher\.next\.[a-zA-Z0-9]+'/g)].map(match => match[0].slice(1, -1))
  );
  assert.ok(keys.size >= 30, `expected the module to use its copy keys, found ${keys.size}`);

  for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${lang}.json`), 'utf8'));
    const missing = [...keys].filter(key => !Object.prototype.hasOwnProperty.call(dictionary, key)).sort();
    assert.deepEqual(missing, [], `${lang}.json is missing teacher.next keys`);
  }
});
