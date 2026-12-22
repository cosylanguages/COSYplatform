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
  // More stage names used across the catalog (practice decks, science lessons, XML lessons).
  STAGES['practice']         = { label: 'Practice',        icon: '✏️', tone: 'mint' };
  STAGES['homework']         = { label: 'Homework',        icon: '🏠', tone: 'sun' };
  STAGES['presentation']     = { label: 'Presentation',    icon: '🎓', tone: 'sky' };
  STAGES['assessment']       = { label: 'Check',           icon: '📝', tone: 'violet' };
  STAGES['error-correction'] = { label: 'Fix it',          icon: '🔍', tone: 'rose' };
  STAGES['round']            = { label: 'Round',           icon: '🔁', tone: 'sky' };
  STAGES['speak-together']   = { label: 'Speak together',  icon: '🗣️', tone: 'rose' };

  // Free-text stage names -> canonical stage id.
  var STAGE_ALIASES = {
    'lead-in': 'warm-up', 'warm-up & context': 'warm-up', 'vocabulary discovery': 'input',
    'grammar & patterns': 'grammar', 'reading & discovery': 'reading-listening', 'critical analysis': 'adaptation',
    'interactive discussion': 'freer-practice', 'speaking & production': 'freer-practice', 'wrap-up & feedback': 'cool-down',
    'controlled-practice': 'practice', 'round-1': 'round', 'round-2': 'round', 'grammar-practice': 'practice',
    'listening': 'reading-listening', 'vocabulary presentation': 'input', 'controlled practice': 'practice',
    'reading & analysis': 'reading-listening', 'language focus': 'grammar', 'fluency practice': 'freer-practice',
    'deep discussion': 'freer-practice', 'role-play & debate': 'freer-practice', 'teacher feedback': 'cool-down', 'wrap-up': 'cool-down'
  };
  var DEFAULT_STAGE = { label: 'Activity', icon: '📘', tone: 'sky' };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Label lookup: the site's i18n dictionaries when loaded, otherwise the English fallback.
  function L(key, fallback, params) {
    try {
      var i18n = typeof window !== 'undefined' && window.CosyI18n;
      if (i18n && typeof i18n.t === 'function') {
        var v = i18n.t('lesson.skin.' + key, params);
        if (v && v !== 'lesson.skin.' + key) return v;
      }
    } catch (e) { /* fall through to English */ }
    return String(fallback).replace(/\{(\w+)\}/g, function (m, k) { return params && params[k] != null ? params[k] : m; });
  }

  function stageInfo(stage) {
    var key = String(stage || '').toLowerCase().trim();
    key = STAGE_ALIASES[key] || (/^intro-/.test(key) ? 'warm-up' : key);
    var known = STAGES[key];
    if (known) return { label: L('stage.' + key, known.label), icon: known.icon, tone: known.tone };
    return { label: key ? key.replace(/-/g, ' ') : DEFAULT_STAGE.label, icon: DEFAULT_STAGE.icon, tone: DEFAULT_STAGE.tone };
  }

  // "3. Core Chunks" -> "Core Chunks"; the number is shown separately in the banner.
  function cleanTitle(title) {
    return String(title || '').replace(/^\s*\d+\s*[.)]\s*/, '').trim();
  }

  /**
   * The visible slide header (number badge, title, stage stamp) was removed on the user's request.
   * The section name stays as a screen-reader heading so a deck keeps its outline.
   */
  function slideHeader(slide, index) {
    slide = slide || {};
    var title = cleanTitle(slide.title) || stageInfo(slide.stage).label;
    var n = (typeof index === 'number' ? index : 0) + 1;
    return '<h2 class="ls-sr-only">' + esc(n + '. ' + title) + '</h2>';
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
      return '<aside class="ls-say"><div class="ls-say__label">' + esc(L('say', 'Try saying')) + '</div><p>' + esc(t) + '</p></aside>';
    }
    return '<h3 class="ls-task">' + esc(t) + '</h3>';
  }

  var DIALOGUE_LINE = /^\s*([A-Z])\s*:\s*(.+)$/;
  // A deck may name a speaker with a picture instead of a letter (`🤵 Un café, s'il vous plaît.`),
  // which is how lesson 1's dialogues are written: at A1 a letter is a label to decode and a face is
  // not. One marker is a base pictograph plus any skin tone, variation selector or ZWJ join.
  var PICTURE_LINE = /^\s*((?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D)+)\s+(.+)$/u;
  var NUMBERED_LINE = /^\s*(\d+)\s*[.)]\s*(.+)$/;
  var BULLET_LINE = /^\s*[-•*]\s+(.+)$/;
  var CHUNK_LINE = /(\.\.\.|…)\s*$/;

  /** One turn: who speaks and what they say, from either kind of marker. */
  function turn(line) {
    var letter = DIALOGUE_LINE.exec(line);
    if (letter) return { who: letter[1], text: letter[2] };
    var picture = PICTURE_LINE.exec(line);
    if (picture) return { who: picture[1], text: picture[2], picture: true };
    return null;
  }

  /** Every line is a turn and at least two people speak. One emoji marker is a note, not a dialogue. */
  function pictureDialogue(turns) {
    if (!turns.length || turns.some(function (t) { return !t; })) return false;
    var who = turns.map(function (t) { return t.who; }).filter(function (w, i, all) { return all.indexOf(w) === i; });
    return who.length >= 2;
  }

  function lines(text) {
    return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  }

  /** Classify a blockquote body so it can be drawn as the right component. */
  function classify(text) {
    var ls = lines(text);
    if (!ls.length) return { kind: 'empty', lines: ls };
    if (ls.length >= 2 && ls.every(function (l) { return DIALOGUE_LINE.test(l); })) return { kind: 'dialogue', lines: ls };
    if (ls.length >= 2 && pictureDialogue(ls.map(turn))) return { kind: 'dialogue', lines: ls };
    if (ls.length >= 2 && ls.every(function (l) { return NUMBERED_LINE.test(l); })) return { kind: 'questions', lines: ls };
    var withHead = /^[^:\n]{2,40}:\s*$/.test(ls[0]) && ls.slice(1).every(function (l) { return BULLET_LINE.test(l); });
    if (withHead) return { kind: 'overview', lines: ls };
    if (ls.length >= 2 && ls.every(function (l) { return BULLET_LINE.test(l); })) return { kind: 'bullets', lines: ls };
    if (ls.length >= 3 && ls.filter(function (l) { return CHUNK_LINE.test(l); }).length >= Math.ceil(ls.length / 2)) return { kind: 'wordlist', lines: ls };
    if (ls.length >= 3 && ls.every(function (l) { return l.length <= 60; })) return { kind: 'wordlist', lines: ls };
    return { kind: 'note', lines: ls };
  }

  /**
   * `inline(text)` turns a line's text into HTML, and defaults to escaping it. A caller passes one
   * when the line carries something to draw: a dialogue blank is a box the learner types into, so
   * the text arrives with `\u0001<n>\u0001` placeholders and the caller swaps them for controls.
   */
  function dialogue(ls, inline) {
    var speakers = [];
    var out = ls.map(function (l) {
      var m = turn(l);
      var who = m.who;
      if (speakers.indexOf(who) === -1) speakers.push(who);
      var side = speakers.indexOf(who) % 2 === 0 ? 'a' : 'b';
      var face = m.picture ? ' ls-bubble__who--picture' : '';
      return '<div class="ls-bubble ls-bubble--' + side + '"><span class="ls-bubble__who' + face + '">' + esc(who) + '</span>' +
        '<p>' + inline(m.text) + '</p></div>';
    });
    return '<div class="ls-dialogue" role="list">' + out.join('') + '</div>';
  }

  function questions(ls, inline) {
    return '<ol class="ls-questions">' + ls.map(function (l) {
      return '<li>' + inline(NUMBERED_LINE.exec(l)[2]) + '</li>';
    }).join('') + '</ol>';
  }

  function wordlist(ls, title) {
    var longest = ls.reduce(function (m, l) { return Math.max(m, l.length); }, 0);
    // Long lines (whole sentences) need the full width; short chunks and single words can sit in columns.
    var cols = longest > 34 ? 1 : (longest > 22 ? Math.min(2, ls.length > 4 ? 2 : 1) : (ls.length > 8 ? 3 : (ls.length > 4 ? 2 : 1)));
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
    var inline = typeof opts.inline === 'function' ? opts.inline : esc;
    var c = classify(text);
    switch (c.kind) {
      case 'empty': return '';
      case 'dialogue': return dialogue(c.lines, inline);
      case 'questions': return questions(c.lines, inline);
      case 'overview': return overview(c.lines);
      case 'bullets': return '<ul class="ls-bullets">' + c.lines.map(function (l) { return '<li>' + esc(BULLET_LINE.exec(l)[1]) + '</li>'; }).join('') + '</ul>';
      case 'wordlist': return wordlist(c.lines, opts.title || (c.lines.some(function (l) { return CHUNK_LINE.test(l); }) ? L('chunks', 'Useful chunks') : ''));
      default: return '<div class="ls-note">' + c.lines.map(function (l) { return '<p>' + inline(l) + '</p>'; }).join('') + '</div>';
    }
  }

  /** Teacher notes, folded by default so the learner-facing card stays clean. */
  function teacherNotes(notes) {
    var items = (notes || []).filter(function (n) { return n && String(n.content || '').trim(); });
    if (!items.length) return '';
    return '<details class="ls-notes"><summary>' + esc(L('notes', "Teacher's notes")) + '</summary>' + items.map(function (n) {
      return '<div class="ls-notes__item"><strong>' + esc(n.title || L('guidance', 'Guidance')) + '</strong><p>' + esc(n.content) + '</p></div>';
    }).join('') + '</details>';
  }

  /** "Choose a card": tap one to reveal its prompt. el = { content, options: [string | {label, prompt}] }. */
  function choiceCards(el) {
    el = el || {};
    var opts = (el.options || []).map(function (o) { return typeof o === 'string' ? { label: o } : o; })
      .filter(function (o) { return o && o.label; });
    if (!opts.length) return '';
    return '<section class="ls-choose" data-ls="choose">' +
      (el.content ? '<h3 class="ls-task">' + esc(el.content) + '</h3>' : '') +
      '<div class="ls-choose__cards">' + opts.map(function (o, i) {
        return '<button type="button" class="ls-card" data-ls-card="' + i + '" aria-pressed="false">' + esc(o.label) + '</button>';
      }).join('') + '</div>' +
      opts.map(function (o, i) {
        return o.prompt ? '<p class="ls-choose__prompt" data-ls-prompt="' + i + '" hidden>' + esc(o.prompt) + '</p>' : '';
      }).join('') + '</section>';
  }

  /** Spin-the-wheel of prompts. el = { content, items: [string] }. Needs hydrate() once in the DOM. */
  function wheel(el) {
    el = el || {};
    var items = (el.items || []).map(String).filter(Boolean).slice(0, 12);
    if (items.length < 2) return '';
    var n = items.length, r = 100, tones = ['#e8f0e9', '#fdf0d5', '#d9f0f2', '#f6dfd6'];
    var slices = items.map(function (t, i) {
      var a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      var d = 'M0 0 L' + (r * Math.cos(a0)).toFixed(2) + ' ' + (r * Math.sin(a0)).toFixed(2) +
        ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + (r * Math.cos(a1)).toFixed(2) + ' ' + (r * Math.sin(a1)).toFixed(2) + ' Z';
      var deg = (am * 180 / Math.PI);
      var label = t.length > 22 ? t.slice(0, 21) + '…' : t;
      return '<path d="' + d + '" fill="' + tones[i % tones.length] + '" stroke="#fff" stroke-width="1"/>' +
        '<text transform="rotate(' + deg.toFixed(1) + ') translate(' + (r * 0.34) + ' 0)" font-size="6.5" dominant-baseline="middle">' + esc(label) + '</text>';
    }).join('');
    return '<section class="ls-wheel" data-ls="wheel" data-ls-count="' + n + '">' +
      (el.content ? '<h3 class="ls-task">' + esc(el.content) + '</h3>' : '') +
      '<div class="ls-wheel__stage"><span class="ls-wheel__pin" aria-hidden="true"></span>' +
      '<svg class="ls-wheel__disc" viewBox="-104 -104 208 208" role="img" aria-label="Prompt wheel">' + slices +
      '<circle r="9" fill="#375742"/></svg></div>' +
      '<button type="button" class="ls-btn" data-ls-spin>' + esc(L('spin', 'Spin')) + '</button>' +
      '<p class="ls-wheel__result" data-ls-result aria-live="polite"></p>' +
      '<script type="application/json" data-ls-items>' + JSON.stringify(items).replace(/</g, '\\u003c') + '</script>' +
    '</section>';
  }

  /* ── Catalog block types (science, B2/C1, discussion decks) ───────────────── */

  function arr(v) { return Array.isArray(v) ? v : []; }

  function leadIn(el) {
    var qs = arr(el.questions).filter(Boolean);
    return '<section class="ls-leadin"><div class="ls-leadin__title">' + esc(el.title || L('leadIn', 'Lead-in & Warm-up')) + '</div>' +
      (el.context ? '<p class="ls-leadin__ctx">' + esc(el.context) + '</p>' : '') +
      (qs.length ? '<ol class="ls-questions">' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' : '') +
      '</section>';
  }

  function readingInsight(el) {
    var body = el.text || el.content || '';
    return '<article class="ls-insight"><span class="ls-insight__tag">' + esc(el.source || L('insight', 'Article insight')) + '</span>' +
      (el.title ? '<h3 class="ls-insight__title">' + esc(el.title) + '</h3>' : '') +
      '<p class="ls-insight__body">' + esc(body) + '</p>' +
      (el.takeaway ? '<p class="ls-insight__take"><strong>' + esc(L('takeaway', 'Core takeaway')) + ':</strong> ' + esc(el.takeaway) + '</p>' : '') +
      '</article>';
  }

  function vocabCards(el) {
    var items = arr(el.items).filter(function (v) { return v && v.word; });
    if (!items.length) return '';
    return '<div class="ls-vocab">' + items.map(function (v) {
      return '<div class="ls-vocab__card"><div class="ls-vocab__word">' + esc(v.word) + '</div>' +
        (v.definition ? '<div class="ls-vocab__def">' + esc(v.definition) + '</div>' : '') +
        (v.example ? '<div class="ls-vocab__ex">\u201c' + esc(v.example) + '\u201d</div>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function discussionPrompts(el) {
    var ps = arr(el.prompts).filter(Boolean);
    if (!ps.length) return '';
    return '<ol class="ls-questions">' + ps.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>';
  }

  function errorCorrection(el) {
    var pairs = arr(el.pairs).filter(function (p) { return p && (p.incorrect || p.correct); });
    if (!pairs.length) return '';
    return '<div class="ls-fix">' + pairs.map(function (p) {
      return '<div class="ls-fix__row"><span class="ls-fix__wrong"><b>' + esc(L('wrong', 'Wrong')) + '</b> ' + esc(p.incorrect || '') + '</span>' +
        '<span class="ls-fix__arrow" aria-hidden="true">\u2192</span>' +
        '<span class="ls-fix__right"><b>' + esc(L('right', 'Right')) + '</b> ' + esc(p.correct || '') + '</span>' +
        (p.note ? '<span class="ls-fix__note">' + esc(p.note) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  /** Display-only: the classroom shows the prompt, learners answer on their own screens. */
  function headlineBuilder(el) {
    var ls = lines(el.headline);
    return '<section class="ls-note"><p><strong>' + esc(el.prompt || L('headline', 'Complete the headline')) + '</strong></p>' +
      ls.map(function (l) { return '<p><em>' + esc(l) + '</em></p>'; }).join('') + '</section>';
  }

  /** Explanation text, then the word bank as chips; tasks stay as plain lines. */
  function grammarSpotlight(el) {
    var head = '<div class="ls-wordlist__title">' + esc(el.title || L('languageFocus', 'Language focus')) + '</div>';
    var ls = lines(el.content), mode = 'text', text = [], bank = [], tasks = [];
    ls.forEach(function (l) {
      if (/word bank\s*:/i.test(l)) { mode = 'bank'; return; }
      if (/^task\s*\d/i.test(l) || /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(l)) { mode = 'tasks'; if (!/^task\s*\d/i.test(l)) return; }
      if (mode === 'bank') { if (l.length <= 30) bank.push(l); else { mode = 'tasks'; tasks.push(l); } }
      else if (mode === 'tasks') tasks.push(l);
      else text.push(l);
    });
    return '<section class="ls-spot">' + head +
      text.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      (bank.length ? '<div class="ls-chips">' + bank.map(function (w) { return '<span class="ls-chips__w">' + esc(w) + '</span>'; }).join('') + '</div>' : '') +
      tasks.map(function (l) { return '<p class="ls-spot__task">' + esc(l) + '</p>'; }).join('') + '</section>';
  }

  /** Display-only: recordings are made and submitted on the learner's own screen. */
  function recordTask(el) {
    var secs = Number(el && el.time) || 120;
    return '<aside class="ls-say"><div class="ls-say__label">\uD83C\uDF99 ' + esc(L('voiceTask', 'Voice task \u00b7 {seconds} s', { seconds: secs })) + '</div></aside>';
  }


  /**
   * A reading passage. el = { title, lines: [string], words, source, tag }.
   * Deliberately not a blockquote: a passage is one text, so it is drawn as a single paper card with
   * a measured line length, not as the note/bullet/wordlist shapes a blockquote guesses between.
   */
  function reading(el) {
    el = el || {};
    var ls = Array.isArray(el.lines) ? el.lines.filter(function (l) { return String(l || '').trim(); })
      : lines(el.text || '');
    if (!ls.length) return '';
    var words = Number(el.words) || ls.join(' ').split(/\s+/).filter(Boolean).length;
    return '<article class="ls-reading" data-ls="reading">' +
      '<div class="ls-reading__head">' +
        '<span class="ls-reading__tag">' + esc(el.tag || L('reading', 'Reading')) + '</span>' +
        (el.title ? '<h3 class="ls-reading__title">' + esc(el.title) + '</h3>' : '') +
        (words ? '<span class="ls-reading__meta">' + esc(L('approxWords', '\u2248 {n} words', { n: words })) + '</span>' : '') +
      '</div>' +
      '<div class="ls-reading__body">' + ls.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
      (el.source ? '<p class="ls-reading__source">' + esc(el.source) + '</p>' : '') +
      '</article>';
  }


  /* ── External media ────────────────────────────────────────────────────────
   * A lesson embeds a video or a track through the platform's own player, never a copied file:
   * the media stays on YouTube/Vimeo/Spotify/SoundCloud's servers, they keep the advertising and
   * the analytics, and the lesson only points at it. Nothing is requested from those hosts until
   * the learner presses play, so a page that is opened and not played sets no third-party cookie.
   */
  var EMBED_PROVIDERS = {
    youtube: {
      label: 'YouTube',
      // youtube-nocookie.com is the same player without the advertising cookie before playback.
      frame: function (el) {
        var start = Number(el.start) || 0;
        return 'https://www.youtube-nocookie.com/embed/' + el.id + (start ? '?start=' + start : '');
      },
      watch: function (el) {
        var start = Number(el.start) || 0;
        return 'https://www.youtube.com/watch?v=' + el.id + (start ? '&t=' + start + 's' : '');
      }
    },
    vimeo: {
      label: 'Vimeo',
      frame: function (el) { return 'https://player.vimeo.com/video/' + el.id; },
      watch: function (el) { return 'https://vimeo.com/' + el.id; }
    },
    spotify: {
      label: 'Spotify',
      frame: function (el) {
        return 'https://open.spotify.com/embed/' + (el.kind || 'track') + '/' + el.id;
      },
      watch: function (el) {
        return 'https://open.spotify.com/' + (el.kind || 'track') + '/' + el.id;
      }
    },
    soundcloud: {
      label: 'SoundCloud',
      frame: function (el) {
        return 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(el.url || '') +
          '&color=%230ca2b0&hide_related=true&show_comments=false';
      },
      watch: function (el) { return el.url || ''; }
    }
  };

  /** The frame URL for an embed, or '' when the provider is not on the list. */
  function embedSrc(el) {
    var p = EMBED_PROVIDERS[String(el && el.provider || '').toLowerCase()];
    return p ? p.frame(el || {}) : '';
  }

  /** Where the media actually lives, for the sources block at the end of the lesson. */
  function embedWatch(el) {
    var p = EMBED_PROVIDERS[String(el && el.provider || '').toLowerCase()];
    return p ? p.watch(el || {}) : '';
  }

  function providerLabel(name) {
    var p = EMBED_PROVIDERS[String(name || '').toLowerCase()];
    return p ? p.label : '';
  }

  /**
   * A video or a track. el = { provider, id, kind, url, title, by, minutes, start }.
   * Drawn as a poster the learner presses, not as a live iframe: an iframe here would call the
   * provider on page load and set cookies for a learner who never plays anything.
   */
  function embed(el) {
    el = el || {};
    var src = embedSrc(el);
    if (!src) return '';
    var provider = providerLabel(el.provider);
    var meta = [];
    if (el.by) meta.push(el.by);
    if (el.minutes) meta.push(L('minutes', '{n} min', { n: el.minutes }));
    var payload = esc(JSON.stringify({
      src: src, title: el.title || provider, provider: el.provider
    }));
    return '<section class="ls-embed" data-ls="embed">' +
      '<button type="button" class="ls-embed__poster" data-ls-load="' + payload + '" ' +
        'aria-label="' + esc(L('play', 'Play: {title}', { title: el.title || provider })) + '">' +
        '<span class="ls-embed__play" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="ls-embed__text">' +
          '<span class="ls-embed__chip">' + esc(provider) + '</span>' +
          (el.title ? '<span class="ls-embed__title">' + esc(el.title) + '</span>' : '') +
          (meta.length ? '<span class="ls-embed__meta">' + esc(meta.join(' · ')) + '</span>' : '') +
        '</span>' +
      '</button>' +
      '<p class="ls-embed__note">' + esc(L('embedNotice',
        'The media stays on {provider}. It loads only when you press play.', { provider: provider })) +
      '</p></section>';
  }

  /** Where the listening came from. Built from the embeds, so a deck cannot forget to cite one. */
  function sources(el) {
    el = el || {};
    var items = Array.isArray(el.items) ? el.items : [];
    if (!items.length) return '';
    return '<section class="ls-sources">' +
      '<h3 class="ls-sources__h">' + esc(el.title || L('sources', 'Sources')) + '</h3>' +
      '<ol class="ls-sources__list">' + items.map(function (it) {
        var label = providerLabel(it.provider);
        var meta = [it.by, label, it.minutes ? L('minutes', '{n} min', { n: it.minutes }) : '']
          .filter(Boolean).join(' · ');
        var href = it.href || embedWatch(it);
        var body = (it.title ? '<span class="ls-sources__t">' + esc(it.title) + '</span>' : '') +
          (meta ? '<span class="ls-sources__m">' + esc(meta) + '</span>' : '');
        return '<li>' + (href && /^https:\/\//i.test(href)
          ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer nofollow">' + body + '</a>'
          : body) + '</li>';
      }).join('') + '</ol>' +
      '<p class="ls-sources__note">' + esc(L('sourcesNote',
        'Linked, not copied: the media is played from the platform that publishes it.')) + '</p>' +
      '</section>';
  }

  var BLOCKS = {
    'record': recordTask,
    'lead-in': leadIn, 'reading-insight': readingInsight, 'vocab-cards': vocabCards, 'discussion-prompts': discussionPrompts,
    'error-correction': errorCorrection, 'headline-builder': headlineBuilder, 'grammar-spotlight': grammarSpotlight,
    'choose-card': choiceCards, 'wheel': wheel,
    'reading': reading, 'embed': embed, 'sources': sources
  };

  /**
   * Media source allowed inside a lesson: an https URL or a path inside `lessons/`.
   * Anything else (other schemes, `..`, absolute paths) is dropped so a deck cannot pull in
   * arbitrary local files or third-party trackers.
   */
  function safeMediaSrc(src) {
    var s = String(src == null ? '' : src).trim();
    if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s;
    if (s.indexOf('..') !== -1) return '';
    if (/^lessons\/[A-Za-z0-9._\-\/]+\.(svg|png|jpe?g|webp|gif)$/i.test(s)) return s;
    return '';
  }

  /** One picture with an optional caption. Returns '' when the source is not allowed. */
  function imageFigure(src, alt, caption) {
    var safe = safeMediaSrc(src);
    if (!safe) return '';
    return '<figure class="cosy-img"><img src="' + esc(safe) + '" loading="lazy" alt="' + esc(alt || '') + '">' +
      (caption ? '<figcaption>' + esc(caption) + '</figcaption>' : '') + '</figure>';
  }

  /** True when the skin can draw this element type. */
  function hasBlock(type) { return Object.prototype.hasOwnProperty.call(BLOCKS, type); }

  /** Any supported catalog block -> HTML ('' for unsupported types). */
  function block(el) { return el && hasBlock(el.type) ? BLOCKS[el.type](el) : ''; }

  var wheelState = typeof WeakMap === 'function' ? new WeakMap() : null;

  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var load = t.closest('[data-ls-load]');
    if (load) {
      var box = load.closest('[data-ls="embed"]');
      var payload = null;
      try { payload = JSON.parse(load.getAttribute('data-ls-load')); } catch (err) { payload = null; }
      // The attribute is in the DOM, so the URL is checked again here: only the four players the
      // skin builds itself may ever become an iframe on the page.
      if (box && payload && payload.src &&
          /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com|open\.spotify\.com|w\.soundcloud\.com)\//.test(payload.src)) {
        var audio = /open\.spotify\.com|w\.soundcloud\.com/.test(payload.src);
        box.innerHTML = '<iframe class="ls-embed__frame' + (audio ? ' ls-embed__frame--audio' : '') + '"' +
          ' src="' + esc(payload.src) + '" title="' + esc(payload.title || '') + '"' +
          ' loading="lazy" allowfullscreen' +
          ' allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; clipboard-write"' +
          ' referrerpolicy="strict-origin-when-cross-origin"></iframe>';
        box.classList.add('is-playing');
      }
      return;
    }
    var card = t.closest('[data-ls-card]');
    if (card) {
      var sec = card.closest('[data-ls="choose"]');
      sec.querySelectorAll('[data-ls-card]').forEach(function (b) {
        var on = b === card; b.classList.toggle('is-picked', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      sec.querySelectorAll('[data-ls-prompt]').forEach(function (p) { p.hidden = p.getAttribute('data-ls-prompt') !== card.getAttribute('data-ls-card'); });
      return;
    }
    var spin = t.closest('[data-ls-spin]');
    if (spin) {
      var w = spin.closest('[data-ls="wheel"]'), st = wheelState.get(w) || { rot: 0, busy: false };
      var items = []; try { items = JSON.parse(w.querySelector('[data-ls-items]').textContent); } catch (err) { items = []; }
      if (st.busy || !items.length) return;
      st.busy = true; wheelState.set(w, st);
      var pick = Math.floor(Math.random() * items.length), seg = 360 / items.length;
      st.rot += 360 * 4 + (360 - (pick * seg + seg / 2)) - (st.rot % 360);
      w.querySelector('.ls-wheel__disc').style.transform = 'rotate(' + st.rot + 'deg)';
      var out = w.querySelector('[data-ls-result]'); out.textContent = '';
      setTimeout(function () { out.textContent = items[pick]; st.busy = false; }, 2300);
    }
  }

  /** One document-level listener drives every choice card and wheel, so pages that re-render slides need no re-binding. */
  function hydrate() {
    if (typeof document === 'undefined' || hydrate.done) return;
    hydrate.done = true;
    document.addEventListener('click', onClick);
  }
  if (typeof document !== 'undefined') hydrate();

  /** Wrap a card's body so the stylesheet can scope itself. */
  function slideShell(slide, index, total, bodyHtml, opts) {
    return '<article class="ls-slide">' + slideHeader(slide, index, total, opts) + slideBanner(slide) +
      '<div class="ls-body">' + bodyHtml + '</div>' + slideCredits(slide, bodyHtml) + '</article>';
  }

  /** Wide artwork across the top of a slide; the deck sets it with `banner="lessons/_media/..."`. */
  function slideBanner(slide) {
    var src = safeMediaSrc(slide && slide.banner);
    if (!src) return '';
    return '<figure class="ls-banner"><img src="' + esc(src) + '" alt="' + esc((slide && slide.bannerAlt) || '') + '" data-slide-banner></figure>';
  }

  // ── Picture credits ────────────────────────────────────────────────────────────
  // Where the pictures in a lesson come from. A slide states the sources it actually shows, the way
  // a published page lists its photographs, so the line is a fact about this slide rather than a
  // licence block pasted on every page. Only our own media is classified: a deck that points at a
  // stock photo gets no line, because naming a source we cannot verify would be worse than silence.
  var PICTURE_SOURCES = [
    // The owner's artwork: the slide banners and the commissioned week-1 word pictures.
    { key: 'gemini', test: /^lessons\/_media\/banners\// },
    { key: 'gemini', test: /^lessons\/_media\/week1\/(?:greeting-[1-7]-|cafe-)/ },
    // The four classroom verbs of the week-1 homework: listen, read, write, speak.
    { key: 'gemini', test: /^lessons\/_media\/skills\// },
    // OpenMoji, unmodified, CC BY-SA 4.0 — see lessons/_media/CREDITS.md.
    { key: 'openmoji', test: /^lessons\/_media\/week2\// },
    { key: 'openmoji', test: /^lessons\/_media\/week1\/greeting-(?:8|9)-/ },
    // Everything else under lessons/_media is drawn by scripts/lesson-build/make_*_media.py.
    { key: 'cosy', test: /^lessons\/_media\// }
  ];
  var SOURCE_LABELS = {
    gemini: ['srcGemini', 'Images generated with Gemini'],
    openmoji: ['srcOpenMoji', 'OpenMoji (CC BY-SA 4.0)'],
    cosy: ['srcCosy', 'Drawn for COSY']
  };

  /** Source keys used by one slide, in a stable order, once each. */
  function pictureSources(slide, html) {
    var srcs = [];
    if (slide && slide.banner) srcs.push(String(slide.banner));
    var body = String(html || '');
    var re = /\bsrc\s*=\s*"([^"]+)"/g, m;
    while ((m = re.exec(body))) srcs.push(m[1]);
    var seen = {}, out = [];
    for (var i = 0; i < srcs.length; i += 1) {
      var path = srcs[i].split(/[?#]/)[0];
      for (var j = 0; j < PICTURE_SOURCES.length; j += 1) {
        if (!PICTURE_SOURCES[j].test.test(path)) continue;
        if (!seen[PICTURE_SOURCES[j].key]) { seen[PICTURE_SOURCES[j].key] = true; out.push(PICTURE_SOURCES[j].key); }
        break;
      }
    }
    return out;
  }

  /**
   * The closing slide of a deck already carries its own `lesson-credit` paragraph naming the
   * pictures, so that page only adds what it does not already say: the banner.
   */
  function slideCredits(slide, html) {
    var body = String(html || '');
    var keys = pictureSources(slide, body);
    if (/lesson-credit/.test(body)) {
      keys = keys.filter(function (k) { return k === 'gemini'; });
    }
    if (!keys.length) return '';
    var labels = keys.map(function (k) {
      var pair = SOURCE_LABELS[k];
      return esc(L(pair[0], pair[1]));
    }).join(' · ');
    return '<footer class="ls-credit"><span class="ls-credit__h">' + esc(L('sources', 'Sources')) +
      '</span><span class="ls-credit__v">' + labels + '</span></footer>';
  }

  // A banner is decoration. If the artwork is not deployed the figure is dropped, so a deck that
  // names a banner the site does not have still renders as a clean slide.
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('error', function (event) {
      var img = event.target;
      if (img && img.tagName === 'IMG' && img.hasAttribute('data-slide-banner') && img.parentNode) {
        img.parentNode.remove();
      }
    }, true);
  }

  /**
   * Opening "lesson overview" card (description, goals, and for teachers materials / assessment / homework),
   * built only from fields the lesson already has. Returns '' when the lesson carries none of them.
   */
  function lessonOverview(meta, opts) {
    meta = meta || {}; opts = opts || {};
    var goals = Array.isArray(meta.objectives) ? meta.objectives.filter(function (g) { return String(g || '').trim(); }) : [];
    var desc = typeof meta.canDo === 'string' ? meta.canDo.trim() : '';
    if (!desc && !goals.length) return '';
    var out = '<section class="ls-intro">';
    if (desc) {
      out += '<h3 class="ls-intro__h">' + esc(L('description', 'Lesson description')) + '</h3><div class="ls-intro__box">' + esc(desc) +
        (meta.unit ? '<div class="ls-intro__unit">' + esc(String(meta.unit)) + '</div>' : '') + '</div>';
    }
    if (goals.length) {
      out += '<h3 class="ls-intro__h">' + esc(opts.teacher ? L('goalsTeacher', 'Your student will learn to:') : L('goalsStudent', 'In this lesson, you will:')) + '</h3><ul class="ls-intro__goals">' +
        goals.map(function (g) {
          var t = String(g).trim(), m = /^(\S+)(\s.*)?$/.exec(t);
          return '<li>' + (m ? '<strong>' + esc(m[1]) + '</strong>' + esc(m[2] || '') : esc(t)) + '</li>';
        }).join('') + '</ul>';
    }
    if (opts.teacher) {
      var tiles = [['materials', 'Materials', meta.materials], ['assessment', 'Assessment', meta.assessment], ['homework', 'Homework', meta.homework]]
        .filter(function (t) { return typeof t[2] === 'string' && t[2].trim(); });
      if (tiles.length) {
        out += '<div class="ls-intro__tiles">' + tiles.map(function (t) {
          return '<details class="ls-intro__tile"><summary>' + esc(L(t[0], t[1])) + '</summary><p>' + esc(t[2].trim()) + '</p></details>';
        }).join('') + '</div>';
      }
    }
    return out + '</section>';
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
    return '<nav class="ls-rail" aria-label="Lesson cards"><div class="ls-rail__head"><span>Lesson · ' + items.length + ' cards</span>' +
      '<span class="ls-rail__view" role="group" aria-label="View"><button type="button" data-rail-view="list" aria-label="List" aria-pressed="true">☰</button><button type="button" data-rail-view="grid" aria-label="Grid" aria-pressed="false">▦</button></span></div>' +
      '<ol>' + items.join('') + '</ol></nav>';
  }

  return {
    stageInfo: stageInfo, cleanTitle: cleanTitle, classify: classify,
    slideHeader: slideHeader, instruction: instruction, blockquote: blockquote, reading: reading, embed: embed, sources: sources, embedSrc: embedSrc, embedWatch: embedWatch,
    slideShell: slideShell, label: L, block: block, hasBlock: hasBlock, cardList: cardList, lessonOverview: lessonOverview, teacherNotes: teacherNotes, choiceCards: choiceCards, wheel: wheel, hydrate: hydrate, escapeHtml: esc,
    safeMediaSrc: safeMediaSrc, imageFigure: imageFigure, slideBanner: slideBanner,
    slideCredits: slideCredits, pictureSources: pictureSources
  };
}));
