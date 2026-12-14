'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const sql = read('supabase/migrations/20261214010000_charge_completed_lessons.sql');
const absences = read('supabase/migrations/20261214030000_charge_absences.sql');

const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/founder.html', runScripts: 'outside-only' });
const w = dom.window;
w.eval(read('shared/js/wallet.js'));
w.eval(read('shared/js/founder-credits.js'));
const wallet = w.CosyWallet;
const credits = w.CosyFounderCredits;

const translate = (key, params) => {
  const dictionary = JSON.parse(read('shared/i18n/en.json'));
  let value = dictionary[key];
  if (value === undefined) return key;
  if (params) value = value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  return value;
};

test('the charge fires on the transition into completed, not on every update', () => {
  assert.match(sql, /CREATE TRIGGER teaching_sessions_charge_on_completion/);
  assert.match(sql, /AFTER INSERT OR UPDATE OF status ON public\.teaching_sessions/);
  assert.match(sql, /IF NEW\.status <> 'completed' THEN\s+RETURN NEW;\s+END IF;/);
  assert.match(sql, /IF TG_OP = 'UPDATE' AND OLD\.status = 'completed' THEN\s+RETURN NEW;\s+END IF;/);
});

test('a session with no student is not charged to anyone', () => {
  assert.match(sql, /IF NEW\.student_id IS NULL THEN\s+RETURN NEW;\s+END IF;/);
});

test('the trigger runs as its owner, because a teacher may not write credits', () => {
  assert.match(sql, /RETURNS TRIGGER\s+LANGUAGE plpgsql\s+SECURITY DEFINER\s+SET search_path = public/);
});

test('one session is charged once, even if the status is flipped back and forth', () => {
  assert.match(sql, /ON CONFLICT \(teaching_session_id\) WHERE teaching_session_id IS NOT NULL DO NOTHING/);
  const inserts = sql.match(/INSERT INTO public\.lesson_credits/g) || [];
  assert.ok(inserts.length >= 2, 'both the trigger and the repair write through ON CONFLICT');
});

test('a taught lesson and a student absence are charged, and nothing else is', () => {
  // The rule lives in the later migration, which replaces the trigger function.
  assert.match(absences, /WHEN 'completed' THEN 'lesson'/);
  assert.match(absences, /WHEN 'no_show' THEN 'no_show'/);
  assert.doesNotMatch(absences, /WHEN 'cancelled'|WHEN 'teacher_absent'|WHEN 'rescheduled'/);
  // An absence must not count as teaching, so it carries its own reason.
  assert.match(absences, /CHECK \(reason IN \('purchase', 'lesson', 'no_show'/);
});

test('an absence charge keeps the same one-row-per-session guarantee', () => {
  assert.match(absences, /ON CONFLICT \(teaching_session_id\) WHERE teaching_session_id IS NOT NULL DO NOTHING/);
  assert.match(absences, /IF NEW\.status = OLD\.status THEN/);
});

test('the absence rule is applied forward, not to history', () => {
  // The repair stays on taught lessons: charging old absences would move money nobody agreed to.
  assert.match(sql, /WHERE s\.status = 'completed'/);
  assert.doesNotMatch(absences, /CREATE OR REPLACE FUNCTION public\.charge_unbilled_lessons/);
});

test('every policy that can insert carries the attribution rule', () => {
  // Permissive policies are OR'ed, so one loose FOR ALL policy is enough to let a founder write
  // a row attributed to somebody else. Both policies must say it.
  const guarded = sql.match(/WITH CHECK \(public\.is_founder\(\) AND created_by = auth\.uid\(\)\)/g) || [];
  assert.equal(guarded.length, 2);
  assert.match(sql, /DROP POLICY IF EXISTS "Founder full access on lesson credits"/);
});

test('a page with no signed-in founder refuses before it writes', () => {
  assert.equal(credits.movement({ studentId: 'stu-1', kind: 'purchase', count: 5 }).error, 'credits.error.session');
});

test('the SQL check is runnable and covers both migrations', () => {
  const script = read('scripts/verify-credit-sql.sh');
  assert.match(script, /20261214000000_lesson_credits\.sql/);
  assert.match(script, /20261214010000_charge_completed_lessons\.sql/);
  assert.match(script, /docker info/, 'it must skip politely when Docker is missing');
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['check:credit-sql'], 'bash scripts/verify-credit-sql.sh');
});

test('the repair is founder-only and works in batches', () => {
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.charge_unbilled_lessons\(p_limit INT DEFAULT 50\)/);
  assert.match(sql, /IF NOT public\.is_founder\(\) THEN\s+RAISE EXCEPTION/);
  assert.match(sql, /LIMIT GREATEST\(1, LEAST\(COALESCE\(p_limit, 50\), 200\)\)/);
  assert.match(sql, /RETURNS INTEGER/);
});

test('the repair skips lessons that already have a charge', () => {
  assert.match(sql, /NOT EXISTS \(\s*SELECT 1 FROM public\.lesson_credits l\s+WHERE l\.teaching_session_id = s\.teaching_session_id\s*\)/);
});

test('nothing is backfilled by running the migration', () => {
  // Every INSERT must live inside a function body; a bare statement at file level would charge
  // history the moment the file runs.
  const outsideFunctions = sql
    .split(/CREATE OR REPLACE FUNCTION/)
    .slice(1)
    .map(chunk => chunk.split(/\$\$;/).slice(1).join('$$;'))
    .join('\n');
  assert.doesNotMatch(outsideFunctions, /INSERT INTO public\.lesson_credits/);
});

test('the founder summary gains unbilled, so the gap is visible', () => {
  // Adding an OUT column changes the row type, so the function must be dropped first.
  assert.match(sql, /DROP FUNCTION IF EXISTS public\.founder_credit_summary\(\);/);
  assert.match(sql, /unbilled INTEGER/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.founder_credit_summary\(\) TO authenticated;/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.charge_unbilled_lessons\(INT\) TO authenticated;/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.charge_unbilled_lessons\(INT\) FROM PUBLIC;/);
});

test('a negative balance reads as a debt to the founder, not as nothing', () => {
  assert.equal(credits.balanceLabel(3, translate), '3 left');
  assert.equal(credits.balanceLabel(0, translate), 'none left');
  assert.equal(credits.balanceLabel(-2, translate), '2 to settle');
});

test('the page can read the numbers behind the sentence', async () => {
  const container = w.document.createElement('div');
  w.document.body.appendChild(container);
  let seen = null;
  await wallet.mount({
    container,
    role: 'founder',
    client: { rpc: async () => ({ data: [{ outstanding: 7, used_30d: 3, purchased_30d: 10, unbilled: 2 }], error: null }) },
    translate,
    onData: summary => { seen = summary; }
  });
  assert.equal(seen.unbilled, 2);
  assert.equal(seen.outstanding, 7);
});

test('onData is told when there is nothing to say, so the page can hide', async () => {
  const container = w.document.createElement('div');
  w.document.body.appendChild(container);
  let called = false;
  await wallet.mount({
    container,
    role: 'student',
    client: { rpc: async () => ({ data: [], error: null }) },
    translate,
    onData: summary => { called = true; assert.equal(summary, null); }
  });
  assert.equal(called, true);
});

test('a failing onData cannot break the strip', async () => {
  const container = w.document.createElement('div');
  w.document.body.appendChild(container);
  await wallet.mount({
    container,
    role: 'founder',
    client: { rpc: async () => ({ data: [{ outstanding: 1, used_30d: 0, purchased_30d: 0, unbilled: 0 }], error: null }) },
    translate,
    onData: () => { throw new Error('boom'); }
  });
  assert.equal(container.hidden, false);
  assert.match(container.textContent, /1/);
});

test('the founder page offers the repair only when something is unbilled', () => {
  const html = read('founder.html');
  assert.match(html, /id="credits-notices" hidden/);
  assert.match(html, /data-credits-charge-unbilled/);
  assert.match(html, /rpc\('charge_unbilled_lessons', \{ p_limit: 100 \}\)/);
  assert.match(html, /renderCreditsNotices/);
});

test('the founder page also names the lessons nobody was taught', () => {
  const html = read('founder.html');
  assert.match(html, /summary\.student_absences_30d/);
  assert.match(html, /summary\.teacher_absences_30d/);
  assert.match(html, /credits\.absences\.students/);
  assert.match(html, /credits\.absences\.teacher/);
  // Both are statements, not jobs for the page: no button, no second repair path.
  const start = html.indexOf('function renderCreditsNotices');
  const notice = html.slice(start, html.indexOf('container.hidden = parts.length', start));
  assert.equal((notice.match(/<button/g) || []).length, 1, 'only the repair gets a button');
});

test('the unbilled sentence agrees with its number', () => {
  const html = read('founder.html');
  assert.match(html, /founderPlural\('credits\.unbilled\.count', unbilled\)/);
  assert.match(html, /function founderPlural\(key, count, params\)/);
  assert.match(html, /CosyI18n\.tp/);
});

test('every unbilled wording exists in all five languages', () => {
  const keys = ['credits.cell.owed', 'credits.unbilled.action'];
  for (const category of ['one', 'few', 'many', 'other']) {
    keys.push(`credits.unbilled.count.${category}`, `credits.unbilled.done.${category}`);
  }
  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(read(`shared/i18n/${lang}.json`));
    for (const key of keys) {
      assert.equal(typeof dictionary[key], 'string', `${lang}.json is missing ${key}`);
      assert.ok(dictionary[key].trim(), `${lang}.json has an empty ${key}`);
    }
  }
});
