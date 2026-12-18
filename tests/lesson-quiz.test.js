const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const Quiz = require('../shared/js/lesson-quiz.js');

const PANEL = `
  <div class="cosy-test">
    <div class="cosy-test-question"><strong>On paie avec la …</strong>
      <label class="cosy-test-option" data-correct="1"><input type="radio" name="q0" value="carte"> carte</label>
      <label class="cosy-test-option"><input type="radio" name="q0" value="café"> café</label>
    </div>
    <div class="cosy-test-question"><strong>On boit le …</strong>
      <label class="cosy-test-option"><input type="radio" name="q1" value="carte"> carte</label>
      <label class="cosy-test-option" data-correct="1"><input type="radio" name="q1" value="café"> café</label>
    </div>
  </div>`;

function mount() {
  const dom = new JSDOM(`<!doctype html><body>${PANEL}</body>`, { url: 'https://example.test/lesson' });
  Quiz.bind(dom.window.document);
  return dom;
}

const option = (dom, value) => [...dom.window.document.querySelectorAll('.cosy-test-option')]
  .find((el) => el.querySelector('input').value === value && el.closest('.cosy-test-question') ===
    [...dom.window.document.querySelectorAll('.cosy-test-question')].find((q) => q.querySelector(`input[value="${value}"]`)));

test('the chosen option is marked the moment it is chosen', () => {
  const dom = mount();
  const right = dom.window.document.querySelectorAll('.cosy-test-question')[0].querySelector('[data-correct="1"] input');
  right.checked = true;
  right.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(right.closest('.cosy-test-option').classList.contains('is-right'));
  assert.equal(right.closest('.cosy-test-option').getAttribute('aria-invalid'), 'false');
});

test('a wrong choice turns red and shows the right option beside it', () => {
  const dom = mount();
  const question = dom.window.document.querySelectorAll('.cosy-test-question')[1];
  const wrong = question.querySelector('input[value="carte"]');
  wrong.checked = true;
  wrong.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  const wrongLabel = wrong.closest('.cosy-test-option');
  assert.ok(wrongLabel.classList.contains('is-wrong'));
  assert.equal(wrongLabel.getAttribute('aria-invalid'), 'true');
  assert.ok(question.querySelector('[data-correct="1"]').classList.contains('is-right'), 'the fix is visible');
});

test('changing the answer clears the previous marks on that question only', () => {
  const dom = mount();
  const questions = dom.window.document.querySelectorAll('.cosy-test-question');
  const first = questions[0].querySelector('[data-correct="1"] input');
  first.checked = true;
  first.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

  const second = questions[1].querySelector('input[value="carte"]');
  second.checked = true;
  second.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(questions[1].querySelector('[data-correct="1"]').classList.contains('is-right'));
  assert.ok(questions[0].querySelector('[data-correct="1"]').classList.contains('is-right'), 'question 0 keeps its mark');

  const retry = questions[1].querySelector('[data-correct="1"] input');
  retry.checked = true;
  retry.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(!questions[1].querySelector('input[value="carte"]').closest('.cosy-test-option').classList.contains('is-wrong'));
  assert.ok(retry.closest('.cosy-test-option').classList.contains('is-right'));
});

test('bind is idempotent and ignores non-quiz radios', () => {
  const dom = mount();
  Quiz.bind(dom.window.document);
  const loose = dom.window.document.createElement('input');
  loose.type = 'radio';
  loose.checked = true;
  dom.window.document.body.appendChild(loose);
  loose.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.equal(dom.window.document.querySelectorAll('.is-right, .is-wrong').length, 0);
});
