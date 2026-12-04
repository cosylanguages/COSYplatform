'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '../shared/js/student-weekly.js'), 'utf8');

function fakeClient(rows = [], responseError = null) {
  const calls = [];
  const client = {
    from(table) {
      const filters = [];
      const query = {
        select(columns) {
          calls.push({ op: 'select', table, columns });
          return query;
        },
        eq(column, value) {
          calls.push({ op: 'eq', table, column, value });
          filters.push({ column, value, op: 'eq' });
          return query;
        },
        gte(column, value) {
          calls.push({ op: 'gte', table, column, value });
          filters.push({ column, value, op: 'gte' });
          return query;
        },
        lte(column, value) {
          calls.push({ op: 'lte', table, column, value });
          filters.push({ column, value, op: 'lte' });
          return query;
        },
        order(column, options) {
          calls.push({ op: 'order', table, column, options });
          return query;
        },
        then(resolve, reject) {
          const data = rows.filter((row) => filters.every((filter) => {
            if (filter.op === 'gte') return row[filter.column] >= filter.value;
            if (filter.op === 'lte') return row[filter.column] <= filter.value;
            return row[filter.column] === filter.value;
          }));
          return Promise.resolve({ data, error: responseError }).then(resolve, reject);
        }
      };
      return query;
    }
  };
  return { client, calls };
}

function createPage() {
  const dom = new JSDOM('<!doctype html><html lang="en"><body><section id="student-weekly" aria-labelledby="student-weekly-title"></section></body></html>', {
    url: 'https://example.test/student.html',
    runScripts: 'outside-only'
  });
  dom.window.eval(source);
  return dom;
}

test('weekly activity counts unique daily challenge slots over the last seven local dates', () => {
  const dom = createPage();
  const api = dom.window.CosyStudentWeekly;
  const now = new Date(2026, 11, 2, 12);
  const dates = api.buildDateKeys(now);
  const rows = [
    { challenge_date: dates[0], selection_key: 'en|b1|general', slot: 0 },
    { challenge_date: dates[0], selection_key: 'en|b1|general', slot: 0 },
    { challenge_date: dates[5], selection_key: 'fr|a2|general', slot: 1 },
    { challenge_date: dates[6], selection_key: 'en|b1|general', slot: 0 },
    { challenge_date: dates[6], selection_key: 'fr|a2|general', slot: 1 },
    { challenge_date: '2026-11-25', selection_key: 'en|b1|general', slot: 1 }
  ];

  const week = api.computeWeek(rows, now);
  assert.deepEqual(Array.from(week.days, (day) => day.count), [1, 0, 0, 0, 0, 1, 2]);
  assert.equal(week.total, 4);
  assert.equal(week.activeDays, 3);
  assert.equal(week.days[6].isToday, true);
  dom.window.close();
});

test('student weekly widget queries own completion rows and labels them honestly', async () => {
  const dom = createPage();
  const now = new dom.window.Date(2026, 11, 2, 12);
  const dates = dom.window.CosyStudentWeekly.buildDateKeys(now);
  const fake = fakeClient([
    { student_id: 'student-1', challenge_date: dates[0], selection_key: 'en|b1|general', slot: 0 },
    { student_id: 'student-1', challenge_date: dates[6], selection_key: 'en|b1|general', slot: 0 },
    { student_id: 'student-1', challenge_date: dates[6], selection_key: 'fr|a2|general', slot: 1 }
  ]);
  const container = dom.window.document.getElementById('student-weekly');

  await dom.window.CosyStudentWeekly.mount({
    container,
    client: fake.client,
    profile: { id: 'student-1' },
    now
  });

  assert.equal(fake.calls[0].table, 'daily_challenge_completions');
  assert.equal(fake.calls[0].columns, 'challenge_date, selection_key, slot');
  assert.match(JSON.stringify(fake.calls), /student-1/);
  assert.match(JSON.stringify(fake.calls), new RegExp(dates[0]));
  assert.match(JSON.stringify(fake.calls), new RegExp(dates[6]));
  assert.match(container.textContent, /3 challenges completed/);
  assert.match(container.textContent, /2 active days/);
  assert.equal(container.querySelectorAll('.student-weekly__day').length, 7);
  assert.doesNotMatch(container.textContent, /\bwords?\b|\blessons?\b/i);
  dom.window.close();
});

test('daily completion and undo events update the weekly chart without waiting for reload', async () => {
  const dom = createPage();
  const now = new dom.window.Date(2026, 11, 2, 12);
  const fake = fakeClient();
  const container = dom.window.document.getElementById('student-weekly');
  await dom.window.CosyStudentWeekly.mount({
    container,
    client: fake.client,
    profile: { id: 'student-1' },
    now
  });
  assert.match(container.textContent, /0 challenges completed/);

  dom.window.document.dispatchEvent(new dom.window.CustomEvent('cosyCourseDailyDone', {
    detail: { date: '2026-12-02', key: 'en|b1|general', slot: 0, done: true }
  }));
  assert.match(container.textContent, /1 challenge completed/);
  assert.match(container.textContent, /1 active day/);

  dom.window.document.dispatchEvent(new dom.window.CustomEvent('cosyCourseDailyDone', {
    detail: { date: '2026-12-02', key: 'en|b1|general', slot: 0, done: false }
  }));
  assert.match(container.textContent, /0 challenges completed/);
  assert.match(container.textContent, /0 active days/);
  dom.window.close();
});

test('query errors and malformed rows show an unavailable state rather than a zero week', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-weekly');
  const denied = fakeClient([], { message: 'permission denied' });
  await dom.window.CosyStudentWeekly.mount({
    container,
    client: denied.client,
    profile: { id: 'student-1' },
    now: new dom.window.Date(2026, 11, 2, 12)
  });
  assert.match(container.textContent, /activity is unavailable/i);
  assert.doesNotMatch(container.textContent, /0 challenges completed/);

  const date = dom.window.CosyStudentWeekly.buildDateKeys(new dom.window.Date(2026, 11, 2, 12))[6];
  const malformed = fakeClient([{
    student_id: 'student-1',
    challenge_date: date,
    selection_key: 'en|b1',
    slot: 10
  }]);
  await dom.window.CosyStudentWeekly.mount({
    container,
    client: malformed.client,
    profile: { id: 'student-1' },
    now: new dom.window.Date(2026, 11, 2, 12)
  });
  assert.match(container.textContent, /activity is unavailable/i);
  assert.doesNotMatch(container.textContent, /0 challenges completed/);
  dom.window.close();
});

test('student workspace mounts the weekly widget and includes its stylesheet', () => {
  const page = fs.readFileSync(path.join(__dirname, '../student.html'), 'utf8');
  assert.match(page, /shared\/js\/student-weekly\.js/);
  assert.match(page, /shared\/css\/student-weekly\.css/);
  assert.match(page, /id="student-weekly"/);
  assert.match(page, /CosyStudentWeekly\.mount/);
});
