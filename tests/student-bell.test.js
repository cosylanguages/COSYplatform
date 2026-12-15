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
dom.window.eval(read('shared/js/student-bell.js'));
const { computeBell } = dom.window.CosyStudentBell;

const NOW = Date.parse('2026-12-14T17:45:00Z');
const session = (overrides = {}) => Object.assign({
  id: 's1',
  courseId: 'general-it-b1',
  course: 'Italian B1',
  lessonId: 'lessons/it-b1/1.json',
  startsAt: '2026-12-14T18:00:00Z',
  durationMinutes: 50
}, overrides);

const translate = (dict) => (key, params) => {
  let value = dict[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{([a-zA-Z]+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};

const en = translate(dictionaries.en);
const ids = items => items.map(item => item.id);
// Results come from the jsdom realm, so compare plain copies.
const plain = value => JSON.parse(JSON.stringify(value));

test('nothing waiting means no items', () => {
  assert.deepEqual(plain(computeBell({ homework: [], sessions: [], now: NOW, translate: en })), []);
});

test('homework is counted, and one overdue row turns it amber', () => {
  const soon = computeBell({
    homework: [{ status: 'assigned', dueAt: '2026-12-16T12:00:00Z' }],
    sessions: [],
    now: NOW,
    translate: en
  });
  assert.deepEqual(plain(soon.map(item => [item.title, item.tone, item.view])), [['1 homework to do', '', 'homework']]);

  const late = computeBell({
    homework: [
      { status: 'assigned', dueAt: '2026-12-10T12:00:00Z' },
      { status: 'assigned', dueAt: '2026-12-20T12:00:00Z' }
    ],
    sessions: [],
    now: NOW,
    translate: en
  });
  assert.equal(late[0].title, '2 homework to do');
  assert.equal(late[0].tone, 'amber');
  assert.match(late[0].meta, /overdue/);
});

test('a graded homework is not waiting', () => {
  const items = computeBell({
    homework: [{ status: 'graded', dueAt: '2026-12-10T12:00:00Z' }],
    sessions: [],
    now: NOW,
    translate: en
  });
  assert.deepEqual(plain(items), []);
});

test('a lesson further than the window away names its time and points at the schedule', () => {
  const items = computeBell({
    homework: [],
    sessions: [session({ startsAt: '2026-12-16T16:48:00Z' })],
    now: NOW,
    translate: en,
    formatWhen: () => 'Wed 16:48'
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Next lesson Wed 16:48');
  assert.equal(items[0].view, 'schedule');
  assert.equal(items[0].tone, '');
  assert.equal(items[0].href, undefined);
  assert.equal(items[0].meta, 'Italian B1');
});

test('inside the window the lesson counts down, turns amber and links into the classroom', () => {
  const items = computeBell({
    homework: [],
    sessions: [session()],
    now: NOW,
    translate: en,
    joinHref: row => `classroom.html?lesson=${row.lessonId}`
  });
  assert.equal(items[0].title, 'Starts in 15 min');
  assert.equal(items[0].tone, 'amber');
  assert.equal(items[0].href, 'classroom.html?lesson=lessons/it-b1/1.json');
  assert.equal(items[0].view, undefined);
});

test('after the start it says the lesson is starting instead of counting down', () => {
  const items = computeBell({
    homework: [],
    sessions: [session({ startsAt: '2026-12-14T17:44:00Z' })],
    now: NOW,
    translate: en,
    joinHref: () => 'classroom.html'
  });
  assert.equal(items[0].title, 'Starting now');
  assert.equal(items[0].tone, 'amber');
});

test('a lesson that already ended is not the next one, and order does not matter', () => {
  const items = computeBell({
    homework: [],
    sessions: [
      session({ id: 'old', startsAt: '2026-12-14T10:00:00Z' }),
      session({ id: 'later', startsAt: '2026-12-20T10:00:00Z', course: 'Italian B2' }),
      session({ id: 'soon', startsAt: '2026-12-16T10:00:00Z', course: 'Italian A2' })
    ],
    now: NOW,
    translate: en,
    formatWhen: () => 'Wed 10:00'
  });
  assert.equal(items.length, 1);
  assert.equal(items[0].meta, 'Italian A2');
});

test('homework and the next lesson are both listed, homework first', () => {
  const items = computeBell({
    homework: [{ status: 'assigned', dueAt: '2026-12-18T12:00:00Z' }],
    sessions: [session()],
    now: NOW,
    translate: en,
    joinHref: () => 'classroom.html'
  });
  assert.deepEqual(plain(ids(items)), ['homework', 'next-lesson']);
});

test('every bell string exists in all five languages', () => {
  const keys = Object.keys(dictionaries.en).filter(key => key.startsWith('student.bell.'));
  assert.ok(keys.length >= 7, `expected the bell keys, found ${keys.length}`);
  for (const lang of LANGS) {
    for (const key of keys) {
      assert.ok(dictionaries[lang][key] && dictionaries[lang][key].trim(), `${lang}.json is missing ${key}`);
    }
  }
  for (const lang of LANGS.filter(l => l !== 'en')) {
    assert.notEqual(dictionaries[lang]['student.bell.nextLesson'], dictionaries.en['student.bell.nextLesson'], `${lang} is still English`);
  }
});

test('a language without the keys falls back to English instead of printing the key', () => {
  const items = computeBell({
    homework: [{ status: 'assigned' }],
    sessions: [session()],
    now: NOW,
    translate: key => key,
    joinHref: () => 'classroom.html'
  });
  assert.equal(items[0].title, '1 homework to do');
  assert.equal(items[1].title, 'Starts in 15 min');
});

test('the student page hands the bell to the module and repaints it with the hero', () => {
  const html = read('student.html');
  assert.match(html, /shared\/js\/student-bell\.js/);
  assert.match(html, /window\.CosyStudentBell\.computeBell\(/);
  assert.match(html, /onTick: \(\) => refreshStudentNotifications\(\)/);
  assert.ok(!/Next lesson \$\{/.test(html), 'the old inline English copy is gone');
});

const recap = (overrides = {}) => Object.assign({
  id: 'r1',
  lessonTitle: 'Raccontare un episodio',
  createdAt: new Date(NOW - 60 * 60 * 1000).toISOString()
}, overrides);

test('a recap shared in the last few days is announced, then goes quiet', () => {
  const items = computeBell({ recaps: [recap()], now: NOW, translate: en });
  const entry = items.find(item => item.id === 'recaps');
  assert.equal(entry.title, '1 new lesson recap');
  assert.equal(entry.view, 'recaps');
  assert.equal(entry.meta, 'Raccontare un episodio', 'a single recap names the lesson');

  const many = computeBell({ recaps: [recap(), recap({ id: 'r2' })], now: NOW, translate: en });
  assert.equal(many.find(item => item.id === 'recaps').title, '2 new lesson recaps');

  const old = computeBell({
    recaps: [recap({ createdAt: new Date(NOW - 5 * 24 * 60 * 60 * 1000).toISOString() })],
    now: NOW,
    translate: en
  });
  assert.equal(old.find(item => item.id === 'recaps'), undefined, 'a week-old recap is not news');
});

test('a recap dated in the future is not announced', () => {
  const items = computeBell({
    recaps: [recap({ createdAt: new Date(NOW + 60 * 60 * 1000).toISOString() })],
    now: NOW,
    translate: en
  });
  assert.equal(items.find(item => item.id === 'recaps'), undefined);
});

test('recaps sit between homework and the next lesson', () => {
  const items = computeBell({
    homework: [{ status: 'assigned' }],
    recaps: [recap()],
    sessions: [session()],
    now: NOW,
    translate: en,
    joinHref: () => 'classroom.html'
  });
  assert.deepEqual(plain(ids(items)), ['homework', 'recaps', 'next-lesson']);
});

test('the recap bell strings exist in all five locales', () => {
  for (const lang of LANGS) {
    for (const key of ['student.bell.recaps.one', 'student.bell.recaps.many', 'student.bell.recapsMeta']) {
      assert.ok(dictionaries[lang][key], `${lang}.json is missing ${key}`);
    }
    const items = computeBell({ recaps: [recap()], now: NOW, translate: translate(dictionaries[lang]) });
    const entry = items.find(item => item.id === 'recaps');
    assert.doesNotMatch(entry.title, /\{\w+\}/, `${lang} left a placeholder`);
    assert.notEqual(entry.title, 'student.bell.recaps.one', `${lang} has no wording`);
  }
});

// The queue says "with your teacher"; the bell must not go quiet behind its back.
test('handed-in homework shows in the bell until it is marked', () => {
  const items = computeBell({
    homework: [{ id: 'h1', title: 'Riscrivi la storia', status: 'submitted', dueAt: '' }],
    now: NOW,
    translate: en
  });

  assert.equal(ids(items).join(','), 'waiting');
  assert.equal(items[0].title, '1 homework with your teacher');
  assert.equal(items[0].meta, 'Waiting for feedback');
  assert.equal(items[0].tone, undefined, 'waiting is not a fire');
  assert.equal(items[0].view, 'homework');
});

test('the bell counts every piece still with the teacher', () => {
  const items = computeBell({
    homework: [
      { id: 'h1', title: 'One', status: 'submitted' },
      { id: 'h2', title: 'Two', status: 'submitted' }
    ],
    now: NOW,
    translate: en
  });

  assert.equal(items[0].title, '2 homework with your teacher');
});

test('marked homework is not waiting', () => {
  const items = computeBell({
    homework: [
      { id: 'h1', title: 'Marked', status: 'reviewed' },
      { id: 'h2', title: 'Done', status: 'done' }
    ],
    now: NOW,
    translate: en
  });

  assert.equal(items.length, 0);
});

// The queue shows the comment; the bell must not stay silent about it.
test('graded work rings the bell while the comment is still news', () => {
  const items = computeBell({
    homework: [{
      id: 'h1',
      title: 'Riscrivi la storia',
      status: 'reviewed',
      feedback: 'Ottimo lavoro.',
      reviewedAt: new Date(NOW - 2 * 86400000).toISOString()
    }],
    now: NOW,
    translate: en
  });

  assert.equal(ids(items).join(','), 'feedback');
  assert.equal(items[0].title, 'Feedback on “Riscrivi la storia”');
  assert.equal(items[0].meta, 'From your teacher');
  assert.equal(items[0].view, 'homework');
});

test('the bell forgets a comment after a week', () => {
  const items = computeBell({
    homework: [{
      id: 'h1',
      title: 'Riscrivi la storia',
      status: 'reviewed',
      feedback: 'Ottimo lavoro.',
      reviewedAt: new Date(NOW - 9 * 86400000).toISOString()
    }],
    now: NOW,
    translate: en
  });

  assert.equal(items.length, 0);
});

test('the bell says which homework the recap answers', () => {
  const items = computeBell({
    homework: [{ id: 'h1', title: 'Riscrivi la storia', status: 'done', recapId: 'r1' }],
    recaps: [{
      id: 'r1',
      lessonTitle: 'Raccontare un episodio',
      createdAt: new Date(NOW - 86400000).toISOString()
    }],
    now: NOW,
    translate: en
  });

  const recap = items.find(item => item.id === 'recaps');
  assert.equal(recap.meta, 'Answers “Riscrivi la storia”');
});
