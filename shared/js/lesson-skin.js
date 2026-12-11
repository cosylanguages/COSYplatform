/**
 * CosyLessonSkin — shared visual language for lesson slides (classroom, student, teacher).
 *
 * Pure string renderers: every function takes plain data and returns escaped HTML, so the
 * three pages can drop it in without sharing any state, and it can be unit-tested in Node.
 * Styling lives in shared/css/lesson-skin.css (all selectors are prefixed `ls-`).
 *
 * Inspired by Skyeng's lesson cards: a stage-coloured hero banner, "You can say" teacher
 * prompts, boxed wordlists, dialogue bubbles and numbered question cards.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyLessonSkin = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // stage id -> banner theme. `tone` maps to a CSS modifier class (ls-tone-*).
  var STAGES = {
    'warm-up':          { label: 'Warm-up',       icon: '☀️', tone: 'sun' },
    'recycling':        { label: 'Recycle',       icon: '🔁', tone: 'sky' },
    'input':            { label: 'New language',  icon: '🎓', tone: 'sky' },
    'pronunciation':    { label: 'Sounds',        icon: '🔊', tone: 'violet' },
    'grammar':          { label: 'Grammar',       icon: '🧩', tone: 'mint' },
    'reading-listening':{ label: 'Dialogue',      icon: '💬', tone: 'sky' },
    'freer-practice':   { label: 'Speaking',      icon: '🗣️', tone: 'rose' },
    'adaptation':       { label: 'Level up',      icon: '🎯', tone: 'violet' },
    'cool-down':        { label: 'Wrap-up',       icon: '✅', tone: 'mint' }
  };
  var DEFAULT_STAGE = { label: 'Activity', icon: '📘', tone: 'sky' };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function stageInfo(stage) {
    var key = String(stage || '').toLowerCase().trim();
    return STAGES[key] || { label: key ? key.replace(/-/g, ' ') : DEFAULT_STAGE.label, icon: DEFAULT_STAGE.icon, tone: DEFAULT_STAGE.tone };
  }

  // "3. Core Chunks" -> "Core Chunks"; the number is shown separately in the banner.
  function cleanTitle(title) {
    return String(title || '').replace(/^\s*\d+\s*[.)]\s*/, '').trim();
  }

  /** Hero banner shown at the top of a slide. */
  function slideHeader(slide, index, total, opts) {
    slide = slide || {};
    opts = opts || {};
    var info = stageInfo(slide.stage);
    // Decks store `duration` inconsistently, so a time chip is shown only when the caller passes minutes.
    var chip = opts.minutes ? '<span class="ls-chip">' + esc(opts.minutes) + ' min</span>' : '';
    return '<header class="ls-hero ls-tone-' + info.tone + '">' +
      '<div class="ls-hero__text">' +
        '<span class="ls-hero__eyebrow">' + esc(info.label) +
          (total ? ' · ' + esc(index + 1) + '/' + esc(total) : '') + '</span>' +
        '<h2 class="ls-hero__title">' + esc(cleanTitle(slide.title)) + '</h2>' +
        chip +
      '</div>' +
      '<span class="ls-hero__art" aria-hidden="true">' + info.icon + '</span>' +
    '</header>';
  }

  /**
   * Instruction line. Teacher-facing phrasing ("Say…", "Teacher…") and the first instruction of a slide
   * read as a "You can say" prompt; the rest are task headings in the Skyeng blue.
   */
  function instruction(text, opts) {
    opts = opts || {};
    var t = String(text || '').trim();
    if (!t) return '';
    if (opts.say) {
      return '<aside class="ls-say"><div class="ls-say__label">You can say</div><p>' + esc(t) + '</p></aside>';
    }
    return '<h3 class="ls-task">' + esc(t) + '</h3>';
  }

  var DIALOGUE_LINE = /^\s*([A-Z])\s*:\s*(.+)$/;
  var NUMBERED_LINE = /^\s*(\d+)\s*[.)]\s*(.+)$/;
  var BULLET_LINE = /^\s*[-•*]\s+(.+)$/;
  var CHUNK_LINE = /(\.\.\.|…)\s*$/;

  function lines(text) {
    return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  }

  /** Classify a blockquote body so it can be drawn as the right component. */
  function classify(text) {
    var ls = lines(text);
    if (!ls.length) return { kind: 'empty', lines: ls };
    if (ls.length >= 2 && ls.every(function (l) { return DIALOGUE_LINE.test(l); })) return { kind: 'dialogue', lines: ls };
    if (ls.length >= 2 && ls.every(function (l) { return NUMBERED_LINE.test(l); })) return { kind: 'questions', lines: ls };
    var withHead = /^[^:\n]{2,40}:\s*$/.test(ls[0]) && ls.slice(1).every(function (l) { return BULLET_LINE.test(l); });
    if (withHead) return { kind: 'overview', lines: ls };
    if (ls.length >= 3 && ls.filter(function (l) { return CHUNK_LINE.test(l); }).length >= Math.ceil(ls.length / 2)) return { kind: 'wordlist', lines: ls };
    if (ls.length >= 3 && ls.every(function (l) { return l.length <= 60; })) return { kind: 'wordlist', lines: ls };
    return { kind: 'note', lines: ls };
  }

  function dialogue(ls) {
    var speakers = [];
    var out = ls.map(function (l) {
      var m = DIALOGUE_LINE.exec(l);
      var who = m[1];
      if (speakers.indexOf(who) === -1) speakers.push(who);
      var side = speakers.indexOf(who) % 2 === 0 ? 'a' : 'b';
      return '<div class="ls-bubble ls-bubble--' + side + '"><span class="ls-bubble__who">' + esc(who) + '</span>' +
        '<p>' + esc(m[2]) + '</p></div>';
    });
    return '<div class="ls-dialogue" role="list">' + out.join('') + '</div>';
  }

  function questions(ls) {
    return '<ol class="ls-questions">' + ls.map(function (l) {
      return '<li>' + esc(NUMBERED_LINE.exec(l)[2]) + '</li>';
    }).join('') + '</ol>';
  }

  function wordlist(ls, title) {
    var cols = ls.length > 8 ? 3 : (ls.length > 4 ? 2 : 1);
    return '<section class="ls-wordlist" style="--ls-cols:' + cols + '">' +
      (title ? '<div class="ls-wordlist__title">' + esc(title) + '</div>' : '') +
      '<ol>' + ls.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol></section>';
  }

  function overview(ls) {
    var head = ls[0].replace(/:\s*$/, '');
    var items = ls.slice(1).map(function (l) { return BULLET_LINE.exec(l)[1]; });
    return '<section class="ls-overview"><div class="ls-overview__title">' + esc(head) + '</div><ul>' +
      items.map(function (i) {
        var m = /^([^:]{2,24}):\s*(.+)$/.exec(i);
        return m ? '<li><span class="ls-overview__k">' + esc(m[1]) + '</span>' + esc(m[2]) + '</li>' : '<li>' + esc(i) + '</li>';
      }).join('') + '</ul></section>';
  }

  /** Blockquote element -> the best-fitting component. */
  function blockquote(text, opts) {
    opts = opts || {};
    var c = classify(text);
    switch (c.kind) {
      case 'empty': return '';
      case 'dialogue': return dialogue(c.lines);
      case 'questions': return questions(c.lines);
      case 'overview': return overview(c.lines);
      case 'wordlist': return wordlist(c.lines, opts.title || 'Wordlist');
      default: return '<div class="ls-note">' + c.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>';
    }
  }

  /** Wrap a card's body so the stylesheet can scope itself. */
  function slideShell(slide, index, total, bodyHtml, opts) {
    return '<article class="ls-slide">' + slideHeader(slide, index, total, opts) + '<div class="ls-body">' + bodyHtml + '</div></article>';
  }

  /** Left/right rail listing every card of the lesson, Skyeng style. current is a zero-based index. */
  function cardList(slides, current) {
    var items = (slides || []).map(function (s, i) {
      var info = stageInfo(s.stage);
      return '<li><button type="button" class="ls-rail__item' + (i === current ? ' is-current' : '') + '" data-slide-index="' + i + '"' +
        (i === current ? ' aria-current="step"' : '') + '>' +
        '<span class="ls-rail__n">' + (i + 1) + '</span>' +
        '<span class="ls-rail__icon ls-tone-' + info.tone + '" aria-hidden="true">' + info.icon + '</span>' +
        '<span class="ls-rail__t">' + esc(cleanTitle(s.title)) + '</span></button></li>';
    });
    return '<nav class="ls-rail" aria-label="Lesson cards"><div class="ls-rail__head">Lesson · ' + items.length + ' cards</div><ol>' + items.join('') + '</ol></nav>';
  }

  return {
    stageInfo: stageInfo, cleanTitle: cleanTitle, classify: classify,
    slideHeader: slideHeader, instruction: instruction, blockquote: blockquote,
    slideShell: slideShell, cardList: cardList, escapeHtml: esc
  };
}));
