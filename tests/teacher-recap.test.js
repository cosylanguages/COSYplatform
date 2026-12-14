'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const LANGS = ['en', 'fr', 'it', 'el', 'ru'];
const dictionaries = Object.fromEntries(LANGS.map(lang => [lang, JSON.parse(read(`shared/i18n/${lang}.json`))]));

const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/teacher.html', runScripts: 'outside-only' });
dom.window.eval(read('shared/js/teacher-recap.js'));
const {
  splitLines,
  splitWords,
  lessonKey,
  buildRecapRow,
  listRecentRecaps,
  countLessonsToRecap,
  saveRecap,
  render,
  mount
} = dom.window.CosyTeacherRecap;

const translate = dict => (key, params) => {
  let value = dict[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{([a-zA-Z]+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};
const en = translate(dictionaries.en);
const plain = value => JSON.parse(JSON.stringify(value));

const NOW = Date.parse('2026-12-14T18:00:00Z');
const students = [
  { id: 'student-1', display_name: 'Marta Rossi' },
  { id: 'student-2', display_name: 'Luca Bianchi' }
];

const clientStub = result => {
  const calls = [];
  const client = {
    calls,
    from(table) {
      calls.push({ table });
      return {
        insert(row) {
          calls[calls.length - 1].row = row;
          return {
            select() {
              return {
                maybeSingle: async () => (typeof result === 'function' ? result() : result)
              };
            }
          };
        }
      };
    }
  };
  return client;
};

test('lines and words are split the way teachers type them', () => {
  assert.deepEqual(plain(splitLines('uno\ndue\n\n  tre  ')), ['uno', 'due', 'tre']);
  assert.deepEqual(plain(splitWords('allora, poi; mentre\nquindi')), ['allora', 'poi', 'mentre', 'quindi']);
  assert.deepEqual(plain(splitWords('')), []);
});

test('the lesson key is stable per day and title', () => {
  assert.equal(lessonKey('Raccontare un episodio', NOW), 'manual-2026-12-14-raccontare-un-episodio');
  assert.equal(lessonKey('Parlare della famiglia', NOW), 'manual-2026-12-14-parlare-della-famiglia');
  assert.equal(lessonKey('  ', NOW), 'manual-2026-12-14-lesson');
  assert.equal(lessonKey('Café crème', NOW), 'manual-2026-12-14-cafe-creme');
});

test('a recap row needs a student, a title and something in it', () => {
  assert.throws(() => buildRecapRow({ lessonTitle: 'X', covered: 'y' }), /Choose a student/);
  assert.throws(() => buildRecapRow({ studentId: 's1', covered: 'y' }), /title/);
  assert.throws(() => buildRecapRow({ studentId: 's1', lessonTitle: 'X' }), /Add what you covered/);

  const row = buildRecapRow({
    studentId: 'student-1',
    teacherId: 'teacher-1',
    lessonTitle: 'Raccontare un episodio',
    covered: 'passato prossimo\nconnettivi',
    newWords: 'allora, poi',
    corrections: 'ho andato → sono andato',
    homeworkNote: ' Riscrivi la storia. ',
    nextLessonTitle: 'Descrivere una foto',
    teacherNote: '',
    now: NOW
  });

  assert.deepEqual(plain(row), {
    student_id: 'student-1',
    teacher_id: 'teacher-1',
    lesson_id: 'manual-2026-12-14-raccontare-un-episodio',
    lesson_title: 'Raccontare un episodio',
    covered: ['passato prossimo', 'connettivi'],
    new_words: ['allora', 'poi'],
    corrections: ['ho andato → sono andato'],
    homework_note: 'Riscrivi la storia.',
    next_lesson_title: 'Descrivere una foto',
    teacher_note: null,
    shared_at: '2026-12-14T18:00:00.000Z'
  });
});

test('saving inserts one row and reports the new id', async () => {
  const client = clientStub({ data: { recap_id: 'recap-9' }, error: null });
  const id = await saveRecap(client, { student_id: 'student-1' });
  assert.equal(id, 'recap-9');
  assert.equal(client.calls[0].table, 'lesson_recaps');

  await assert.rejects(saveRecap(null, {}), /client is unavailable/);
  await assert.rejects(saveRecap(clientStub({ data: null, error: new Error('duplicate key') }), {}), /duplicate key/);
});

test('the form asks for the student and the lesson first', () => {
  const html = render({ students, translate: en });
  assert.match(html, /Share with a student/);
  assert.match(html, /<option value="student-1">Marta Rossi<\/option>/);
  assert.match(html, /id="teacher-recap-lesson"/);
  assert.match(html, /id="teacher-recap-covered"/);
  assert.match(html, /id="teacher-recap-words"/);
  assert.match(html, /id="teacher-recap-corrections"/);
  assert.match(html, /id="teacher-recap-homework"/);
  assert.match(html, /id="teacher-recap-next"/);
  assert.match(html, /id="teacher-recap-note"/);
  assert.match(html, /type="submit"/);

  const empty = render({ students: [], translate: en });
  assert.match(empty, /students will appear here/);
  assert.doesNotMatch(empty, /teacher-recap-form/);
});

test('student names are escaped in the picker', () => {
  const html = render({ students: [{ id: 's1', display_name: '<b>Marta</b>' }], translate: en });
  assert.doesNotMatch(html, /<b>Marta/);
  assert.match(html, /&lt;b&gt;Marta/);
});

test('submitting the form inserts the recap and clears it', async () => {
  const container = dom.window.document.createElement('section');
  dom.window.document.body.appendChild(container);
  const client = clientStub({ data: { recap_id: 'recap-1' }, error: null });
  let saved = null;

  await mount({
    container,
    client,
    students,
    teacherId: 'teacher-1',
    translate: en,
    now: NOW,
    onSaved: row => { saved = row; }
  });

  container.querySelector('#teacher-recap-student').value = 'student-2';
  container.querySelector('#teacher-recap-lesson').value = 'Parlare della famiglia';
  container.querySelector('#teacher-recap-covered').value = 'possessivi\ndescrizione';
  container.querySelector('#teacher-recap-words').value = 'mamma, fratello';
  container.querySelector('#teacher-recap-homework').value = 'Esercizio 4';

  container.querySelector('#teacher-recap-form').dispatchEvent(new dom.window.Event('submit'));
  await new Promise(resolve => setTimeout(resolve, 20));

  assert.equal(client.calls[0].table, 'lesson_recaps');
  assert.equal(client.calls[0].row.student_id, 'student-2');
  assert.equal(client.calls[0].row.lesson_title, 'Parlare della famiglia');
  assert.equal(client.calls[0].row.teacher_id, 'teacher-1');
  assert.deepEqual(plain(client.calls[0].row.covered), ['possessivi', 'descrizione']);
  assert.ok(saved, 'onSaved fired');
  assert.equal(saved.student_id, 'student-2');

  assert.match(container.querySelector('#teacher-recap-status').textContent, /Saved/);
  assert.equal(container.querySelector('#teacher-recap-lesson').value, '', 'the form is cleared');

  container.remove();
});

test('an empty form explains itself and does not write', async () => {
  const container = dom.window.document.createElement('section');
  dom.window.document.body.appendChild(container);
  const client = clientStub({ data: { recap_id: 'never' }, error: null });

  await mount({ container, client, students, translate: en, now: NOW });
  container.querySelector('#teacher-recap-form').dispatchEvent(new dom.window.Event('submit'));
  await new Promise(resolve => setTimeout(resolve, 10));

  assert.equal(client.calls.length, 0);
  assert.match(container.querySelector('#teacher-recap-status').textContent, /title/);
  container.remove();
});

test('a failed save says so and keeps what was typed', async () => {
  const container = dom.window.document.createElement('section');
  dom.window.document.body.appendChild(container);
  const client = clientStub({ data: null, error: new Error('duplicate key') });
  const original = dom.window.console.warn;
  dom.window.console.warn = () => {};

  await mount({ container, client, students, translate: en, now: NOW });
  container.querySelector('#teacher-recap-lesson').value = 'Raccontare un episodio';
  container.querySelector('#teacher-recap-covered').value = 'passato prossimo';
  container.querySelector('#teacher-recap-form').dispatchEvent(new dom.window.Event('submit'));
  await new Promise(resolve => setTimeout(resolve, 20));
  dom.window.console.warn = original;

  assert.match(container.querySelector('#teacher-recap-status').textContent, /Could not save/);
  assert.equal(container.querySelector('#teacher-recap-lesson').value, 'Raccontare un episodio');
  assert.equal(container.querySelector('.teacher-recap__submit').disabled, false);
  container.remove();
});

test('every locale names the recap form', () => {
  for (const lang of LANGS) {
    const dict = dictionaries[lang];
    for (const key of [
      'teacher.recap.kicker',
      'teacher.recap.hint',
      'teacher.recap.noStudents',
      'teacher.recap.student',
      'teacher.recap.lesson',
      'teacher.recap.covered',
      'teacher.recap.words',
      'teacher.recap.corrections',
      'teacher.recap.homework',
      'teacher.recap.next',
      'teacher.recap.note',
      'teacher.recap.share',
      'teacher.recap.saving',
      'teacher.recap.saved',
      'teacher.recap.failed',
      'teacher.recap.sharedWith'
    ]) {
      assert.ok(dict[key], `${lang} ${key}`);
    }
    const html = render({ students, translate: translate(dict) });
    assert.match(html, new RegExp(dict['teacher.recap.share'].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('teacher.html ships the recap view and mounts it with the students', () => {
  const html = read('teacher.html');
  assert.match(html, /shared\/js\/teacher-recap\.js/);
  assert.match(html, /shared\/css\/teacher-recap\.css/);
  assert.match(html, /<section class="teacher-card teacher-section-card" id="teacher-recaps-section"><\/section>/);
  assert.match(html, /recaps: pick\('#teacher-recaps-section'\)/);
  assert.match(html, /id: 'recaps', label: 'Recaps', key: 'shell\.nav\.recaps'/);
  assert.match(html, /window\.CosyTeacherRecap\.mount\(\{/);
  assert.match(html, /const students = await fetchTeacherStudents\(\)/);
});

const session = (overrides = {}) => Object.assign({
  studentId: 'student-1',
  startsAt: '2026-12-13T17:00:00Z',
  durationMinutes: 60,
  status: 'completed'
}, overrides);

test('a finished lesson with no recap since counts as work left', () => {
  const now = Date.parse('2026-12-14T18:00:00Z');
  const ended = Date.parse('2026-12-13T18:00:00Z');

  assert.equal(countLessonsToRecap([session()], [], now), 1);
  assert.equal(countLessonsToRecap([session()], [{ student_id: 'student-1', created_at: new Date(ended + 60000).toISOString() }], now), 0);
  assert.equal(
    countLessonsToRecap([session()], [{ student_id: 'student-1', created_at: new Date(ended - 60000).toISOString() }], now),
    1,
    'a recap written before the lesson ended does not count'
  );
  assert.equal(
    countLessonsToRecap([session()], [{ student_id: 'student-2', created_at: new Date(ended + 60000).toISOString() }], now),
    1,
    'another student\'s recap does not count'
  );
});

test('only completed lessons in the last week are waiting', () => {
  const now = Date.parse('2026-12-14T18:00:00Z');
  assert.equal(countLessonsToRecap([session({ status: 'scheduled' })], [], now), 0);
  assert.equal(countLessonsToRecap([session({ status: 'no_show' })], [], now), 0);
  assert.equal(countLessonsToRecap([session({ startsAt: '2026-12-20T17:00:00Z' })], [], now), 0, 'not started yet');
  assert.equal(countLessonsToRecap([session({ startsAt: '2026-11-01T17:00:00Z' })], [], now), 0, 'too old');
  assert.equal(countLessonsToRecap([session({ studentId: '' })], [], now), 0);
  assert.equal(countLessonsToRecap([session(), session({ studentId: 'student-2' })], [], now), 2);
  assert.equal(countLessonsToRecap(null, null, now), 0);
});

test('recent recaps are read for the last eight days', async () => {
  const calls = [];
  const client = {
    from(table) {
      const call = { table };
      calls.push(call);
      return {
        select(columns) {
          call.columns = columns;
          return {
            gte(column, value) {
              call.gte = { column, value };
              return {
                order() { return { limit: async () => ({ data: [{ student_id: 'student-1', created_at: '2026-12-13T18:05:00Z' }], error: null }) }; }
              };
            }
          };
        }
      };
    }
  };
  const since = Date.parse('2026-12-06T18:00:00Z');
  const rows = await listRecentRecaps(client, since);
  assert.equal(rows.length, 1);
  assert.equal(calls[0].table, 'lesson_recaps');
  assert.equal(calls[0].gte.column, 'created_at');
  assert.equal(calls[0].gte.value, '2026-12-06T18:00:00.000Z');

  await assert.rejects(listRecentRecaps(null, since), /client is unavailable/);
});

test('the teacher page counts lessons to recap for the bell', () => {
  const html = read('teacher.html');
  assert.match(html, /countLessonsToRecap\(/);
  assert.match(html, /window\.CosyTeacherRecap\s*\n?\s*\.listRecentRecaps\(client, from\.getTime\(\)\)/);
  assert.match(html, /client\.rpc\('list_my_teaching_sessions', \{ p_from: from\.toISOString\(\)/);
  assert.match(html, /window\.teacherRecentRecaps = \[\];/);
});
