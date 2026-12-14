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
dom.window.eval(read('shared/js/student-attention.js'));
const { computeNextSteps, render } = dom.window.CosyStudentAttention;

const NOW = Date.parse('2026-12-14T17:45:00Z');
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const translate = dict => (key, params) => {
  let value = dict[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{([a-zA-Z]+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};
const en = translate(dictionaries.en);
const plain = value => JSON.parse(JSON.stringify(value));

const session = (overrides = {}) => Object.assign({
  id: 's1',
  course: 'Italian B1',
  teacher: 'Sara',
  courseId: 'general-it-b1',
  lessonId: 'lessons/it-b1/1.json',
  startsAt: new Date(NOW + 5 * MINUTE).toISOString(),
  durationMinutes: 50
}, overrides);

const homework = (overrides = {}) => Object.assign({
  id: 'h1',
  title: 'Unit 4 essay',
  status: 'assigned',
  courseId: 'general-it-b1',
  courseTitle: 'Italian B1',
  lessonId: 'lessons/it-b1/1.json',
  dueAt: new Date(NOW + DAY).toISOString()
}, overrides);

const recap = (overrides = {}) => Object.assign({
  id: 'r1',
  lessonTitle: 'Past tense',
  createdAt: new Date(NOW - 60 * MINUTE).toISOString()
}, overrides);

// The next lesson has its own card right below this queue, so the queue never repeats it.
test('a lesson about to start does not add a row', () => {
  const state = computeNextSteps({ sessions: [session()], now: NOW });
  assert.equal(state.steps.length, 0);
});

test('one homework is named in the verb, several are not', () => {
  const single = plain(computeNextSteps({ homework: [homework()], now: NOW }).steps);
  assert.equal(single.length, 1);
  assert.equal(en(single[0].verbKey, single[0].verbParams), 'Open “Unit 4 essay”');
  assert.match(single[0].href, /homework\.html\?course=general-it-b1&lesson=/);

  const many = plain(computeNextSteps({ homework: [homework(), homework({ id: 'h2', title: 'Unit 5 essay' })], now: NOW }).steps);
  assert.equal(many.length, 1);
  assert.equal(en(many[0].verbKey, many[0].verbParams), 'Open homework');
  assert.equal(many[0].href, 'homework.html');
});

test('homework already submitted is not waiting on the student', () => {
  const state = computeNextSteps({ homework: [homework({ status: 'submitted' })], now: NOW });
  assert.ok(!plain(state.steps).some(step => step.id === 'homework'));
});

test('overdue homework reads as overdue', () => {
  const steps = plain(computeNextSteps({
    homework: [homework({ dueAt: new Date(NOW - DAY).toISOString() }), homework({ id: 'h2', dueAt: new Date(NOW - DAY).toISOString() })],
    now: NOW
  }).steps);
  assert.equal(steps[0].tone, 'urgent');
  assert.equal(en(steps[0].detailKey, steps[0].detailParams), '2 are overdue');
});

test('a fresh recap names the lesson, an old one is ignored', () => {
  const fresh = plain(computeNextSteps({ recaps: [recap()], now: NOW }).steps);
  assert.equal(fresh.length, 1);
  assert.equal(en(fresh[0].verbKey, fresh[0].verbParams), 'Read “Past tense”');
  assert.equal(fresh[0].href, '#student-recaps');
  assert.equal(fresh[0].view, 'recaps');

  const old = computeNextSteps({ recaps: [recap({ createdAt: new Date(NOW - 10 * DAY).toISOString() })], now: NOW });
  assert.ok(!plain(old.steps).some(step => step.id === 'recaps'));
});

test('nothing waiting and nothing booked offers the one useful next step', () => {
  const steps = plain(computeNextSteps({ now: NOW }).steps);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].id, 'schedule');
  assert.equal(en(steps[0].verbKey), 'Book a lesson');
  assert.equal(steps[0].href, '#student-upcoming');
});

test('nothing waiting but a lesson booked is all clear, not a booking prompt', () => {
  const state = computeNextSteps({ sessions: [session({ startsAt: new Date(NOW + DAY).toISOString() })], now: NOW });
  assert.equal(state.total, 0);
  const html = render(plain(state), en);
  assert.match(html, /All clear/);
  assert.doesNotMatch(html, /Book a lesson/);
});

test('a row that swaps views is marked for the page; a row that opens a page is not', () => {
  const html = render(plain(computeNextSteps({ homework: [homework()], recaps: [recap()], now: NOW })), en);
  const rows = html.split('<a class="student-attention__item').slice(1);
  const recapRow = rows.find(row => /#student-recaps/.test(row));
  const homeworkRow = rows.find(row => /homework\.html/.test(row));
  assert.ok(recapRow && homeworkRow);
  assert.match(recapRow, /data-student-nav="recaps"/);
  assert.doesNotMatch(homeworkRow, /data-student-nav/);
});

test('a homework title cannot inject markup', () => {
  const html = render(plain(computeNextSteps({
    homework: [homework({ title: '<img src=x onerror=alert(1)>' })],
    now: NOW
  })), en);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test('every language answers with its own words', () => {
  const state = plain(computeNextSteps({ homework: [homework()], recaps: [recap()], now: NOW }));
  const ids = state.steps.map(step => step.id);
  assert.deepEqual(ids, ['homework', 'recaps']);
  LANGS.forEach(lang => {
    const t = translate(dictionaries[lang]);
    const html = render(state, t);
    assert.match(html, /class="student-attention__action"/, lang);
    // A key that was never translated would surface as its own name.
    assert.doesNotMatch(html, /student\.attention\./, `${lang} has an untranslated key`);
  });
});
