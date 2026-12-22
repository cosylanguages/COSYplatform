'use strict';

// The lesson interface must be the same in every lesson and course. The shell is a template on
// three pages and the material is data, so both halves are asserted here against the real
// catalogue rather than against a sample deck.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

let audit;

test.before(async () => {
  audit = await import('../scripts/audit-lesson-interface.mjs');
});

test('the catalogue is measured, not sampled', () => {
  assert.ok(audit.decks.length > 4000, `only ${audit.decks.length} decks were read`);
  assert.ok(audit.decks.some((deck) => deck.format === 'xml'), 'no XML deck was read');
  assert.ok(audit.decks.some((deck) => deck.format === 'json'), 'no JSON deck was read');
});

test('every slide carries the title and the stage the shell reads', () => {
  const untitled = audit.decks.flatMap((deck) => Array.from({ length: deck.untitled }, () => deck.path));
  const unstaged = audit.decks.flatMap((deck) => Array.from({ length: deck.unstaged }, () => deck.path));
  assert.deepStrictEqual(untitled, [], 'slides with no title');
  assert.deepStrictEqual(unstaged, [], 'slides with no stage');
});

test('every element type a deck carries is drawn on all three pages', () => {
  assert.deepStrictEqual(audit.unhandled, [], 'a page drops an element type the catalogue uses');
});

test('the three pages draw the same shell for both formats', () => {
  for (const row of audit.SHELL) {
    assert.ok(row.shell, `${row.page} does not draw the ls-slide shell`);
    assert.ok(row.bothFormats, `${row.page} renders only one deck format`);
  }
  for (const row of audit.OVERVIEW) {
    assert.ok(row.present, `${row.page} has no lesson overview`);
  }
});

test('no deck carries a raw iframe; external media goes through video-embed', () => {
  const offenders = audit.decks
    .filter((deck) => deck.format === 'json' && deck.types.includes('iframe'))
    .map((deck) => deck.path);
  assert.deepStrictEqual(offenders, []);
  assert.ok(read('lessons/english-b2/relaxation-and-hygge.json').includes('"provider":"youtube"'));
});

test('the audit is wired into the scripts block and the report exists', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.strictEqual(pkg.scripts['audit:interface'], 'node scripts/audit-lesson-interface.mjs');
  const doc = read('docs/LESSON_INTERFACE_AUDIT.md');
  assert.match(doc, /## The frame is the same everywhere/);
  assert.match(doc, /## The material is not/);
});
