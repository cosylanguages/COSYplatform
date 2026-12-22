/**
 * COSYplatform — the catalog's lesson view.
 *
 * A founder reading the catalog should not have to leave it to read a lesson, to see the homework
 * that belongs to it, or to fix a sentence. This panel opens on a roadmap row and shows the deck's
 * slides through the same renderer the lesson pages use, so what is previewed is what is taught.
 *
 * Editing is deliberately a *draft*: the deck a learner loads is a file in the repository, and a
 * browser cannot write it. Publish calls `publish_lesson_draft`, which writes the staff copy and the
 * learner body in one transaction, so an edit reaches everyone who opens the lesson; Save draft writes
 * the staff copy alone, and Download hands back the XML to commit.
 */
(function (global) {
  'use strict';

  var HOMEWORK = /homework|devoirs?|hausaufgabe|compiti|домашн|εργασί|domácí|tarefa/i;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /** The week a deck belongs to: `en-a1-w3-l2-…` and `fr-a1-w3-hw-…` are both `w3`. */
  function weekOf(path) {
    var match = /-(w\d+)-/.exec(String(path || ''));
    return match ? match[1] : '';
  }

  /**
   * The homework decks that belong to a lesson: the same week's `-hw-` decks (or the ones a roadmap
   * files under a homework unit), and the whole course's set when the week has none.
   */
  function homeworkLessons(roadmap, lessonFile) {
    var sequence = roadmap && Array.isArray(roadmap.sequence) ? roadmap.sequence : [];
    var rows = sequence.filter(function (item) {
      if (!item || typeof item.lessonFile !== 'string' || !item.lessonFile.trim()) return false;
      return HOMEWORK.test(item.unit || '') || /-hw-/.test(item.lessonFile);
    }).map(function (item) {
      return { title: item.title || '', lessonFile: item.lessonFile, unit: item.unit || '', lessonNumber: item.lessonNumber };
    });
    var week = weekOf(lessonFile);
    var sameWeek = week ? rows.filter(function (row) { return weekOf(row.lessonFile) === week; }) : [];
    return sameWeek.length ? sameWeek : rows;
  }

  function parseDeck(text) {
    var doc = new DOMParser().parseFromString(String(text || ''), 'application/xml');
    if (!doc || doc.getElementsByTagName('parsererror').length) {
      throw new Error('This lesson is not valid XML.');
    }
    return doc;
  }

  function slideNodes(doc) {
    return Array.prototype.slice.call(doc.getElementsByTagName('cosy-slide'));
  }

  function slideMeta(node) {
    return {
      title: node.getAttribute('title') || '',
      stage: node.getAttribute('stage') || '',
      banner: node.getAttribute('banner') || ''
    };
  }

  // Inline emphasis a lesson uses inside a sentence. A list item is a line of its own. Everything
  // else inside a block is markup the editor does not carry, and the field says so instead of
  // silently dropping it.
  var INLINE = { strong: 'strong', b: 'strong', em: 'em', i: 'em' };
  var LIST = { li: true };

  function normaliseLines(text) {
    return String(text == null ? '' : text)
      .split('\n')
      .map(function (line) { return line.replace(/[^\S\n]+/g, ' ').trim(); })
      .filter(Boolean)
      .join('\n');
  }

  /** The blocks of a slide: its direct element children, the units a learner reads. */
  function blocksOf(slide) {
    return Array.prototype.filter.call(slide.childNodes, function (node) { return node.nodeType === 1; });
  }

  function inlineMark(node, state, insideInline) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (child) {
      if (child.nodeType === 3) { out += String(child.nodeValue || '').replace(/[^\S\n]+/g, ' '); return; }
      if (child.nodeType !== 1) return;
      var tag = String(child.tagName || '').toLowerCase();
      if (tag === 'cosy-gap') { out += '______'; return; }
      var kind = INLINE[tag];
      var inner = inlineMark(child, state, insideInline || Boolean(kind));
      if (LIST[tag]) { out += '\n' + inner.trim(); return; }
      if (!kind) { state.lossy = true; out += inner; return; }
      // Two markers inside one another cannot be written as text without ambiguity, so a nested
      // emphasis is reported rather than guessed at: the words survive, the inner mark does not.
      if (insideInline) { state.lossy = true; out += inner; return; }
      out += (kind === 'strong' ? '**' : '*') + inner + (kind === 'strong' ? '**' : '*');
    });
    return out;
  }

  /**
   * One editable field per block: its words, with emphasis written `**bold**` / `_italic_`. A block
   * that holds markup the editor cannot carry (a link, a span) is reported as lossy so the panel can
   * say so rather than quietly flatten it.
   */
  function blockFields(slide) {
    return blocksOf(slide).map(function (block) {
      var state = { lossy: false };
      var value = normaliseLines(inlineMark(block, state));
      return {
        block: block,
        tag: String(block.tagName || '').toLowerCase(),
        value: value,
        lossy: state.lossy
      };
    });
  }

  // A blank is written `______` in a field and is a `<cosy-gap/>` in the deck: the editor has to
  // carry it in both directions or the first save would turn the learner's box into underscores.
  var GAP_TOKEN = /_{4,}/;

  function inlineChildren(doc, target, text) {
    var pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|_{4,})/g;
    var last = 0, match;
    while ((match = pattern.exec(text))) {
      if (match.index > last) target.appendChild(doc.createTextNode(text.slice(last, match.index)));
      var token = match[0];
      if (GAP_TOKEN.test(token)) {
        target.appendChild(doc.createElement('cosy-gap'));
        last = match.index + token.length;
        continue;
      }
      var strongToken = token.slice(0, 2) === '**';
      var element = doc.createElement(strongToken ? 'strong' : 'em');
      element.textContent = strongToken ? token.slice(2, -2) : token.slice(1, -1);
      target.appendChild(element);
      last = match.index + token.length;
    }
    if (last < text.length) target.appendChild(doc.createTextNode(text.slice(last)));
  }

  /**
   * Write a field back into its block: `**bold**` and `_italic_` become elements again, and one line
   * becomes one `<li>` inside a list, so a list stays a list.
   */
  function writeBlock(doc, block, value) {
    while (block.firstChild) block.removeChild(block.firstChild);
    var text = String(value == null ? '' : value);
    var tag = String(block.tagName || '').toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      text.split('\n').map(function (line) { return line.trim(); }).filter(Boolean).forEach(function (line) {
        var item = doc.createElement('li');
        inlineChildren(doc, item, line);
        block.appendChild(item);
      });
      return;
    }
    normaliseLines(text).split('\n').filter(Boolean).forEach(function (line, index) {
      if (index) block.appendChild(doc.createTextNode('\n'));
      inlineChildren(doc, block, line);
    });
  }

  function serialize(doc) {
    var text = new XMLSerializer().serializeToString(doc);
    return text.indexOf('<?xml') === 0 ? text : '<?xml version="1.0" encoding="UTF-8"?>\n' + text;
  }

  function previewHtml(node, index, total, opts) {
    opts = opts || {};
    var body = '';
    if (opts.renderer && typeof opts.renderer.render === 'function') {
      body = opts.renderer.render(node, {
        mode: 'student',
        escapeHtml: opts.escapeHtml || esc,
        lessonText: opts.lessonText || function (key, fallback) { return fallback == null ? key : fallback; }
      }, 'clv' + index);
    }
    if (opts.skin && typeof opts.skin.slideShell === 'function') {
      return opts.skin.slideShell(slideMeta(node), index, total, body, {});
    }
    return '<article class="ls-slide"><div class="ls-body">' + body + '</div></article>';
  }

  function mount(options) {
    options = options || {};
    var host = options.root || document.body;
    var lessons = options.lessons || global.CosyLessons;
    var translate = options.translate || function (key, fallback) { return fallback == null ? key : fallback; };
    var t = function (key, fallback) { return translate(key, fallback); };
    var role = options.role || 'teacher';
    var canEdit = role === 'founder' || role === 'teacher';

    var state = {
      open: false,
      tab: 'slides',
      path: '',
      title: '',
      doc: null,
      slides: [],
      index: 0,
      homework: [],
      dirty: false,
      status: ''
    };

    var panel = document.createElement('div');
    panel.className = 'clv-backdrop';
    panel.hidden = true;
    panel.innerHTML = '<section class="clv-panel" role="dialog" aria-modal="true" aria-label="Lesson"></section>';
    host.appendChild(panel);
    var box = panel.firstChild;

    function close() {
      state.open = false;
      panel.hidden = true;
      box.innerHTML = '';
      if (typeof options.onClose === 'function') options.onClose();
    }

    async function load(lessonPath, title) {
      state.path = lessonPath;
      state.title = title || '';
      state.index = 0;
      state.dirty = false;
      state.status = '';
      state.tab = 'slides';
      state.homework = homeworkLessons(options.roadmap, lessonPath);
      panel.hidden = false;
      state.open = true;
      box.innerHTML = '<div class="clv-loading">' + esc(t('catalog.lesson.loading', 'Loading the lesson…')) + '</div>';
      try {
        var text = await lessons.loadLessonContent(lessonPath, role);
        state.doc = parseDeck(text);
        state.slides = slideNodes(state.doc);
        if (!state.slides.length) throw new Error('This lesson carries no slides.');
        render();
      } catch (error) {
        box.innerHTML = '<header class="clv-head"><div><p class="clv-eyebrow">' + esc(t('catalog.lesson.eyebrow', 'Lesson')) +
          '</p><h2>' + esc(state.title) + '</h2><p class="clv-path">' + esc(lessonPath) + '</p></div>' +
          '<button type="button" class="clv-close" aria-label="Close">×</button></header>' +
          '<div class="clv-body"><p class="clv-error">' + esc(error && error.message ? error.message : String(error)) + '</p></div>';
        bindChrome();
      }
    }

    function bindChrome() {
      var closeBtn = box.querySelector('.clv-close');
      if (closeBtn) closeBtn.addEventListener('click', close);
    }

    function render() {
      var total = state.slides.length;
      var slide = state.slides[state.index];
      var tabs = [
        ['slides', t('catalog.lesson.tabSlides', 'Slides')],
        ['homework', t('catalog.lesson.tabHomework', 'Homework') + (state.homework.length ? ' (' + state.homework.length + ')' : '')]
      ];
      if (canEdit) tabs.push(['edit', t('catalog.lesson.tabEdit', 'Edit')]);

      var head = '<header class="clv-head"><div><p class="clv-eyebrow">' + esc(t('catalog.lesson.eyebrow', 'Lesson')) + '</p>' +
        '<h2>' + esc(state.title || (slideMeta(slide).title)) + '</h2>' +
        '<p class="clv-path">' + esc(state.path) + '</p></div>' +
        '<button type="button" class="clv-close" aria-label="Close">×</button></header>';

      var nav = '<nav class="clv-tabs" role="tablist">' + tabs.map(function (row) {
        return '<button type="button" role="tab" class="clv-tab" data-tab="' + row[0] + '" aria-selected="' +
          (state.tab === row[0] ? 'true' : 'false') + '">' + esc(row[1]) + '</button>';
      }).join('') + '</nav>';

      var body = '';
      if (state.tab === 'homework') body = homeworkHtml();
      else if (state.tab === 'edit') body = editHtml(slide);
      else body = '<div class="clv-stage">' + previewHtml(slide, state.index, total, {
        skin: global.CosyLessonSkin,
        renderer: global.CosyLessonRenderXml,
        escapeHtml: options.escapeHtml
      }) + '</div>';

      var foot = state.tab === 'slides'
        ? '<footer class="clv-foot"><button type="button" class="clv-step" data-step="-1"' + (state.index === 0 ? ' disabled' : '') + '>‹</button>' +
          '<span class="clv-count">' + (state.index + 1) + ' / ' + total + '</span>' +
          '<button type="button" class="clv-step" data-step="1"' + (state.index === total - 1 ? ' disabled' : '') + '>›</button></footer>'
        : '';

      box.innerHTML = head + nav + '<div class="clv-body">' + body + '</div>' + foot;
      bind();
      if (state.tab === 'slides' && global.CosyLessonMatch && typeof global.CosyLessonMatch.bind === 'function') {
        try { global.CosyLessonMatch.bind(box); } catch (error) { /* a preview that cannot bind still reads */ }
      }
    }

    function homeworkHtml() {
      if (!state.homework.length) {
        return '<p class="clv-empty">' + esc(t('catalog.lesson.noHomework', 'This course lists no homework deck for this week.')) + '</p>';
      }
      return '<p class="clv-hint">' + esc(t('catalog.lesson.homeworkHint', 'The homework decks of this week, opened here rather than on another page.')) + '</p>' +
        '<ul class="clv-list">' + state.homework.map(function (row) {
          return '<li><button type="button" class="clv-open" data-homework="' + esc(row.lessonFile) + '" data-title="' + esc(row.title) + '">' +
            '<span class="clv-list-title">' + esc(row.title) + '</span><span class="clv-list-path">' + esc(row.lessonFile) + '</span></button></li>';
        }).join('') + '</ul>';
    }

    function editHtml(slide) {
      if (!slide) return '<p class="clv-empty">' + esc(t('catalog.lesson.noSlide', 'There is no slide to edit.')) + '</p>';
      var fields = blockFields(slide);
      var rows = fields.map(function (field, index) {
        // A task carries its answers in attributes; writing a text field back over it would delete
        // them. Those blocks are shown and not offered for editing.
        if (field.lossy) {
          return '<div class="clv-field"><span class="clv-field-tag">' + esc(field.tag) + ' · ' +
            esc(t('catalog.lesson.lossyTag', 'an exercise or a link — edit it in the Studio')) + '</span>' +
            '<p class="clv-readonly">' + esc(field.value) + '</p></div>';
        }
        return '<label class="clv-field"><span class="clv-field-tag">' + esc(field.tag) + '</span>' +
          '<textarea data-block="' + index + '" rows="' + (field.value.length > 90 ? 3 : 2) + '">' + esc(field.value) + '</textarea></label>';
      }).join('');
      return '<p class="clv-hint">' + esc(t('catalog.lesson.editHint', 'The words of this slide, one field per block. **bold** and *italic* keep their emphasis; pictures, answers and the layout stay as they are.')) + '</p>' +
        '<label class="clv-field"><span class="clv-field-tag">' + esc(t('catalog.lesson.slideTitle', 'Slide title')) + '</span>' +
        '<input data-slide-title type="text" value="' + esc(slideMeta(slide).title) + '"></label>' +
        rows +
        '<div class="clv-actions">' +
        '<button type="button" class="clv-primary" data-publish>' + esc(t('catalog.lesson.publish', 'Publish')) + '</button>' +
        '<button type="button" class="clv-secondary" data-save>' + esc(t('catalog.lesson.save', 'Save draft')) + '</button>' +
        '<button type="button" class="clv-secondary" data-download>' + esc(t('catalog.lesson.download', 'Download XML')) + '</button>' +
        '<button type="button" class="clv-secondary" data-add-paragraph>' + esc(t('catalog.lesson.addParagraph', 'Add a paragraph')) + '</button>' +
        '</div>' +
        '<p class="clv-note">' + esc(t('catalog.lesson.publishNote',
          'Publish replaces the deck for everyone who opens this lesson. Save draft keeps the change for staff only; Download gives you the file to commit.')) + '</p>' +
        (state.status ? '<p class="clv-status" role="status">' + esc(state.status) + '</p>' : '');
    }

    function collectEdits() {
      var slide = state.slides[state.index];
      var fields = blockFields(slide);
      Array.prototype.forEach.call(box.querySelectorAll('[data-block]'), function (input) {
        var field = fields[Number(input.getAttribute('data-block'))];
        if (!field) return;
        var next = normaliseLines(input.value);
        if (next && next !== field.value) writeBlock(state.doc, field.block, next);
      });
      var titleInput = box.querySelector('[data-slide-title]');
      if (titleInput) slide.setAttribute('title', titleInput.value.trim());
      state.dirty = true;
    }

    function bind() {
      bindChrome();
      Array.prototype.forEach.call(box.querySelectorAll('[data-tab]'), function (button) {
        button.addEventListener('click', function () {
          state.tab = button.getAttribute('data-tab');
          render();
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-step]'), function (button) {
        button.addEventListener('click', function () {
          var next = state.index + Number(button.getAttribute('data-step'));
          if (next < 0 || next >= state.slides.length) return;
          state.index = next;
          render();
        });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-homework]'), function (button) {
        button.addEventListener('click', function () {
          load(button.getAttribute('data-homework'), button.getAttribute('data-title'));
        });
      });
      var addParagraph = box.querySelector('[data-add-paragraph]');
      if (addParagraph) {
        addParagraph.addEventListener('click', function () {
          collectEdits();
          var slide = state.slides[state.index];
          var paragraph = state.doc.createElement('cosy-text');
          paragraph.textContent = t('catalog.lesson.newParagraph', 'New line');
          slide.appendChild(paragraph);
          state.status = '';
          render();
        });
      }
      var publish = box.querySelector('[data-publish]');
      if (publish) {
        publish.addEventListener('click', async function () {
          collectEdits();
          var xml = serialize(state.doc);
          var root = state.doc.documentElement || {};
          publish.disabled = true;
          try {
            if (typeof lessons.publishLesson !== 'function') {
              throw new Error(t('catalog.lesson.publishUnavailable', 'Publishing needs a page reload.'));
            }
            await lessons.publishLesson({
              lesson_id: state.path,
              body: xml,
              language: root.getAttribute ? root.getAttribute('language') : null,
              level: root.getAttribute ? root.getAttribute('level') : null
            });
            state.status = t('catalog.lesson.published', 'Published. This is now the lesson everyone opens.');
            state.published = true;
          } catch (error) {
            state.status = t('catalog.lesson.publishFailed', 'Could not publish: ') + (error && error.message ? error.message : String(error));
          }
          publish.disabled = false;
          render();
        });
      }
      var save = box.querySelector('[data-save]');
      if (save) {
        save.addEventListener('click', async function () {
          collectEdits();
          var xml = serialize(state.doc);
          save.disabled = true;
          try {
            await lessons.saveLessonToSupabase({ lesson_id: state.path, xml_content: xml });
            state.status = t('catalog.lesson.saved', 'Saved as a draft override.');
          } catch (error) {
            state.status = t('catalog.lesson.saveFailed', 'Could not save: ') + (error && error.message ? error.message : String(error));
          }
          save.disabled = false;
          render();
        });
      }
      var download = box.querySelector('[data-download]');
      if (download) {
        download.addEventListener('click', function () {
          collectEdits();
          var xml = serialize(state.doc);
          var name = String(state.path).split('/').pop() || 'lesson.xml';
          var url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
          var link = document.createElement('a');
          link.href = url;
          link.download = name;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        });
      }
    }

    document.addEventListener('keydown', function (event) {
      if (!state.open) return;
      if (event.key === 'Escape') close();
      if (state.tab !== 'slides') return;
      if (event.key === 'ArrowRight' && state.index < state.slides.length - 1) { state.index += 1; render(); }
      if (event.key === 'ArrowLeft' && state.index > 0) { state.index -= 1; render(); }
    });

    return {
      open: load,
      close: close,
      state: state,
      element: panel
    };
  }

  global.CosyCatalogLessonView = {
    mount: mount,
    homeworkLessons: homeworkLessons,
    weekOf: weekOf,
    parseDeck: parseDeck,
    slideNodes: slideNodes,
    slideMeta: slideMeta,
    blocksOf: blocksOf,
    blockFields: blockFields,
    writeBlock: writeBlock,
    serialize: serialize,
    previewHtml: previewHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
