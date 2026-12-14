'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/student-homework.js');
const { normaliseHomework, loadHomework, render, mount } = global.window.CosyStudentHomework;

const ROOT = path.join(__dirname, '..');
const NOW = new Date('2026-12-04T12:00:00Z').getTime();

function assignment(overrides = {}) {
  return {
    homework_id: 'hw-1',
    title: 'Write a short story',
    instructions: 'Use three past-tense verbs.',
    status: 'assigned',
    due_at: '2026-12-06T12:00:00Z',
    course_id: 'general-it-b1',
    course_title: 'Italian B1',
    lesson_id: 'it-b1-lesson-4',
    teacher_name: 'Giulia',
    ...overrides
  };
}

function clientWith(data, error = null) {
  return {
    calls: [],
    async rpc(name, args) {
      this.calls.push({ name, args });
      return { data, error };
    }
  };
}

function translate(key, params = {}) {
  const labels = {
    'student.homework.kicker': 'Your assignments',
    'student.homework.loading': 'Loading homework',
    'student.homework.empty': 'Nothing assigned',
    'student.homework.error': 'Homework unavailable',
    'homework.inboxTitle': 'Homework inbox',
    'homework.openHomework': 'Open homework',
    'homework.due': `Due ${params.date}`,
    'homework.overdue': 'Overdue',
    'homework.notStarted': 'Not started',
    'homework.submitted': 'Submitted',
    'homework.withTeacher': 'With your teacher',
    'homework.reviewed': 'Reviewed',
    'homework.done': 'Done',
    'student.schedule.course': 'Course not specified'
  };
  return labels[key] || key;
}

test('student homework uses the student-scoped RPC and excludes cancelled assignments', async () => {
  const client = clientWith([
    assignment(),
    assignment({ homework_id: 'hw-cancelled', status: 'cancelled' })
  ]);
  const rows = await loadHomework(client);

  assert.deepEqual(client.calls, [{ name: 'list_my_homework', args: undefined }]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'hw-1');
  assert.equal(rows[0].courseId, 'general-it-b1');
  assert.equal(rows[0].lessonId, 'it-b1-lesson-4');
  assert.equal(rows[0].dueAt, '2026-12-06T12:00:00.000Z');
});

test('student homework rejects RPC failures and malformed assignment data', async () => {
  await assert.rejects(loadHomework(clientWith(null, new Error('RPC failed'))), /RPC failed/);
  await assert.rejects(loadHomework(clientWith({})), /response was not a list/);
  await assert.rejects(loadHomework(clientWith([assignment({ due_at: 'not-a-date' })])), /invalid data/);
  assert.equal(normaliseHomework(assignment({ status: 'unexpected' })), null);
});

test('student homework preview escapes assignment content and preserves course and lesson routes', () => {
  const row = normaliseHomework(assignment({
    title: '<img src=x onerror=alert(1)>',
    course_title: 'Italian & <B1>',
    due_at: '2026-12-01T12:00:00Z'
  }));
  const html = render([row], {
    translate,
    now: NOW,
    formatDate: () => '1 Dec'
  });

  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /Italian &amp; &lt;B1&gt;/);
  assert.match(html, /href="homework\.html\?course=general-it-b1&amp;lesson=it-b1-lesson-4&amp;homework=hw-1"/);
  assert.match(html, /Overdue/);
});

test('student homework displays assignment status and limits the dashboard preview', () => {
  const rows = [
    normaliseHomework(assignment({ homework_id: 'hw-1', status: 'submitted' })),
    normaliseHomework(assignment({ homework_id: 'hw-2', status: 'reviewed' })),
    normaliseHomework(assignment({ homework_id: 'hw-3', status: 'assigned' })),
    normaliseHomework(assignment({ homework_id: 'hw-4', status: 'done' }))
  ];
  const html = render(rows, { translate, now: NOW, formatDate: () => '6 Dec' });

  assert.match(html, /With your teacher/);
  assert.match(html, /Reviewed/);
  assert.match(html, /Due 6 Dec/);
  assert.equal((html.match(/class="student-homework__row"/g) || []).length, 3);
  assert.match(render([rows[3]], { translate }), /Done/);
});

test('student homework distinguishes loading, empty and unavailable states', () => {
  assert.match(render([], { loading: true, translate }), /Loading homework/);
  assert.match(render([], { translate }), /Nothing assigned/);
  assert.match(render([], { error: true, translate }), /role="alert"/);
  assert.match(render([], { error: true, translate }), /Homework unavailable/);
});

test('student homework mount renders the fetched inbox and leaves visible errors', async () => {
  const container = { innerHTML: '' };
  const pending = mount({
    container,
    client: clientWith([assignment()]),
    translate,
    now: NOW,
    formatDate: () => '6 Dec'
  });

  assert.match(container.innerHTML, /Loading homework/);
  await pending;
  assert.match(container.innerHTML, /Write a short story/);

  const failedContainer = { innerHTML: '' };
  const originalError = console.error;
  console.error = () => {};
  try {
    await mount({
      container: failedContainer,
      client: clientWith(null, new Error('RPC failed')),
      translate
    });
  } finally {
    console.error = originalError;
  }
  assert.match(failedContainer.innerHTML, /role="alert"/);
  assert.match(failedContainer.innerHTML, /Homework unavailable/);
});

test('student workspace mounts the real inbox and all locales include its copy', () => {
  const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(html, /shared\/js\/student-homework\.js/);
  assert.match(html, /shared\/css\/student-homework\.css/);
  assert.match(html, /id="student-homework"/);
  assert.match(html, /CosyStudentHomework\.mount/);

  for (const locale of ['en', 'fr', 'it', 'ru', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${locale}.json`), 'utf8'));
    for (const key of [
      'student.homework.kicker',
      'student.homework.loading',
      'student.homework.empty',
      'student.homework.error'
    ]) {
      assert.ok(dictionary[key], `${locale}.json includes ${key}`);
    }
    for (const key of [
      'homework.inboxTitle',
      'homework.openHomework',
      'homework.due',
      'homework.overdue',
      'homework.notStarted',
      'homework.submitted',
      'homework.withTeacher',
      'homework.reviewed',
      'homework.done'
    ]) {
      assert.ok(dictionary[key], `${locale}.json includes ${key}`);
    }
  }
});
