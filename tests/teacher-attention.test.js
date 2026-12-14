'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/teacher-attention.js');
const { computeAttention, render, mount } = global.window.CosyTeacherAttention;

const ROOT = path.join(__dirname, '..');
const NOW = new Date('2026-12-02T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

function translate(key, params = {}) {
  const map = {
    'teacher.attention.kicker': 'Needs you',
    'teacher.attention.title': 'What needs your attention',
    'teacher.attention.hint': 'Names first, counts second.',
    'teacher.attention.items': `${params.count} items`,
    'teacher.attention.itemsOne': '1 item',
    'teacher.attention.review': 'Review',
    'teacher.attention.reviewTitle': `${params.count} submissions to review`,
    'teacher.attention.reviewTitleOne': '1 submission to review',
    'teacher.attention.helpTitle': `${params.count} students waiting for help`,
    'teacher.attention.helpTitleOne': '1 student waiting for help',
    'teacher.attention.openClassroom': 'Open classroom',
    'teacher.attention.recapTitle': `${params.count} lessons to recap`,
    'teacher.attention.recapTitleOne': '1 lesson to recap',
    'teacher.attention.writeRecaps': 'Write recaps',
    'teacher.attention.quietTitle': `${params.count} students have gone quiet`,
    'teacher.attention.quietTitleOne': '1 student has gone quiet',
    'teacher.attention.accuracyTitle': `${params.count} students below 60% accuracy`,
    'teacher.attention.accuracyTitleOne': '1 student below 60% accuracy',
    'teacher.attention.openStudents': 'Open students',
    'teacher.attention.overdueLabel': 'Overdue homework',
    'teacher.attention.openHomework': 'Open assignment',
    'teacher.attention.dueDate': `Due ${params.date}`,
    'teacher.attention.moreOverdue': `+ ${params.count} more overdue`,
    'teacher.attention.assignmentError': 'Overdue homework could not be loaded.',
    'teacher.attention.missedSession': 'Missed session',
    'teacher.attention.reviewSchedule': 'Review schedule',
    'teacher.attention.moreMissedSessions': `+ ${params.count} more missed sessions`,
    'teacher.attention.scheduleError': 'Missed sessions could not be loaded.',
    'teacher.attention.scheduleChecking': "Checking this week's schedule…",
    'teacher.attention.unavailable': 'Data unavailable',
    'teacher.attention.allClear': 'All clear',
    'teacher.attention.allClearHint': 'Nothing needs you right now.'
  };
  return map[key] || key;
}

function label(profile, id) {
  return (profile && profile.display_name) || `Student ${id}`;
}

function attention(overrides = {}) {
  return computeAttention({
    progressRows: [],
    submissions: [],
    profilesMap: {},
    now: NOW,
    ...overrides
  });
}

test('unreviewed submissions are grouped by student and counted', () => {
  const state = attention({
    submissions: [
      { student_id: 's1', status: 'submitted', lesson_id: 'l1' },
      { student_id: 's1', status: 'submitted', lesson_id: 'l2' },
      { student_id: 's2', status: 'submitted', lesson_id: 'l3' },
      { student_id: 's2', status: 'reviewed', lesson_id: 'l4' }
    ],
    profilesMap: {
      s1: { display_name: 'Mina' },
      s2: { display_name: 'Marco' }
    }
  });

  assert.equal(state.reviewCount, 3);
  assert.equal(state.review.length, 2);
  assert.equal(state.review[0].student_id, 's1');
  assert.equal(state.review[0].count, 2);
  assert.equal(state.total, 3);
});

test('a student quiet for more than 14 days is quiet, not also low accuracy', () => {
  const state = attention({
    progressRows: [{
      student_id: 's1',
      student_profile: { display_name: 'Sara' },
      answered: 20,
      correct: 5,
      last_activity: new Date(NOW - 20 * DAY).toISOString()
    }]
  });

  assert.equal(state.quiet.length, 1);
  assert.equal(state.quiet[0].student_id, 's1');
  assert.equal(state.lowAccuracy.length, 0);
});

test('a recent student below 60% accuracy is low accuracy, not quiet', () => {
  const state = attention({
    progressRows: [{
      student_id: 's2',
      student_profile: { display_name: 'Marco' },
      answered: 20,
      correct: 8,
      last_activity: new Date(NOW - 2 * DAY).toISOString()
    }]
  });

  assert.equal(state.quiet.length, 0);
  assert.equal(state.lowAccuracy.length, 1);
  assert.equal(state.lowAccuracy[0].pct, 40);
});

test('a recent student above the accuracy floor is not flagged', () => {
  const state = attention({
    progressRows: [{
      student_id: 's3',
      student_profile: { display_name: 'Luca' },
      answered: 20,
      correct: 16,
      last_activity: new Date(NOW - DAY).toISOString()
    }]
  });

  assert.equal(state.quiet.length, 0);
  assert.equal(state.lowAccuracy.length, 0);
  assert.equal(state.total, 0);
});

test('only assigned work past its due date is overdue', () => {
  const state = attention({
    assignments: [
      { homework_id: 'h1', student_id: 's1', status: 'assigned', due_at: new Date(NOW - DAY).toISOString() },
      { homework_id: 'h2', student_id: 's1', status: 'assigned', due_at: new Date(NOW + DAY).toISOString() },
      { homework_id: 'h3', student_id: 's1', status: 'submitted', due_at: new Date(NOW - DAY).toISOString() },
      { homework_id: 'h4', student_id: 's1', status: 'cancelled', due_at: new Date(NOW - DAY).toISOString() },
      { homework_id: 'h5', student_id: 's1', status: 'assigned', due_at: 'not-a-date' }
    ]
  });

  assert.equal(state.overdueAssignments.length, 1);
  assert.equal(state.overdueAssignments[0].homework_id, 'h1');
  assert.equal(state.total, 1);
});

test('only named no-show sessions become follow-up items', () => {
  const state = attention({
    sessions: [
      {
        id: 'missed-1',
        studentId: 's1',
        student: 'Mina',
        status: 'no_show',
        dateLabel: '1 Dec',
        time: '10:00',
        lessonTitle: 'Speaking practice',
        startsAt: new Date(NOW - DAY).toISOString()
      },
      { studentId: 's2', student: 'Marco', status: 'completed' },
      { student: '', status: 'no_show' }
    ]
  });

  assert.equal(state.missedSessions.length, 1);
  assert.equal(state.missedSessions[0].student_name, 'Mina');
  assert.equal(state.missedSessions[0].lesson, 'Speaking practice');
  assert.equal(state.total, 1);
});

test('missed-session follow-up links to the schedule without changing attendance', () => {
  const html = render(attention({
    sessions: [{
      studentId: 's1',
      student: 'Mina',
      status: 'no_show',
      dateLabel: '1 Dec',
      time: '10:00',
      lessonTitle: 'Speaking practice',
      startsAt: new Date(NOW - DAY).toISOString()
    }]
  }), translate, label);

  assert.match(html, /href="#teacher-schedule-section"/);
  assert.match(html, /Missed session/);
  assert.match(html, /Mina · 1 Dec · 10:00 · Speaking practice/);
  assert.match(html, /Review schedule/);
  assert.doesNotMatch(html, /Reschedule/);
});

test('schedule loading and errors never show a false all-clear', () => {
  const loading = render(attention({ scheduleState: 'loading' }), translate, label);
  assert.match(loading, /Checking this week&#39;s schedule/);
  assert.doesNotMatch(loading, /All clear/);

  const unavailable = render(attention({ scheduleState: 'error' }), translate, label);
  assert.match(unavailable, /Missed sessions could not be loaded/);
  assert.match(unavailable, /role="alert"/);
  assert.doesNotMatch(unavailable, /All clear/);
});

test('section links carry the marker the dashboard turns into a view switch', () => {
  const html = render(attention({
    progressRows: [{
      student_id: 's1',
      student_profile: { display_name: 'Sara' },
      answered: 20,
      correct: 5,
      last_activity: new Date(NOW - 20 * DAY).toISOString()
    }],
    submissions: [{ student_id: 's1', status: 'submitted', lesson_id: 'l1' }],
    assignments: [{
      homework_id: 'h1', student_id: 's1', course_id: 'c1', lesson_id: 'l1',
      title: 'Essay', status: 'assigned', due_at: new Date(NOW - DAY).toISOString()
    }],
    profilesMap: { s1: { display_name: 'Sara' } }
  }), translate, label);

  assert.match(html, /href="#student-roster-section" data-teacher-nav/);
  assert.match(html, /href="#my-students-section" data-teacher-nav/);
  // The overdue row opens a real page, so it must not be intercepted.
  assert.match(html, /href="homework\.html\?[^"]*">/);
  assert.doesNotMatch(html, /homework\.html\?[^"]*" data-teacher-nav/);
});

test('overdue homework opens the exact student assignment in its enrollment context', () => {
  const html = render(attention({
    assignments: [{
      homework_id: 'h1',
      student_id: 's1',
      student_profile: { display_name: 'Mina' },
      enrollment_id: 'e1',
      course_id: 'general-en-b2',
      lesson_id: 'en-b2-budget',
      title: 'Review the budget',
      status: 'assigned',
      due_at: new Date(NOW - DAY).toISOString()
    }]
  }), translate, label);

  assert.match(html, /href="homework\.html\?course=general-en-b2&amp;lesson=en-b2-budget&amp;homework=h1&amp;enrollment=e1&amp;student=s1"/);
  assert.match(html, /Overdue homework/);
  assert.match(html, /Mina · Review the budget · Due/);
  assert.match(html, /Open assignment/);
});

test('overdue rows without course context link to the roster, and query errors never say all clear', () => {
  const missingContext = render(attention({
    assignments: [{
      homework_id: 'h1',
      student_id: 's1',
      student_profile: { display_name: 'Mina' },
      title: 'Review',
      status: 'assigned',
      due_at: new Date(NOW - DAY).toISOString()
    }]
  }), translate, label);
  assert.match(missingContext, /href="#my-students-section"/);
  assert.match(missingContext, /Open students/);

  const unavailable = render(attention({ assignmentState: 'error' }), translate, label);
  assert.match(unavailable, /Data unavailable/);
  assert.match(unavailable, /role="alert"/);
  assert.doesNotMatch(unavailable, /All clear/);
});

test('the all-clear state is positive and needs no data', () => {
  const html = render(attention(), translate, label);
  assert.match(html, /Needs you/);
  assert.match(html, /All clear/);
  assert.match(html, /Nothing needs you right now/);
});

test('the mixed state names the students and links to the right sections', () => {
  const html = render(attention({
    progressRows: [
      {
        student_id: 's1',
        student_profile: { display_name: 'Sara' },
        answered: 20,
        correct: 5,
        last_activity: new Date(NOW - 20 * DAY).toISOString()
      },
      {
        student_id: 's2',
        student_profile: { display_name: 'Marco' },
        answered: 20,
        correct: 8,
        last_activity: new Date(NOW - 2 * DAY).toISOString()
      }
    ],
    submissions: [
      { student_id: 's1', status: 'submitted', lesson_id: 'l1' },
      { student_id: 's1', status: 'submitted', lesson_id: 'l2' }
    ],
    profilesMap: {
      s1: { display_name: 'Sara' },
      s2: { display_name: 'Marco' }
    }
  }), translate, label);

  assert.match(html, /2 submissions to review/);
  assert.match(html, /Sara \(2\)/);
  assert.match(html, /1 student has gone quiet/);
  assert.match(html, /Marco 40%/);
  assert.match(html, /href="#student-roster-section"/);
  assert.match(html, /href="#my-students-section"/);
  assert.match(html, /4 items/);
});

test('mount unhides the container and renders into it', () => {
  const container = { hidden: true, innerHTML: '' };
  mount({
    container,
    progressRows: [],
    submissions: [{ student_id: 's1', status: 'submitted' }],
    profilesMap: { s1: { display_name: 'Mina' } },
    studentLabel: label,
    now: NOW,
    translate
  });

  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /1 submission to review/);
  assert.match(container.innerHTML, /Mina \(1\)/);
});

test('the visual preview loads the real module and renders every state', () => {
  const html = fs.readFileSync(path.join(ROOT, 'prototypes', 'teacher-attention-preview.html'), 'utf8');
  assert.match(html, /shared\/js\/teacher-attention\.js/);
  assert.match(html, /shared\/css\/teacher-attention\.css/);
  assert.match(html, /id="mixed-preview"/);
  assert.match(html, /id="clear-preview"/);
  assert.match(html, /id="mobile-preview"/);
  assert.match(html, /homework_id: 'hw-overdue-1'/);
  assert.match(html, /assignments: data\.assignments/);
  assert.match(html, /CosyTeacherAttention\.mount/);
  assert.doesNotMatch(html, /\bproto\./);
});

test('teacher.html mounts the queue by default with an off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(html, /shared\/js\/teacher-attention\.js/);
  assert.match(html, /shared\/css\/teacher-attention\.css/);
  assert.match(html, /id="teacher-attention"/);
  assert.match(html, /const TEACHER_ATTENTION_ENABLED = urlParams\.get\('teacherAttention'\) !== '0'/);
  assert.equal((html.match(/CosyTeacherAttention\.mount/g) || []).length, 1);
  assert.match(html, /progressRows: window\.myStudentsProgressData/);
  assert.match(html, /submissions: window\.allTeacherSubmissions/);
  assert.match(html, /assignments: window\.overdueTeacherAssignments/);
  assert.match(html, /assignmentState: teacherAssignmentMetricsState/);
  assert.match(html, /sessions: window\.teacherScheduleRows/);
  assert.match(html, /scheduleState: teacherScheduleMetricsState/);
  assert.match(html, /window\.teacherScheduleRows = weekSessions/);
  assert.match(html, /\.from\("homework_assignments"\)[\s\S]*?\.eq\("status", "assigned"\)[\s\S]*?\.lt\("due_at", new Date\(\)\.toISOString\(\)\)/);
});

test('attention queue messages exist in all shipped locales', () => {
  const keys = [
    'teacher.attention.overdueLabel',
    'teacher.attention.openHomework',
    'teacher.attention.dueDate',
    'teacher.attention.moreOverdue',
    'teacher.attention.assignmentError',
    'teacher.attention.missedSession',
    'teacher.attention.reviewSchedule',
    'teacher.attention.moreMissedSessions',
    'teacher.attention.scheduleError',
    'teacher.attention.scheduleChecking',
    'teacher.attention.unavailable'
  ];
  for (const locale of ['en', 'fr', 'it', 'el', 'ru']) {
    const messages = JSON.parse(fs.readFileSync(
      path.join(ROOT, 'shared', 'i18n', `${locale}.json`),
      'utf8'
    ));
    for (const key of keys) assert.ok(messages[key], `${locale} is missing ${key}`);
  }
});

const recapRow = (overrides = {}) => Object.assign({
  studentId: 's1',
  lessonTitle: 'Greetings',
  dateLabel: '13 Dec'
}, overrides);

test('a finished lesson with no recap joins the queue, with the student named', () => {
  const state = attention({
    recapsToWrite: [recapRow()],
    profilesMap: { s1: { display_name: 'Ada' } }
  });
  assert.equal(state.recapSessions.length, 1);
  assert.equal(state.recapSessions[0].student_name, 'Ada');
  assert.equal(state.recapSessions[0].lesson, 'Greetings');
  assert.equal(state.total, 1, 'the recap counts towards the queue total');

  const html = render(state, translate, label);
  assert.match(html, /1 lesson to recap/);
  assert.match(html, /Write recaps/);
  assert.match(html, /href="#teacher-recaps-section" data-teacher-nav/);
  assert.match(html, /Ada/);
});

test('recaps are listed between review and quiet students', () => {
  const state = attention({
    recapsToWrite: [recapRow(), recapRow({ studentId: 's2' })],
    progressRows: [{ student_id: 's3', last_activity: new Date(NOW - 30 * DAY).toISOString() }]
  });
  const html = render(state, translate, label);
  assert.match(html, /2 lessons to recap/);
  assert.ok(html.indexOf('lessons to recap') < html.indexOf('gone quiet'), 'recaps come before quiet students');
});

test('no recap rows leaves the all clear alone', () => {
  const state = attention({ recapsToWrite: [] });
  assert.deepEqual(state.recapSessions, []);
  assert.equal(state.total, 0);
  assert.match(render(state, translate, label), /Nothing needs you right now\./);
});

test('mount forwards the recap rows it is given', () => {
  const container = { innerHTML: '', hidden: true };
  mount({
    container,
    progressRows: [],
    submissions: [],
    recapsToWrite: [recapRow({ studentId: 's9' })],
    profilesMap: { s9: { display_name: 'Nadia' } },
    studentLabel: label,
    now: NOW,
    translate
  });
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /1 lesson to recap/);
  assert.match(container.innerHTML, /Nadia/);
});

test('a student with a hand up is the first thing the queue shows', () => {
  const state = attention({
    helpRequests: [
      { studentId: 's1', studentName: 'Ada', lesson: 'Greetings', requestedAt: NOW - 2000 },
      { studentId: 's2', studentName: 'Bo', lesson: 'Greetings', requestedAt: NOW - 60000 }
    ],
    recapsToWrite: [recapRow()]
  });
  assert.equal(state.helpWaiting.length, 2);
  assert.equal(state.total, 3, 'help, recap, nothing else');

  const html = render(state, translate, label);
  assert.match(html, /2 students waiting for help/);
  assert.match(html, /Open classroom/);
  assert.match(html, /href="classroom.html"/);
  assert.ok(html.indexOf('waiting for help') < html.indexOf('to recap'), 'help comes before recaps');
  assert.ok(html.indexOf('Bo · Ada') < html.indexOf('to recap'), 'the longest wait is named first');
});

test('a single hand up is written in the singular', () => {
  const state = attention({ helpRequests: [{ studentId: 's1', studentName: 'Ada', requestedAt: NOW }] });
  assert.match(render(state, translate, label), /1 student waiting for help/);
});

test('no hands up leaves the queue to the rest', () => {
  const state = attention({ helpRequests: [] });
  assert.deepEqual(state.helpWaiting, []);
  assert.equal(state.total, 0);
});
