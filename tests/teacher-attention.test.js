'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/due-words.js');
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
    'teacher.attention.actionGrade': 'Grade the work',
    'teacher.attention.actionGradeOne': `Grade ${params.name}’s work`,
    'teacher.attention.actionProgress': 'See their progress',
    'teacher.attention.actionProgressOne': `See ${params.name}’s progress`,
    'teacher.attention.showAll': `Show all ${params.count}`,
    'teacher.attention.showLess': 'Show less',
    'teacher.attention.actionRecap': 'Write the recap',
    'teacher.attention.actionSchedule': 'Open the schedule',
    'teacher.attention.actionStudent': 'Open the student',
    'teacher.attention.overdueLabel': 'Overdue homework',
    'teacher.attention.openHomework': 'Open assignment',
    'teacher.attention.dueDate': `Due ${params.date}`,
    'teacher.attention.dueToday': 'due today',
    'teacher.attention.dueTomorrow': 'due tomorrow',
    'teacher.attention.dueIn': `due in ${params.count} days`,
    'teacher.attention.dueOverdueOne': 'overdue since yesterday',
    'teacher.attention.dueOverdue': `overdue by ${params.count} days`,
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
  assert.match(html, /Open the schedule/);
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
    }, {
      student_id: 's2',
      student_profile: { display_name: 'Nils' },
      answered: 20,
      correct: 5,
      last_activity: new Date(NOW - 25 * DAY).toISOString()
    }],
    submissions: [
      { student_id: 's1', status: 'submitted', lesson_id: 'l1' },
      { student_id: 's2', status: 'submitted', lesson_id: 'l1' }
    ],
    assignments: [{
      homework_id: 'h1', student_id: 's1', course_id: 'c1', lesson_id: 'l1',
      title: 'Essay', status: 'assigned', due_at: new Date(NOW - DAY).toISOString()
    }],
    profilesMap: { s1: { display_name: 'Sara' }, s2: { display_name: 'Nils' } }
  }), translate, label);

  // A row about several students is a shortcut to a section, so it keeps the marker.
  assert.match(html, /href="#student-roster-section" data-teacher-nav/);
  assert.match(html, /href="#my-students-section" data-teacher-nav/);
  // The overdue row opens a real page, so it must not be intercepted.
  assert.match(html, /href="homework\.html\?[^"]*"[^>]*>/);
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
  assert.match(html, /Mina · Review the budget · overdue since yesterday/);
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
  // Without a homework link the row still acts on the one student it names.
  assert.match(missingContext, /Open the student/);
  assert.match(missingContext, /data-teacher-student="s1"/);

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
    'teacher.attention.dueToday',
    'teacher.attention.dueTomorrow',
    'teacher.attention.dueIn',
    'teacher.attention.dueOverdueOne',
    'teacher.attention.dueOverdue',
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
  assert.match(html, /Write the recap/);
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

// --- Each row says what it does, and rows about one student act on that student ----------------

function rowsOf(html) {
  return html.split('<a class="teacher-attention__item').slice(1);
}

test('each destination has one verb, and no row falls back to a catch-all', () => {
  const html = render(attention({
    progressRows: [
      { student_id: 's1', answered: 12, correct: 5, last_activity: new Date(NOW - DAY).toISOString() },
      { student_id: 's2', answered: 12, correct: 11, last_activity: new Date(NOW - 30 * DAY).toISOString() }
    ],
    submissions: [{ student_id: 's2', status: 'submitted' }],
    assignments: [{
      homework_id: 'h1', student_id: 's1', course_id: 'c1', lesson_id: 'l1',
      student_profile: { display_name: 'Mina' }, title: 'Review', status: 'assigned',
      due_at: new Date(NOW - DAY).toISOString()
    }],
    sessions: [{ student_id: 's1', status: 'no_show', dateLabel: 'Mon', lessonTitle: 'Budget' }],
    helpRequests: [{ studentId: 's1', studentName: 'Mina', lesson: 'Budget', requestedAt: NOW - 60000 }],
    recapsToWrite: [{ student_id: 's1', studentProfile: { display_name: 'Mina' }, lessonTitle: 'Budget' }]
  }), translate, label);

  const rows = rowsOf(html).map(row => ({
    href: (row.match(/href="([^"]*)"/) || [])[1],
    verb: (row.match(/teacher-attention__action">([^<]*)</) || [])[1]
  })).filter(row => row.verb);

  assert.ok(rows.length >= 6, `expected several rows, got ${rows.length}`);
  // The verb describes where the click lands, so one destination cannot wear two names.
  const verbsByHref = new Map();
  rows.forEach(row => {
    const seen = verbsByHref.get(row.href);
    assert.ok(!seen || seen === row.verb, `${row.href} is called both "${seen}" and "${row.verb}"`);
    verbsByHref.set(row.href, row.verb);
  });
  assert.equal(new Set(verbsByHref.values()).size, verbsByHref.size,
    `two destinations share a verb: ${[...verbsByHref.entries()].map(([href, verb]) => `${verb} → ${href}`).join(', ')}`);
  assert.doesNotMatch(html, /Open students/);
});

test('a row about one student names them and carries the id the page needs', () => {
  const single = render(attention({
    progressRows: [
      { student_id: 's2', answered: 12, correct: 11, last_activity: new Date(NOW - 30 * DAY).toISOString() }
    ],
    profilesMap: { s2: { display_name: 'Mina' } }
  }), translate, label);
  assert.match(single, /1 student has gone quiet/);
  assert.match(single, /See Mina’s progress/);
  assert.match(single, /data-teacher-student="s2"/);
  assert.match(single, /data-teacher-student-name="Mina"/);
});

test('a row about several students keeps the plural verb and no single-student hook', () => {
  const many = render(attention({
    progressRows: [
      { student_id: 's2', answered: 1, correct: 1, last_activity: new Date(NOW - 30 * DAY).toISOString() },
      { student_id: 's3', answered: 1, correct: 1, last_activity: new Date(NOW - 40 * DAY).toISOString() }
    ]
  }), translate, label);
  assert.match(many, /See their progress/);
  assert.doesNotMatch(many, /data-teacher-student=/);
});

test('a row that opens a real page is never treated as a person row', () => {
  const html = render(attention({
    assignments: [{
      homework_id: 'h1', student_id: 's1', course_id: 'c1', lesson_id: 'l1',
      student_profile: { display_name: 'Mina' }, title: 'Essay', status: 'assigned',
      due_at: new Date(NOW - DAY).toISOString()
    }],
    profilesMap: { s1: { display_name: 'Mina' } }
  }), translate, label);

  const overdue = rowsOf(html).find(row => /homework\.html/.test(row));
  assert.ok(overdue, 'expected the overdue row');
  // The page handles [data-teacher-student] clicks, so the assignment link must not carry it.
  assert.doesNotMatch(overdue, /data-teacher-student/);
});

test('a single submission to grade is named, a pile of them is not', () => {
  const one = render(attention({
    submissions: [{ student_id: 's2', status: 'submitted' }],
    profilesMap: { s2: { display_name: 'Mina' } }
  }), translate, label);
  assert.match(one, /Grade Mina’s work/);
  assert.match(one, /data-teacher-student="s2"/);

  const two = render(attention({
    submissions: [{ student_id: 's2', status: 'submitted' }, { student_id: 's3', status: 'submitted' }]
  }), translate, label);
  assert.match(two, /Grade the work/);
  assert.doesNotMatch(two, /data-teacher-student=/);
});

test('low accuracy acts on the student when there is only one', () => {
  const html = render(attention({
    progressRows: [
      { student_id: 's2', answered: 20, correct: 5, last_activity: new Date(NOW - DAY).toISOString() }
    ],
    profilesMap: { s2: { display_name: 'Mina' } }
  }), translate, label);
  assert.match(html, /1 student below 60% accuracy/);
  assert.match(html, /See Mina’s progress/);
  assert.match(html, /data-teacher-student="s2"/);
});

test('every single-student hook names a student the queue actually lists', () => {
  const html = render(attention({
    progressRows: [
      { student_id: 's2', answered: 12, correct: 11, last_activity: new Date(NOW - 30 * DAY).toISOString() },
      { student_id: 's3', answered: 20, correct: 4, last_activity: new Date(NOW - DAY).toISOString() }
    ],
    submissions: [{ student_id: 's4', status: 'submitted' }],
    profilesMap: { s2: { display_name: 'Mina' }, s4: { display_name: 'Tomas' } }
  }), translate, label);

  const hooks = [...html.matchAll(/data-teacher-student="([^"]+)" data-teacher-student-name="([^"]*)"/g)]
    .map(match => ({ id: match[1], name: match[2] }));
  assert.ok(hooks.length >= 2);
  for (const hook of hooks) {
    assert.ok(hook.id, 'a hook without an id is a dead click');
    assert.ok(hook.name && !/^Student /.test(hook.name), `hook names nobody: ${hook.name}`);
    assert.ok(html.includes(hook.name), `${hook.name} is not on the card`);
  }
});


// A queue that can grow without limit stops being read as a queue.
function crowded() {
  const old = new Date(NOW - 20 * DAY).toISOString();
  return attention({
    progressRows: [
      { student_id: 's1', student_profile: { display_name: 'Sara' }, answered: 20, correct: 5, last_activity: old },
      { student_id: 's2', student_profile: { display_name: 'Marco' }, answered: 20, correct: 8, last_activity: new Date(NOW - DAY).toISOString() },
      { student_id: 's3', student_profile: { display_name: 'Tao' }, answered: 30, correct: 9, last_activity: new Date(NOW - DAY).toISOString() }
    ],
    submissions: [
      { student_id: 's1', status: 'submitted', lesson_id: 'l1' },
      { student_id: 's1', status: 'submitted', lesson_id: 'l2' }
    ],
    assignments: [
      { homework_id: 'h1', student_id: 's1', status: 'assigned', due_at: new Date(NOW - DAY).toISOString() },
      { homework_id: 'h2', student_id: 's2', status: 'assigned', due_at: new Date(NOW - 2 * DAY).toISOString() }
    ],
    sessions: [
      { id: 'm1', studentId: 's1', student: 'Sara', status: 'no_show', dateLabel: '1 Dec', time: '10:00', lessonTitle: 'Speaking', startsAt: new Date(NOW - DAY).toISOString() },
      { id: 'm2', studentId: 's2', student: 'Marco', status: 'no_show', dateLabel: '1 Dec', time: '11:00', lessonTitle: 'Reading', startsAt: new Date(NOW - DAY).toISOString() },
      { id: 'm3', studentId: 's3', student: 'Tao', status: 'no_show', dateLabel: '2 Dec', time: '09:00', lessonTitle: 'Writing', startsAt: new Date(NOW - DAY).toISOString() },
      { id: 'm4', studentId: 's1', student: 'Sara', status: 'no_show', dateLabel: '2 Dec', time: '12:00', lessonTitle: 'Listening', startsAt: new Date(NOW - DAY).toISOString() }
    ],
    recapsToWrite: [{ student_id: 's1', student_name: 'Sara' }],
    helpRequests: [{ student_id: 's2', student_name: 'Marco' }]
  });
}

test('the queue shows five rows and keeps the rest one press away', () => {
  const state = crowded();
  assert.ok(state.total > 5, `only ${state.total} rows to cap`);
  const html = render(state, translate, label);
  const [visible, rest = ''] = html.split('<div class="teacher-attention__more"');

  const rowCount = html => (html.match(/class="teacher-attention__item[ "]/g) || []).length;
  assert.equal(rowCount(visible), 5);
  assert.ok(rowCount(rest) >= 1);
  assert.match(rest, /data-attention-more-list hidden/);
  assert.match(html, /data-attention-more aria-expanded="false"/);
  // "All" counts rows of the queue, not the individual items behind them.
  assert.match(html, new RegExp(`Show all ${rowCount(visible) + rowCount(rest)}`));
});

test('a short queue has no toggle at all', () => {
  const html = render(attention({ submissions: [{ student_id: 's1', status: 'submitted' }] }), translate, label);
  assert.doesNotMatch(html, /data-attention-more/);
  assert.doesNotMatch(html, /Show all/);
});

test('pressing the toggle reveals the rest and flips its own label', () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<section id="queue"></section>');
  const document = dom.window.document;
  const container = document.getElementById('queue');

  const previous = global.window;
  global.window = dom.window;
  delete require.cache[require.resolve('../shared/js/due-words.js')];
  delete require.cache[require.resolve('../shared/js/teacher-attention.js')];
  require('../shared/js/teacher-attention.js');
  const queue = global.window.CosyTeacherAttention;

  queue.mount({
    container,
    progressRows: [
      { student_id: 's1', student_profile: { display_name: 'Sara' }, answered: 20, correct: 5, last_activity: new Date(NOW - 20 * DAY).toISOString() },
      { student_id: 's2', student_profile: { display_name: 'Marco' }, answered: 20, correct: 8, last_activity: new Date(NOW - DAY).toISOString() }
    ],
    submissions: [{ student_id: 's1', status: 'submitted', lesson_id: 'l1' }],
    assignments: [{ homework_id: 'h1', student_id: 's2', status: 'assigned', due_at: new Date(NOW - DAY).toISOString() }],
    sessions: [
      { id: 'm1', studentId: 's1', student: 'Sara', status: 'no_show', dateLabel: '1 Dec', time: '10:00', lessonTitle: 'Speaking', startsAt: new Date(NOW - DAY).toISOString() },
      { id: 'm2', studentId: 's2', student: 'Marco', status: 'no_show', dateLabel: '1 Dec', time: '11:00', lessonTitle: 'Reading', startsAt: new Date(NOW - DAY).toISOString() }
    ],
    recapsToWrite: [{ student_id: 's1', student_name: 'Sara' }],
    helpRequests: [{ student_id: 's2', student_name: 'Marco' }],
    profilesMap: { s1: { display_name: 'Sara' }, s2: { display_name: 'Marco' } },
    studentLabel: label,
    now: NOW,
    translate
  });

  const toggle = container.querySelector('[data-attention-more]');
  const rest = container.querySelector('[data-attention-more-list]');
  assert.ok(toggle && rest, 'a crowded queue renders a toggle');
  assert.equal(rest.hidden, true);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');

  toggle.click();

  assert.equal(rest.hidden, false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.match(toggle.textContent, /Show less/);

  toggle.click();

  assert.equal(rest.hidden, true);
  assert.match(toggle.textContent, /Show all/);

  global.window = previous;
});

// The teacher and the student describe the same deadline with the same words.
test('an overdue row counts the days instead of printing a date', () => {
  const html = render(computeAttention({
    progressRows: [], submissions: [], sessions: [], helpRequests: [],
    assignments: [{
      homework_id: 'h1',
      student_id: 's1',
      student_profile: { display_name: 'Mina' },
      title: 'Review the budget',
      status: 'assigned',
      due_at: new Date(NOW - 3 * DAY).toISOString()
    }],
    now: NOW
  }), translate, label);

  assert.match(html, /overdue by 3 days/);
  assert.doesNotMatch(html, /\d{1,2}\/\d{1,2}\/\d{4}/);
});

test('homework with no deadline is not called overdue', () => {
  const html = render(computeAttention({
    progressRows: [], submissions: [], sessions: [], helpRequests: [],
    assignments: [{
      homework_id: 'h1',
      student_id: 's1',
      student_profile: { display_name: 'Mina' },
      title: 'Review the budget',
      status: 'assigned',
      due_at: null
    }],
    now: NOW
  }), translate, label);

  assert.match(html, /All clear/);
  assert.doesNotMatch(html, /Overdue homework/);
});

test('the shared clock decides the wording, not the wall clock', () => {
  const state = computeAttention({
    progressRows: [], submissions: [], sessions: [], helpRequests: [],
    assignments: [{
      homework_id: 'h1',
      student_id: 's1',
      student_profile: { display_name: 'Mina' },
      title: 'Review the budget',
      status: 'assigned',
      due_at: new Date(NOW - 5 * DAY).toISOString()
    }],
    now: NOW
  });

  assert.equal(state.now, NOW);
  assert.match(render(state, translate, label), /overdue by 5 days/);
});
