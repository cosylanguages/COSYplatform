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
w.eval(read('shared/js/wallet.js'));
const wallet = w.CosyWallet;

const NOW = new Date('2026-12-14T12:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;
const translate = (key, params) => {
  let value = dictionaries.en[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};

const at = days => new Date(NOW - days * DAY).toISOString();
const row = (delta, reason, days) => ({ credit_id: `c-${delta}-${reason}-${days}`, delta, reason, created_at: at(days) });

test('the balance is the sum of the ledger, whatever the window', () => {
  const summary = wallet.summarise([
    row(10, 'purchase', 40),
    row(-1, 'lesson', 3),
    row(-1, 'lesson', 1)
  ], { now: NOW });
  assert.equal(summary.balance, 8);
  assert.equal(summary.used, 2);
  assert.equal(summary.purchased, 0, 'the purchase is older than the window');
});

test('rows outside the window still count in the balance, but not in the month', () => {
  const summary = wallet.summarise([row(10, 'purchase', 90), row(-1, 'lesson', 45)], { now: NOW });
  assert.equal(summary.balance, 9);
  assert.equal(summary.used, 0);
  assert.equal(summary.purchased, 0);
});

test('a refund adds a lesson back and an expiry takes the rest', () => {
  const summary = wallet.summarise([row(5, 'purchase', 10), row(1, 'refund', 5), row(-5, 'expiry', 2)], { now: NOW });
  assert.equal(summary.balance, 1);
  assert.equal(summary.used, 0, 'only a lesson charge is a lesson used');
});

test('broken rows are dropped, never counted as zero', () => {
  const summary = wallet.summarise([
    row(4, 'purchase', 2),
    { credit_id: 'x', delta: 0, reason: 'purchase', created_at: at(1) },
    { credit_id: 'y', delta: 2, reason: 'purchase', created_at: 'not a date' },
    null
  ], { now: NOW });
  assert.equal(summary.balance, 4);
  assert.equal(summary.movements.length, 1);
});

test('the last movement is the newest one', () => {
  const summary = wallet.summarise([row(10, 'purchase', 8), row(-1, 'lesson', 1)], { now: NOW });
  assert.equal(summary.lastMovement.reason, 'lesson');
});

test('the student hears "lessons left", singular for one', () => {
  const many = wallet.studentVoice(wallet.summarise([row(8, 'purchase', 2), row(-1, 'lesson', 1)], { now: NOW }), { translate });
  assert.equal(many.value, '7');
  assert.equal(many.label, 'lessons left');
  assert.equal(many.note, '1 used in the last 30 days');
  assert.equal(many.tone, 'calm');

  const one = wallet.studentVoice(wallet.summarise([row(1, 'purchase', 2)], { now: NOW }), { translate });
  assert.equal(one.label, '1 lesson left');
});

test('a student who spent everything is told how to get more, and the strip turns amber', () => {
  const empty = wallet.studentVoice(
    wallet.summarise([row(2, 'purchase', 20), row(-1, 'lesson', 3), row(-1, 'lesson', 1)], { now: NOW }),
    { translate }
  );
  assert.equal(empty.value, '0');
  assert.equal(empty.note, 'Ask us for a new pack');
  assert.equal(empty.tone, 'attention');
});

test('a school that never recorded a credit says nothing, rather than "nothing left"', () => {
  assert.equal(wallet.speak('student', [], { now: NOW, translate }), null);
  const rows = [row(2, 'purchase', 20), row(-1, 'lesson', 3), row(-1, 'lesson', 1)];
  assert.equal(wallet.speak('student', rows, { now: NOW, translate }).value, '0');
});

test('the teacher counts lessons taught, not money held', () => {
  const spoken = wallet.teacherVoice({ delivered_30d: 12, delivered_total: 140 }, { translate });
  assert.equal(spoken.value, '12');
  assert.equal(spoken.label, 'lessons taught in 30 days');
  assert.equal(spoken.note, '140 since you started');
});

test('a teacher with no lesson yet says so quietly', () => {
  const spoken = wallet.teacherVoice({ delivered_30d: 0, delivered_total: 0 }, { translate });
  assert.equal(spoken.note, 'No lesson taught yet');
  assert.equal(spoken.tone, 'quiet');
});

test('the founder reads the liability, and the month behind it', () => {
  const spoken = wallet.founderVoice({ outstanding: 34, used_30d: 21, purchased_30d: 40 }, { translate });
  assert.equal(spoken.value, '34');
  assert.equal(spoken.label, 'lessons sold, not yet taught');
  assert.equal(spoken.note, '21 taught · 40 sold in 30 days');
});

test('one ledger, three answers to the same month', () => {
  const summary = wallet.summarise([
    row(10, 'purchase', 3),
    row(-1, 'lesson', 2),
    row(-1, 'lesson', 1)
  ], { now: NOW });
  const student = wallet.studentVoice(summary, { translate });
  const teacher = wallet.teacherVoice({ delivered_30d: summary.used, delivered_total: summary.used }, { translate });
  const founder = wallet.founderVoice({ outstanding: summary.balance, used_30d: summary.used, purchased_30d: summary.purchased }, { translate });
  assert.equal(student.value, '8');
  assert.equal(teacher.value, '2', 'the two lessons the student spent are the two the teacher taught');
  assert.equal(founder.value, '8', 'the eight left are the eight the founder still owes');
  assert.match(founder.note, /2 taught · 10 sold/);
});

test('the strip escapes and carries its tone', () => {
  const html = wallet.renderStrip({ value: '3', label: '<b>left</b>', note: 'ok', tone: 'attention' });
  assert.match(html, /wallet-strip--attention/);
  assert.match(html, /&lt;b&gt;left&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<b>left<\/b>/);
});

test('each role loads its own read', async () => {
  const asked = [];
  const client = {
    rpc: async (name, params) => {
      asked.push(name);
      return { data: name === 'list_my_lesson_credits' ? [] : [{}], error: null };
    }
  };
  await wallet.load(client, 'student');
  await wallet.load(client, 'teacher');
  await wallet.load(client, 'founder');
  assert.deepEqual(asked, ['list_my_lesson_credits', 'teacher_credit_summary', 'founder_credit_summary']);
});

test('a school with no ledger shows nothing at all', async () => {
  const container = w.document.createElement('div');
  container.hidden = false;
  w.document.body.appendChild(container);

  await wallet.mount({
    container,
    role: 'student',
    client: { rpc: async () => ({ data: null, error: { message: 'function does not exist' } }) },
    translate
  });
  assert.equal(container.hidden, true);
  assert.equal(container.innerHTML, '');
});

test('the strip paints for the student and stays hidden for a quiet teacher', async () => {
  const container = w.document.createElement('div');
  w.document.body.appendChild(container);

  await wallet.mount({
    container,
    role: 'student',
    client: { rpc: async () => ({ data: [row(5, 'purchase', 2), row(-1, 'lesson', 1)], error: null }) },
    translate
  });
  assert.equal(container.hidden, false);
  assert.match(container.textContent, /4/);
  assert.match(container.textContent, /lessons left/);

  await wallet.mount({
    container,
    role: 'teacher',
    client: { rpc: async () => ({ data: [{ delivered_30d: 0, delivered_total: 0, students: 0 }], error: null }) },
    translate
  });
  assert.equal(container.hidden, false, 'zero is still a fact worth stating');
  assert.match(container.textContent, /No lesson taught yet/);
});

test('every wording exists in all five languages', () => {
  const keys = Object.keys(dictionaries.en).filter(key => key.startsWith('wallet.'));
  assert.ok(keys.length >= 13, `found ${keys.length} keys`);
  for (const lang of LANGS) {
    const missing = keys.filter(key => typeof dictionaries[lang][key] !== 'string' || !dictionaries[lang][key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
  }
});

test('all three workspaces mount the same strip', () => {
  for (const [page, id, role] of [
    ['student.html', 'student-credits', 'student'],
    ['teacher.html', 'teacher-credits', 'teacher'],
    ['founder.html', 'founder-credits', 'founder']
  ]) {
    const html = read(page);
    assert.match(html, /shared\/js\/wallet\.js/, `${page} loads the module`);
    assert.match(html, /shared\/css\/wallet\.css/, `${page} loads the styles`);
    assert.match(html, new RegExp(`id="${id}"`), `${page} has its container`);
    assert.match(html, new RegExp(`role: '${role}'`), `${page} speaks as ${role}`);
  }
});

test('the migration keeps the ledger append-only and founder-written', () => {
  const sql = read('supabase/migrations/20261214000000_lesson_credits.sql');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.lesson_credits/);
  assert.match(sql, /CHECK \(delta <> 0\)/);
  assert.match(sql, /reason IN \('purchase', 'lesson', 'refund', 'expiry', 'adjustment'\)/);
  assert.match(sql, /lesson_credits_one_charge_per_session/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /USING \(student_id = auth\.uid\(\)\)/);
  assert.match(sql, /USING \(public\.teaches_student\(student_id\)\)/);
  assert.match(sql, /GRANT SELECT, INSERT ON public\.lesson_credits TO authenticated/, 'no UPDATE, no DELETE');
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.list_my_lesson_credits\(INT\) TO authenticated/);
  assert.doesNotMatch(sql, /GRANT (UPDATE|DELETE)/);
});
