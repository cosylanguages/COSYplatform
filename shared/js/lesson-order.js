/**
 * CosyLessonOrder — put the words of a sentence in order.
 *
 * A word-order task has exactly one moment of truth: the last chip landing. So the sentence is
 * graded then, not by a Check button, and a wrong order is fixed by tapping a chip back into the
 * bank — the rule every other task follows (see lesson-match.js). The bank is shuffled
 * deterministically from the widget id and the item index, so a re-render does not reshuffle under
 * the learner's fingers. Same UMD shape as lesson-table.js, so the scoring runs in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonOrder = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LABELS = {
    en: { hint: '👆 Tap the words in order.', clear: 'Clear', correct: 'Correct.', wrong: '↻ Not quite — try again.', of: 'of' },
    fr: { hint: '👆 Touche les mots dans l’ordre.', clear: 'Effacer', correct: 'Correct.', wrong: '↻ Presque — essaie encore.', of: 'sur' },
    it: { hint: '👆 Tocca le parole in ordine.', clear: 'Cancella', correct: 'Giusto.', wrong: '↻ Quasi — riprova.', of: 'su' },
    ru: { hint: '👆 Нажимайте слова по порядку.', clear: 'Очистить', correct: 'Верно.', wrong: '↻ Почти — попробуйте ещё.', of: 'из' },
    el: { hint: '👆 Πάτησε τις λέξεις με σειρά.', clear: 'Καθαρισμός', correct: 'Σωστά.', wrong: '↻ Σχεδόν — δοκίμασε ξανά.', of: 'από' },
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /**
   * Case-, accent-, punctuation- and final-sigma-insensitive, so «Καφές;» equals «καφές» and a
   * learner who leaves out the comma is not marked wrong. The apostrophe is kept: in French the
   * elision (c'est, n'est) is part of the word.
   */
  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/ς/g, 'σ')
      .replace(/ё/g, 'е')
      .replace(/[.,!?;:…«»„“”"]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** The chips are the answer's own words unless the deck names them (French «café ?» is one). */
  function wordsOf(item) {
    if (item && item.words && item.words.length) return item.words.slice();
    return String((item && item.answer) || '').trim().split(/\s+/).filter(Boolean);
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededShuffle(list, seedText) {
    var out = list.slice();
    var seed = hashSeed(String(seedText || 'cosy'));
    for (var i = out.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      var j = seed % (i + 1);
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /** Never the answer's own order: a task you can finish by doing nothing is not a task. */
  function bankFor(item, seed) {
    var words = wordsOf(item);
    var bank = seededShuffle(words, seed);
    if (words.length > 1 && bank.join('\u0000') === words.join('\u0000')) {
      bank = bank.slice(1).concat(bank.slice(0, 1));
    }
    return bank;
  }

  function score(sentence, answer) {
    var given = normalize(sentence);
    return given !== '' && given === normalize(answer);
  }

  function chip(word, extra) {
    return '<button type="button" class="cosy-order__chip' + (extra ? ' ' + extra : '') +
      '" data-order-chip data-word="' + esc(word) + '">' + esc(word) + '</button>';
  }

  function chipsFor(words, extra) {
    return words.map(function (w) { return chip(w, extra); }).join('');
  }

  function placedWords(item) {
    var line = item.querySelector('[data-order-line]');
    return Array.prototype.slice.call(line.querySelectorAll('[data-order-chip]'))
      .map(function (c) { return c.getAttribute('data-word'); });
  }

  function itemHtml(item, index, opts) {
    var labels = opts.labels;
    var bank = bankFor(item, opts.id + '-' + index);
    var answer = item.answer || '';
    var rest = bank.slice();
    var placed = [];
    var saved = (opts.saved && opts.saved[index]) || '';
    if (saved) {
      String(saved).trim().split(/\s+/).forEach(function (token) {
        for (var i = 0; i < rest.length; i++) {
          if (normalize(rest[i]) === normalize(token)) { placed.push(rest.splice(i, 1)[0]); return; }
        }
      });
    }
    var state = '';
    var note = '';
    if (placed.length && !rest.length) {
      var ok = score(placed.join(' '), answer);
      state = ok ? ' is-ok' : ' is-bad';
      note = ok ? labels.correct : labels.wrong;
    }
    return '<div class="cosy-order__item" data-order-item data-answer="' + esc(answer) +
      '" data-order-words="' + esc(bank.join('|')) + '" data-save-key="' + esc(opts.id + '_item_' + index) + '">' +
      '<p class="cosy-order__line' + state + '" data-order-line>' + chipsFor(placed, 'is-placed') + '</p>' +
      '<div class="cosy-order__bank" data-order-bank>' + chipsFor(rest, '') + '</div>' +
      '<p class="cosy-order__feedback' + state + '" data-order-feedback role="status">' + esc(note) + '</p>' +
      (opts.showAnswers ? '<p class="cosy-order__answer">' + esc(answer) + '</p>' : '') +
      '</div>';
  }

  /**
   * spec: { id, items: [{ answer, words? }], hint? }
   * opts: { language, saved: [sentence], showAnswers }
   */
  function render(spec, opts) {
    opts = opts || {};
    spec = spec || {};
    var language = opts.language || 'en';
    var labels = LABELS[language] || LABELS.en;
    var id = spec.id || 'order';
    var items = (spec.items || []).filter(function (item) { return item && item.answer; });
    if (!items.length) return '';
    var inner = items.map(function (item, i) {
      return itemHtml(item, i, { id: id, labels: labels, saved: opts.saved, showAnswers: opts.showAnswers === true });
    }).join('');
    return '<div class="cosy-order" id="' + esc(id) + '" data-order-id="' + esc(id) +
      '" data-language="' + esc(language) + '">' +
      (spec.hint ? '<p class="cosy-order__hint">' + esc(spec.hint) + '</p>' : '') +
      inner +
      '<div class="cosy-order__foot"><button type="button" class="cosy-order__clear" data-order-clear>' +
      esc(labels.clear) + '</button><span class="cosy-order__score" data-order-score></span></div>' +
      '</div>';
  }

  function widgetOf(node) {
    return node && node.closest ? node.closest('[data-order-id]') : null;
  }

  function itemOf(node) {
    return node && node.closest ? node.closest('[data-order-item]') : null;
  }

  function persist(item) {
    var key = item.getAttribute('data-save-key');
    if (key && typeof window !== 'undefined' && typeof window.saveStudentInput === 'function') {
      window.saveStudentInput(key, placedWords(item).join(' '));
    }
  }

  function sound(kind) {
    var api = typeof window !== 'undefined' ? window.CosyLessonSound : null;
    if (api && typeof api.play === 'function') {
      try { api.play(kind); } catch (e) { /* a lesson without audio still grades */ }
    }
  }

  function announce(widget, id, value, correct) {
    var doc = widget.ownerDocument;
    var win = doc && (doc.defaultView || {});
    var Ctor = (win && win.CustomEvent) || (typeof CustomEvent === 'function' ? CustomEvent : null);
    if (!doc || !Ctor || typeof doc.dispatchEvent !== 'function') return;
    try {
      doc.dispatchEvent(new Ctor('cosy-answer', {
        bubbles: true,
        detail: { id: id, value: value, correct: correct === true }
      }));
    } catch (e) { /* a document from another realm cannot carry our event */ }
  }

  function refreshScore(widget) {
    var out = widget.querySelector('[data-order-score]');
    if (!out) return;
    var items = Array.prototype.slice.call(widget.querySelectorAll('[data-order-item]'));
    var done = items.filter(function (item) {
      return item.querySelector('[data-order-line]').classList.contains('is-ok');
    }).length;
    var labels = LABELS[widget.getAttribute('data-language')] || LABELS.en;
    out.textContent = done ? done + ' ' + labels.of + ' ' + items.length : '';
    out.classList.toggle('is-full', done > 0 && done === items.length);
  }

  /** Graded only when the bank is empty. A wrong order stays editable, so the verdict clears. */
  function grade(widget, item) {
    var line = item.querySelector('[data-order-line]');
    var feedback = item.querySelector('[data-order-feedback]');
    var pending = item.querySelector('[data-order-bank] [data-order-chip]');
    line.classList.remove('is-ok', 'is-bad');
    feedback.classList.remove('is-ok', 'is-bad');
    feedback.textContent = '';
    if (pending) { persist(item); return null; }
    var labels = LABELS[widget.getAttribute('data-language')] || LABELS.en;
    var sentence = placedWords(item).join(' ');
    var ok = score(sentence, item.getAttribute('data-answer') || '');
    line.classList.add(ok ? 'is-ok' : 'is-bad');
    feedback.classList.add(ok ? 'is-ok' : 'is-bad');
    feedback.textContent = ok ? labels.correct : labels.wrong;
    persist(item);
    announce(widget, item.getAttribute('data-save-key') || 'order', sentence, ok);
    sound(ok ? 'correct' : 'wrong');
    refreshScore(widget);
    return ok;
  }

  function clearAll(widget) {
    Array.prototype.slice.call(widget.querySelectorAll('[data-order-item]')).forEach(function (item) {
      var words = (item.getAttribute('data-order-words') || '').split('|').filter(Boolean);
      var line = item.querySelector('[data-order-line]');
      var feedback = item.querySelector('[data-order-feedback]');
      line.innerHTML = '';
      line.classList.remove('is-ok', 'is-bad');
      feedback.textContent = '';
      feedback.classList.remove('is-ok', 'is-bad');
      item.querySelector('[data-order-bank]').innerHTML = chipsFor(words, '');
      persist(item);
    });
    refreshScore(widget);
  }

  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var chipNode = target.closest('[data-order-chip]');
    if (chipNode) {
      var widget = widgetOf(chipNode);
      var item = itemOf(chipNode);
      if (!widget || !item) return;
      var bank = item.querySelector('[data-order-bank]');
      if (chipNode.parentNode === bank) {
        item.querySelector('[data-order-line]').appendChild(chipNode);
        chipNode.classList.add('is-placed');
      } else {
        bank.appendChild(chipNode);
        chipNode.classList.remove('is-placed');
      }
      grade(widget, item);
      return;
    }
    var clearBtn = target.closest('[data-order-clear]');
    if (clearBtn) {
      var box = widgetOf(clearBtn);
      if (box) clearAll(box);
    }
  }

  function hydrate() {
    if (typeof document === 'undefined' || hydrate.done) return;
    hydrate.done = true;
    document.addEventListener('click', onClick);
  }
  if (typeof document !== 'undefined') hydrate();

  return { render: render, score: score, normalize: normalize, LABELS: LABELS };
}));
