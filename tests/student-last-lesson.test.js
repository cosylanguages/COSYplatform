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
const w = dom.window;
w.eval(read('shared/js/student-last-lesson.js'));
const { pick, render, mount, whenLabel, MAX_AGE_DAYS } = w.CosyStudentLastLesson;

const NOW = new Date('2026-12-14T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;
const translate = (key, params) => {
  let value = dictionaries.en[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};

function lesson(overrides) {
  return Object.assign({
    id: 'session-1',
    courseId: 'general-en-a1',
    lesson: 'Greetings',
    startsAt: NOW - 2 * DAY,
    durationMinutes: 60,
    key: 'completed'
  }, overrides);
}

function recap(overrides) {
  return Object.assign({
    id: 'recap-1',
    lessonId: '',
    lessonTitle: 'Greetings',
    teacherName: 'Test Teacher',
    createdAt: new Date(NOW - DAY).toISOString()
  }, overrides);
}

test('the newest lesson that happened is the one named', () => {
  const model = pick({
    now: NOW,
    history: [
      lesson({ id: 'newest', lesson: 'Ordering food', startsAt: NOW - 2 * DAY }),
      lesson({ id: 'older', lesson: 'Greetings', startsAt: NOW - 9 * DAY })
    ]
  });
  assert.equal(model.lessonTitle, 'Ordering food');
  assert.equal(model.daysAgo, 2);
  assert.equal(model.pending, false);
});

test('a lesson the student missed is skipped, not reported as done', () => {
  const model = pick({
    now: NOW,
    history: [
      lesson({ id: 'missed', lesson: 'Past simple', key: 'no_show', startsAt: NOW - DAY }),
      lesson({ id: 'attended', lesson: 'Greetings', startsAt: NOW - 3 * DAY })
    ]
  });
  assert.equal(model.lessonTitle, 'Greetings');
});

test('a cancelled lesson is skipped too', () => {
  const model = pick({
    now: NOW,
    history: [
      lesson({ id: 'cancelled', lesson: 'Past simple', key: 'cancelled', startsAt: NOW - DAY }),
      lesson({ id: 'attended', lesson: 'Greetings', startsAt: NOW - 3 * DAY })
    ]
  });
  assert.equal(model.lessonTitle, 'Greetings');
});

test('a lesson waiting for the teacher still counts, and says so', () => {
  const model = pick({ now: NOW, history: [lesson({ key: 'pending', startsAt: NOW - DAY })] });
  assert.equal(model.pending, true);
  assert.match(render(model, { now: NOW, translate }), /has not confirmed this lesson yet/);
});

test('nothing to report, or too old to be "just finished", gives no card', () => {
  assert.equal(pick({ now: NOW, history: [] }), null);
  assert.equal(pick({ now: NOW, history: [lesson({ startsAt: NOW - (MAX_AGE_DAYS + 1) * DAY })] }), null);
  assert.equal(pick({ now: NOW, history: [lesson({ startsAt: NOW - MAX_AGE_DAYS * DAY })] }).lessonTitle, 'Greetings');
});

test('a recap is matched by lesson id, and by title when the id is missing', () => {
  const byTitle = pick({ now: NOW, history: [lesson()], recaps: [recap()] });
  assert.equal(byTitle.recap.id, 'recap-1');
  assert.equal(byTitle.teacher, 'Test Teacher', 'the recap knows who taught it');

  const byId = pick({
    now: NOW,
    history: [lesson({ lessonId: 'unit-3' })],
    recaps: [recap({ lessonId: 'unit-3', lessonTitle: 'Something else' })]
  });
  assert.equal(byId.recap.id, 'recap-1');
});

test('a recap for a different lesson is not borrowed', () => {
  const model = pick({ now: NOW, history: [lesson()], recaps: [recap({ lessonTitle: 'Ordering food' })] });
  assert.equal(model.recap, null);
});

test('the card says the recap is ready and links to it', () => {
  const html = render(pick({ now: NOW, history: [lesson()], recaps: [recap()] }), { now: NOW, translate });
  assert.match(html, /Last lesson/);
  assert.match(html, /Greetings/);
  assert.match(html, /Your recap is ready/);
  assert.match(html, /Read the recap/);
  assert.match(html, /data-student-nav="recaps"/);
  assert.match(html, /with Test Teacher/);
});

test('without a recap the card says the teacher is writing it', () => {
  const html = render(pick({ now: NOW, history: [lesson()] }), { now: NOW, translate });
  assert.match(html, /Your teacher is writing the recap/);
  assert.doesNotMatch(html, /Read the recap/);
});

test('the day is spoken as a relative time', () => {
  assert.equal(whenLabel(new Date(NOW - DAY).toISOString(), NOW, 'en'), 'yesterday');
  assert.equal(whenLabel(new Date(NOW - 3 * DAY).toISOString(), NOW, 'en'), '3 days ago');
});

test('text from the database is escaped', () => {
  const model = pick({
    now: NOW,
    history: [lesson({ lesson: '<img src=x onerror=alert(1)>' })],
    recaps: [recap({ lessonTitle: '<img src=x onerror=alert(1)>', teacherName: '<b>Bad</b>' })]
  });
  const html = render(model, { now: NOW, translate });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<b>Bad<\/b>/);
});

test('mount paints the card, and hides the section when there is nothing to say', () => {
  const section = w.document.createElement('section');
  section.hidden = true;
  w.document.body.appendChild(section);

  mount({ container: section, now: NOW, history: [lesson()], recaps: [recap()], translate });
  assert.equal(section.hidden, false);
  assert.match(section.textContent, /Your recap is ready/);

  mount({ container: section, now: NOW, history: [], translate });
  assert.equal(section.hidden, true);
  assert.equal(section.innerHTML, '');
});

// One delegated handler on the page swaps every in-page view link, so a card that
// re-renders cannot lose its click. The e2e spec drives the real click.
test('the recap link is marked for the page handler that swaps views', () => {
  const section = w.document.createElement('section');
  w.document.body.appendChild(section);

  mount({ container: section, now: NOW, history: [lesson()], recaps: [recap()], translate });
  const link = section.querySelector('[data-student-nav]');
  assert.equal(link.getAttribute('data-student-nav'), 'recaps');
  assert.equal(link.getAttribute('href'), '#student-recaps');
  assert.match(read('student.html'), /closest\('a\[data-student-nav\]'\)/);
});

test('every wording exists in all five languages', () => {
  const keys = Object.keys(dictionaries.en).filter(key => key.startsWith('student.lastLesson.'));
  assert.ok(keys.length >= 7, `found ${keys.length} keys`);
  for (const lang of LANGS) {
    const missing = keys.filter(key => typeof dictionaries[lang][key] !== 'string' || !dictionaries[lang][key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
  }
});

test('the student page loads the module and the card sits on Home', () => {
  const html = read('student.html');
  assert.match(html, /shared\/js\/student-last-lesson\.js/);
  assert.match(html, /shared\/css\/student-last-lesson\.css/);
  assert.match(html, /id="student-last-lesson"/);
  assert.match(html, /home: \[\.\.\.byId\('student-attention', 'student-next', 'student-last-lesson'/);
  assert.match(html, /refreshStudentLastLesson\(\)/);
});
