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
    upsertError: options.upsertError || null,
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
        upsert(rows, opts) { op.kind = 'upsert'; op.payload = rows; op.options = opts; return query; },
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
          } else if (op.kind === 'upsert') {
            if (state.upsertError) result = { data: null, error: state.upsertError };
            else {
              const added = op.payload
                .filter(row => !state.marks.some(m => m.student_id === row.student_id && m.lesson_id === row.lesson_id))
                .map((row, i) => ({ taught_lesson_id: `bulk-${state.marks.length + i}`, student_id: row.student_id, lesson_id: row.lesson_id }));
              state.marks.push(...added);
              result = { data: added, error: null };
            }
          } else if (op.kind === 'delete') {
            const filter = op.filters.find(f => f[1] === 'taught_lesson_id');
            const ids = filter[0] === 'in' ? filter[2] : [filter[2]];
            const rows = state.deleteRows !== undefined ? state.deleteRows : state.marks.filter(m => ids.includes(m.taught_lesson_id)).map(m => ({ taught_lesson_id: m.taught_lesson_id }));
            if (state.deleteRows === undefined) state.marks = state.marks.filter(m => !ids.includes(m.taught_lesson_id));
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
  const card = html.indexOf('taughtMarker(lessonPath, item.lessonNumber)');
  assert.ok(card > html.indexOf('teacher.html?lesson=${encodeURIComponent(lessonPath)}'), 'the box sits under the open-lesson button');
  // The marker is painted with the row (a marker added afterwards moved 177 rows), so the data is
  // read before the html is written and handed to mount instead of being fetched by it.
  const loadAt = html.indexOf('CosyTeacherTaughtLessons.load(taughtOptions)');
  const writeAt = html.indexOf('appRoot.innerHTML = html', loadAt > -1 ? loadAt : 0);
  assert.ok(loadAt > -1 && writeAt > loadAt, 'the taught-lesson data is read before the rows are written');
  assert.match(html, /appRoot\.innerHTML = html;[\s\S]{0,700}CosyTeacherTaughtLessons\.mount\(\{[\s\S]{0,400}courseId/);
});

test('every translation key the button uses exists in all five languages', () => {
  const source = read('shared/js/teacher-taught-lessons.js');
  const used = [...source.matchAll(/'(teacher\.taught\.\w+)'/g)].map(m => m[1]);
  const english = JSON.parse(read('shared/i18n/en.json'));
  const defined = Object.keys(english).filter(key => key.startsWith('teacher.taught.')).sort();
  assert.deepEqual([...new Set(used)].sort(), defined, 'the module and en.json use exactly the same keys');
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


// ---------- Mark several lessons at once ----------
const LESSONS = n => Array.from({ length: n }, (_, i) => `en/a1/unit-1/lesson-${i + 1}.xml`);

async function setupBulk(options = {}) {
  const count = options.lessons || 5;
  const dom = new JSDOM(`<body><main id="root"><div class="taught-bulk"></div>${LESSONS(count).map((l, i) =>
    `<div class="taught-marker" data-lesson="${l}" data-number="${i + 1}"></div>`).join('')}</main></body>`);
  const root = dom.window.document.getElementById('root');
  const client = fakeClient(options);
  const warn = console.warn; console.warn = () => {};
  await M.mount({ root, client, profile: TEACHER, courseId: COURSE });
  await tick();
  console.warn = warn;
  const panel = () => root.querySelector('.taught-bulk');
  const choose = (student, upTo) => {
    panel().querySelector('.taught-bulk__student').value = student;
    panel().querySelector('.taught-bulk__student').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    panel().querySelector('.taught-bulk__upto').value = String(upTo);
    panel().querySelector('.taught-bulk__upto').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  };
  const click = async selector => { panel().querySelector(selector).click(); await tick(); };
  const chips = n => root.querySelectorAll('.taught-marker')[n].querySelectorAll('.taught-marker__chip').length;
  return { root, client, panel, choose, click, chips };
}

test('the bulk panel appears only when there are several lessons and at least one student', async () => {
  const { panel } = await setupBulk();
  assert.ok(panel().querySelector('.taught-bulk__upto'));
  assert.deepEqual([...panel().querySelectorAll('.taught-bulk__upto option')].map(o => o.textContent).slice(0, 3), ['Up to lesson…', 'Lesson 1', 'Lesson 2']);
  assert.deepEqual([...panel().querySelectorAll('.taught-bulk__student option')].map(o => o.textContent), ['Choose a student', 'Alex', 'Dana']);

  const one = await setupBulk({ lessons: 1 });
  assert.equal(one.root.querySelector('.taught-bulk'), null, 'one lesson needs no bulk panel');
  const none = await setupBulk({ links: [] });
  assert.equal(none.root.querySelector('.taught-bulk'), null, 'no students, no panel');
});

test('previewing counts only the lessons not yet marked for that student, and writes nothing', async () => {
  const lessons = LESSONS(5);
  const { client, panel, choose, click } = await setupBulk({ marks: [{ taught_lesson_id: 'm1', student_id: 's1', lesson_id: lessons[0] }, { taught_lesson_id: 'm2', student_id: 's2', lesson_id: lessons[1] }] });
  choose('s1', 2);
  await click('[data-bulk-preview]');
  assert.match(panel().querySelector('.taught-bulk__confirm').textContent, /Lessons to open for Alex: 2/, 'lessons 2 and 3; lesson 1 is already marked for Alex, lesson 2 only for Dana');
  assert.equal(client.calls.some(c => c.kind === 'upsert'), false, 'nothing is written before the teacher confirms');
  assert.ok(panel().querySelector('.taught-bulk__upto').disabled, 'the choices are locked while confirming');
});

test('confirming writes one batch as the signed-in teacher, ignoring duplicates, and shows the result', async () => {
  const lessons = LESSONS(5);
  const { client, panel, choose, click, chips } = await setupBulk();
  choose('s1', 2);
  await click('[data-bulk-preview]');
  await click('[data-bulk-confirm]');
  const upserts = client.calls.filter(c => c.kind === 'upsert');
  assert.equal(upserts.length, 1, 'a single request');
  assert.deepEqual(upserts[0].payload, lessons.slice(0, 3).map(lesson => ({ student_id: 's1', teacher_id: 't1', course_id: COURSE, lesson_id: lesson })));
  assert.deepEqual(upserts[0].options, { onConflict: 'student_id,lesson_id', ignoreDuplicates: true });
  assert.deepEqual([0, 1, 2, 3, 4].map(chips), [1, 1, 1, 0, 0], 'the first three lesson cards now show Alex');
  assert.match(panel().textContent, /Lessons marked as taught for Alex: 3/);
  assert.ok(panel().querySelector('[data-bulk-undo]'));
});

test('cancelling writes nothing and resets the panel', async () => {
  const { client, panel, choose, click } = await setupBulk();
  choose('s1', 1);
  await click('[data-bulk-preview]');
  await click('[data-bulk-cancel]');
  assert.equal(client.calls.some(c => c.kind === 'upsert'), false);
  assert.equal(panel().querySelector('.taught-bulk__confirm'), null);
  assert.ok(panel().querySelector('[data-bulk-preview]'));
});

test('undo removes exactly the batch that was just marked and nothing else', async () => {
  const lessons = LESSONS(5);
  const { client, panel, choose, click, chips } = await setupBulk({ marks: [{ taught_lesson_id: 'keep-me', student_id: 's2', lesson_id: lessons[4] }] });
  choose('s1', 1);
  await click('[data-bulk-preview]');
  await click('[data-bulk-confirm]');
  assert.deepEqual([0, 1, 4].map(chips), [1, 1, 1]);
  await click('[data-bulk-undo]');
  const del = client.calls.find(c => c.kind === 'delete');
  assert.equal(del.filters[0][0], 'in');
  assert.equal(del.filters[0][2].length, 2, 'only the two lessons from this batch');
  assert.ok(!del.filters[0][2].includes('keep-me'));
  assert.deepEqual([0, 1, 4].map(chips), [0, 0, 1], 'the earlier mark for Dana is untouched');
  assert.match(panel().textContent, /Undone for Alex/);
  assert.equal(panel().querySelector('[data-bulk-undo]'), null, 'nothing left to undo');
});

test('if everything chosen is already marked, it says so and writes nothing', async () => {
  const lessons = LESSONS(5);
  const { client, panel, choose, click } = await setupBulk({ marks: lessons.slice(0, 2).map((l, i) => ({ taught_lesson_id: `m${i}`, student_id: 's1', lesson_id: l })) });
  choose('s1', 1);
  await click('[data-bulk-preview]');
  assert.match(panel().textContent, /Nothing to add: those lessons are already marked for Alex/);
  assert.equal(client.calls.some(c => c.kind === 'upsert'), false);
  assert.equal(panel().querySelector('[data-bulk-confirm]'), null);
});

test('with no student or no lesson chosen, previewing does nothing', async () => {
  const { panel, choose, click } = await setupBulk();
  await click('[data-bulk-preview]');
  assert.equal(panel().querySelector('.taught-bulk__confirm'), null);
  choose('s1', -1);
  await click('[data-bulk-preview]');
  assert.equal(panel().querySelector('.taught-bulk__confirm'), null);
  choose('', 2);
  await click('[data-bulk-preview]');
  assert.equal(panel().querySelector('.taught-bulk__confirm'), null);
});

test('a refused batch shows an error, adds no chips and offers no undo', async () => {
  const { panel, choose, click, chips } = await setupBulk({ upsertError: { code: '42501', message: 'row-level security' } });
  choose('s1', 2);
  await click('[data-bulk-preview]');
  await click('[data-bulk-confirm]');
  assert.match(panel().querySelector('[role="alert"]').textContent, /Could not save/);
  assert.deepEqual([0, 1, 2].map(chips), [0, 0, 0]);
  assert.equal(panel().querySelector('[data-bulk-undo]'), null);
});

test('a batch is capped so one click cannot send an enormous request', async () => {
  const { client, choose, click } = await setupBulk({ lessons: 305 });
  choose('s1', 304);
  await click('[data-bulk-preview]');
  await click('[data-bulk-confirm]');
  assert.equal(client.calls.find(c => c.kind === 'upsert').payload.length, M.MAX_BULK);
});

test('the bulk panel escapes student names and falls back to numbers when a lesson has none', async () => {
  const html = M.bulkInnerHtml({ students: [{ id: 's1', name: '<img src=x onerror=alert(1)>' }], lessons: [{ path: 'a', label: 'L1' }, { path: 'b', label: 'L2' }], bulk: { studentId: '', upTo: -1, step: 'idle', toMark: [], message: null, lastIds: [] }, say: k => k });
  const dom = new JSDOM(`<body>${html}</body>`).window.document;
  assert.equal(dom.querySelector('img'), null);
  const dom2 = new JSDOM('<body><main id="r"><div class="taught-bulk"></div><div class="taught-marker" data-lesson="x"></div><div class="taught-marker" data-lesson="y"></div></main></body>');
  const client = fakeClient(); const warn = console.warn; console.warn = () => {};
  await M.mount({ root: dom2.window.document.getElementById('r'), client, profile: TEACHER, courseId: COURSE }); await tick(); console.warn = warn;
  assert.deepEqual([...dom2.window.document.querySelectorAll('.taught-bulk__upto option')].map(o => o.textContent).slice(1), ['Lesson 1', 'Lesson 2']);
});

test('teacher.html puts the bulk panel under the hint and tells each lesson its number', () => {
  const html = read('teacher.html');
  assert.match(html, /hintHtml\(taughtTranslate\) \+ window\.CosyTeacherTaughtLessons\.bulkPlaceholderHtml\(\)/);
  // The row names its number through taughtMarker(), which carries data-number on the marker.
  assert.match(html, /taughtMarker\(lessonPath, item\.lessonNumber\)/);
});
