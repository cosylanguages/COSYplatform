/*
 * Teacher / student mode for lesson pages.
 *
 * Student mode is the default and shows nothing extra. Teacher mode marks every answerable
 * task with an eye and reveals the expected answer on hover, on keyboard focus, or on tap
 * where there is no pointer. "Show all" pins the answers inline for a static answer key.
 *
 * Answers are read from the renderer's own attributes, never recomputed:
 *   [data-answer]                      match slots, pair boxes, gap inputs
 *   .cosy-test-option[data-correct=1]  the right option of a multiple-choice question
 * Nothing here writes to saveStudentInput, so a teacher looking at answers cannot answer for
 * the learner.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonTeach = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MODE_KEY = 'cosy-teach-mode';
  var host = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});

  var LABELS = {
    en: { teacher: 'Teacher', student: 'Student', showAll: 'Show all answers', hint: 'Hover a task to see the answer', answer: 'Answer', answers: 'Answers', soundOn: 'Sound on', soundOff: 'Sound off' },
    fr: { teacher: 'Professeur', student: 'Élève', showAll: 'Tout afficher', hint: 'Survolez un exercice pour voir la réponse', answer: 'Réponse', answers: 'Réponses', soundOn: 'Son activé', soundOff: 'Son coupé' },
    it: { teacher: 'Insegnante', student: 'Studente', showAll: 'Mostra tutte', hint: 'Passa sopra un esercizio per vedere la risposta', answer: 'Risposta', answers: 'Risposte', soundOn: 'Audio attivo', soundOff: 'Audio spento' },
    ru: { teacher: 'Учитель', student: 'Ученик', showAll: 'Показать все', hint: 'Наведите на задание, чтобы увидеть ответ', answer: 'Ответ', answers: 'Ответы', soundOn: 'Звук включён', soundOff: 'Звук выключен' },
    el: { teacher: 'Καθηγητής', student: 'Μαθητής', showAll: 'Όλες οι απαντήσεις', hint: 'Πέρασε τον κέρσορα για την απάντηση', answer: 'Απάντηση', answers: 'Απαντήσεις', soundOn: 'Ήχος ενεργός', soundOff: 'Ήχος ανενεργός' }
  };

  function labelsFor(language) {
    return LABELS[String(language || 'en').toLowerCase()] || LABELS.en;
  }

  function text(el) {
    return String(el && el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /** The answer an element carries, or '' when it carries none. */
  function answerOf(el) {
    if (!el || !el.getAttribute) return '';
    if (el.getAttribute('data-correct') === '1') return text(el);
    var own = el.getAttribute('data-answer');
    if (own) return own;
    var question = el.closest && el.closest('.cosy-test-question');
    if (question) {
      var right = question.querySelector('.cosy-test-option[data-correct="1"]');
      if (right) return text(right);
    }
    return '';
  }

  /** Elements a teacher may hover. The chip bank is a word supply, not a task, so it is skipped. */
  function collectAnswers(scope) {
    if (!scope || !scope.querySelectorAll) return [];
    var found = scope.querySelectorAll('[data-answer], .cosy-test-option[data-correct="1"]');
    return Array.prototype.filter.call(found, function (el) {
      if (el.closest && el.closest('.cosy-match__bank')) return false;
      return !!answerOf(el);
    });
  }

  function mount(scope, opts) {
    opts = opts || {};
    var doc = scope.ownerDocument || document;
    var win = doc.defaultView || window;
    if (!scope || scope.__cosyTeach) return scope && scope.__cosyTeach;
    var labels = labelsFor(opts.language);

    var state = { mode: 'student', showAll: false, chip: null, badges: [] };

    var bar = doc.createElement('div');
    bar.className = 'cosy-teach';
    bar.innerHTML =
      '<button type="button" class="cosy-teach__mode" aria-pressed="false">' +
        '<span class="cosy-teach__icon" aria-hidden="true">👁</span>' +
        '<span class="cosy-teach__label">' + labels.answers + '</span>' +
      '</button>' +
      '<button type="button" class="cosy-teach__all" aria-pressed="false">' + labels.showAll + '</button>' +
      '<button type="button" class="cosy-teach__sound" aria-pressed="true" title="' + labels.soundOn + '">🔊</button>' +
      '<span class="cosy-teach__hint">' + labels.hint + '</span>';
    doc.body.appendChild(bar);

    var chip = doc.createElement('div');
    chip.className = 'cosy-peek';
    chip.setAttribute('role', 'tooltip');
    chip.hidden = true;
    doc.body.appendChild(chip);
    state.chip = chip;

    function setMode(mode) {
      state.mode = mode === 'teacher' ? 'teacher' : 'student';
      bar.dataset.mode = state.mode;
      bar.querySelector('.cosy-teach__mode').setAttribute('aria-pressed', state.mode === 'teacher' ? 'true' : 'false');
      bar.querySelector('.cosy-teach__label').textContent = state.mode === 'teacher' ? labels.student : labels.answers;
      bar.querySelector('.cosy-teach__mode').title = state.mode === 'teacher' ? '' : labels.hint;
      doc.documentElement.classList.toggle('cosy-teacher', state.mode === 'teacher');
      if (state.mode !== 'teacher') setShowAll(false);
      hideChip();
      try { win.localStorage.setItem(MODE_KEY, state.mode); } catch (e) { /* private mode */ }
    }

    function hideChip() {
      chip.hidden = true;
      chip.textContent = '';
      state.chipTarget = null;
    }

    function showChip(el) {
      var answer = answerOf(el);
      if (!answer || state.mode !== 'teacher' || state.showAll) return;
      chip.textContent = labels.answer + ': ' + answer;
      chip.hidden = false;
      state.chipTarget = el;
      var rect = el.getBoundingClientRect();
      var width = chip.offsetWidth || 160;
      var height = chip.offsetHeight || 32;
      var left = Math.max(8, Math.min(rect.left, (win.innerWidth || 0) - width - 8));
      // Sit above the task so the chip never lands on the row below and looks like its answer.
      var top = rect.top - height - 6;
      if (top < 8) top = Math.min(rect.bottom + 6, (win.innerHeight || 0) - height - 8);
      chip.style.left = left + 'px';
      chip.style.top = top + 'px';
    }

    function clearBadges() {
      state.badges.forEach(function (badge) { if (badge.parentNode) badge.parentNode.removeChild(badge); });
      state.badges = [];
    }

    function setShowAll(on) {
      if (on && bar.classList.contains('is-locked')) return;
      state.showAll = !!on;
      bar.querySelector('.cosy-teach__all').setAttribute('aria-pressed', state.showAll ? 'true' : 'false');
      doc.documentElement.classList.toggle('cosy-show-all', state.showAll);
      clearBadges();
      if (!state.showAll) return;
      collectAnswers(scope).forEach(function (el) {
        var badge = doc.createElement('span');
        badge.className = 'cosy-peek-badge';
        badge.textContent = answerOf(el);
        if (!el.parentNode) return;
        // After the element, never inside a shared container: appending to a parent that holds
        // several fields would reorder the answers against the questions.
        el.insertAdjacentElement('afterend', badge);
        state.badges.push(badge);
      });
    }

    function target(node) {
      if (!node || !node.closest) return null;
      if (node.closest('.cosy-match__bank')) return null;
      var el = node.closest('[data-answer], .cosy-test-option[data-correct="1"], .cosy-test-question');
      if (el && answerOf(el)) return el;
      // A teacher hovers the picture, not the thin box under it: any ancestor that wraps exactly
      // one answerable field reveals that field.
      var widget = node.closest('.cosy-match, .cosy-pairs');
      if (!widget) return null;
      for (var p = node.nodeType === 1 ? node : node.parentElement; p && p !== widget; p = p.parentElement) {
        var inside = p.querySelectorAll('[data-answer]');
        if (inside.length === 1) return inside[0];
        if (inside.length > 1) return null;
      }
      return null;
    }

    scope.addEventListener('pointerover', function (event) {
      if (state.mode !== 'teacher') return;
      var el = target(event.target);
      if (el) showChip(el); else hideChip();
    }, false);
    scope.addEventListener('pointerout', function (event) {
      var el = target(event.target);
      if (el && !el.contains(event.relatedTarget)) hideChip();
    }, false);
    scope.addEventListener('focusin', function (event) {
      if (state.mode !== 'teacher') return;
      var el = target(event.target);
      if (el) showChip(el);
    }, false);
    scope.addEventListener('focusout', hideChip, false);
    scope.addEventListener('click', function (event) {
      if (state.mode !== 'teacher' || state.showAll) return;
      // No hover on touch screens: a tap is the reveal, and a second tap puts it away.
      var el = target(event.target);
      if (!el) return;
      if (!chip.hidden && chip.textContent === labels.answer + ': ' + answerOf(el)) hideChip();
      else showChip(el);
    }, false);
    // A scroll (including the one scrollIntoViewIfNeeded triggers) must not swallow the chip that
    // the pointer is still resting on; follow the task instead and hide only once it leaves the view.
    win.addEventListener('scroll', function () {
      if (chip.hidden || !state.chipTarget) return;
      var rect = state.chipTarget.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > (win.innerHeight || 0)) hideChip();
      else showChip(state.chipTarget);
    }, true);

    bar.querySelector('.cosy-teach__mode').addEventListener('click', function () {
      setMode(state.mode === 'teacher' ? 'student' : 'teacher');
    }, false);
    bar.querySelector('.cosy-teach__all').addEventListener('click', function () {
      if (state.mode !== 'teacher') setMode('teacher');
      setShowAll(!state.showAll);
    }, false);

    var soundBtn = bar.querySelector('.cosy-teach__sound');
    function paintSound() {
      var sound = host.CosyLessonSound;
      var on = !sound || sound.isEnabled();
      soundBtn.textContent = on ? '🔊' : '🔇';
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.title = on ? labels.soundOn : labels.soundOff;
      soundBtn.setAttribute('aria-label', soundBtn.title);
    }
    soundBtn.addEventListener('click', function () {
      if (host.CosyLessonSound) host.CosyLessonSound.toggle();
      paintSound();
    }, false);
    paintSound();

    var saved = null;
    try { saved = win.localStorage.getItem(MODE_KEY); } catch (e) { saved = null; }
    setMode(opts.mode || saved || 'student');

    // The classroom mounts the bar before it knows which lesson is open, so the labels follow the lesson.
    function setLanguage(code) {
      labels = labelsFor(code);
      bar.querySelector('.cosy-teach__all').textContent = labels.showAll;
      bar.querySelector('.cosy-teach__label').textContent = state.mode === 'teacher' ? labels.student : labels.answers;
      bar.querySelector('.cosy-teach__hint').textContent = labels.hint;
      paintSound();
      return labels;
    }

    // A learner must not be able to reveal answers: the classroom and the student portal lock the bar.
    function lock(on) {
      var locked = on !== false;
      bar.classList.toggle('is-locked', locked);
      bar.querySelector('.cosy-teach__mode').hidden = locked;
      bar.querySelector('.cosy-teach__all').hidden = locked;
      if (locked) setShowAll(false);
    }
    if (opts.locked) lock(true);

    scope.__cosyTeach = {
      setMode: setMode,
      getMode: function () { return state.mode; },
      showAll: setShowAll,
      lock: lock,
      setLanguage: setLanguage,
      refresh: function () { if (state.showAll) setShowAll(true); },
      labels: labels
    };
    return scope.__cosyTeach;
  }

  return { mount: mount, collectAnswers: collectAnswers, answerOf: answerOf, labels: labelsFor };
});
