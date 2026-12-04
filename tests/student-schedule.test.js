'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/student-schedule.js');
const { normaliseSession, loadSessions, render, mount } = global.window.CosyStudentSchedule;

const ROOT = path.join(__dirname, '..');

function session(overrides = {}) {
  return {
    teaching_session_id: 'session-1',
    teacher_id: 'teacher-1',
    teacher_name: 'Giulia',
    course_id: 'general-it-b1',
    course_title: 'Italian B1',
    lesson_id: 'lesson-1',
    lesson_title: 'Raccontare un episodio',
    starts_at: '2026-12-05T18:00:00Z',
    duration_minutes: 50,
    status: 'scheduled',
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

test('student schedule loads only upcoming rows through the canonical RPC', async () => {
  const client = clientWith([session()]);
  const sessions = await loadSessions(client);

  assert.equal(client.calls[0].name, 'list_my_scheduled_sessions');
  assert.deepEqual(client.calls[0].args, { p_limit: 3 });
  assert.equal(sessions[0].teacher, 'Giulia');
  assert.equal(sessions[0].course, 'Italian B1');
  assert.equal(sessions[0].lesson, 'Raccontare un episodio');
  assert.equal(sessions[0].startsAt, '2026-12-05T18:00:00.000Z');
});

test('student schedule surfaces RPC failures and rejects invalid rows', async () => {
  await assert.rejects(loadSessions(clientWith(null, new Error('RPC failed'))), /RPC failed/);
  await assert.rejects(loadSessions(clientWith([session({ starts_at: 'bad-date' })])), /invalid start time/);
});

test('session rendering escapes profile text and presents the schedule details', () => {
  const row = normaliseSession(session({
    teacher_name: '<img src=x onerror=alert(1)>',
    course_title: 'Italian & <B1>',
    lesson_title: 'A "story"'
  }));
  const html = render([row], {
    translate: (key, params = {}) => key === 'student.schedule.withTeacher'
      ? `With ${params.teacher}`
      : key,
    formatDate: () => 'Sat, Dec 5',
    formatTime: () => '6:00 PM'
  });

  assert.match(html, /Italian &amp; &lt;B1&gt;/);
  assert.match(html, /A &quot;story&quot;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /Sat, Dec 5/);
  assert.match(html, /6:00 PM/);
});

test('student schedule distinguishes empty and unavailable states', () => {
  assert.match(render([], { translate: key => key }), /student\.schedule\.empty/);
  assert.match(render([], { error: true, translate: key => key }), /role="alert"/);
  assert.match(render([], { loading: true, translate: key => key }), /student\.schedule\.loading/);
});

test('mount renders loading, then the fetched upcoming session', async () => {
  const container = { innerHTML: '' };
  const pending = mount({
    container,
    client: clientWith([session()]),
    translate: key => key,
    formatDate: () => 'Saturday',
    formatTime: () => '18:00'
  });

  assert.match(container.innerHTML, /student\.schedule\.loading/);
  await pending;
  assert.match(container.innerHTML, /Italian B1/);
  assert.match(container.innerHTML, /Saturday/);
});

test('student workspace mounts the schedule module and all shipped locales have its copy', () => {
  const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(html, /shared\/js\/student-schedule\.js/);
  assert.match(html, /id="student-upcoming"/);
  assert.match(html, /CosyStudentSchedule\.mount/);

  const keys = [
    'student.schedule.kicker',
    'student.schedule.title',
    'student.schedule.loading',
    'student.schedule.empty',
    'student.schedule.error',
    'student.schedule.withTeacher',
    'student.schedule.course'
  ];
  for (const locale of ['en', 'fr', 'it', 'ru', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${locale}.json`), 'utf8'));
    for (const key of keys) assert.ok(dictionary[key], `${locale}.json includes ${key}`);
  }
});
