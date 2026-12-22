/**
 * CosyLessonTable — a grammar paradigm table with holes the learner fills in.
 *
 * The table is the rule (gender → article → example, person → form), and the holes are the part a
 * beginner has to produce rather than read. A chip bank sits under the table; the learner taps a
 * chip and then a hole, or drags it there on a desktop, or types the form from memory when the
 * table is shown without a bank. Same UMD shape as lesson-match.js so the scoring runs in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonTable = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LABELS = {
    en: { check: 'Check', clear: 'Clear', bank: 'Words', hint: '👆 Tap a word, then the gap.',
          type: '✍️ Write the missing form.', correct: 'correct', of: 'of', caption: 'Grammar table' },
    fr: { check: 'Vérifier', clear: 'Effacer', bank: 'Mots', hint: '👆 Touchez un mot, puis le trou.',
          type: '✍️ Écrivez la forme manquante.', correct: 'justes', of: 'sur', caption: 'Tableau de grammaire' },
    it: { check: 'Controlla', clear: 'Cancella', bank: 'Parole', hint: '👆 Tocca una parola, poi lo spazio.',
          type: '✍️ Scrivi la forma mancante.', correct: 'corrette', of: 'su', caption: 'Tabella di grammatica' },
    ru: { check: 'Проверить', clear: 'Очистить', bank: 'Слова', hint: '👆 Нажмите слово, затем пропуск.',
          type: '✍️ Напишите нужную форму.', correct: 'верно', of: 'из', caption: 'Грамматическая таблица' },
    el: { check: 'Έλεγχος', clear: 'Καθαρισμός', bank: 'Λέξεις', hint: '👆 Πάτησε λέξη, μετά το κενό.',
          type: '✍️ Γράψε τη μορφή που λείπει.', correct: 'σωστά', of: 'από', caption: 'Πίνακας γραμματικής' },
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** Case-, accent- and final-sigma-insensitive, so a typed «ΕΙΜΑΙ» still counts. */
  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/ς/g, 'σ')
      .replace(/ё/g, 'е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hashSeed(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** Deterministic per table id, so a re-render keeps the order the learner just saw. */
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

  function score(values, answers) {
    var per = answers.map(function (answer, i) {
      var given = normalize(values[i]);
      return given !== '' && given === normalize(answer);
    });
    return { per: per, correct: per.filter(Boolean).length, total: answers.length };
  }

  /**
   * spec: { head: ['Γένος', 'Άρθρο'], rows: [[{text}, {gap: 'ο'}, ...]], caption, bank, hint }
   * `bank: false` drops the chips and asks for the forms from memory.
   */
  function render(spec, opts) {
    spec = spec || {};
    opts = opts || {};
    var lang = String(opts.language || 'en').toLowerCase();
    var labels = LABELS[lang] || LABELS.en;
    var id = opts.id || 'table';
    var rows = (spec.rows || []).filter(function (r) { return r && r.length; });
    var head = spec.head || [];
    var saved = opts.saved || [];

    var answers = [];
    var body = rows.map(function (row) {
      var cells = row.map(function (cell) {
        if (cell && Object.prototype.hasOwnProperty.call(cell, 'gap')) {
          var index = answers.length;
          answers.push(cell.gap);
          var value = saved[index] || '';
          return '<td class="cosy-table__cell is-gap">' +
            // The slot is as wide as its answer: a French gap is «Est-ce que c'est», not «It is».
            '<input class="cosy-table__slot" type="text" size="' +
            Math.max(8, String(cell.gap || '').length + 2) + '" data-table-slot data-index="' + index + '"' +
            ' data-answer="' + esc(cell.gap) + '" data-save-key="' + esc(id + '_gap_' + index) + '"' +
            ' value="' + esc(value) + '" placeholder="' + esc(opts.showAnswers ? cell.gap : '…') + '"' +
            ' aria-label="' + esc((spec.caption || labels.caption) + ' ' + (index + 1)) + '"' +
            ' autocomplete="off" autocapitalize="off" spellcheck="false">' +
          '</td>';
        }
        var span = cell && cell.span > 1 ? ' colspan="' + Number(cell.span) + '"' : '';
        var cls = cell && cell.head ? ' class="cosy-table__cell is-head"' : ' class="cosy-table__cell"';
        return '<td' + cls + span + '>' + esc(cell && cell.text) + '</td>';
      }).join('');
      return '<tr>' + cells + '</tr>';
    }).join('');

    var unique = answers.filter(function (w, i, all) { return all.indexOf(w) === i; });
    var useBank = spec.bank !== false && unique.length > 0;
    var chips = useBank ? seededShuffle(unique, id).map(function (word) {
      return '<button type="button" class="cosy-table__chip" draggable="true" data-table-chip data-word="' + esc(word) + '">' + esc(word) + '</button>';
    }).join('') : '';

    return '<div class="cosy-table" data-table data-table-id="' + esc(id) + '" data-language="' + esc(lang) + '">' +
      (spec.caption ? '<p class="cosy-table__caption">' + esc(spec.caption) + '</p>' : '') +
      '<table class="cosy-table__grid">' +
        (head.length ? '<thead><tr>' + head.map(function (h) {
          return '<th scope="col">' + esc(h) + '</th>';
        }).join('') + '</tr></thead>' : '') +
        '<tbody>' + body + '</tbody>' +
      '</table>' +
      (useBank
        ? '<div class="cosy-table__bank" role="group" aria-label="' + esc(labels.bank) + '">' + chips + '</div>' +
          '<p class="cosy-table__hint">' + esc(spec.hint || labels.hint) + '</p>'
        : '<p class="cosy-table__hint">' + esc(spec.hint || labels.type) + '</p>') +
      '<div class="cosy-table__actions">' +
        '<button type="button" class="cosy-table__btn" data-table-check>' + esc(labels.check) + '</button>' +
        '<button type="button" class="cosy-table__btn is-ghost" data-table-clear>' + esc(labels.clear) + '</button>' +
        '<span class="cosy-table__score" data-table-score role="status" aria-live="polite"></span>' +
      '</div>' +
    '</div>';
  }

  function widgetOf(node) {
    return node && node.closest ? node.closest('[data-table]') : null;
  }

  function persist(slot) {
    var key = slot.getAttribute('data-save-key');
    if (key && typeof window !== 'undefined' && typeof window.saveStudentInput === 'function') {
      window.saveStudentInput(key, slot.value);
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

  function widgetId(widget) {
    return widget.getAttribute('data-table-id') || widget.id || 'table';
  }

  /** Marks one gap. Returns true, false, or null when the gap is still empty. */
  function verifySlot(widget, slot) {
    var answer = slot.getAttribute('data-answer');
    var value = slot.value.trim();
    slot.classList.remove('is-right', 'is-wrong');
    slot.classList.toggle('is-filled', value !== '');
    if (!value) { slot.removeAttribute('aria-invalid'); return null; }
    var ok = !!answer && score([slot.value], [answer]).correct === 1;
    slot.classList.add(ok ? 'is-right' : 'is-wrong');
    slot.setAttribute('aria-invalid', ok ? 'false' : 'true');
    announce(widget, widgetId(widget) + '-' + slot.getAttribute('data-index'), value, ok);
    return ok;
  }

  function refreshScore(widget) {
    var slots = Array.prototype.slice.call(widget.querySelectorAll('[data-table-slot]'));
    var result = score(slots.map(function (s) { return s.value; }), slots.map(function (s) { return s.getAttribute('data-answer'); }));
    var out = widget.querySelector('[data-table-score]');
    if (out) {
      var labels = LABELS[widget.getAttribute('data-language')] || LABELS.en;
      var started = slots.some(function (s) { return s.value.trim() !== ''; });
      out.textContent = started ? result.correct + ' ' + labels.of + ' ' + result.total + ' ' + labels.correct : '';
      out.classList.toggle('is-full', result.total > 0 && result.correct === result.total);
    }
    return result;
  }

  function place(widget, slot, word) {
    if (!slot) return;
    slot.value = word;
    slot.classList.add('is-filled');
    var chip = widget.querySelector('[data-table-chip].is-picked');
    if (chip) { chip.classList.remove('is-picked'); chip.setAttribute('aria-pressed', 'false'); }
    persist(slot);
    verifySlot(widget, slot);
    refreshScore(widget);
  }

  function clear(widget) {
    Array.prototype.slice.call(widget.querySelectorAll('[data-table-slot]')).forEach(function (slot) {
      slot.value = '';
      slot.classList.remove('is-filled', 'is-right', 'is-wrong');
      slot.removeAttribute('aria-invalid');
      persist(slot);
    });
    refreshScore(widget);
  }

  function onClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var chip = target.closest('[data-table-chip]');
    if (chip) {
      var widget = widgetOf(chip);
      if (!widget) return;
      var picked = widget.querySelector('[data-table-chip].is-picked');
      if (picked && picked !== chip) picked.classList.remove('is-picked');
      var on = chip.classList.toggle('is-picked');
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      return;
    }
    var slot = target.closest('[data-table-slot]');
    if (slot) {
      var box = widgetOf(slot);
      var held = box && box.querySelector('[data-table-chip].is-picked');
      if (held) place(box, slot, held.getAttribute('data-word'));
      return;
    }
    var checkBtn = target.closest('[data-table-check]');
    if (checkBtn) {
      var box2 = widgetOf(checkBtn);
      if (box2) {
        Array.prototype.slice.call(box2.querySelectorAll('[data-table-slot]')).forEach(function (s) { verifySlot(box2, s); });
        refreshScore(box2);
      }
      return;
    }
    var clearBtn = target.closest('[data-table-clear]');
    if (clearBtn) { var w = widgetOf(clearBtn); if (w) clear(w); }
  }

  function onDrop(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var slot = target.closest('[data-table-slot]');
    if (!slot) return;
    var word = event.dataTransfer && event.dataTransfer.getData('text/plain');
    if (!word) return;
    event.preventDefault();
    place(widgetOf(slot), slot, word);
  }

  function onChange(event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest('[data-table-slot]')) return;
    var slot = target;
    persist(slot);
    verifySlot(widgetOf(slot), slot);
    refreshScore(widgetOf(slot));
  }

  function hydrate() {
    if (typeof document === 'undefined' || hydrate.done) return;
    hydrate.done = true;
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('dragover', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('[data-table-slot]')) e.preventDefault();
    });
    document.addEventListener('drop', onDrop);
  }
  if (typeof document !== 'undefined') hydrate();

  return { render: render, score: score, normalize: normalize, LABELS: LABELS };
}));
