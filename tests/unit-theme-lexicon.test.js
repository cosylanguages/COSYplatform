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

test('the words of the themed units are split into causes that add up', () => {
  const sentence = doc.match(/Of the (\d+) words the (\d+) themed units teach,([^.]*)\./);
  assert.ok(sentence, 'the cause sentence is missing');
  const [total, themed] = [Number(sentence[1]), Number(sentence[2])];
  const parts = [...sentence[3].matchAll(/(\d+) (?:resolve|sit|have)/g)].map(hit => Number(hit[1]));
  assert.equal(parts.length, 6, 'expected six causes: themed, split, unscheduled, unthemed, unfiled, missing');
  assert.equal(parts.reduce((sum, part) => sum + part, 0), total,
    `the six causes sum to ${parts.reduce((a, b) => a + b, 0)}, not ${total}`);
  assert.match(doc, new RegExp(`${themed} units carry a theme`));
});

test('a unit waiting for a filing is listed only when its words are unfiled, not unthemeable', () => {
  const section = doc.split('## Units waiting for a filing rather than for a word')[1] || '';
  const rows = section.split('\n').filter(line => line.startsWith('| general-'));
  const stated = section.match(/(\d+) units are in this group|One unit is in this group/);
  assert.ok(stated, 'the section does not say how many units it lists');
  if (rows.length === 0) {
    assert.match(section, /0 units are in this group/);
  } else {
    assert.ok(rows.length <= 15, 'the section lists more rows than the cap');
    const claimed = stated[1] ? Number(stated[1]) : 1;
    assert.ok(claimed >= rows.length, `claims ${claimed} units but shows ${rows.length}`);
  }
  for (const row of rows) {
    const cells = row.split('|').slice(1, -1).map(cell => cell.trim());
    assert.equal(cells.length, 7, `row has ${cells.length} cells: ${row}`);
    assert.ok(Number(cells[3]) >= 8, `${cells[0]} ${cells[1]}: ${cells[3]} unfiled words, below the floor`);
  }
});
