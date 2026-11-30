// Guards docs/UNIT_THEME_LEXICON.md against drift: the headline numbers must be the sums of the table the same script
// wrote, the judged count must be no larger than the themed count it comes from, and every planned course appears once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'UNIT_THEME_LEXICON.md'), 'utf8');

const summary = doc.split('## Where the declared theme is not the dominant one')[0];

function tableRows() {
  return summary
    .split('\n')
    .filter(line => line.startsWith('| general-'))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
    .map(([course, themed, judged, agree, share]) => ({
      course,
      themed: Number(themed),
      judged: Number(judged),
      agree: Number(agree),
      share: share,
    }));
}

test('the theme report covers the 23 planned general courses once each', () => {
  const rows = tableRows();
  assert.equal(rows.length, 23);
  assert.equal(new Set(rows.map(row => row.course)).size, 23);
});

test('the headline numbers are the column sums', () => {
  const rows = tableRows();
  const sum = key => rows.reduce((total, row) => total + row[key], 0);
  assert.match(doc, new RegExp(`${sum('themed')} units carry a theme`));
  assert.match(doc, new RegExp(`\\*\\*${sum('judged')}\\*\\* of them`));
  assert.match(doc, new RegExp(`in \\*\\*${sum('agree')}\\*\\* of those`));
});

test('a unit is judged only when it carries a theme, and agreement never exceeds judgement', () => {
  for (const row of tableRows()) {
    assert.ok(row.judged <= row.themed, `${row.course}: judged ${row.judged} > themed ${row.themed}`);
    assert.ok(row.agree <= row.judged, `${row.course}: agree ${row.agree} > judged ${row.judged}`);
  }
});
