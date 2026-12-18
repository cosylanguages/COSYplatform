/**
 * CosyLessonMatch — picture/word matching task for lesson slides.
 *
 * A word bank on top, a grid of pictures under it, and one answer box per picture. The learner
 * taps a word and then the picture it belongs to (or types), then checks. Chip-click is the
 * primary gesture because HTML5 drag-and-drop does not work on touch devices; drag is added as a
 * desktop convenience.
 *
 * Same UMD shape as lesson-skin.js so the scoring helpers can be unit-tested in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonMatch = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LABELS = {
    en: { check: 'Check', clear: 'Clear', score: '{correct} of {total} correct', picture: 'Picture', bank: 'Words',
          hint: '👆 Tap a word, then the picture.', pairHint: '👆 Tap a word on the left, then its pair on the right.' },
    fr: { check: 'Vérifier', clear: 'Effacer', score: '{correct} sur {total}', picture: 'Image', bank: 'Mots',
          hint: '👆 Touchez un mot, puis l’image.', pairHint: '👆 Touchez un mot à gauche, puis son pair à droite.' },
    it: { check: 'Controlla', clear: 'Cancella', score: '{correct} su {total}', picture: 'Immagine', bank: 'Parole',
          hint: '👆 Tocca una parola, poi l’immagine.', pairHint: '👆 Tocca una parola a sinistra, poi la coppia a destra.' },
    ru: { check: 'Проверить', clear: 'Очистить', score: '{correct} из {total}', picture: 'Картинка', bank: 'Слова',
          hint: '👆 Нажмите слово, затем картинку.', pairHint: '👆 Нажмите слово слева, затем пару справа.' },
    el: { check: 'Έλεγχος', clear: 'Καθαρισμός', score: '{correct} από {total}', picture: 'Εικόνα', bank: 'Λέξεις',
          hint: '👆 Πάτησε λέξη, μετά εικόνα.', pairHint: '👆 Πάτησε λέξη αριστερά, μετά το ζευγάρι δεξιά.' },
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** Case-, accent- and apostrophe-insensitive comparison key. Greek final sigma folds to sigma. */
  function normalize(text) {
    return String(text == null ? '' : text)
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`´]/g, "'")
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

  /** Shuffle is deterministic per widget id, so re-renders (language switch) keep the same order. */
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

  // A learner who types the article they just learned ("un café", "μια κάρτα") is not wrong:
  // the article is part of the word as it is taught, the answer stores the bare noun.
  var ARTICLES = {
    en: ['a', 'an', 'the'],
    fr: ['un', 'une', 'des', 'du', 'le', 'la', 'les'],
    it: ['un', 'uno', 'una', 'il', 'lo', 'la', 'i', 'gli', 'le', 'dei', 'degli', 'delle'],
    el: ['ο', 'η', 'το', 'τον', 'την', 'ενα', 'εναν', 'μια', 'μιαν', 'οι', 'τα', 'τους', 'τις'],
    ru: []
  };

  function stripArticle(key, lang) {
    if (!key) return key;
    var bare = key.replace(/^l'/, '');
    var words = bare.split(' ');
    if (words.length < 2) return bare;
    if ((ARTICLES[lang] || []).indexOf(words[0]) !== -1) return words.slice(1).join(' ');
    return bare;
  }

  function score(values, answers, language) {
    var lang = String(language || 'en').toLowerCase();
    var per = answers.map(function (answer, i) {
      var given = stripArticle(normalize(values[i]), lang);
      return given !== '' && given === stripArticle(normalize(answer), lang);
    });
    var correct = per.filter(Boolean).length;
    return { per: per, correct: correct, total: answers.length };
  }

  function render(items, opts) {
    opts = opts || {};
    var lang = String(opts.language || 'en').toLowerCase();
    var labels = LABELS[lang] || LABELS.en;
    var id = opts.id || 'match';
    var saved = opts.saved || [];
    // Two pictures can share a word (Greek παρακαλώ is both "please" and "you're welcome"),
    // so the bank holds unique words and chips are reusable.
    var unique = items.map(function (i) { return i.answer; }).filter(function (w, i, all) { return all.indexOf(w) === i; });
    var words = seededShuffle(unique, id);

    var chips = words.map(function (word) {
      return '<button type="button" class="cosy-match__chip" data-match-chip data-word="' + esc(word) + '">' + esc(word) + '</button>';
    }).join('');

    var tiles = items.map(function (item, i) {
      var value = saved[i] || '';
      var saveKey = id + '_slot_' + i;
      return '<li class="cosy-match__item">' +
        '<figure class="cosy-match__pic">' +
          '<span class="cosy-match__num">' + (i + 1) + '</span>' +
          '<img src="' + esc(item.src) + '" alt="' + esc(item.alt || String(i + 1)) + '" loading="lazy">' +
        '</figure>' +
        (opts.showAnswers ? '<figcaption class="cosy-match__answer">' + esc(item.answer) + '</figcaption>' : '') +
        '<input class="cosy-match__slot" type="text" data-match-slot data-answer="' + esc(item.answer) + '"' +
          ' data-index="' + i + '" data-save-key="' + esc(saveKey) + '" value="' + esc(value) + '"' +
          ' aria-label="' + esc((opts.pictureLabel || labels.picture) + ' ' + (i + 1)) + '"' +
          ' autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text">' +
      '</li>';
    }).join('');

    return '<div class="cosy-match" data-match data-match-id="' + esc(id) + '" data-language="' + esc(lang) + '">' +
      '<div class="cosy-match__bank" role="group" aria-label="' + esc(opts.bankLabel || labels.bank) + '">' + chips + '</div>' +
      (opts.hint === false ? '' : '<p class="cosy-match__hint">' + esc(labels.hint) + '</p>') +
      '<ol class="cosy-match__grid">' + tiles + '</ol>' +
      '<div class="cosy-match__actions">' +
        '<button type="button" class="cosy-match__btn is-ghost" data-match-clear>' + esc(labels.clear) + '</button>' +
        '<span class="cosy-match__score" data-match-score role="status" aria-live="polite"></span>' +
      '</div>' +
    '</div>';
  }

  function widgetOf(node) {
    return node && node.closest ? node.closest('[data-match]') : null;
  }

  function persist(slot) {
    var key = slot.getAttribute('data-save-key');
    if (key && typeof window !== 'undefined' && typeof window.saveStudentInput === 'function') {
      window.saveStudentInput(key, slot.value);
    }
  }

  function pickChip(widget, chip) {
    var picked = widget.querySelector('[data-match-chip].is-picked');
    if (picked && picked !== chip) picked.classList.remove('is-picked');
    var isPicked = chip.classList.toggle('is-picked');
    chip.setAttribute('aria-pressed', isPicked ? 'true' : 'false');
  }

  function widgetId(widget) {
    return widget.getAttribute('data-match-id') || widget.getAttribute('data-pairs-id') || widget.id || 'task';
  }

  /** Announces a graded answer; the classroom forwards these to the teacher's live answers. */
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

  /** Marks one slot right or wrong. Returns true, false, or null when the slot is empty. */
  function verifySlot(widget, slot) {
    var answer = slot.getAttribute('data-answer');
    var value = slot.value.trim();
    slot.classList.remove('is-right', 'is-wrong');
    slot.classList.toggle('is-filled', value !== '');
    if (!value) { slot.removeAttribute('aria-invalid'); return null; }
    var ok = !!answer && score([slot.value], [answer], widget.getAttribute('data-language')).correct === 1;
    slot.classList.add(ok ? 'is-right' : 'is-wrong');
    slot.setAttribute('aria-invalid', ok ? 'false' : 'true');
    announce(widget, widgetId(widget) + '-' + slot.getAttribute('data-index'), value, ok);
    return ok;
  }

  function scoreLabel(widget, result) {
    var labels = LABELS[widget.getAttribute('data-language')] || LABELS.en;
    return result.correct === result.total && result.total > 0
      ? labels.score.replace('{correct}', result.correct).replace('{total}', result.total)
      : result.correct + ' / ' + result.total;
  }

  /** Running score: the learner sees every answer land, not a verdict at the end. */
  function refreshScore(widget, selector, outSelector) {
    var fields = Array.prototype.slice.call(widget.querySelectorAll(selector));
    var result = score(fields.map(function (f) { return f.value; }), fields.map(function (f) { return f.getAttribute('data-answer'); }), widget.getAttribute('data-language'));
    var out = widget.querySelector(outSelector);
    if (out) {
      var started = fields.some(function (f) { return f.value.trim() !== ''; });
      out.textContent = started ? scoreLabel(widget, result) : '';
      out.classList.toggle('is-full', result.total > 0 && result.correct === result.total);
    }
    return result;
  }

  function reward(widget, ok) {
    var result = refreshScore(widget, '[data-match-slot]', '[data-match-score]');
    sound(ok && result.total > 0 && result.correct === result.total ? 'complete' : ok ? 'correct' : 'wrong');
    return result;
  }

  function place(widget, slot, word) {
    if (!slot) return;
    slot.value = word;
    slot.classList.add('is-filled');
    var chip = widget.querySelector('[data-match-chip].is-picked');
    if (chip) { chip.classList.remove('is-picked'); chip.setAttribute('aria-pressed', 'false'); }
    widget.querySelectorAll('[data-match-slot].is-active').forEach(function (s) { s.classList.remove('is-active'); });
    persist(slot);
    slot.focus({ preventScroll: true });
    var ok = verifySlot(widget, slot);
    if (ok !== null) reward(widget, ok);
  }

  function clearSlot(slot) {
    slot.value = '';
    slot.classList.remove('is-filled', 'is-right', 'is-wrong');
    slot.removeAttribute('aria-invalid');
    persist(slot);
  }

  var host = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {});

  function sound(kind) {
    if (host.CosyLessonSound) host.CosyLessonSound.play(kind);
  }

  function check(widget) {
    widget.querySelectorAll('[data-match-slot]').forEach(function (slot) { verifySlot(widget, slot); });
    reward(widget, true);
  }

  function onClick(event) {
    var target = event.target;
    var pairsWidget = pairsWidgetOf(target);
    if (pairsWidget && handlePairsClick(pairsWidget, target)) return;
    var chip = target.closest && target.closest('[data-match-chip]');
    var widget = widgetOf(target);
    if (!widget) return;

    if (chip) {
      var activeSlot = widget.querySelector('[data-match-slot].is-active');
      pickChip(widget, chip);
      if (activeSlot) place(widget, activeSlot, chip.getAttribute('data-word'));
      return;
    }
    var matchSlot = target.closest && target.closest('[data-match-slot]');
    if (matchSlot) {
      widget.querySelectorAll('[data-match-slot].is-active').forEach(function (s) { s.classList.remove('is-active'); });
      matchSlot.classList.add('is-active');
      var chipPicked = widget.querySelector('[data-match-chip].is-picked');
      if (chipPicked) place(widget, matchSlot, chipPicked.getAttribute('data-word'));
      return;
    }
    if (target.closest('[data-match-check]')) { check(widget); return; }
    if (target.closest('[data-match-clear]')) {
      widget.querySelectorAll('[data-match-slot]').forEach(clearSlot);
      widget.querySelectorAll('[data-match-chip].is-picked').forEach(function (c) { c.classList.remove('is-picked'); c.setAttribute('aria-pressed', 'false'); });
      refreshScore(widget, '[data-match-slot]', '[data-match-score]');
    }
  }

  function onInput(event) {
    var slot = event.target.closest && event.target.closest('[data-match-slot]');
    if (!slot) return;
    slot.classList.remove('is-right', 'is-wrong');
    slot.removeAttribute('aria-invalid');
    slot.classList.toggle('is-filled', slot.value.trim() !== '');
    persist(slot);
  }

  // Typing cannot be graded mid-word, so a typed answer is verified on blur or Enter.
  function onChange(event) {
    var slot = event.target.closest && event.target.closest('[data-match-slot]');
    if (!slot) return;
    var widget = widgetOf(slot);
    if (!widget) return;
    var ok = verifySlot(widget, slot);
    if (ok !== null) reward(widget, ok);
  }

  function onDragStart(event) {
    var chip = event.target.closest && event.target.closest('[data-match-chip]');
    if (!chip || !event.dataTransfer) return;
    event.dataTransfer.setData('text/plain', chip.getAttribute('data-word'));
    event.dataTransfer.effectAllowed = 'copy';
  }

  function onDrop(event) {
    var slot = event.target.closest && event.target.closest('[data-match-slot]');
    if (!slot || !event.dataTransfer) return;
    var word = event.dataTransfer.getData('text/plain');
    var widget = widgetOf(slot);
    if (word && widget) { event.preventDefault(); place(widget, slot, word); }
  }


  // ---------------------------------------------------------------- word pairs (opposites)

  function renderPairs(pairs, opts) {
    opts = opts || {};
    var lang = String(opts.language || 'en').toLowerCase();
    var labels = LABELS[lang] || LABELS.en;
    var id = opts.id || 'pairs';
    var rights = seededShuffle(pairs.map(function (p) { return p.right; }), id);

    var leftHtml = pairs.map(function (pair, i) {
      return '<button type="button" class="cosy-pairs__item" data-pairs-left data-key="L' + i + '"' +
        ' data-answer="' + esc(pair.right) + '" aria-pressed="false">' + esc(pair.left) + '</button>';
    }).join('');
    var rightHtml = rights.map(function (word, i) {
      return '<button type="button" class="cosy-pairs__item" data-pairs-right data-key="R' + i + '"' +
        ' data-word="' + esc(word) + '" aria-pressed="false">' + esc(word) + '</button>';
    }).join('');

    var key = opts.showAnswers
      ? '<p class="cosy-pairs__key">' + pairs.map(function (p) {
          return esc(p.left) + ' ↔ ' + esc(p.right);
        }).join(' · ') + '</p>'
      : '';

    return '<div class="cosy-pairs" data-pairs data-pairs-id="' + esc(id) + '" data-language="' + esc(lang) + '">' +
      (opts.hint === false ? '' : '<p class="cosy-match__hint">' + esc(labels.pairHint) + '</p>') +
      '<div class="cosy-pairs__board">' +
        '<svg class="cosy-pairs__lines" aria-hidden="true" focusable="false"></svg>' +
        '<div class="cosy-pairs__col">' + leftHtml + '</div>' +
        '<div class="cosy-pairs__col">' + rightHtml + '</div>' +
      '</div>' +
      '<div class="cosy-pairs__actions">' +
        '<button type="button" class="cosy-match__btn is-ghost" data-pairs-clear>' + esc(labels.clear) + '</button>' +
        '<span class="cosy-pairs__score" data-pairs-score role="status" aria-live="polite"></span>' +
      '</div>' + key +
    '</div>';
  }

  function scorePairs(pairs, given) {
    var per = pairs.map(function (pair, i) {
      return !!given[i] && normalize(given[i]) === normalize(pair.right);
    });
    return { per: per, correct: per.filter(Boolean).length, total: pairs.length };
  }

  function pairsWidgetOf(node) {
    return node && node.closest ? node.closest('[data-pairs]') : null;
  }

  function rightOf(widget, key) {
    return key ? widget.querySelector('[data-pairs-right][data-key="' + key + '"]') : null;
  }

  function unpairBox(box) {
    var widget = pairsWidgetOf(box);
    if (!widget) return;
    var partner = box.hasAttribute('data-pairs-left') ? rightOf(widget, box.getAttribute('data-pair')) : widget.querySelector('[data-pairs-left][data-key="' + box.getAttribute('data-pair') + '"]');
    if (partner) {
      partner.removeAttribute('data-pair');
      partner.classList.remove('is-paired', 'is-right', 'is-wrong');
      partner.setAttribute('aria-pressed', 'false');
    }
    box.removeAttribute('data-pair');
    box.classList.remove('is-paired', 'is-right', 'is-wrong');
    box.setAttribute('aria-pressed', 'false');
    drawPairs(widget);
  }

  function clearSelection(widget) {
    widget.querySelectorAll('.cosy-pairs__item.is-selected').forEach(function (el) {
      el.classList.remove('is-selected');
    });
    widget.__pairsSelected = null;
  }

  function selectPairBox(widget, box) {
    var side = box.hasAttribute('data-pairs-left') ? 'left' : 'right';
    var selected = widget.__pairsSelected;
    if (selected && selected.side !== side) {
      var left = side === 'left' ? box : selected.box;
      var right = side === 'left' ? selected.box : box;
      if (left.hasAttribute('data-pair')) unpairBox(left);
      if (right.hasAttribute('data-pair')) unpairBox(right);
      left.setAttribute('data-pair', right.getAttribute('data-key'));
      right.setAttribute('data-pair', left.getAttribute('data-key'));
      var ok = normalize(right.getAttribute('data-word')) === normalize(left.getAttribute('data-answer'));
      [left, right].forEach(function (el) {
        el.classList.add('is-paired');
        el.classList.toggle('is-right', ok);
        el.classList.toggle('is-wrong', !ok);
        el.setAttribute('aria-pressed', 'true');
      });
      clearSelection(widget);
      var result = refreshPairsScore(widget);
      announce(widget, widgetId(widget) + '-' + (left.getAttribute('data-key') || left.textContent.trim()), left.getAttribute('data-answer') || '', ok);
      sound(ok && result.total > 0 && result.correct === result.total ? 'complete' : ok ? 'correct' : 'wrong');
      drawPairs(widget);
      return;
    }
    clearSelection(widget);
    box.classList.add('is-selected');
    widget.__pairsSelected = { side: side, box: box };
  }

  function drawPairs(widget) {
    var svg = widget.querySelector('.cosy-pairs__lines');
    var board = widget.querySelector('.cosy-pairs__board');
    var doc = widget.ownerDocument || (typeof document !== 'undefined' ? document : null);
    if (!svg || !board || !doc) return;
    var bb = board.getBoundingClientRect();
    svg.setAttribute('width', String(Math.round(bb.width)));
    svg.setAttribute('height', String(Math.round(bb.height)));
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    widget.querySelectorAll('[data-pairs-left][data-pair]').forEach(function (left) {
      var right = rightOf(widget, left.getAttribute('data-pair'));
      if (!right) return;
      var lr = left.getBoundingClientRect();
      var rr = right.getBoundingClientRect();
      var x1 = lr.right - bb.left, y1 = lr.top + lr.height / 2 - bb.top;
      var x2 = rr.left - bb.left, y2 = rr.top + rr.height / 2 - bb.top;
      var mid = (x1 + x2) / 2;
      var path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2);
      path.setAttribute('class', 'cosy-pairs__line' +
        (left.classList.contains('is-right') ? ' is-right' : left.classList.contains('is-wrong') ? ' is-wrong' : ''));
      svg.appendChild(path);
    });
  }

  function refreshPairsScore(widget) {
    var lefts = Array.prototype.slice.call(widget.querySelectorAll('[data-pairs-left]'));
    var connected = lefts.filter(function (left) { return left.hasAttribute('data-pair'); });
    var correct = connected.filter(function (left) {
      var right = rightOf(widget, left.getAttribute('data-pair'));
      return !!right && normalize(right.getAttribute('data-word')) === normalize(left.getAttribute('data-answer'));
    }).length;
    var result = { correct: correct, total: lefts.length };
    var out = widget.querySelector('[data-pairs-score]');
    if (out) {
      out.textContent = connected.length ? scoreLabel(widget, result) : '';
      out.classList.toggle('is-full', result.total > 0 && result.correct === result.total);
    }
    return result;
  }

  function checkPairs(widget) {
    var lefts = Array.prototype.slice.call(widget.querySelectorAll('[data-pairs-left]'));
    var given = lefts.map(function (left) {
      var right = rightOf(widget, left.getAttribute('data-pair'));
      return right ? right.getAttribute('data-word') : '';
    });
    var answers = lefts.map(function (left) { return left.getAttribute('data-answer'); });
    var result = score(answers ? given : [], answers);
    lefts.forEach(function (left, i) {
      var right = rightOf(widget, left.getAttribute('data-pair'));
      var solved = !!right;
      [left, right].forEach(function (el) {
        if (!el) return;
        el.classList.toggle('is-right', result.per[i]);
        el.classList.toggle('is-wrong', !result.per[i] && solved);
      });
    });
    var result2 = refreshPairsScore(widget);
    if (result.total > 0) sound(result2.correct === result2.total ? 'complete' : 'wrong');
    drawPairs(widget);
  }

  function clearPairs(widget) {
    widget.querySelectorAll('[data-pairs-left], [data-pairs-right]').forEach(function (el) {
      el.removeAttribute('data-pair');
      el.classList.remove('is-paired', 'is-right', 'is-wrong', 'is-selected');
      el.setAttribute('aria-pressed', 'false');
    });
    refreshPairsScore(widget);
    drawPairs(widget);
  }

  function handlePairsClick(widget, target) {
    if (target.closest('[data-pairs-check]')) { checkPairs(widget); return true; }
    if (target.closest('[data-pairs-clear]')) { clearPairs(widget); return true; }
    var box = target.closest('[data-pairs-left], [data-pairs-right]');
    if (!box) return false;
    // Clicking a connection breaks it, unless a box is selected: then the click re-assigns.
    if (box.hasAttribute('data-pair') && !widget.__pairsSelected) { unpairBox(box); return true; }
    selectPairBox(widget, box);
    return true;
  }

  function redrawAllPairs() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-pairs]').forEach(drawPairs);
  }

  function bind(doc) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc || doc.__cosyMatchBound) return;
    doc.__cosyMatchBound = true;
    var resizeTimer = null;
    (typeof window !== 'undefined' ? window : doc).addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(redrawAllPairs, 120);
    }, false);
    doc.addEventListener('click', onClick, false);
    doc.addEventListener('input', onInput, false);
    doc.addEventListener('change', onChange, false);
    doc.querySelectorAll('[data-match-check], [data-pairs-check]').forEach(function (btn) { btn.hidden = true; });
    doc.addEventListener('dragstart', onDragStart, false);
    doc.addEventListener('dragover', function (e) { if (e.target.closest && e.target.closest('[data-match-slot]')) e.preventDefault(); }, false);
    doc.addEventListener('drop', onDrop, false);
  }

  if (typeof document !== 'undefined') bind(document);

  return {
    render: render,
    renderPairs: renderPairs,
    scorePairs: scorePairs,
    drawPairs: drawPairs,
    normalize: normalize,
    score: score,
    seededShuffle: seededShuffle,
    bind: bind,
    labels: LABELS,
  };
}));
