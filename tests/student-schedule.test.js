'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/student-schedule.js');
const {
  JOIN_WINDOW_MS,
  normaliseSession,
  joinHref,
  joinIsOpen,
  loadSessions,
  render,
  renderNext,
  mount
} = global.window.CosyStudentSchedule;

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

test('a lesson opens its classroom in the last fifteen minutes before the start', () => {
  const row = normaliseSession(session());
  assert.equal(row.courseId, 'general-it-b1');
  assert.equal(row.lessonId, 'lesson-1');
  assert.equal(row.durationMinutes, 50);
  assert.equal(joinHref(row), 'classroom.html?course=general-it-b1&lesson=lesson-1&durationMinutes=50');

  const startsAt = new Date(row.startsAt).getTime();
  const translate = key => key;

  const open = render([row], { translate, now: startsAt - 10 * 60 * 1000 });
  assert.match(open, /class="student-upcoming__join"/);
  assert.match(open, /href="classroom\.html\?course=general-it-b1&amp;lesson=lesson-1&amp;durationMinutes=50"/);
  assert.match(open, /student\.schedule\.joinNow/);

  const closed = render([row], { translate, now: startsAt - 60 * 60 * 1000 });
  assert.doesNotMatch(closed, /student-upcoming__join/);

  assert.equal(joinIsOpen(row, startsAt - 10 * 60 * 1000), true);
  assert.equal(joinIsOpen(row, startsAt - 16 * 60 * 1000), false);
  assert.equal(JOIN_WINDOW_MS, 15 * 60 * 1000);
});

test('a session without a lesson keeps its row but offers no classroom', () => {
  const row = normaliseSession(session({ lesson_id: '', duration_minutes: null }));
  assert.equal(joinHref(row), '');
  assert.equal(joinIsOpen(row, Date.parse(row.startsAt)), false);
  const html = render([row], { translate: key => key, now: Date.parse(row.startsAt) });
  assert.match(html, /data-session-id="session-1"/);
  assert.doesNotMatch(html, /classroom\.html/);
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
  assert.match(html, /id="student-next"/);
  assert.match(html, /hero: document\.getElementById\('student-next'\)/);
  assert.match(html, /CosyStudentSchedule\.mount/);

  const keys = [
    'student.schedule.kicker',
    'student.schedule.title',
    'student.schedule.loading',
    'student.schedule.empty',
    'student.schedule.error',
    'student.schedule.withTeacher',
    'student.schedule.course',
    'student.schedule.joinNow',
    'student.next.kicker',
    'student.next.starting',
    'student.next.opens'
  ];
  for (const locale of ['en', 'fr', 'it', 'ru', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${locale}.json`), 'utf8'));
    for (const key of keys) assert.ok(dictionary[key], `${locale}.json includes ${key}`);
  }
});

test('the hero names the next lesson and counts down to it', () => {
  const row = normaliseSession(session());
  const startsAt = Date.parse(row.startsAt);
  const t = (key, params = {}) => (params.teacher ? `${key}:${params.teacher}` : key);
  const html = renderNext([row], {
    translate: t,
    locale: 'en',
    now: startsAt - 3 * 60 * 60 * 1000,
    formatDate: () => 'Saturday',
    formatTime: () => '18:00'
  });

  assert.match(html, /id="student-next-title"/);
  assert.match(html, /student\.next\.kicker/);
  assert.match(html, /Raccontare un episodio/);
  assert.match(html, /Italian B1/);
  assert.match(html, /student\.schedule\.withTeacher:Giulia/);
  assert.match(html, /Saturday · 18:00/);
  assert.match(html, /in 3 hours/);
  assert.match(html, /student\.next\.opens/);
  assert.doesNotMatch(html, /classroom\.html/);
});

test('the hero turns into the way in once the window opens, and says so when it has started', () => {
  const row = normaliseSession(session());
  const startsAt = Date.parse(row.startsAt);
  const t = key => key;

  const open = renderNext([row], { translate: t, locale: 'en', now: startsAt - 5 * 60 * 1000 });
  assert.match(open, /class="student-next__join"/);
  assert.match(open, /classroom\.html\?course=general-it-b1/);
  assert.match(open, /in 5 minutes/);
  assert.doesNotMatch(open, /student\.next\.opens/);

  const started = renderNext([row], { translate: t, now: startsAt + 60 * 1000 });
  assert.match(started, /student\.next\.starting/);
  assert.match(started, /student-next__join/);
});

test('no session means no hero at all', () => {
  assert.equal(renderNext([], { translate: key => key }), '');
  assert.equal(renderNext(null, { translate: key => key }), '');
});

test('mount paints the hero and keeps it hidden when there is no session', async () => {
  const container = { innerHTML: '', isConnected: true };
  const hero = { innerHTML: '', hidden: false };

  await mount({ container, hero, client: clientWith([]), translate: key => key });
  assert.equal(hero.hidden, true);
  assert.equal(hero.innerHTML, '');
  // The timetable still explains itself on Schedule.
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /student\.schedule\.empty/);

  const hero2 = { innerHTML: '', hidden: false };
  await mount({
    container,
    hero: hero2,
    client: clientWith([session()]),
    translate: key => key,
    now: Date.parse('2026-12-12T15:00:00Z'),
    formatDate: () => 'Saturday',
    formatTime: () => '18:00'
  });
  assert.equal(hero2.hidden, false);
  assert.match(hero2.innerHTML, /Raccontare un episodio/);
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /student-upcoming__item/);
});

test('the timetable lists every session, because it lives on its own view', async () => {
  const container = { innerHTML: '', hidden: true };
  const hero = { innerHTML: '', hidden: false };
  const later = session({
    teaching_session_id: 'session-2',
    starts_at: '2026-12-08T18:00:00Z',
    lesson_title: 'Il congiuntivo'
  });

  await mount({
    container,
    hero,
    client: clientWith([session(), later]),
    translate: key => key,
    now: Date.parse('2026-12-05T12:00:00Z'),
    formatDate: () => 'Saturday',
    formatTime: () => '18:00'
  });

  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /Raccontare un episodio/);
  assert.match(container.innerHTML, /Il congiuntivo/);
  assert.match(hero.innerHTML, /Raccontare un episodio/);
});

test('the student page puts the timetable on Schedule, not under the hero', () => {
  const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(html, /home: \[\.\.\.byId\('student-attention', 'student-next', 'student-last-lesson', 'student-credits', 'student-continue', 'student-today'\)/);
  assert.match(html, /schedule: byId\('student-upcoming', 'student-weekly'\)/);
});

test('the timetable asks for and draws more than three sessions', async () => {
  let asked = null;
  const client = { rpc: async (name, params) => { asked = params; return { data: [], error: null }; } };
  await loadSessions(client, 10);
  assert.equal(asked.p_limit, 10);
  await loadSessions(client);
  assert.equal(asked.p_limit, 3);

  const rows = Array.from({ length: 6 }, (_, i) => session({
    teaching_session_id: `s${i}`,
    starts_at: `2026-12-${String(6 + i).padStart(2, '0')}T18:00:00Z`
  })).map(normaliseSession);

  assert.equal((render(rows, { translate: key => key, limit: 10 }).match(/student-upcoming__item/g) || []).length, 6);
  assert.equal((render(rows, { translate: key => key }).match(/student-upcoming__item/g) || []).length, 3);
});
