'use strict';

// The daily card drew a decorative plate beside the skill label. The plate was fed by an `icon` field
// in the recipe table that held a *word* (`Write`, `Law`, `Sprint`) or nothing, so the card showed an
// empty box, or the word twice ("Write WRITE"). The label is the one place the skill is named.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const core = fs.readFileSync(path.join(ROOT, 'shared/js/course-daily-core.js'), 'utf8');
const daily = fs.readFileSync(path.join(ROOT, 'shared/js/student-daily.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'shared/css/student-daily.css'), 'utf8');

test('no recipe or vertical declares an icon word', () => {
  assert.doesNotMatch(core, /\bicon:/, 'the icon field must not come back');
  assert.doesNotMatch(core, /verticalIcon/, 'verticalIcon() existed only to read that field');
});

test('the card renders the skill label once and no plate', () => {
  assert.doesNotMatch(daily, /daily-challenge-card__icon/, 'the plate must not be rendered');
  assert.doesNotMatch(daily, /cardIcon\(/, 'cardIcon() must be gone');
  assert.match(daily, /class="daily-challenge-card__skill">\$\{escapeHtml\(cardLabel\(card, slot\)\)\}/);
  assert.doesNotMatch(css, /daily-challenge-card__icon/, 'the plate style must be gone');
});

test('the professional vertical buttons read the label only', () => {
  const m = daily.match(/data-vertical="[^]*?<\/button>/);
  assert.ok(m, 'vertical button markup not found');
  assert.doesNotMatch(m[0], /item\.icon/);
  assert.match(m[0], /\$\{escapeHtml\(item\.label\)\}/);
});
