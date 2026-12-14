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

const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/student.html', runScripts: 'outside-only' });
dom.window.eval(read('shared/js/student-recaps.js'));
const { normaliseRecap, loadRecaps, render, mount } = dom.window.CosyStudentRecaps;

const translate = dict => (key, params) => {
  let value = dict[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{([a-zA-Z]+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};
const en = translate(dictionaries.en);
const plain = value => JSON.parse(JSON.stringify(value));

const recap = (overrides = {}) => Object.assign({
  recap_id: 'r1',
  lesson_id: 'lessons/it-b1/3.json',
  lesson_title: 'Raccontare un episodio',
  course_id: 'general-it-b1',
  course_title: 'Italian B1',
  teacher_name: 'Giulia',
  covered: ['passato prossimo', 'storytelling'],
  new_words: ['allora', 'poi'],
  corrections: ['ho andato → sono andato'],
  homework_note: 'Rewrite the story in the past.',
  next_lesson_title: 'Descrivere una foto',
  teacher_note: 'Good progress on the past tense.',
  created_at: '2026-12-12T18:00:00Z'
}, overrides);

const clientReturning = payload => {
  const calls = [];
  return {
    calls,
    rpc: async (name, params) => {
      calls.push({ name, params });
      return typeof payload === 'function' ? payload() : payload;
    }
  };
};

test('a recap row becomes a readable card, and bad rows are refused', () => {
  const row = normaliseRecap(recap());
  assert.equal(row.id, 'r1');
  assert.equal(row.lessonTitle, 'Raccontare un episodio');
  assert.equal(row.courseTitle, 'Italian B1');
  assert.equal(row.teacherName, 'Giulia');
  assert.deepEqual(plain(row.covered), ['passato prossimo', 'storytelling']);
  assert.deepEqual(plain(row.newWords), ['allora', 'poi']);
  assert.equal(row.homeworkNote, 'Rewrite the story in the past.');
  assert.equal(row.nextLessonTitle, 'Descrivere una foto');
  assert.equal(row.createdAt, '2026-12-12T18:00:00.000Z');

  assert.equal(normaliseRecap(null), null);
  assert.equal(normaliseRecap({}), null);
  assert.equal(normaliseRecap(recap({ created_at: 'not a date' })), null);
  // Arrays arrive as JSONB and can be null or a bare string.
  assert.deepEqual(plain(normaliseRecap(recap({ covered: null, new_words: 'allora' })).newWords), ['allora']);
  assert.deepEqual(plain(normaliseRecap(recap({ covered: null })).covered), []);
});

test('recaps load through list_my_lesson_recaps and a limit is passed through', async () => {
  const client = clientReturning({ data: [recap()], error: null });
  const rows = await loadRecaps(client, { limit: 5 });
  assert.equal(client.calls[0].name, 'list_my_lesson_recaps');
  assert.equal(client.calls[0].params.p_limit, 5);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'r1');

  const noLimit = clientReturning({ data: [], error: null });
  await loadRecaps(noLimit);
  assert.deepEqual(plain(noLimit.calls[0].params), {});
});

test('a failing or malformed read throws so the page can say so', async () => {
  await assert.rejects(loadRecaps(null), /client is unavailable/);
  await assert.rejects(loadRecaps(clientReturning({ data: null, error: new Error('denied') })), /denied/);
  await assert.rejects(loadRecaps(clientReturning({ data: {}, error: null })), /not a list/);
  await assert.rejects(loadRecaps(clientReturning({ data: [recap(), {}], error: null })), /invalid data/);
});

test('the recap card shows what was covered, the words, the homework and the note', () => {
  const html = render([normaliseRecap(recap())], { translate: en, formatDate: () => '12 Dec 2026' });

  assert.match(html, /Raccontare un episodio/);
  assert.match(html, /Italian B1 · with Giulia/);
  assert.match(html, /12 Dec 2026/);
  assert.match(html, /<li>passato prossimo<\/li>/);
  assert.match(html, /<li>allora<\/li>/);
  assert.match(html, /ho andato → sono andato/);
  assert.match(html, /Rewrite the story in the past\./);
  assert.match(html, /Descrivere una foto/);
  assert.match(html, /Good progress on the past tense\./);
  assert.match(html, /Covered/);
  assert.match(html, /New words/);
  assert.match(html, /Corrections/);
  assert.match(html, /Homework/);
  assert.match(html, /Next lesson/);
});

test('a recap with no lists still renders, and text is escaped', () => {
  const sparse = normaliseRecap(recap({
    covered: [],
    new_words: [],
    corrections: [],
    homework_note: null,
    next_lesson_title: null,
    teacher_note: null,
    lesson_title: '<img src=x onerror=alert(1)>'
  }));
  const html = render([sparse], { translate: en, formatDate: () => '12 Dec 2026' });

  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
  // Empty sections are dropped rather than shown as headings with nothing under them.
  for (const label of ['Covered', 'New words', 'Corrections', 'Homework', 'Next lesson']) {
    assert.doesNotMatch(html, new RegExp(label), `${label} is skipped when empty`);
  }
  assert.match(html, /student-recaps__card/);
});

test('the empty, loading and error states each say something different', () => {
  const empty = render([], { translate: en });
  assert.match(empty, /will appear here after each lesson/);
  assert.doesNotMatch(empty, /student-recaps__card/);

  const loading = render([], { loading: true, translate: en });
  assert.match(loading, /Loading your recaps/);

  const failed = render([], { error: true, translate: en });
  assert.match(failed, /unavailable right now/);
  assert.match(failed, /role="alert"/);
});

test('every locale names the recap view and its sections', () => {
  for (const lang of LANGS) {
    const dict = dictionaries[lang];
    assert.ok(dict['shell.nav.recaps'], `${lang} nav label`);
    for (const key of [
      'student.recaps.kicker',
      'student.recaps.hint',
      'student.recaps.loading',
      'student.recaps.empty',
      'student.recaps.error',
      'student.recaps.withTeacher',
      'student.recaps.untitled',
      'student.recaps.covered',
      'student.recaps.newWords',
      'student.recaps.corrections',
      'student.recaps.homework',
      'student.recaps.next'
    ]) {
      assert.ok(dict[key], `${lang} ${key}`);
    }
    const rendered = render([normaliseRecap(recap())], { translate: translate(dict), formatDate: () => '12 Dec 2026' });
    assert.match(rendered, new RegExp(dict['student.recaps.covered'].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('mount paints the list, and a failed read paints the error instead', async () => {
  const container = dom.window.document.createElement('section');
  await mount({ container, client: clientReturning({ data: [recap()], error: null }), translate: en });
  assert.match(container.innerHTML, /Raccontare un episodio/);

  const failing = dom.window.document.createElement('section');
  const original = dom.window.console.error;
  dom.window.console.error = () => {};
  await mount({ container: failing, client: clientReturning({ data: null, error: new Error('boom') }), translate: en });
  dom.window.console.error = original;
  assert.match(failing.innerHTML, /unavailable right now/);
});

test('student.html ships the recaps view and mounts it', () => {
  const html = read('student.html');
  assert.match(html, /shared\/js\/student-recaps\.js/);
  assert.match(html, /shared\/css\/student-recaps\.css/);
  assert.match(html, /<section id="student-recaps"><\/section>/);
  assert.match(html, /recaps: byId\('student-recaps'\)/);
  assert.match(html, /id: 'recaps', label: 'Recaps', key: 'shell\.nav\.recaps', icon: 'send'/);
  assert.match(html, /window\.CosyStudentRecaps\.mount\(\{/);
  assert.match(html, /studentBellState\.recaps = rows;/);
  assert.match(html, /refreshStudentNotifications\(\);/);
});
