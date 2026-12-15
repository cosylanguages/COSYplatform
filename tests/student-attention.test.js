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
dom.window.eval(read('shared/js/due-words.js'));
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

// A deadline said in days, because "14/12" makes the reader do arithmetic.
test('the homework row says when it is due', () => {
  const words = (offsetDays) => {
    const state = computeNextSteps({ homework: [homework({ dueAt: new Date(NOW + offsetDays * DAY).toISOString() })], now: NOW });
    const meta = state.steps[0].metaKey;
    return meta ? en(meta.key, meta.params) : '';
  };

  assert.equal(words(0), 'Due today');
  assert.equal(words(1), 'Due tomorrow');
  assert.equal(words(4), 'Due in 4 days');
  assert.equal(words(-1), 'Overdue since yesterday');
  assert.equal(words(-3), 'Overdue by 3 days');
});

test('an overdue deadline is amber and a future one is not', () => {
  const late = computeNextSteps({ homework: [homework({ dueAt: new Date(NOW - 2 * DAY).toISOString() })], now: NOW });
  const ahead = computeNextSteps({ homework: [homework({ dueAt: new Date(NOW + 2 * DAY).toISOString() })], now: NOW });
  assert.equal(late.steps[0].tone, 'urgent');
  assert.equal(ahead.steps[0].tone, '');
});

test('several homework rows are read soonest deadline first', () => {
  const state = computeNextSteps({
    homework: [
      homework({ id: 'far', dueAt: new Date(NOW + 9 * DAY).toISOString() }),
      homework({ id: 'late', dueAt: new Date(NOW - 2 * DAY).toISOString() }),
      homework({ id: 'soon', dueAt: new Date(NOW + 1 * DAY).toISOString() })
    ],
    now: NOW
  });

  // The row names the deadline that arrives first, not the one the page happened to list first.
  const meta = state.steps[0].metaKey;
  assert.equal(en(meta.key, meta.params), 'Overdue by 2 days');
});

test('homework without a due date is not given words it cannot support', () => {
  const state = computeNextSteps({ homework: [homework({ dueAt: null })], now: NOW });
  assert.equal(state.steps[0].metaKey, null);
});

test('the deadline is drawn as its own quiet line', () => {
  const html = render(computeNextSteps({ homework: [homework({ dueAt: new Date(NOW).toISOString() })], now: NOW }), en);
  assert.match(html, /student-attention__due">Due today</);
});

test('every language can say a deadline', () => {
  for (const lang of LANGS) {
    for (const key of ['student.attention.dueToday', 'student.attention.dueTomorrow', 'student.attention.dueIn', 'student.attention.dueOverdueOne', 'student.attention.dueOverdue', 'student.attention.waitingOne', 'student.attention.waiting', 'student.attention.waitingDetail', 'student.bell.waitingOne', 'student.bell.waiting', 'student.bell.waitingMeta']) {
      assert.equal(typeof dictionaries[lang][key], 'string', `${lang} is missing ${key}`);
      assert.ok(dictionaries[lang][key].length > 0, `${lang} has an empty ${key}`);
    }
  }
});

// Handing work in must not look like the work vanishing.
test('homework with the teacher keeps a row, and it asks for nothing', () => {
  const state = computeNextSteps({
    homework: [{ id: 'h1', title: 'Riscrivi la storia', courseTitle: 'Italian B1', status: 'submitted', dueAt: '' }],
    now: NOW
  });

  assert.equal(state.steps.length, 1);
  const [row] = state.steps;
  assert.equal(row.id, 'waiting');
  assert.ok(!row.tone, 'nothing is overdue, so nothing should shout');
  assert.equal(row.titleKey, 'student.attention.waitingOne');
  assert.equal(row.detail, 'Riscrivi la storia · Italian B1');
  assert.equal(row.verbKey, 'student.attention.openHomeworkOne');
  assert.equal(row.verbParams.title, 'Riscrivi la storia');
  assert.equal(row.href, 'homework.html');
});

test('the waiting row says it in words the student can read', () => {
  const html = render(computeNextSteps({
    homework: [{ id: 'h1', title: 'Riscrivi la storia', status: 'submitted' }],
    now: NOW
  }), en);

  assert.match(html, /1 homework with your teacher/);
  assert.match(html, /Riscrivi la storia/);
  assert.doesNotMatch(html, /Overdue/, 'submitted work is never late');
});

test('several handed-in pieces share one row and point at the list', () => {
  const state = computeNextSteps({
    homework: [
      { id: 'h1', title: 'One', status: 'submitted' },
      { id: 'h2', title: 'Two', status: 'submitted' }
    ],
    now: NOW
  });

  assert.equal(state.steps.length, 1);
  assert.equal(state.steps[0].titleKey, 'student.attention.waiting');
  assert.equal(state.steps[0].titleParams.count, 2);
  assert.equal(state.steps[0].href, 'homework.html');
});

test('work still to do comes before work already handed in', () => {
  const state = computeNextSteps({
    homework: [
      { id: 'h1', title: 'Handed in', status: 'submitted' },
      { id: 'h2', title: 'Still to write', status: 'assigned', dueAt: new Date(NOW + 86400000).toISOString() }
    ],
    now: NOW
  });

  assert.equal(state.steps.map(step => step.id).join(','), 'homework,waiting');
});

test('reviewed and cancelled homework leaves the queue alone', () => {
  const state = computeNextSteps({
    homework: [
      { id: 'h1', title: 'Marked', status: 'reviewed' },
      { id: 'h2', title: 'Dropped', status: 'cancelled' }
    ],
    sessions: [{ startsAt: new Date(NOW + 86400000).toISOString() }],
    now: NOW
  });

  assert.equal(state.total, 0);
});

// The last joint: the teacher answered, and the student should hear it.
test('graded work shows the teacher’s own words', () => {
  const state = computeNextSteps({
    homework: [{
      id: 'h1',
      title: 'Riscrivi la storia',
      courseTitle: 'Italian B1',
      status: 'reviewed',
      feedback: 'Ottimo uso del passato prossimo. Attenta agli accenti.',
      reviewedAt: new Date(NOW - 2 * 86400000).toISOString()
    }],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'feedback');
  assert.ok(row, 'graded work needs a row while it is news');
  assert.equal(row.titleKey, 'student.attention.feedbackOne');
  assert.equal(row.titleParams.title, 'Riscrivi la storia');
  assert.equal(row.detail, 'Ottimo uso del passato prossimo. Attenta agli accenti.');
  assert.equal(row.verbKey, 'student.attention.readFeedbackOne');
  assert.ok(!row.tone, 'feedback is good news, not an alarm');
});

test('a long comment is cut where the row can hold it', () => {
  const long = 'Ottimo lavoro. '.repeat(20);
  const state = computeNextSteps({
    homework: [{ id: 'h1', title: 'Essay', status: 'reviewed', feedback: long, reviewedAt: new Date(NOW - 86400000).toISOString() }],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'feedback');
  assert.ok(row.detail.length <= 90, `snippet was ${row.detail.length} characters`);
  assert.ok(row.detail.endsWith('…'));
});

test('feedback older than a week stops being news', () => {
  const state = computeNextSteps({
    homework: [{
      id: 'h1',
      title: 'Essay',
      status: 'reviewed',
      feedback: 'Good work.',
      reviewedAt: new Date(NOW - 8 * 86400000).toISOString()
    }],
    sessions: [{ startsAt: new Date(NOW + 86400000).toISOString() }],
    now: NOW
  });

  assert.equal(state.total, 0, 'an old comment is not a thing to do today');
});

test('graded work with no comment still says who answered it', () => {
  const state = computeNextSteps({
    homework: [{ id: 'h1', title: 'Essay', courseTitle: 'Italian B1', status: 'reviewed', reviewedAt: new Date(NOW - 3600000).toISOString() }],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'feedback');
  assert.equal(row.detail, 'Italian B1');
});

test('several comments share one row', () => {
  const state = computeNextSteps({
    homework: [
      { id: 'h1', title: 'One', status: 'reviewed', reviewedAt: new Date(NOW - 3600000).toISOString() },
      { id: 'h2', title: 'Two', status: 'reviewed', reviewedAt: new Date(NOW - 7200000).toISOString() }
    ],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'feedback');
  assert.equal(row.titleKey, 'student.attention.feedback');
  assert.equal(row.titleParams.count, 2);
  assert.equal(row.href, 'homework.html');
});

test('a recap that answers homework names that homework', () => {
  const state = computeNextSteps({
    homework: [{
      id: 'h1',
      title: 'Riscrivi la storia',
      status: 'reviewed',
      reviewedAt: new Date(NOW - 5 * 86400000).toISOString(),
      recapId: 'r1'
    }],
    recaps: [{
      id: 'r1',
      lessonId: 'lessons/it-b1/3.json',
      lessonTitle: 'Raccontare un episodio',
      createdAt: new Date(NOW - 86400000).toISOString()
    }],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'recaps');
  assert.equal(row.detailKey, 'student.attention.recapAnswers');
  assert.equal(row.detailParams.title, 'Riscrivi la storia');
  assert.ok(!row.detail, 'the homework title replaces the lesson title');
});

test('a recap with no homework behind it keeps the lesson title', () => {
  const state = computeNextSteps({
    recaps: [{
      id: 'r1',
      lessonId: 'lessons/it-b1/9.json',
      lessonTitle: 'Descrivere una foto',
      createdAt: new Date(NOW - 86400000).toISOString()
    }],
    now: NOW
  });

  const row = state.steps.find(step => step.id === 'recaps');
  assert.equal(row.detail, 'Descrivere una foto');
  assert.ok(!row.detailKey);
});
