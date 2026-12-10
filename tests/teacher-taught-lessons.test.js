'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

global.window = {};
require('../shared/js/teacher-taught-lessons.js');
const M = global.window.CosyTeacherTaughtLessons;

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

const TEACHER = { id: 't1', role: 'teacher' };
const COURSE = 'general-en-a1';
const LESSON_1 = 'en/a1/unit-1/lesson-1.xml';
const LESSON_2 = 'en/a1/unit-1/lesson-2.xml';

// A chainable, awaitable stand-in for the Supabase query builder.
function fakeClient(options = {}) {
  const state = {
    links: options.links || [{ student_id: 's2' }, { student_id: 's1' }],
    profiles: options.profiles || [{ id: 's1', display_name: 'Alex' }, { id: 's2', display_name: 'Dana' }],
    marks: options.marks || [],
    insertError: options.insertError || null,
    deleteRows: options.deleteRows,
    marksError: options.marksError || null
  };
  const calls = [];
  return {
    calls, state,
    from(table) {
      const op = { table, kind: 'select', filters: [], payload: null };
      const query = {
        select() { return query; },
        eq(column, value) { op.filters.push(['eq', column, value]); return query; },
        in(column, values) { op.filters.push(['in', column, values]); return query; },
        limit(count) { op.limit = count; return query; },
        insert(row) { op.kind = 'insert'; op.payload = row; return query; },
        delete() { op.kind = 'delete'; return query; },
        then(resolve, reject) {
          calls.push({ ...op });
          let result;
          if (table === 'teacher_students') result = { data: state.links, error: null };
          else if (table === 'profiles') result = { data: state.profiles, error: null };
          else if (op.kind === 'insert') {
            result = state.insertError
              ? { data: null, error: state.insertError }
              : { data: [{ taught_lesson_id: 'new-1', student_id: op.payload.student_id, lesson_id: op.payload.lesson_id }], error: null };
            if (!state.insertError) state.marks.push({ taught_lesson_id: 'new-1', student_id: op.payload.student_id, lesson_id: op.payload.lesson_id });
          } else if (op.kind === 'delete') {
            const id = op.filters.find(f => f[1] === 'taught_lesson_id')[2];
            const rows = state.deleteRows !== undefined ? state.deleteRows : state.marks.filter(m => m.taught_lesson_id === id).map(m => ({ taught_lesson_id: m.taught_lesson_id }));
            result = { data: rows, error: null };
          } else result = { data: state.marksError ? null : state.marks, error: state.marksError };
          return Promise.resolve(result).then(resolve, reject);
        }
      };
      return query;
    }
  };
}

async function setup(options) {
  const dom = new JSDOM(`<body><main id="root">
    <div class="taught-marker" data-lesson="${LESSON_1}"></div>
    <div class="taught-marker" data-lesson="${LESSON_2}"></div></main></body>`);
  const root = dom.window.document.getElementById('root');
  const client = fakeClient(options);
  const warn = console.warn; console.warn = () => {};
  await M.mount({ root, client, profile: TEACHER, courseId: COURSE });
  await tick();
  console.warn = warn;
  return { root, client, marker: n => root.querySelectorAll('.taught-marker')[n] };
}

test('a teacher\'s students are their active linked students, sorted by name', async () => {
  const client = fakeClient();
  const students = await M.loadStudents(client, TEACHER);
  assert.deepEqual(students, [{ id: 's1', name: 'Alex' }, { id: 's2', name: 'Dana' }]);
  const link = client.calls.find(c => c.table === 'teacher_students');
  assert.deepEqual(link.filters, [['eq', 'teacher_id', 't1'], ['eq', 'status', 'active']]);

  const none = fakeClient({ links: [] });
  assert.deepEqual(await M.loadStudents(none, TEACHER), []);
  assert.equal(none.calls.some(c => c.table === 'profiles'), false, 'no profile lookup when there are no students');

  const blank = fakeClient({ profiles: [{ id: 's1', display_name: '  ' }] });
  assert.deepEqual(await M.loadStudents(blank, TEACHER), [{ id: 's1', name: 'Student' }]);

  const founder = fakeClient();
  await M.loadStudents(founder, { id: 'f1', role: 'founder' });
  const all = founder.calls.find(c => c.table === 'profiles');
  assert.deepEqual(all.filters, [['eq', 'role', 'student']]);
  assert.equal(all.limit, M.MAX_STUDENTS);
});

test('marks are read for this course and grouped by lesson', async () => {
  const client = fakeClient({ marks: [
    { taught_lesson_id: 'm1', student_id: 's1', lesson_id: LESSON_1 },
    { taught_lesson_id: 'm2', student_id: 's2', lesson_id: LESSON_1 },
    { taught_lesson_id: 'm3', student_id: 's1', lesson_id: LESSON_2 }
  ] });
  const marks = await M.loadMarks(client, COURSE);
  assert.deepEqual(marks.get(LESSON_1).map(m => m.studentId), ['s1', 's2']);
  assert.deepEqual(marks.get(LESSON_2), [{ id: 'm3', studentId: 's1' }]);
  assert.deepEqual(client.calls.find(c => c.table === 'taught_lessons').filters, [['eq', 'course_id', COURSE]]);
});

test('the box offers only students not yet marked, labels each remove button, and escapes names', () => {
  const say = key => key;
  const students = [{ id: 's1', name: 'Alex' }, { id: 's2', name: '<img src=x onerror=alert(1)>' }];
  const html = M.markerInnerHtml({ students, marks: [{ id: 'm1', studentId: 's1' }], message: null, say });
  const dom = new JSDOM(`<body>${html}</body>`).window.document;
  assert.deepEqual([...dom.querySelectorAll('select option')].map(o => o.value), ['', 's2']);
  assert.equal(dom.querySelector('[data-taught-undo]').getAttribute('data-taught-undo'), 'm1');
  assert.equal(dom.querySelector('img'), null);
  assert.ok(dom.querySelector('option[value="s2"]').textContent.includes('<img'));

  const allMarked = M.markerInnerHtml({ students: [students[0]], marks: [{ id: 'm1', studentId: 's1' }], message: null, say });
  assert.doesNotMatch(allMarked, /<select/, 'nobody left to choose');
  assert.match(M.markerInnerHtml({ students: [], marks: [], message: null, say: k => k }), /noStudents/);
  assert.match(M.markerInnerHtml({ students, marks: [], message: { error: true, text: 'x' }, say }), /role="alert"/);
});

test('mounting fills every lesson box once the students and marks have loaded', async () => {
  const { marker } = await setup({ marks: [{ taught_lesson_id: 'm1', student_id: 's1', lesson_id: LESSON_1 }] });
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 1);
  assert.deepEqual([...marker(0).querySelectorAll('select option')].map(o => o.textContent), ['Choose a student', 'Dana']);
  assert.deepEqual([...marker(1).querySelectorAll('select option')].map(o => o.textContent), ['Choose a student', 'Alex', 'Dana']);
});

test('marking a lesson as taught writes exactly one row, as the signed-in teacher, and shows it', async () => {
  const { client, marker } = await setup();
  marker(0).querySelector('select').value = 's1';
  marker(0).querySelector('[data-taught-mark]').click();
  await tick();
  const insert = client.calls.find(c => c.kind === 'insert');
  assert.deepEqual(insert.payload, { student_id: 's1', teacher_id: 't1', course_id: COURSE, lesson_id: LESSON_1 });
  assert.equal(client.calls.filter(c => c.kind === 'insert').length, 1);
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 1);
  assert.match(marker(0).textContent, /Alex/);
  assert.match(marker(0).querySelector('[role="status"]').textContent, /now opens for Alex/);
  assert.deepEqual([...marker(0).querySelectorAll('select option')].map(o => o.textContent), ['Choose a student', 'Dana']);
  assert.equal(marker(1).querySelectorAll('.taught-marker__chip').length, 0, 'the other lesson is untouched');
});

test('with no student chosen, nothing is written', async () => {
  const { client, marker } = await setup();
  marker(0).querySelector('[data-taught-mark]').click();
  await tick();
  assert.equal(client.calls.some(c => c.kind === 'insert'), false);
});

test('undoing removes the mark by its id and the chip', async () => {
  const { client, marker } = await setup({ marks: [{ taught_lesson_id: 'm1', student_id: 's1', lesson_id: LESSON_1 }] });
  marker(0).querySelector('[data-taught-undo]').click();
  await tick();
  const del = client.calls.find(c => c.kind === 'delete');
  assert.deepEqual(del.filters, [['eq', 'taught_lesson_id', 'm1']]);
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 0);
  assert.match(marker(0).textContent, /Removed for Alex/);
  assert.ok([...marker(0).querySelectorAll('select option')].some(o => o.value === 's1'), 'the student can be chosen again');
});

test('if the database removes nothing, the chip stays and an error is shown', async () => {
  const { marker } = await setup({ marks: [{ taught_lesson_id: 'm1', student_id: 's1', lesson_id: LESSON_1 }], deleteRows: [] });
  marker(0).querySelector('[data-taught-undo]').click();
  await tick();
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 1);
  assert.ok(marker(0).querySelector('[role="alert"]'));
});

test('a refused save shows an error and adds no chip', async () => {
  const { marker } = await setup({ insertError: { code: '42501', message: 'row-level security' } });
  marker(0).querySelector('select').value = 's2';
  marker(0).querySelector('[data-taught-mark]').click();
  await tick();
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 0);
  assert.match(marker(0).querySelector('[role="alert"]').textContent, /Could not save/);
});

test('a lesson someone already marked (another tab) is shown as marked, not as an error', async () => {
  const { client, marker } = await setup({ insertError: { code: '23505', message: 'duplicate' } });
  client.state.marks.push({ taught_lesson_id: 'other', student_id: 's2', lesson_id: LESSON_1 });
  marker(0).querySelector('select').value = 's2';
  marker(0).querySelector('[data-taught-mark]').click();
  await tick();
  assert.equal(marker(0).querySelector('[role="alert"]'), null);
  assert.equal(marker(0).querySelectorAll('.taught-marker__chip').length, 1);
});

test('before the database change is applied the roadmap simply has no button', async () => {
  const { root } = await setup({ marksError: { code: '42P01', message: 'relation "taught_lessons" does not exist' } });
  assert.equal(root.querySelectorAll('.taught-marker').length, 0);
});

test('the hint and the placeholder escape their text', () => {
  assert.match(M.hintHtml(), /opens it for that student/);
  assert.match(M.placeholderHtml('a"><script>'), /data-lesson="a&quot;&gt;&lt;script&gt;"/);
  assert.equal(M.placeholderHtml(''), '');
});

test('teacher.html puts the button on each available lesson of the course roadmap', () => {
  const html = read('teacher.html');
  assert.match(html, /shared\/js\/teacher-taught-lessons\.js/);
  assert.match(html, /shared\/css\/teacher-taught-lessons\.css/);
  assert.match(html, /CosyTeacherTaughtLessons\.hintHtml\(taughtTranslate\)/);
  const card = html.indexOf('placeholderHtml(lessonPath)');
  assert.ok(card > html.indexOf('teacher.html?lesson=${encodeURIComponent(lessonPath)}'), 'the box sits under the open-lesson button');
  assert.match(html, /appRoot\.innerHTML = html;[\s\S]{0,700}CosyTeacherTaughtLessons\.mount\(\{[\s\S]{0,300}courseId/);
});

test('every translation key the button uses exists in all five languages', () => {
  const source = read('shared/js/teacher-taught-lessons.js');
  const used = [...source.matchAll(/'(teacher\.taught\.\w+)'/g)].map(m => m[1]);
  assert.equal(new Set(used).size, 10);
  const english = JSON.parse(read('shared/i18n/en.json'));
  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(read(`shared/i18n/${lang}.json`));
    const missing = used.filter(key => typeof dictionary[key] !== 'string' || !dictionary[key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
    if (lang !== 'en') {
      for (const key of used) assert.notEqual(dictionary[key], english[key], `${lang} ${key} is still English`);
      for (const key of ['teacher.taught.remove', 'teacher.taught.saved', 'teacher.taught.removed']) assert.match(dictionary[key], /\{student\}/, `${lang} ${key} keeps its {student} placeholder`);
    }
  }
});

test('the migration lets a teacher mark only their own students, and nobody edit a mark', () => {
  const sql = read('supabase/migrations/20261209000000_taught_lessons.sql');
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON public\.taught_lessons FROM PUBLIC, anon, authenticated;\s*GRANT SELECT, INSERT, DELETE ON public\.taught_lessons TO authenticated/, 'revoke everything first: Supabase grants all privileges by default');
  assert.doesNotMatch(sql, /GRANT[^;]*UPDATE[^;]*taught_lessons/);
  assert.match(sql, /FOR INSERT[\s\S]{0,200}teacher_id = auth\.uid\(\)\s+AND public\.teaches_student\(student_id\)/);
  assert.match(sql, /UNIQUE \(student_id, lesson_id\)/);
  assert.match(sql, /FROM public\.taught_lessons tl\s+WHERE tl\.student_id = auth\.uid\(\)/);
  // It must keep working on a database that lacks the classroom, recap or session tables.
  for (const table of ['classroom_presence', 'classroom_sessions', 'lesson_recaps', 'teaching_sessions']) {
    assert.match(sql, new RegExp(`to_regclass\\('public\\.${table}'\\) IS NOT NULL`), `${table} is only read when it exists`);
  }
});
