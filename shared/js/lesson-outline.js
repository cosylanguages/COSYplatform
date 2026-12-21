/**
 * COSYplatform - the lesson rail.
 *
 * A lesson is three things a teacher checks before the class: the deck itself, the homework the
 * deck produces, and the material the deck points at (the manual pages, the words, the pictures).
 * The rail shows one of them at a time, listed the way a lesson player lists cards, so a teacher
 * can jump to card 7 or open the page behind a grammar point without leaving the lesson.
 *
 *   CosyLessonOutline.model({ deck, meta })      -> { cards, homework, materials, counts }
 *   CosyLessonOutline.renderRail({ model, tab, grid, currentIdx, t })
 *
 * `deck` is the JSON deck shape, or `<cosy-lesson>` XML body text; `CosyXmlDeck` normalises the
 * second one. `t(key, params, fallback)` is the page's translator, so this module carries no copy.
 * The rail emits `data-lo-tab`, `data-lo-grid`, `data-lo-card`, `data-lo-prev` and `data-lo-next`
 * attributes; the page owns what those do.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyLessonOutline = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var TABS = ['lesson', 'homework', 'materials'];

  function str(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function tOf(t, key, fallback, params) {
    if (typeof t === 'function') {
      var value = t(key, params || {}, fallback);
      if (value && value !== key) return value;
    }
    return String(fallback || key).replace(/\{(\w+)\}/g, function (m, name) {
      return params && params[name] != null ? params[name] : m;
    });
  }

  function skin() {
    return (root && root.CosyLessonSkin) || null;
  }

  function stageOf(stage) {
    var module = skin();
    if (module && typeof module.stageInfo === 'function') return module.stageInfo(stage);
    return { icon: '\u2022', label: str(stage).replace(/-/g, ' ') };
  }

  function titleOf(title) {
    var module = skin();
    if (module && typeof module.cleanTitle === 'function') return module.cleanTitle(title);
    return String(title || '').replace(/^\s*\d+\s*[.)]\s*/, '').trim();
  }

  /**
   * A card's length, when the deck declares one. The pages normalise a slide into `duration`
   * (defaulted) plus `durationLabel` (declared only), so a normalised slide is read from the label
   * and a raw deck from its own `duration` — otherwise every card of a deck that declares nothing
   * would print the page's default as a real number.
   */
  function minutesOf(slide) {
    if (!slide) return 0;
    var raw = Object.prototype.hasOwnProperty.call(slide, 'durationLabel') ? slide.durationLabel : slide.duration;
    var seconds = Number(raw || 0);
    return seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
  }

  /** `dependent-prepositions-noun-preposition` -> `Dependent prepositions noun preposition`. */
  function humanise(slug) {
    var words = str(slug).replace(/[-_]+/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    var first = words[0].charAt(0).toUpperCase() + words[0].slice(1);
    return [first].concat(words.slice(1)).join(' ');
  }

  function deckOf(input) {
    var source = input || {};
    if (source.deck && typeof source.deck === 'object') return source.deck;
    var text = str(source.text);
    var adapter = root && root.CosyXmlDeck;
    if (text && adapter && typeof adapter.fromXml === 'function' && adapter.isXml(text)) {
      try {
        return adapter.fromXml(text);
      } catch (err) {
        return null;
      }
    }
    return null;
  }

  function cardsOf(deck) {
    var slides = Array.isArray(deck && deck.slides) ? deck.slides : [];
    return slides.map(function (slide, index) {
      var info = stageOf(slide.stage);
      return {
        index: index,
        id: str(slide.id) || 'slide-' + (index + 1),
        title: titleOf(slide.title) || info.label,
        stage: str(slide.stage),
        stageLabel: info.label,
        icon: info.icon,
        minutes: minutesOf(slide)
      };
    });
  }

  /**
   * The manual pages the deck cites. A JSON deck names them in `links.grammar`
   * (`topic_id` + `manual_url`), an XML deck links them with `cosy-link`, and a `grammar-focus`
   * element names the same id again — the three are one list, deduped by url.
   */
  function grammarOf(deck) {
    var out = [];
    var seen = {};
    var focus = {};
    var slides = Array.isArray(deck && deck.slides) ? deck.slides : [];

    slides.forEach(function (slide) {
      (slide.elements || []).forEach(function (el) {
        if (el && el.type === 'grammar-focus' && el.grammarId) {
          focus[el.grammarId] = str(el.title);
        }
      });
    });

    function add(id, url, title) {
      var key = url || id || title;
      if (!key || seen[key]) return;
      seen[key] = true;
      // The id is a second key for the same page, so a `grammar-focus` element naming it again
      // does not add a duplicate row.
      if (id) seen[id] = true;
      out.push({ id: id, url: url, title: title || humanise(id) || url });
    }

    var links = (deck && deck.links && deck.links.grammar) || [];
    (Array.isArray(links) ? links : []).forEach(function (item) {
      if (!item) return;
      if (typeof item === 'string') {
        add(item, manualUrl(item), focus[item]);
        return;
      }
      var id = str(item.topic_id) || str(item.id);
      var url = str(item.manual_url) || str(item.url) || manualUrl(id);
      add(id, url, str(item.title) || focus[id]);
    });

    Object.keys(focus).forEach(function (id) {
      if (seen[id] || seen[manualUrl(id)]) return;
      add(id, manualUrl(id), focus[id]);
    });

    return out;
  }

  function manualUrl(id) {
    var module = root && root.CosyGrammarFocus;
    if (module && typeof module.manualUrl === 'function') return module.manualUrl(id) || '';
    return '';
  }

  /** The words the deck teaches: the vocabulary panels first, then the deck's own word list. */
  function wordsOf(deck) {
    var out = [];
    var seen = {};
    var slides = Array.isArray(deck && deck.slides) ? deck.slides : [];

    function add(word, pos, definition) {
      var clean = str(word);
      var key = clean.toLowerCase();
      if (!clean || seen[key]) return;
      seen[key] = true;
      out.push({ word: clean, pos: str(pos), definition: str(definition) });
    }

    slides.forEach(function (slide) {
      (slide.elements || []).forEach(function (el) {
        if (!el || el.type !== 'vocabulary') return;
        if (Array.isArray(el.items) && el.items.length) {
          el.items.forEach(function (item) { if (item) add(item.word, item.pos, item.definition); });
        } else if (str(el.content)) {
          str(el.content).split(/\n+/).forEach(function (line) { add(line, '', ''); });
        }
      });
    });

    var list = (deck && deck.links && deck.links.vocabulary) || [];
    (Array.isArray(list) ? list : []).forEach(function (word) { add(word, '', ''); });

    return out;
  }

  /** Banners, pictures and embeds: the files a teacher checks before the lesson renders. */
  function mediaOf(deck) {
    var out = [];
    var seen = {};
    var slides = Array.isArray(deck && deck.slides) ? deck.slides : [];

    function add(kind, src, label) {
      var path = str(src);
      if (!path || seen[path]) return;
      seen[path] = true;
      out.push({ kind: kind, src: path, label: str(label) });
    }

    slides.forEach(function (slide) {
      if (slide.banner) add('banner', slide.banner, titleOf(slide.title));
      (slide.elements || []).forEach(function (el) {
        if (!el) return;
        if (el.type === 'image') add('image', el.src, el.alt || titleOf(slide.title));
        if (el.type === 'embed') add('embed', el.url || (el.provider && el.id ? el.provider + ':' + el.id : ''), el.content || el.provider);
        if (el.type === 'match' && Array.isArray(el.items)) {
          el.items.forEach(function (item) { if (item) add('image', item.src, item.answer || el.content); });
        }
      });
    });

    return out;
  }

  /**
   * The five homework tasks, summarised. `CosyHomeworkModel.build` is the one definition of what a
   * lesson's homework is; the rail only counts what it produced, so the two cannot disagree.
   */
  function homeworkOf(deck, meta) {
    var module = root && root.CosyHomeworkModel;
    var build = module && (module.build || module.buildHomework);
    if (typeof build !== 'function' || !deck) return null;
    var built;
    try {
      built = build(deck, meta || {});
    } catch (err) {
      return null;
    }
    var sections = (built.sections || []).map(function (section) {
      var count = 0;
      var unit = 'items';
      if (section.id === 'speaking' || section.id === 'writing') {
        count = (section.tasks || []).length;
        unit = 'tasks';
      } else if (section.id === 'listening') {
        count = (section.questions || []).length;
        unit = count ? 'questions' : 'script';
      } else if (section.id === 'grammar') {
        count = (section.questions || []).length;
        unit = 'questions';
      } else if (section.id === 'vocabulary') {
        count = (section.gaps || []).length;
        unit = count ? 'gaps' : 'words';
        if (!count) count = (section.words || []).length;
      }
      return { id: section.id, titleKey: section.titleKey, count: count, unit: unit };
    });
    return {
      sections: sections,
      note: str(built.lesson && built.lesson.homework),
      reading: Boolean(built.reading)
    };
  }

  function model(input) {
    var deck = deckOf(input);
    var meta = (input && input.meta) || {};
    var cards = cardsOf(deck);
    var homework = homeworkOf(deck, meta);
    var materials = {
      grammar: grammarOf(deck),
      words: wordsOf(deck),
      media: mediaOf(deck)
    };
    return {
      deck: deck,
      cards: cards,
      homework: homework,
      materials: materials,
      counts: {
        cards: cards.length,
        homework: homework ? homework.sections.length : 0,
        materials: materials.grammar.length + materials.words.length + materials.media.length
      }
    };
  }

  // The tab names the panel; the header under it prints the count, so the three labels fit a
  // 270 px rail without an ellipsis.
  function tabButton(tab, active, t) {
    var icons = { lesson: '\uD83D\uDCD6', homework: '\uD83D\uDCDD', materials: '\uD83D\uDD17' };
    var labels = {
      lesson: tOf(t, 'teacher.outline.tabLesson', 'Lesson'),
      homework: tOf(t, 'teacher.outline.tabHomework', 'Homework'),
      materials: tOf(t, 'teacher.outline.tabMaterials', 'Materials')
    };
    return '<button type="button" class="lo-tab' + (active ? ' is-active' : '') + '"' +
      ' role="tab" aria-selected="' + (active ? 'true' : 'false') + '"' +
      ' data-lo-tab="' + esc(tab) + '">' +
      '<span class="lo-tab__icon" aria-hidden="true">' + icons[tab] + '</span>' +
      '<span class="lo-tab__label">' + esc(labels[tab]) + '</span>' +
      '</button>';
  }

  function lessonPanel(model, currentIdx, grid, t) {
    var cards = model.cards || [];
    if (!cards.length) return '';
    if (grid) {
      return '<div class="lo-grid" role="tabpanel">' + cards.map(function (card) {
        return '<button type="button" class="lo-cell' + (card.index === currentIdx ? ' is-active' : '') + '"' +
          ' data-lo-card="' + card.index + '" title="' + esc(card.stageLabel) + '">' +
          '<span class="lo-cell__index">' + (card.index + 1) + '</span>' +
          '<span class="lo-cell__icon" aria-hidden="true">' + card.icon + '</span>' +
          '<span class="lo-cell__name">' + esc(card.title) + '</span>' +
          (card.minutes ? '<span class="lo-cell__time">' + esc(tOf(t, 'teacher.outline.minutes', '{n} min', { n: card.minutes })) + '</span>' : '') +
          '</button>';
      }).join('') + '</div>';
    }
    return '<ol class="section-list" role="tabpanel">' + cards.map(function (card) {
      return '<li class="section-row' + (card.index === currentIdx ? ' is-active' : '') + '"' +
        ' data-lo-card="' + card.index + '" tabindex="0"' +
        ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}">' +
        '<span class="section-index">' + (card.index + 1) + '</span>' +
        '<span class="section-icon" aria-hidden="true">' + card.icon + '</span>' +
        '<span class="section-name" title="' + esc(card.stageLabel) + '">' + esc(card.title) + '</span>' +
        (card.minutes ? '<span class="section-time">' + esc(tOf(t, 'teacher.outline.minutes', '{n} min', { n: card.minutes })) + '</span>' : '') +
        '</li>';
    }).join('') + '</ol>';
  }

  function homeworkPanel(model, pageHref, t) {
    var homework = model.homework;
    if (!homework) {
      return '<p class="lo-empty">' + esc(tOf(t, 'teacher.outline.noHomework', 'This deck has no homework model.')) + '</p>';
    }
    var rows = homework.sections.map(function (section) {
      var title = tOf(t, section.titleKey, humanise(String(section.titleKey || '').replace(/^homework\./, '')));
      var meta = section.unit === 'script'
        ? tOf(t, 'teacher.outline.scriptOnly', 'script')
        : tOf(t, 'teacher.outline.items', '{n} items', { n: section.count });
      return '<li class="lo-item">' +
        '<span class="lo-item__name">' + esc(title) + '</span>' +
        '<span class="lo-item__meta">' + esc(meta) + '</span>' +
        '</li>';
    }).join('');
    return '<div class="lo-panel" role="tabpanel">' +
      '<p class="lo-lead">' + esc(tOf(t, 'teacher.outline.homeworkLead', 'The homework page builds these five tasks from this deck.')) + '</p>' +
      '<ul class="lo-list">' + rows + '</ul>' +
      (homework.note ? '<p class="lo-note">' + esc(homework.note) + '</p>' : '') +
      (pageHref ? '<a class="lo-action" href="' + esc(pageHref) + '">' + esc(tOf(t, 'teacher.outline.openHomework', 'Open the homework page')) + '</a>' : '') +
      '</div>';
  }

  function materialsPanel(model, t) {
    var materials = model.materials;
    var html = '<div class="lo-panel" role="tabpanel">' +
      '<p class="lo-lead">' + esc(tOf(t, 'teacher.outline.materialsLead', 'Everything this deck points at.')) + '</p>';

    html += '<h4 class="lo-group">' + esc(tOf(t, 'teacher.outline.grammar', 'Grammar pages')) + '</h4>';
    if (materials.grammar.length) {
      html += '<ul class="lo-list">' + materials.grammar.map(function (item) {
        var label = esc(item.title);
        return '<li class="lo-item">' + (item.url
          ? '<a class="lo-link" href="' + esc(item.url) + '" target="_blank" rel="noopener">' + label + '</a>'
          : '<span>' + label + '</span>') + '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="lo-empty">' + esc(tOf(t, 'teacher.outline.noGrammar', 'This lesson cites no manual page.')) + '</p>';
    }

    html += '<h4 class="lo-group">' + esc(tOf(t, 'teacher.outline.words', 'Words')) + '</h4>';
    if (materials.words.length) {
      html += '<ul class="lo-words">' + materials.words.map(function (item) {
        return '<li class="lo-word"><strong>' + esc(item.word) + '</strong>' +
          (item.pos ? ' <span class="lo-word__pos">' + esc(item.pos) + '</span>' : '') +
          (item.definition ? ' \u2014 <span class="lo-word__def">' + esc(item.definition) + '</span>' : '') +
          '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="lo-empty">' + esc(tOf(t, 'teacher.outline.noWords', 'This lesson lists no words.')) + '</p>';
    }

    html += '<h4 class="lo-group">' + esc(tOf(t, 'teacher.outline.media', 'Media')) + '</h4>';
    if (materials.media.length) {
      html += '<ul class="lo-list">' + materials.media.map(function (item) {
        return '<li class="lo-item lo-item--media">' +
          '<span class="lo-item__kind">' + esc(item.kind) + '</span>' +
          '<span class="lo-item__name" title="' + esc(item.src) + '">' + esc(item.label || item.src.split('/').pop()) + '</span>' +
          '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="lo-empty">' + esc(tOf(t, 'teacher.outline.noMedia', 'This lesson loads no pictures or media.')) + '</p>';
    }

    return html + '</div>';
  }

  function headerFor(tab, model, t, grid) {
    var labels = {
      lesson: tOf(t, 'teacher.outline.title', 'Lesson'),
      homework: tOf(t, 'teacher.outline.tabHomework', 'Homework'),
      materials: tOf(t, 'teacher.outline.tabMaterials', 'Materials')
    };
    var counts = {
      lesson: tOf(t, 'teacher.outline.cards', '{n} cards', { n: model.counts.cards }),
      homework: tOf(t, 'teacher.outline.items', '{n} items', { n: model.counts.homework }),
      materials: tOf(t, 'teacher.outline.items', '{n} items', { n: model.counts.materials })
    };
    // The grid toggle and the arrows belong to the card list, so they sit on the header row
    // rather than in the tab bar: three tab labels need the whole width of a 270 px rail.
    var toggleLabel = grid
      ? tOf(t, 'teacher.outline.list', 'List view')
      : tOf(t, 'teacher.outline.grid', 'Grid view');
    var arrows = tab === 'lesson'
      ? '<div class="lo-arrows">' +
        '<button type="button" class="slide-nav-btn lo-arrow" data-lo-prev aria-label="' + esc(tOf(t, 'teacher.outline.prev', 'Previous card')) + '">\u2190</button>' +
        '<button type="button" class="slide-nav-btn lo-arrow" data-lo-next aria-label="' + esc(tOf(t, 'teacher.outline.next', 'Next card')) + '">\u2192</button>' +
        '</div>'
      : '';
    var view = tab === 'lesson'
      ? '<button type="button" class="lo-view' + (grid ? ' is-on' : '') + '" data-lo-grid' +
        ' aria-pressed="' + (grid ? 'true' : 'false') + '" title="' + esc(toggleLabel) + '" aria-label="' + esc(toggleLabel) + '">' +
        (grid ? '\u2630' : '\u25A6') + '</button>'
      : '';
    return '<div class="sections-header">' +
      '<span class="sections-title">' + esc(labels[tab] || labels.lesson) +
      ' <span class="sections-count">\u00b7 ' + esc(counts[tab] || counts.lesson) + '</span></span>' +
      '<div class="lo-tools">' + view + arrows + '</div></div>';
  }

  function renderRail(options) {
    var opts = options || {};
    var model = opts.model || { cards: [], counts: { cards: 0, homework: 0, materials: 0 }, materials: { grammar: [], words: [], media: [] }, homework: null };
    var t = opts.t;
    var tab = TABS.indexOf(opts.tab) >= 0 ? opts.tab : 'lesson';
    var currentIdx = Number(opts.currentIdx) || 0;
    var grid = Boolean(opts.grid);

    var body;
    if (tab === 'homework') body = homeworkPanel(model, opts.homeworkHref || '', t);
    else if (tab === 'materials') body = materialsPanel(model, t);
    else body = lessonPanel(model, currentIdx, grid, t);

    return '<div class="lo">' +
      '<div class="lo-tabs" role="tablist">' +
      tabButton('lesson', tab === 'lesson', t) +
      tabButton('homework', tab === 'homework', t) +
      tabButton('materials', tab === 'materials', t) +
      '</div>' +
      headerFor(tab, model, t, grid) +
      body +
      '</div>';
  }

  return { model: model, renderRail: renderRail, TABS: TABS };
});
