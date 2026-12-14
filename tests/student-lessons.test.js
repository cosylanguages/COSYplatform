'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

global.window = {};
require('../shared/js/student-lessons.js');
const L = global.window.CosyStudentLessons;

const ROOT = path.join(__dirname, '..');
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const NOW = new Date('2026-12-09T12:00:00Z').getTime();
const iso = ms => new Date(ms).toISOString();
const SID = '11111111-1111-4111-8111-111111111111';

function row(over = {}) {
  return {
    teaching_session_id: 's1', teacher_id: 't1', course_id: 'general-en-b1', lesson_title: '',
    starts_at: iso(NOW - 2 * DAY), duration_minutes: 60, status: 'completed', ...over
  };
}

test('history keeps finished lessons, calls an ended lesson without a status "pending", and drops the rest', () => {
  const rows = [
    row({ teaching_session_id: 'done' }),
    row({ teaching_session_id: 'missed', status: 'no_show', starts_at: iso(NOW - 3 * DAY) }),
    row({ teaching_session_id: 'cancelled', status: 'cancelled', starts_at: iso(NOW - 4 * DAY) }),
    row({ teaching_session_id: 'unconfirmed', status: 'scheduled', starts_at: iso(NOW - 5 * 60 * MIN) }),
    row({ teaching_session_id: 'running', status: 'scheduled', starts_at: iso(NOW - 20 * MIN) }),
    row({ teaching_session_id: 'future', status: 'scheduled', starts_at: iso(NOW + DAY) }),
    row({ teaching_session_id: 'future-done', status: 'completed', starts_at: iso(NOW + DAY) }),
    row({ starts_at: 'nonsense' }),
    null
  ];
  const history = L.selectHistory(rows, NOW);
  assert.deepEqual(history.map(s => `${s.id}:${s.key}`), [
    'unconfirmed:pending', 'done:completed', 'missed:no_show', 'cancelled:cancelled'
  ]);
  assert.deepEqual(L.selectHistory('nope', NOW), []);
});

test('a lesson we failed to teach, and one that moved, are part of the student history', () => {
  const history = L.selectHistory([
    row({ teaching_session_id: 'absent', status: 'teacher_absent', starts_at: iso(NOW - 1 * DAY) }),
    row({ teaching_session_id: 'moved', status: 'rescheduled', starts_at: iso(NOW - 2 * DAY) })
  ], NOW);
  assert.deepEqual(history.map(s => `${s.id}:${s.key}`), ['absent:teacher_absent', 'moved:rescheduled']);
  assert.equal(L.summarise(history, NOW).teacher_absent, 1);
  const html = L.render({ history, now: NOW, visible: 10 });
  assert.match(html, /Teacher absent/);
  assert.match(html, /Rescheduled/);
});

test('the 30-day summary ignores older lessons', () => {
  const history = L.selectHistory([
    row({ teaching_session_id: 'a' }),
    row({ teaching_session_id: 'b', status: 'no_show', starts_at: iso(NOW - 10 * DAY) }),
    row({ teaching_session_id: 'c', status: 'cancelled', starts_at: iso(NOW - 20 * DAY) }),
    row({ teaching_session_id: 'old', starts_at: iso(NOW - 60 * DAY) })
  ], NOW);
  assert.deepEqual(L.summarise(history, NOW), { completed: 1, no_show: 1, teacher_absent: 0, cancelled: 1 });
});

function fakeClient({ sessions = [row()], sessionsError = null, profiles = [{ id: 't1', display_name: 'Damir' }], profilesError = null, courses = [{ id: 'general-en-b1', title: 'General English B1' }], coursesThrow = false } = {}) {
  const calls = [];
  return {
    calls,
    from(table) {
      const query = {
        select(columns) { calls.push([table, 'select', columns]); return query; },
        eq(column, value) { calls.push([table, 'eq', column, value]); return query; },
        in(column, values) { calls.push([table, 'in', column, values]); return query; },
        gte(column, value) { calls.push([table, 'gte', column, value]); return query; },
        lte(column, value) { calls.push([table, 'lte', column, value]); return query; },
        order(column, options) { calls.push([table, 'order', column, options]); return query; },
        limit(count) { calls.push([table, 'limit', count]); return query; },
        then(resolve, reject) {
          if (table === 'courses' && coursesThrow) return Promise.reject(new Error('courses blew up')).then(resolve, reject);
          const result = table === 'teaching_sessions' ? { data: sessions, error: sessionsError }
            : table === 'profiles' ? { data: profilesError ? null : profiles, error: profilesError }
              : { data: courses, error: null };
          return Promise.resolve(result).then(resolve, reject);
        }
      };
      return query;
    }
  };
}

test('it asks only for the student\'s own finished-window lessons and never requests notes', async () => {
  const client = fakeClient();
  await L.loadHistory(client, NOW, SID);
  const sessionCalls = client.calls.filter(c => c[0] === 'teaching_sessions');
  assert.deepEqual(sessionCalls[0], ['teaching_sessions', 'select', L.COLUMNS]);
  assert.doesNotMatch(L.COLUMNS, /notes/i, 'teacher notes must never be requested');
  assert.deepEqual(sessionCalls.find(c => c[1] === 'eq'), ['teaching_sessions', 'eq', 'student_id', SID]);
  assert.deepEqual(sessionCalls.find(c => c[1] === 'lte'), ['teaching_sessions', 'lte', 'starts_at', iso(NOW)]);
  assert.deepEqual(sessionCalls.find(c => c[1] === 'gte'), ['teaching_sessions', 'gte', 'starts_at', iso(NOW - 90 * DAY)]);
  assert.deepEqual(sessionCalls.find(c => c[1] === 'order'), ['teaching_sessions', 'order', 'starts_at', { ascending: false }]);
  assert.deepEqual(sessionCalls.find(c => c[1] === 'limit'), ['teaching_sessions', 'limit', 60]);
});

test('teacher and course names are added, and a failed name lookup never loses the list', async () => {
  const ok = await L.loadHistory(fakeClient(), NOW, SID);
  assert.equal(ok[0].teacher, 'Damir');
  assert.equal(ok[0].course, 'General English B1');

  const noProfiles = await L.loadHistory(fakeClient({ profilesError: new Error('denied') }), NOW, SID);
  assert.equal(noProfiles.length, 1);
  assert.equal(noProfiles[0].teacher, '');

  const noCourses = await L.loadHistory(fakeClient({ coursesThrow: true }), NOW, SID);
  assert.equal(noCourses.length, 1);
  assert.equal(noCourses[0].course, '');

  const none = fakeClient({ sessions: [] });
  assert.deepEqual(await L.loadHistory(none, NOW, SID), []);
  assert.equal(none.calls.some(c => c[0] === 'profiles' || c[0] === 'courses'), false, 'no lookups when there are no lessons');
});

test('a failed lessons read is reported, not swallowed', async () => {
  await assert.rejects(() => L.loadHistory(fakeClient({ sessionsError: new Error('boom') }), NOW, SID), /boom/);
  await assert.rejects(() => L.loadHistory(fakeClient({ sessions: null }), NOW, SID), /not a list/);
  await assert.rejects(() => L.loadHistory(null, NOW, SID), /unavailable/);
});

test('a database without a lessons table shows "no lessons yet", but a real failure is still an error', async () => {
  const missing = [
    { code: 'PGRST205', message: "Could not find the table 'public.teaching_sessions' in the schema cache" },
    { code: '42P01', message: 'relation "public.teaching_sessions" does not exist' },
    { message: 'relation "teaching_sessions" does not exist' }
  ];
  for (const sessionsError of missing) {
    assert.deepEqual(await L.loadHistory(fakeClient({ sessionsError, sessions: null }), NOW, SID), [], JSON.stringify(sessionsError));
  }
  for (const sessionsError of [new Error('boom'), { code: '42501', message: 'permission denied for table teaching_sessions' }, { code: 'PGRST301', message: 'JWT expired' }]) {
    await assert.rejects(() => L.loadHistory(fakeClient({ sessionsError }), NOW, SID), undefined, JSON.stringify(sessionsError));
  }

  const dom = new JSDOM('<body><div id="c"></div></body>');
  const container = dom.window.document.getElementById('c');
  await L.mount({ container, client: fakeClient({ sessionsError: missing[0], sessions: null }), studentId: SID, now: () => NOW });
  assert.equal(container.querySelector('[role="alert"]'), null, 'no error message for the student');
  assert.match(container.textContent, /No lessons yet/);
});

test('rendering: kind wording, escaping, summary and the empty and error states', async () => {
  const history = await L.loadHistory(fakeClient({
    sessions: [row({ status: 'no_show' }), row({ teaching_session_id: 's2', status: 'scheduled', starts_at: iso(NOW - 5 * 60 * MIN) })],
    profiles: [{ id: 't1', display_name: '<b>Damir</b>' }]
  }), NOW, SID);
  const html = L.render({ history, visible: 10, now: NOW });
  assert.match(html, /Missed/);
  assert.match(html, /Awaiting confirmation/);
  // Check what a person reads, not class names such as "--no_show".
  const visible = new JSDOM(`<body>${html}</body>`).window.document.body.textContent;
  assert.doesNotMatch(visible, /absent|no.?show|your fault|failed/i);
  assert.doesNotMatch(html, /<b>Damir<\/b>/);
  assert.match(html, /&lt;b&gt;Damir&lt;\/b&gt;/);
  assert.match(L.render({ history: [], visible: 10, now: NOW }), /No lessons yet/);
  assert.match(L.render({ error: true, history: [], visible: 10, now: NOW }), /role="alert"/);
  assert.match(L.render({ loading: true, history: [], visible: 10, now: NOW }), /Loading your lessons/);
});

test('it uses the page translator when it has the key and English when it does not', () => {
  const history = L.selectHistory([row()], NOW).map(s => Object.assign({}, s, { teacher: 'Damir', course: 'B1' }));
  const french = { 'student.lessons.title': 'Mes cours', 'student.lessons.status.completed': 'Cours suivi', 'student.schedule.withTeacher': 'Avec {teacher}' };
  const translate = key => french[key] || key;
  // makeTranslator is private, so go through mount's translate option.
  const dom = new JSDOM('<body><div id="c"></div></body>');
  const container = dom.window.document.getElementById('c');
  global.window.CosyI18n = undefined;
  return L.mount({ container, client: fakeClient(), studentId: SID, now: () => NOW, translate }).then(() => {
    assert.match(container.textContent, /Mes cours/);
    assert.match(container.textContent, /Cours suivi/);
    assert.match(container.textContent, /Avec Damir/);
    assert.match(container.textContent, /Show more|Last 30 days/, 'missing keys fall back to English');
    void history;
  });
});

test('ten lessons show at first and "Show more" reveals the next ten', async () => {
  const sessions = Array.from({ length: 23 }, (_, i) => row({ teaching_session_id: `s${i}`, starts_at: iso(NOW - (i + 1) * DAY) }));
  const dom = new JSDOM('<body><div id="c"></div></body>');
  const container = dom.window.document.getElementById('c');
  await L.mount({ container, client: fakeClient({ sessions }), studentId: SID, now: () => NOW });
  assert.equal(container.querySelectorAll('.student-lessons__item').length, 10);
  container.querySelector('[data-lessons-more]').click();
  assert.equal(container.querySelectorAll('.student-lessons__item').length, 20);
  container.querySelector('[data-lessons-more]').click();
  assert.equal(container.querySelectorAll('.student-lessons__item').length, 23);
  assert.equal(container.querySelector('[data-lessons-more]'), null);
});

test('a failed read shows a calm error inside the card', async () => {
  const dom = new JSDOM('<body><div id="c"></div></body>');
  const container = dom.window.document.getElementById('c');
  const error = console.error; console.error = () => {};
  await L.mount({ container, client: fakeClient({ sessionsError: new Error('boom') }), studentId: SID, now: () => NOW });
  console.error = error;
  assert.ok(container.querySelector('[role="alert"]'));
  assert.match(container.textContent, /unavailable right now/);
});

test('every translation key the card uses exists in all five locales', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared/js/student-lessons.js'), 'utf8');
  // Keys ending in a dot are prefixes that the code completes at run time, so list those completions explicitly.
  const used = new Set([...source.matchAll(/'(student\.(?:lessons|schedule)\.[\w.]*\w)'/g)].map(m => m[1]));
  ['completed', 'no_show', 'teacher_absent', 'rescheduled', 'cancelled', 'pending']
    .forEach(status => used.add(`student.lessons.status.${status}`));
  assert.ok(used.size >= 12);
  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    const missing = [...used].filter(key => !(key in dictionary));
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
  }
});

test('student.html adds a My lessons view without moving the other sections', () => {
  const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(html, /shared\/js\/student-lessons\.js/);
  assert.match(html, /shared\/css\/student-lessons\.css/);
  assert.match(html, /<section id="student-lessons" aria-labelledby="student-lessons-title"><\/section>/);
  assert.match(html, /lessons: byId\('student-lessons'\)/);
  assert.match(html, /\{ id: 'lessons', label: 'My lessons', key: 'shell\.nav\.lessons', icon: 'list' \}/);
  assert.match(html, /CosyStudentLessons\.mount\(\{[\s\S]*studentId: profile && profile\.id/);
});
