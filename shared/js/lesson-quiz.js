/*!
 * Multiple-choice marking for COSY lessons: a chosen option is graded the moment it is chosen,
 * so a lesson never asks the learner to press "Check" for a task that can judge itself.
 * Sound stays in lesson-sound.js, which hears the same change event.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonQuiz = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function optionsOf(option) {
    var question = option && option.closest ? option.closest('.cosy-test-question') : null;
    if (!question) return option ? [option] : [];
    return Array.prototype.slice.call(question.querySelectorAll('.cosy-test-option'));
  }

  /** Marks one option and clears the previous attempt on the same question. Returns true when right. */
  function mark(input) {
    var option = input && input.closest ? input.closest('.cosy-test-option') : null;
    if (!option) return false;
    var options = optionsOf(option);
    options.forEach(function (el) {
      el.classList.remove('is-right', 'is-wrong');
      el.removeAttribute('aria-invalid');
    });
    var ok = option.getAttribute('data-correct') === '1';
    option.classList.add(ok ? 'is-right' : 'is-wrong');
    option.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok) {
      // Show the right answer beside the mistake, the way a teacher would.
      var right = options.filter(function (el) { return el.getAttribute('data-correct') === '1'; })[0];
      if (right) right.classList.add('is-right');
    }
    return ok;
  }

  function onChange(event) {
    var input = event.target;
    if (!input || input.type !== 'radio' || !input.checked) return;
    if (!input.closest || !input.closest('.cosy-test-option')) return;
    mark(input);
  }

  function bind(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc || doc.__cosyQuizBound) return;
    doc.__cosyQuizBound = true;
    doc.addEventListener('change', onChange, false);
  }

  if (typeof document !== 'undefined') bind(document);

  return { mark: mark, bind: bind };
}));
