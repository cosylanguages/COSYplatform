'use strict';

// No task ships a Check button: a gap is graded the moment its answer is given.
// The student page used to keep the answer in `data-answer` and never look at it,
// so a learner typed into a gap and learned nothing. `cosy-select` did not even
// carry the right option. One module now grades both, reusing the matching task's
// answer folding so case, accents, Greek final sigma and Russian ё compare alike.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const grading = require('../shared/js/lesson-grading.js');

function page(html) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`);
  return dom.window;
}

test('answer folding ignores case, accents, final sigma and ё', () => {
  assert.equal(grading.fold('  Café '), 'cafe');
  assert.equal(grading.fold('ΕΛΛΑΣ'), grading.fold('ελλας'));
  assert.equal(grading.fold('ещё'), grading.fold('еще'));
  assert.equal(grading.fold('Я из Греции.'), grading.fold('я из греции.'));
});

test('a gap accepts any of its pipe-separated answers', () => {
  assert.equal(grading.isRight('went', 'goes|went'), true);
  assert.equal(grading.isRight('GOES', 'goes|went'), true);
  assert.equal(grading.isRight('go', 'goes|went'), false);
  assert.equal(grading.isRight('', 'goes|went'), false, 'an empty gap is not a right answer');
});

test('a typed gap is marked correct or wrong, with a feedback line', () => {
  const window = page('<div><input type="text" data-answer="went"><span class="cosy-feedback"></span></div>');
  const input = window.document.querySelector('input');
  input.value = 'went';
  assert.equal(grading.grade(input), true);
  assert.equal(input.classList.contains('is-correct'), true);
  assert.equal(window.document.querySelector('.cosy-feedback').textContent, grading.labels.correct);

  input.value = 'goed';
  assert.equal(grading.grade(input), false);
  assert.equal(input.classList.contains('is-wrong'), true);
  assert.equal(input.classList.contains('is-correct'), false, 'a wrong answer clears the right mark');
  assert.equal(window.document.querySelector('.cosy-feedback').textContent, grading.labels.wrong);
});

test('an empty gap is not graded at all', () => {
  const window = page('<div><input type="text" data-answer="went"><span class="cosy-feedback"></span></div>');
  const input = window.document.querySelector('input');
  assert.equal(grading.grade(input), null);
  assert.equal(input.classList.contains('is-wrong'), false, 'an untouched gap must not be marked wrong');
});

test('a select is graded against the option that carries the right answer', () => {
  const window = page('<div class="cosy-select-box"><select data-correct-value="Я из Греции."><option value="">--</option><option value="Я из Греции.">Я из Греции.</option><option value="Я с Греции.">Я с Греции.</option></select><span class="cosy-feedback"></span></div>');
  const select = window.document.querySelector('select');
  select.value = 'Я из Греции.';
  assert.equal(grading.grade(select), true);
  select.value = 'Я с Греции.';
  assert.equal(grading.grade(select), false);
});

test('a control with no answer to grade against is left alone', () => {
  const window = page('<div><select><option value="a">a</option></select><input type="text"></div>');
  assert.equal(grading.grade(window.document.querySelector('select')), null);
  assert.equal(grading.grade(window.document.querySelector('input')), null);
});

test('mount grades on change through one delegated listener', () => {
  const window = page('<div><input type="text" data-answer="went"><span class="cosy-feedback"></span></div>');
  grading.mount({ document: window.document });
  const input = window.document.querySelector('input');
  input.value = 'went';
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(input.classList.contains('is-correct'), true);
});

test('the student page keeps the answer and the feedback line for both task types', () => {
  const source = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  assert.match(source, /lesson-grading\.js\?v=/, 'the grader is not loaded');
  assert.match(source, /CosyLessonGrading\.mount\(/, 'the grader is never mounted');
  assert.match(source, /lesson-render-xml\.js\?v=/, 'the student page does not load the renderer');

  const renderer = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8');
  assert.match(renderer, /data-correct-value="\$\{escapeHtml\(correctValue\)\}"/, 'cosy-select does not carry its right option');
  assert.match(renderer, /data-answer="\$\{escapeHtml\(gapAnswer\)\}"/, 'a gap does not carry its answer');
  assert.equal((renderer.match(/class="cosy-feedback"/g) || []).length >= 2, true, 'a graded control has no feedback line');

  assert.match(source, /const inputAnswers = Array\.isArray\(el\.answers\)/, 'a JSON gap does not keep its answers');
  assert.match(source, /data-answer="\$\{escapeHtml\(inputAnswers\)\}"/, 'a JSON gap does not reach the grader');
});

test('the labels exist in all five locales', () => {
  for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
    const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    assert.ok(dict['lesson.correct'], `${lang} has no lesson.correct`);
    assert.ok(dict['lesson.tryAgain'], `${lang} has no lesson.tryAgain`);
  }
});
