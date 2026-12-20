'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const MODULE = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8');

function render(xml, mode) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const win = dom.window;
  win.eval(MODULE);
  const doc = new win.DOMParser().parseFromString(xml, 'application/xml');
  const slide = doc.querySelector('cosy-slide');
  return { win, html: win.CosyLessonRenderXml.render(slide, { mode, lessonText: (k, f) => f, getSavedInput: () => '' }, 'k') };
}

const TWO_RIGHT = `<?xml version="1.0"?>
<cosy-lesson><cosy-slide><cosy-select>
  <cosy-select-item-title correct="true">It's seven o'clock.</cosy-select-item-title>
  <cosy-select-item-title>It's seven hour.</cosy-select-item-title>
  <cosy-select-item-title correct="true">I get up at seven o'clock.</cosy-select-item-title>
</cosy-select></cosy-slide></cosy-lesson>`;

// 31 decks (weeks 4-5, all five languages) mark two sentences correct, because both are correct.
// The student renderer kept only the first, so choosing the second — a right answer — was marked
// wrong; the teacher renderer kept only the last and looked for a tag the decks do not use, so it
// drew no exercise and no key at all.
test('the student select accepts every right answer, not just the first', () => {
  const { win, html } = render(TWO_RIGHT, 'student');
  const doc = new win.DOMParser().parseFromString(`<div>${html}</div>`, 'application/xml');
  assert.equal(doc.querySelector('select').getAttribute('data-correct-value'),
    "It's seven o'clock.|I get up at seven o'clock.");
});

test('grading a select accepts either right answer and rejects the wrong one', () => {
  const { win, html } = render(TWO_RIGHT, 'student');
  const grading = require('../shared/js/lesson-grading.js');
  const doc = new win.DOMParser().parseFromString(`<div>${html}</div>`, 'application/xml');
  const select = doc.querySelector('select[data-correct-value]');
  assert.ok(select, 'the select carries no answer to grade against');
  const grade = (choice) => { select.value = choice; return grading.grade(select, { correct: 'ok', wrong: 'no' }); };
  assert.equal(grade("It's seven o'clock."), true);
  assert.equal(grade("I get up at seven o'clock."), true, 'a second right answer was graded wrong');
  assert.equal(grade("It's seven hour."), false);
});

test('the teacher select shows the exercise and a key for every right answer', () => {
  const { win, html } = render(TWO_RIGHT, 'teacher');
  const doc = new win.DOMParser().parseFromString(`<div>${html}</div>`, 'application/xml');
  const options = [...doc.querySelectorAll('.cosy-select-option')];
  assert.equal(options.length, 3, 'the teacher view drew no options');
  assert.deepEqual(options.map(o => o.textContent.trim()),
    ["It's seven o'clock.", "It's seven hour.", "I get up at seven o'clock."]);
  assert.equal(doc.querySelectorAll('.cosy-select-option.is-right').length, 2, 'the right options are not marked');
  assert.match(doc.querySelector('.answer-key-box').textContent,
    /It's seven o'clock\. \/ I get up at seven o'clock\./, 'the key does not name both right answers');
});
