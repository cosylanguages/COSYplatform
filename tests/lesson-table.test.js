/**
 * The grammar table: one chip bank, one hole per gap, and a score that only counts filled holes.
 * These are the properties a teacher relies on when the table is the only written record of a rule.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Table = require('../shared/js/lesson-table.js');

const SPEC = {
  caption: 'Το γένος: ο, η, το',
  head: ['Γένος', 'Άρθρο', 'Παράδειγμα'],
  rows: [
    [{ text: 'αρσενικό' }, { gap: 'ο' }, { text: 'ο καφές' }],
    [{ text: 'θηλυκό' }, { gap: 'η' }, { text: 'η δασκάλα' }],
    [{ text: 'ουδέτερο' }, { gap: 'το' }, { text: 'το κρασί' }],
  ],
};

test('renders one slot per gap with its answer attached', () => {
  const html = Table.render(SPEC, { id: 'el-w1l2-table', language: 'el' });
  assert.equal((html.match(/data-table-slot/g) || []).length, 3);
  assert.match(html, /data-answer="ο"/);
  assert.match(html, /data-answer="η"/);
  assert.match(html, /data-answer="το"/);
  assert.match(html, /<th scope="col">Γένος<\/th>/);
  assert.match(html, /Το γένος: ο, η, το/);
});

test('the bank holds every gap answer once, shuffled but stable per id', () => {
  const a = Table.render(SPEC, { id: 't1', language: 'el' });
  const b = Table.render(SPEC, { id: 't1', language: 'el' });
  const chips = (html) => [...html.matchAll(/data-table-chip data-word="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(chips(a), chips(b));
  assert.deepEqual(chips(a).sort(), ['η', 'ο', 'το']);
});

test('a repeated answer is one chip, because the learner reuses it', () => {
  const spec = { head: ['Q', 'V'], rows: [[{ text: 'A' }, { gap: 'It is' }], [{ text: 'B' }, { gap: 'It is' }]] };
  const html = Table.render(spec, { id: 't2' });
  assert.equal((html.match(/data-table-chip/g) || []).length, 1);
  assert.equal((html.match(/data-table-slot/g) || []).length, 2);
});

test('bank="none" asks for the forms from memory', () => {
  const html = Table.render({ ...SPEC, bank: false }, { id: 't3', language: 'el' });
  assert.equal((html.match(/data-table-chip/g) || []).length, 0);
  assert.match(html, /Γράψε τη μορφή που λείπει/);
});

test('teacher mode puts the answer in the placeholder', () => {
  const html = Table.render(SPEC, { id: 't4', language: 'el', showAnswers: true });
  assert.match(html, /placeholder="ο"/);
  assert.match(html, /placeholder="το"/);
  assert.ok(!html.includes('cosy-table__key'));
});

test('scoring ignores case, accents and Greek final sigma', () => {
  const r = Table.score(['Ο', 'Η ', 'ΤΟ'], ['ο', 'η', 'το']);
  assert.equal(r.correct, 3);
  assert.equal(Table.score(['ΕΙΜΑΙ'], ['είμαι']).correct, 1);
  assert.equal(Table.score(['ειμαι'], ['είμαι']).correct, 1);
  assert.equal(Table.score([''], ['είμαι']).correct, 0);
  // a learner pasting polytonic Greek from a dictionary is not wrong
  assert.equal(Table.score(['εἶναι'], ['είναι']).correct, 1);
});

test('empty gaps are not wrong, they are simply not counted yet', () => {
  const r = Table.score(['ο', '', 'το'], ['ο', 'η', 'το']);
  assert.equal(r.correct, 2);
  assert.deepEqual(r.per, [true, false, true]);
});

test('labels follow the deck language', () => {
  const el = Table.render(SPEC, { id: 't5', language: 'el' });
  const ru = Table.render(SPEC, { id: 't5', language: 'ru' });
  assert.match(el, /Έλεγχος/);
  assert.match(ru, /Проверить/);
  assert.match(el, /data-language="el"/);
});

test('markup in a cell is escaped, not injected', () => {
  const html = Table.render({ head: ['<b>x</b>'], rows: [[{ text: '<img src=x onerror=alert(1)>' }, { gap: '"quoted"' }]] }, { id: 't6' });
  assert.ok(!html.includes('<img src=x'));
  assert.match(html, /&lt;img src=x/);
  assert.match(html, /data-answer="&quot;quoted&quot;"/);
});

test('a spanned cell keeps its colspan', () => {
  const html = Table.render({ head: ['A'], rows: [[{ text: 'wide', span: 2 }]] }, { id: 't7' });
  assert.match(html, /colspan="2"/);
});
