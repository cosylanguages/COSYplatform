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

const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/founder.html', runScripts: 'outside-only' });
const w = dom.window;
w.eval(read('shared/js/founder-credits.js'));
const credits = w.CosyFounderCredits;

const translate = (key, params) => {
  let value = dictionaries.en[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};

test('a balance per student, summed from the ledger', () => {
  const map = credits.balances([
    { student_id: 'a', delta: 10 },
    { student_id: 'a', delta: -1 },
    { student_id: 'b', delta: -2 },
    { student_id: 'c', delta: 0 },
    { student_id: null, delta: 5 },
    { student_id: 'd', delta: 'x' },
    null
  ]);
  assert.equal(map.get('a'), 9);
  assert.equal(map.get('b'), -2);
  assert.equal(map.has('c'), false);
  assert.equal(map.has('d'), false);
  assert.equal(map.size, 2);
});

test('a pack becomes one purchase row', () => {
  const result = credits.movement({ studentId: 'stu-1', kind: 'purchase', count: '10', createdBy: 'founder-1' });
  assert.equal(result.error, undefined);
  assert.equal(result.count, 10);
  assert.deepEqual({ ...result.row }, {
    student_id: 'stu-1',
    teacher_id: null,
    delta: 10,
    reason: 'purchase',
    note: null,
    created_by: 'founder-1'
  });
});

test('a pack must be a whole number within range', () => {
  for (const count of ['0', '-3', '2.5', '', 'abc', '101', null, undefined]) {
    const result = credits.movement({ studentId: 'stu-1', kind: 'purchase', count, createdBy: 'founder-1' });
    assert.equal(result.error, 'credits.error.pack', `refused ${String(count)}`);
  }
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'purchase', count: 1, createdBy: 'founder-1' }).row.delta, 1);
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'purchase', count: 100, createdBy: 'founder-1' }).row.delta, 100);
});

test('charging a lesson is always one lesson off, never a number the page chose', () => {
  const result = credits.movement({ studentId: 'stu-1', kind: 'lesson', count: '99', sessionId: 'sess-1', createdBy: 'founder-1' });
  assert.equal(result.row.delta, -1);
  assert.equal(result.row.reason, 'lesson');
  assert.equal(result.row.teaching_session_id, 'sess-1');
  assert.equal(result.count, 1);
});

test('a charge without a session is allowed, so an offline lesson can still be billed', () => {
  const result = credits.movement({ studentId: 'stu-1', kind: 'lesson', createdBy: 'founder-1' });
  assert.equal(result.row.teaching_session_id, null);
});

test('a movement needs a student, and an unknown kind is refused', () => {
  assert.equal(credits.movement({ kind: 'purchase', count: 5, createdBy: 'founder-1' }).error, 'credits.error.write');
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'refund', createdBy: 'founder-1' }).error, 'credits.error.write');
});

test('a page that has lost track of who is signed in does not write at all', () => {
  // The database refuses an unattributed row, so the page refuses first and says why.
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'purchase', count: 5 }).error, 'credits.error.session');
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'lesson', createdBy: '' }).error, 'credits.error.session');
});

test('a note is trimmed, emptied and cut to size', () => {
  assert.equal(credits.movement({ studentId: 's', kind: 'lesson', note: '   ', createdBy: 'founder-1' }).row.note, null);
  assert.equal(credits.movement({ studentId: 's', kind: 'lesson', note: ' paid by card ', createdBy: 'founder-1' }).row.note, 'paid by card');
  assert.equal(credits.movement({ studentId: 's', kind: 'lesson', note: 'x'.repeat(600), createdBy: 'founder-1' }).row.note.length, 500);
  assert.equal(credits.noteTooLong('x'.repeat(501)), true);
  assert.equal(credits.noteTooLong('x'.repeat(500)), false);
});

test('a row shows a balance badge, and nothing to click', () => {
  const html = credits.badgeHtml({ studentId: 'stu-1', balance: 7, translate });
  assert.match(html, /7 left/);
  assert.match(html, /data-credits-balance="stu-1"/);
  assert.doesNotMatch(html, /<button/, 'no per-row buttons');
});

test('a student with nothing left says so, without a negative number', () => {
  assert.equal(credits.balanceLabel(0, translate), 'none left');
  const html = credits.badgeHtml({ studentId: 'stu-1', balance: 0, translate });
  assert.match(html, /credits-badge--empty/);
});

test('one panel offers the students, a pack size and the two movements', () => {
  const html = credits.panelHtml({
    students: [{ id: 'stu-1', name: 'Ada' }, { id: 'stu-2', name: 'Bo' }],
    translate
  });
  assert.match(html, /<select data-credits-student>/);
  assert.match(html, /<option value="stu-1">Ada<\/option>/);
  assert.match(html, /<option value="stu-2">Bo<\/option>/);
  assert.match(html, /data-credits-pack/);
  assert.match(html, /data-credits-add/);
  assert.match(html, /data-credits-charge/);
  assert.match(html, /data-credits-status/);
});

test('an empty roster says so instead of offering a blank choice', () => {
  const html = credits.panelHtml({ students: [], translate });
  assert.match(html, /<option value="">No student yet<\/option>/);
});

test('a name with markup cannot break the panel', () => {
  const html = credits.panelHtml({ students: [{ id: 'stu-1', name: '"><script>x</script>' }], translate });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&quot;&gt;&lt;script&gt;/);
});

test('recording writes one row and nothing else', async () => {
  const written = [];
  const client = {
    from: table => ({
      insert: async row => { written.push({ table, row }); return { error: null }; }
    })
  };
  const payload = credits.movement({ studentId: 'stu-1', kind: 'purchase', count: 5, createdBy: 'founder-1' });
  await credits.record(client, payload);
  assert.equal(written.length, 1);
  assert.equal(written[0].table, 'lesson_credits');
  assert.equal(written[0].row.delta, 5);
});

test('a refused write is raised, so the page can tell the founder', async () => {
  const client = { from: () => ({ insert: async () => ({ error: { message: 'permission denied' } }) }) };
  await assert.rejects(
    () => credits.record(client, credits.movement({ studentId: 's', kind: 'lesson' })),
    /permission denied/
  );
});

test('balances are read in one query', async () => {
  const asked = [];
  const client = {
    from: table => {
      asked.push(table);
      return { select: async () => ({ data: [{ student_id: 'a', delta: 4 }], error: null }) };
    }
  };
  const map = await credits.loadBalances(client);
  assert.deepEqual(asked, ['lesson_credits']);
  assert.equal(map.get('a'), 4);
});

test('every wording exists in all five languages', () => {
  const keys = Object.keys(dictionaries.en).filter(key => key.startsWith('credits.'));
  assert.ok(keys.length >= 13, `found ${keys.length} keys`);
  for (const lang of LANGS) {
    const missing = keys.filter(key => typeof dictionaries[lang][key] !== 'string' || !dictionaries[lang][key].trim());
    assert.deepEqual(missing, [], `${lang}.json is missing ${missing.join(', ')}`);
    assert.equal(typeof dictionaries[lang]['founder.thCredits'], 'string');
    assert.equal(typeof dictionaries[lang]['founder.creditsStudentsOnly'], 'string');
  }
});

test('the founder page offers the column only for students', () => {
  const html = read('founder.html');
  assert.match(html, /shared\/js\/founder-credits\.js/);
  assert.match(html, /shared\/css\/founder-credits\.css/);
  assert.match(html, /founder\.thCredits/);
  assert.match(html, /p\.role === 'student' && window\.CosyFounderCredits/);
  assert.match(html, /id="credits-panel-container"/);
  assert.match(html, /window\.CosyFounderCredits\.loadBalances\(client\)/);
  assert.match(html, /wireFounderCredits\(\)/);
  assert.match(html, /data-credits-add/);
  assert.match(html, /data-credits-charge/);
  // The write goes through the module, never straight to the table.
  assert.doesNotMatch(html, /from\('lesson_credits'\)\.insert/);
});
