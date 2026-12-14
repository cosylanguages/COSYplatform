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
const w = dom.window;
w.eval(read('shared/js/bell-items.js'));
const { plural, item, hint, normalise, set } = w.CosyBell;

const translate = dict => (key, params) => {
  let value = dict[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{([a-zA-Z]+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};
const en = translate(dictionaries.en);
const plain = value => JSON.parse(JSON.stringify(value));

test('a count picks the singular or the plural wording', () => {
  const fallback = { one: '1 submission to review', many: '{count} submissions to review' };
  assert.equal(plural(en, 'teacher.bell.review', 1, { count: 1 }, fallback), '1 submission to review');
  assert.equal(plural(en, 'teacher.bell.review', 3, { count: 3 }, fallback), '3 submissions to review');
});

test('an unknown key falls back to the English wording, placeholders filled', () => {
  const t = key => key;
  const fallback = { one: '1 lesson to recap', many: '{count} lessons to recap' };
  assert.equal(plural(t, 'teacher.bell.nothing', 4, { count: 4 }, fallback), '4 lessons to recap');
  assert.equal(plural(t, 'teacher.bell.nothing', 1, { count: 1 }, fallback), '1 lesson to recap');
});

test('an item with nothing to say is not an item', () => {
  const base = {
    id: 'review', view: 'review', key: 'teacher.bell.review', translate: en,
    fallback: { one: '1 submission to review', many: '{count} submissions to review' }
  };
  assert.equal(item(Object.assign({}, base, { count: 0 })), null);
  assert.equal(item(Object.assign({}, base, { count: null })), null);
  assert.equal(item(Object.assign({}, base, { count: 1, metaKey: 'teacher.bell.reviewMeta' })).title, '1 submission to review');
});

test('an item carries the view it opens, its tone and its meta line', () => {
  const entry = item({
    id: 'recaps', view: 'recaps', tone: 'amber', count: 2, translate: en,
    key: 'teacher.bell.recaps',
    fallback: { one: '1 lesson to recap', many: '{count} lessons to recap' },
    metaKey: 'teacher.bell.recapsMeta'
  });
  assert.deepEqual(plain(entry), {
    id: 'recaps',
    title: '2 lessons to recap',
    count: 2,
    view: 'recaps',
    tone: 'amber',
    meta: 'Recaps'
  });
});

test('a hint is listed but marked so the count ignores it', () => {
  const pointer = hint({ id: 'schedule', view: 'schedule', key: 'teacher.bell.missedMeta', translate: en });
  assert.equal(pointer.hint, true);
  assert.equal(pointer.title, 'Schedule');
  assert.equal(hint({ key: 'missing.key', translate: en }), null);
});

test('the list drops duplicates and puts what needs someone now first', () => {
  const list = normalise([
    { id: 'quiet', title: 'Quiet', view: 'students' },
    null,
    { id: 'review', title: 'Review', tone: 'amber' },
    { id: 'quiet', title: 'Quiet again' },
    { id: 'recaps', title: 'Recaps', tone: 'amber' },
    { title: '' }
  ]);
  assert.deepEqual(plain(list.map(entry => entry.id)), ['review', 'recaps', 'quiet']);
  assert.equal(list[2].title, 'Quiet', 'the first entry for an id wins');
});

test('set hands the ordered list to the shell', () => {
  const seen = [];
  w.CosyShell = { setNotifications: items => seen.push(items) };
  const list = set([{ id: 'quiet', title: 'Quiet' }, { id: 'review', title: 'Review', tone: 'amber' }]);
  assert.deepEqual(plain(list.map(entry => entry.id)), ['review', 'quiet']);
  assert.equal(seen.length, 1);
  assert.deepEqual(plain(seen[0]).map(entry => entry.id), ['review', 'quiet']);

  delete w.CosyShell;
  assert.deepEqual(plain(set([{ id: 'x', title: 'X' }])), [], 'no shell, nothing sent');
});

test('every role bell key exists in all five locales', () => {
  const keys = [
    'student.bell.recaps.one', 'student.bell.recaps.many', 'student.bell.recapsMeta',
    'teacher.bell.review.one', 'teacher.bell.review.many', 'teacher.bell.reviewMeta',
    'teacher.bell.recaps.one', 'teacher.bell.recaps.many', 'teacher.bell.recapsMeta',
    'teacher.bell.quiet.one', 'teacher.bell.quiet.many', 'teacher.bell.quietMeta',
    'teacher.bell.missed.one', 'teacher.bell.missed.many', 'teacher.bell.missedMeta',
    'founder.bell.urgent.one', 'founder.bell.urgent.many', 'founder.bell.moderationMeta',
    'founder.bell.open.one', 'founder.bell.open.many',
    'founder.bell.requests.one', 'founder.bell.requests.many', 'founder.bell.accessMeta',
    'founder.bell.help.one', 'founder.bell.help.many', 'founder.bell.liveMeta'
  ];
  for (const lang of LANGS) {
    for (const key of keys) {
      assert.ok(dictionaries[lang][key], `${lang} is missing ${key}`);
    }
  }
  // Every title has to survive the fill step: a stray placeholder means a broken string.
  for (const lang of LANGS) {
    const t = translate(dictionaries[lang]);
    for (const key of keys.filter(name => name.endsWith('.one') || name.endsWith('.many'))) {
      const text = t(key, { count: 3 });
      assert.doesNotMatch(text, /\{\w+\}/, `${lang} ${key} left a placeholder: ${text}`);
    }
  }
});

test('the three role pages share this module', () => {
  for (const page of ['student.html', 'teacher.html', 'founder.html']) {
    const html = read(page);
    assert.match(html, /shared\/js\/bell-items\.js/, `${page} loads the shared vocabulary`);
  }
  const teacher = read('teacher.html');
  assert.match(teacher, /window\.CosyBell\.set\(\[/);
  assert.match(teacher, /key: 'teacher\.bell\.recaps'/);
  assert.match(teacher, /loadTeacherRecapSignals\(\)/);

  const founder = read('founder.html');
  assert.match(founder, /window\.CosyBell\.set\(\[/);
  assert.match(founder, /key: 'founder\.bell\.help'/);
  assert.match(founder, /window\.founderLiveFloorSummary = window\.CosyFounderLiveFloor\.renderSummary\(withHelp\)/);

  const student = read('student.html');
  assert.match(student, /window\.CosyBell\.set\(items\)/);
  assert.match(student, /recaps: studentBellState\.recaps/);
});
