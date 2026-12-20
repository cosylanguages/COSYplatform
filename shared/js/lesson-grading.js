/**
 * COSYplatform - Instant answer grading
 *
 * No task ships a Check button: a gap is graded the moment its answer is given.
 * A typed answer cannot be judged mid-word, so it is graded on `change` (blur or
 * Enter); a select is graded on the choice itself.
 *
 * Comparison reuses CosyLessonMatch.normalize, so case, accents, Greek final sigma,
 * Russian ё and apostrophes fold the same way they do in the matching task.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyLessonGrading = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var LABELS = {
    correct: 'Correct.',
    wrong: 'Not quite — try again.'
  };

  function fold(text) {
    var match = root && root.CosyLessonMatch;
    if (match && typeof match.normalize === 'function') return match.normalize(text);
    return String(text == null ? '' : text)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`´]/g, "'")
      .replace(/ς/g, 'σ')
      .replace(/ё/g, 'е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** `answers` may be an array or the deck's `a|b` pipe list. */
  function accepted(answers) {
    if (Array.isArray(answers)) return answers;
    return String(answers == null ? '' : answers).split('|');
  }

  function isRight(value, answers) {
    var given = fold(value);
    if (!given) return false;
    return accepted(answers).some(function (candidate) {
      return fold(candidate) === given;
    });
  }

  function feedbackFor(control) {
    var box = control.parentElement;
    if (!box) return null;
    return box.querySelector('.cosy-feedback');
  }

  function mark(control, right, labels) {
    control.classList.toggle('is-correct', right);
    control.classList.toggle('is-wrong', !right);
    control.setAttribute('aria-invalid', right ? 'false' : 'true');
    var box = feedbackFor(control);
    if (box) {
      box.textContent = right ? labels.correct : labels.wrong;
      box.classList.toggle('is-correct', right);
      box.classList.toggle('is-wrong', !right);
    }
    var sound = root && root.CosyLessonSound;
    if (sound && typeof sound.play === 'function') sound.play(right ? 'correct' : 'wrong');
  }

  /** Grade one control. Returns null when it carries no answer to grade against. */
  function grade(control, labels) {
    if (!control) return null;
    var right = null;
    if (control.matches('select[data-correct-value]')) {
      right = isRight(control.value, control.getAttribute('data-correct-value'));
    } else if (control.hasAttribute('data-answer')) {
      if (!String(control.value || '').trim()) return null;
      right = isRight(control.value, control.getAttribute('data-answer'));
    }
    if (right === null) return null;
    mark(control, right, labels || LABELS);
    return right;
  }

  var mounted = false;

  function mount(options) {
    var opts = options || {};
    var doc = opts.document || (root && root.document);
    if (!doc || mounted) return;
    mounted = true;
    var labels = opts.labels || LABELS;
    doc.addEventListener('change', function (event) {
      var control = event.target;
      if (!control || !control.matches) return;
      if (!control.matches('input[data-answer], select[data-correct-value]')) return;
      grade(control, labels);
    });
  }

  return { fold: fold, isRight: isRight, grade: grade, mount: mount, labels: LABELS };
});
