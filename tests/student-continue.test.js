'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
const continueModule = require('../shared/js/student-continue.js');
const { loadState, render, renderFallback } = global.window.CosyStudentContinue;

const ROOT = path.join(__dirname, '..');

function progressClient(rows) {
  return {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        limit() { return Promise.resolve({ data: rows, error: null }); }
      };
    }
  };
}

function translate(key, params) {
  if (key === 'student.continue.resumeTitle') return `Resume ${params.lesson}`;
  if (key === 'student.continue.startTitle') return `Start ${params.lesson}`;
  if (key === 'student.continue.courseTitle') return `Open ${params.course}`;
  if (key === 'student.continue.next') return `Next: ${params.lesson}`;
  if (key === 'progress.answered') return `Answered: ${params.count}`;
  if (key === 'progress.correct') return `${params.pct}% correct`;
  if (key === 'progress.lastActivity') return `Last activity: ${params.date}`;
  return key;
}

const roadmap = {
  sequence: [
    { lessonNumber: 1, title: 'One', unit: 'Unit 1', lessonFile: 'lessons/it/1.json', status: 'published' },
    { lessonNumber: 2, title: 'Two', unit: 'Unit 1', lessonFile: 'lessons/it/2.json', status: 'published' }
  ]
};

function options(overrides = {}) {
  return {
    client: progressClient([]),
    userId: 'student-1',
    manifest: [{ id: 'c1', title: 'Italian B1', level: 'b1' }],
    enrollments: [{ enrollment_id: 'e1', course_id: 'c1' }],
    profile: { id: 'student-1', role: 'student' },
    loadRoadmap: async () => roadmap,
    getLessonState: () => 'available',
    isCourseAccessible: () => true,
    ...overrides
  };
}

test('the most recent lesson in an active enrollment becomes the resume state', async () => {
  const state = await loadState(options({
    client: progressClient([{
      lesson_id: 'lessons/it/1.json',
      answered: 4,
      correct: 3,
      last_activity: '2026-12-02T10:00:00Z',
      enrollment_id: 'e1'
    }])
  }));

  assert.equal(state.mode, 'resume');
  assert.equal(state.current.title, 'One');
  assert.equal(state.next.title, 'Two');
  assert.equal(state.enrollment.enrollment_id, 'e1');
});

test('a row from a revoked enrollment is skipped, not offered', async () => {
  const state = await loadState(options({
    client: progressClient([{
      lesson_id: 'lessons/it/1.json',
      answered: 4,
      correct: 3,
      last_activity: '2026-12-02T10:00:00Z',
      enrollment_id: 'revoked'
    }])
  }));

  assert.equal(state.mode, 'start');
  assert.equal(state.current.title, 'One');
  assert.equal(state.progress, null);
});

test('no progress rows starts at the first available lesson', async () => {
  const state = await loadState(options());
  assert.equal(state.mode, 'start');
  assert.equal(state.current.title, 'One');
  assert.equal(state.next, null);
});

test('no active enrollment returns null so the course fallback stays', async () => {
  const state = await loadState(options({ enrollments: [] }));
  assert.equal(state, null);
});

test('an unknown lesson id falls through to the start state', async () => {
  const state = await loadState(options({
    client: progressClient([{
      lesson_id: 'lessons/it/missing.json',
      answered: 4,
      correct: 3,
      last_activity: '2026-12-02T10:00:00Z',
      enrollment_id: 'e1'
    }])
  }));

  assert.equal(state.mode, 'start');
  assert.equal(state.current.title, 'One');
});

test('a row with zero answers is treated as not started', async () => {
  const state = await loadState(options({
    client: progressClient([{
      lesson_id: 'lessons/it/1.json',
      answered: 0,
      correct: 0,
      last_activity: '2026-12-02T10:00:00Z',
      enrollment_id: 'e1'
    }])
  }));

  assert.equal(state.mode, 'start');
});

test('the resume render names the lesson, the accuracy and the next lesson', () => {
  const html = render({
    mode: 'resume',
    course: { id: 'c1', title: 'Italian B1', level: 'b1' },
    enrollment: { enrollment_id: 'e1' },
    current: { title: 'One', unit: 'Unit 1', lessonFile: 'lessons/it/1.json' },
    next: { title: 'Two', lessonFile: 'lessons/it/2.json' },
    progress: { answered: 4, correct: 3, last_activity: '2026-12-02T10:00:00Z' }
  }, translate, () => '2 Dec');

  assert.match(html, /Resume One/);
  assert.match(html, /Answered: 4/);
  assert.match(html, /75% correct/);
  assert.match(html, /Last activity: 2 Dec/);
  assert.match(html, /Next: Two/);
  assert.match(html, /student\.html\?lesson=lessons%2Fit%2F1\.json&amp;course=c1&amp;enrollment=e1/);
  assert.doesNotMatch(html, /slides|minutes left|completed/i);
});

test('the render escapes a lesson title instead of injecting it', () => {
  const html = render({
    mode: 'resume',
    course: { id: 'c1', title: 'Italian B1', level: 'b1' },
    enrollment: { enrollment_id: 'e1' },
    current: { title: '<img src=x onerror=alert(1)>', unit: 'Unit 1', lessonFile: 'lessons/it/1.json' },
    next: null,
    progress: { answered: 2, correct: 1 }
  }, translate, () => '');

  assert.ok(!html.includes('<img'));
  assert.match(html, /&lt;img/);
});

test('the course fallback is a real link and needs no progress', () => {
  const html = renderFallback({ id: 'c1', title: 'Italian B1', level: 'b1' }, translate);
  assert.match(html, /Open Italian B1/);
  assert.match(html, /student\.html\?course=c1&amp;level=b1/);
  assert.match(html, /id="student-continue-title"/);
});

test('student.html mounts the band by default with an off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(html, /shared\/js\/student-continue\.js/);
  assert.match(html, /id="student-continue"/);
  assert.match(html, /CosyStudentContinue\.mount/);
  assert.match(html, /const STUDENT_CONTINUE_ENABLED = urlParams\.get\('studentContinue'\) !== '0'/);
  assert.match(html, /STUDENT_CONTINUE_ENABLED \? 'hidden' : ''/);
  assert.equal((html.match(/async function fetchStudentRoadmap/g) || []).length, 1);
  assert.match(html, /const roadmap = await fetchStudentRoadmap\(courseId\)/);
});

test('the visual preview loads the real module and renders every state', () => {
  const html = fs.readFileSync(path.join(ROOT, 'prototypes/student-continue-preview.html'), 'utf8');
  assert.match(html, /shared\/js\/student-continue\.js/);
  assert.match(html, /shared\/css\/student-continue\.css/);
  assert.match(html, /resume-preview/);
  assert.match(html, /start-preview/);
  assert.match(html, /course-preview/);
  assert.match(html, /mobile-preview/);
});
