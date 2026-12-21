'use strict';

// cosy-order: put the words of a sentence in order. The deck gives the words and the answer, the
// widget shuffles them and grades the sentence the moment the last chip lands. This file drives the
// real widget in jsdom: a grading rule that is only read in source is not a grading rule.

const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
const Order = require('../shared/js/lesson-order.js');

const ITEMS = [
  { answer: 'Is it coffee?', words: ['Is', 'it', 'coffee?'] },
  { answer: 'Yes, it is coffee.', words: ['Yes,', 'it', 'is', 'coffee.'] },
];

function mount(spec, opts) {
  document.body.innerHTML = Order.render(Object.assign({ id: 'en-w1l1-order', items: ITEMS }, spec), Object.assign({ language: 'en' }, opts));
  return document.querySelector('[data-order-id]');
}

const click = (node) => node.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
const item = (widget, n) => widget.querySelectorAll('[data-order-item]')[n];
const bankChip = (widget, n, word) => item(widget, n).querySelector(`[data-order-bank] [data-word="${word}"]`);
const lineChip = (widget, n, word) => item(widget, n).querySelector(`[data-order-line] [data-word="${word}"]`);
const line = (widget, n) => item(widget, n).querySelector('[data-order-line]');
const feedback = (widget, n) => item(widget, n).querySelector('[data-order-feedback]');

function place(widget, n, words) {
  words.forEach((w) => click(bankChip(widget, n, w)));
}

test('every word of the sentence is a chip, and the bank is not the answer', () => {
  const widget = mount();
  const chips = [...item(widget, 0).querySelectorAll('[data-order-bank] [data-order-chip]')]
    .map((c) => c.getAttribute('data-word'));
  assert.deepEqual(chips.slice().sort(), ['Is', 'coffee?', 'it'].sort(), 'one chip per word');
  assert.notDeepEqual(chips, ['Is', 'it', 'coffee?'], 'a task you can finish by doing nothing is not a task');
});

test('the same id always shuffles the same way', () => {
  const first = mount().querySelector('[data-order-bank]').innerHTML;
  const second = mount().querySelector('[data-order-bank]').innerHTML;
  assert.equal(first, second, 'a re-render must not reshuffle under the learner’s fingers');
});

test('the right order grades the sentence and scores the widget', () => {
  const widget = mount();
  place(widget, 0, ['Is', 'it', 'coffee?']);
  assert.match(line(widget, 0).className, /is-ok/);
  assert.equal(feedback(widget, 0).textContent, 'Correct.');
  assert.equal(widget.querySelector('[data-order-score]').textContent, '1 of 2');
});

test('a wrong order is marked, and tapping a chip back makes it editable again', () => {
  const widget = mount();
  place(widget, 0, ['it', 'Is', 'coffee?']);
  assert.match(line(widget, 0).className, /is-bad/);
  assert.match(feedback(widget, 0).textContent, /try again/);
  click(lineChip(widget, 0, 'it'));
  assert.equal(line(widget, 0).className.trim(), 'cosy-order__line', 'the verdict clears when the sentence changes');
  assert.equal(feedback(widget, 0).textContent, '', 'and so does the feedback');
  assert.ok(bankChip(widget, 0, 'it'), 'the chip is back in the bank');
});

test('a half-built sentence is never marked', () => {
  const widget = mount();
  place(widget, 0, ['Is', 'it']);
  assert.equal(line(widget, 0).className.trim(), 'cosy-order__line');
  assert.equal(feedback(widget, 0).textContent, '');
});

test('punctuation, case, accents and ё are not the learner’s problem', () => {
  assert.equal(Order.score('is it coffee', 'Is it coffee?'), true);
  assert.equal(Order.score('Est-ce que c’est un café', 'Est-ce que c’est un café ?'), true);
  assert.equal(Order.score('ΕΙΝΑΙ ΚΑΦΕΣ', 'είναι καφές;'), true);
  assert.equal(Order.score('это не чаи', 'это не чай'), true, 'ё folds to е');
  assert.equal(Order.score('', 'Is it coffee?'), false);
});

test('the teacher view prints the answer; the student view never does', () => {
  const teacher = mount({}, { showAnswers: true });
  assert.equal(teacher.querySelector('.cosy-order__answer').textContent, 'Is it coffee?');
  const student = mount();
  assert.equal(student.querySelector('.cosy-order__answer'), null);
  assert.equal(item(student, 0).getAttribute('data-answer'), 'Is it coffee?', 'teacher mode reads [data-answer]');
});

test('a hint is printed only when the deck asks for one', () => {
  assert.equal(mount().querySelector('.cosy-order__hint'), null, 'the slide instruction is the instruction');
  assert.equal(mount({ hint: '👆 Tap the words in order.' }).querySelector('.cosy-order__hint').textContent, '👆 Tap the words in order.');
});

test('the words are escaped', () => {
  const widget = mount({ items: [{ answer: '<b>tea</b>?', words: ['<b>tea</b>?'] }] });
  assert.match(widget.innerHTML, /&lt;b&gt;tea&lt;\/b&gt;\?/);
  assert.equal(widget.querySelectorAll('[data-order-chip]').length, 1);
});

test('Clear empties every line and keeps the chips', () => {
  const widget = mount();
  place(widget, 0, ['Is', 'it', 'coffee?']);
  click(widget.querySelector('[data-order-clear]'));
  assert.equal(line(widget, 0).children.length, 0);
  assert.equal(item(widget, 0).querySelectorAll('[data-order-bank] [data-order-chip]').length, 3);
  assert.equal(widget.querySelector('[data-order-score]').textContent, '');
});

test('a saved sentence comes back in place, graded', () => {
  const widget = mount({}, { saved: ['Is it coffee?', ''] });
  assert.equal(line(widget, 0).querySelectorAll('[data-order-chip]').length, 3);
  assert.match(line(widget, 0).className, /is-ok/, 'a saved right answer is shown as done');
  assert.equal(item(widget, 0).querySelectorAll('[data-order-bank] [data-order-chip]').length, 0);
});
