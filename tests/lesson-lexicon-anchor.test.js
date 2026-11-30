// Guards docs/LESSON_LEXICON_ANCHOR.md against the drift a hand edit introduces: the headline numbers must be the
// sums of the table the same script wrote, and every course in the plan must appear once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'LESSON_LEXICON_ANCHOR.md'), 'utf8');

function tableRows() {
  return doc
    .split('\n')
    .filter(line => line.startsWith('| general-'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
    .map(([course, lessons, anchored, elsewhere, missing, wordless]) => ({
      course,
      lessons: Number(lessons),
      anchored: Number(anchored),
      elsewhere: Number(elsewhere),
      missing: Number(missing),
      wordless: Number(wordless),
    }));
}

test('the anchor report covers the 23 planned general courses', () => {
  const rows = tableRows();
  assert.equal(rows.length, 23);
  assert.equal(new Set(rows.map(row => row.course)).size, 23);
});

test('the headline numbers are the column sums', () => {
  const rows = tableRows();
  const sum = key => rows.reduce((total, row) => total + row[key], 0);
  assert.match(doc, new RegExp(`Of ${sum('lessons')} lessons`));
  assert.match(doc, new RegExp(`\\*\\*${sum('anchored')} are anchored at their own level\\*\\*`));
  assert.match(doc, new RegExp(`${sum('elsewhere')} would be anchored at the level`));
  assert.match(doc, new RegExp(`${sum('missing')} resolve to a theme with no page`));
  assert.match(doc, new RegExp(`${sum('wordless')} have no word the dictionary knows`));
});

test('every lesson is accounted for exactly once', () => {
  for (const row of tableRows()) {
    assert.equal(row.anchored + row.elsewhere + row.missing + row.wordless, row.lessons, row.course);
  }
});
