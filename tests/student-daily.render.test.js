const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const PRACTICE = path.join(__dirname, '../../COSYpractice/data/daily');
if (!fs.existsSync(PRACTICE)) {
  // Same environment gap as course-daily: the bank is in the sibling practice repo.
  test('the student daily strip needs the COSYpractice checkout', { skip: 'COSYpractice is not on this machine' }, () => {});
  return;
}

const core = require('../shared/js/course-daily-core.js');
const coreSource = fs.readFileSync(path.join(__dirname, '../shared/js/course-daily-core.js'), 'utf8');
const uiSource = fs.readFileSync(path.join(__dirname, '../shared/js/student-daily.js'), 'utf8');
const bank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/en/course-challenges.json'), 'utf8'));
const speaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/en/speaking.json'), 'utf8'));
const writing = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/en/writing.json'), 'utf8'));
const frBank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/fr/course-challenges.json'), 'utf8'));
const frSpeaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/fr/speaking.json'), 'utf8'));
const frWriting = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/fr/writing.json'), 'utf8'));
const ruBank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/ru/course-challenges.json'), 'utf8'));
const ruSpeaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/ru/speaking.json'), 'utf8'));
const ruWriting = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/ru/writing.json'), 'utf8'));

function todayKey() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function fakeClient(initialRows = []) {
  const rows = initialRows.map((row) => ({ ...row }));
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
          filters.push([column, value]);
          return query;
        },
        gte(column, value) {
          filters.push([column, value, 'gte']);
          return query;
        },
        in(column, values) {
          filters.push([column, values, 'in']);
          return query;
        },
        order() {
          return query;
        },
        match(match) {
          calls.push({ op: 'delete', table, match });
          for (let index = rows.length - 1; index >= 0; index -= 1) {
            if (Object.entries(match).every(([key, value]) => rows[index][key] === value)) rows.splice(index, 1);
          }
          return Promise.resolve({ error: null });
        },
        upsert(payload, options) {
          calls.push({ op: 'upsert', table, payload, options });
          const index = rows.findIndex((row) => row.student_id === payload.student_id
            && row.challenge_date === payload.challenge_date
            && row.selection_key === payload.selection_key
            && row.slot === payload.slot);
          if (index >= 0) rows[index] = { ...rows[index], ...payload };
          else rows.push({ ...payload });
          return Promise.resolve({ error: null });
        },
        then(resolve, reject) {
          const data = rows.filter((row) => filters.every(([column, value, op]) => {
            if (op === 'gte') return row[column] >= value;
            if (op === 'in') return value.includes(row[column]);
            return row[column] === value;
          }));
          return Promise.resolve({ data, error: null }).then(resolve, reject);
        }
      };
      return query;
    }
  };
  return { client, calls, rows };
}

function createPage(options = {}) {
  const dom = new JSDOM('<!doctype html><html><body><section id="student-today"></section></body></html>', {
    url: 'https://example.test/student.html',
    runScripts: 'outside-only'
  });
  if (options.client) dom.window.CosyAuth = { client: options.client };
  dom.window.fetch = async (url) => {
    const path = String(url);
    if (path.includes('/fr/speaking.json')) return { ok: true, json: async () => frSpeaking };
    if (path.includes('/fr/writing.json')) return { ok: true, json: async () => frWriting };
    if (path.includes('/fr/course-challenges.json')) return { ok: true, json: async () => frBank };
    if (path.includes('/ru/speaking.json')) return { ok: true, json: async () => ruSpeaking };
    if (path.includes('/ru/writing.json')) return { ok: true, json: async () => ruWriting };
    if (path.includes('/ru/course-challenges.json')) return { ok: true, json: async () => ruBank };
    if (path.includes('speaking.json')) return { ok: true, json: async () => speaking };
    if (path.includes('writing.json')) return { ok: true, json: async () => writing };
    if (path.includes('course-challenges.json')) return { ok: true, json: async () => bank };
    return { ok: false, status: 404, json: async () => null };
  };
  dom.window.eval(coreSource);
  dom.window.eval(uiSource);
  return dom;
}

async function waitFor(check, timeout = 1500) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const value = check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Timed out waiting for render');
}

test('student Today strip renders two challenges for the active product', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'general-en-b1',
    title: 'General English B1',
    language: 'en',
    level: 'b1',
    track: 'general'
  }], {});

  const cards = await waitFor(() => {
    const found = container.querySelectorAll('.daily-challenge-card');
    return found.length === 2 ? found : null;
  });
  assert.equal(cards.length, 2);
  assert.match(container.textContent, /0\/2 done today/);
  assert.match(container.textContent, /General English B1|English · B1 · General/);
  dom.window.close();
});

test('professional product exposes vertical switcher and uses vertical cards', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'professional-en-b1',
    title: 'Professional English B1',
    language: 'en',
    level: 'b1',
    track: 'professional'
  }], {});

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  assert.equal(container.querySelectorAll('[data-vertical]').length, 6);
  assert.match(container.textContent, /Academic & Research/);

  const legal = container.querySelector('[data-vertical="legal"]');
  legal.click();
  await waitFor(() => container.textContent.includes('Client intake'));
  assert.match(container.textContent, /Client intake|Plain-language clause rewrite/);
  dom.window.close();
});

test('French product renders French challenges and the vertical switcher', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'professional-fr-b1',
    title: 'Professionnel français B1',
    language: 'fr',
    level: 'b1',
    track: 'professional'
  }], {});

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  assert.match(container.textContent, /Présenter une recherche à un jury/);
  assert.match(container.textContent, /Résumé de communication/);
  assert.equal(container.querySelectorAll('[data-vertical]').length, 6);
  dom.window.close();
});

test('Russian product renders Russian challenges from the Russian bank', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'spoken-ru-b1',
    title: 'Разговорный русский B1',
    language: 'ru',
    level: 'b1',
    track: 'spoken'
  }], {});

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  assert.match(container.textContent, /Решение, которое я принял бы иначе/);
  assert.match(container.textContent, /Несогласие без закрытой двери/);
  assert.match(container.textContent, /Russian · B1 · Spoken/);
  dom.window.close();
});

test('marking complete writes a teacher-visible completion row', async () => {
  const fake = fakeClient();
  const dom = createPage({ client: fake.client });
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'general-en-b1',
    title: 'General English B1',
    language: 'en',
    level: 'b1',
    track: 'general'
  }], { id: 'student-1' });

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  container.querySelector('.daily-challenge-card__cta').click();
  const modal = await waitFor(() => dom.window.document.querySelector('.daily-challenge-modal'));
  modal.querySelector('[data-complete]').click();

  const call = await waitFor(() => fake.calls.find((item) => item.op === 'upsert'));
  assert.equal(call.table, 'daily_challenge_completions');
  assert.equal(call.payload.student_id, 'student-1');
  assert.equal(call.payload.language, 'en');
  assert.equal(call.payload.course, 'general');
  assert.equal(call.payload.challenge_date, todayKey());
  assert.ok(call.payload.card_id);
  assert.ok(call.payload.title);
  dom.window.close();
});

test('remote completions hydrate the student strip', async () => {
  const date = todayKey();
  const key = core.selectionKey('en', 'b1', 'general', '');
  const selection = core.selectDailyChallenges({
    lang: 'en',
    level: 'b1',
    course: 'general',
    date,
    speaking,
    writing,
    courseBank: bank,
    history: []
  });
  const fake = fakeClient([{
    student_id: 'student-1',
    challenge_date: date,
    selection_key: key,
    slot: 0,
    card_id: selection.challenges[0].id,
    language: 'en',
    course: 'general',
    level: 'b1',
    title: selection.challenges[0].title,
    completed_at: new Date().toISOString()
  }]);
  const dom = createPage({ client: fake.client });
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'general-en-b1',
    title: 'General English B1',
    language: 'en',
    level: 'b1',
    track: 'general'
  }], { id: 'student-1' });

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  assert.match(container.textContent, /1\/2 done today/);
  assert.match(container.textContent, /✓ Done/);
  dom.window.close();
});

test('marking a challenge complete updates progress and local storage', async () => {
  const dom = createPage();
  const container = dom.window.document.getElementById('student-today');
  dom.window.CosyStudentDaily.mount(container, [{
    courseId: 'general-en-b1',
    title: 'General English B1',
    language: 'en',
    level: 'b1',
    track: 'general'
  }], {});

  await waitFor(() => container.querySelectorAll('.daily-challenge-card').length === 2);
  container.querySelector('.daily-challenge-card__cta').click();
  const modal = await waitFor(() => dom.window.document.querySelector('.daily-challenge-modal'));
  const complete = modal.querySelector('[data-complete]');
  complete.click();

  await waitFor(() => container.textContent.includes('1/2 done today'));
  const keys = Object.keys(dom.window.localStorage).filter((key) => key.includes('cosy.courseDaily.done.'));
  assert.ok(keys.length >= 1);
  assert.match(container.textContent, /✓ Done/);
  dom.window.close();
});
