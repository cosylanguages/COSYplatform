/**
 * COSYplatform - read a `<cosy-lesson>` deck as the object the homework model expects.
 *
 * `CosyHomeworkModel` was written against the JSON deck format: a deck is a list of slides, and each
 * slide is a list of typed elements (`{ type: 'test', content, options }`). The week decks and every
 * homework deck are XML, and the homework page only loaded `.json`, so it fell back to a stub deck
 * with no slides and asked the learner to "talk about <title>" — the page existed, the material did
 * not reach it.
 *
 * This module is that bridge and nothing else: it does not render, grade or save. Tags map to the
 * element type of the same content, so the model's extractors (vocabulary, reading, tests, error
 * pairs, corpus) see a homework deck exactly as they see a JSON one.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyXmlDeck = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var PARSER_ERROR = 'This lesson body is not well-formed XML.';

  function text(node) {
    return String((node && node.textContent) || '').replace(/\s+/g, ' ').trim();
  }

  function attr(node, name) {
    return (node && node.getAttribute && node.getAttribute(name)) || '';
  }

  function tagName(node) {
    // The classroom parses in XML mode, where `tagName` keeps the source case.
    return String((node && node.tagName) || '').toLowerCase();
  }

  function children(node) {
    return Array.prototype.slice.call((node && node.children) || []);
  }

  function byTag(node, name) {
    return children(node).filter(function (child) { return tagName(child) === name; });
  }

  function lines(node, name) {
    return byTag(node, name).map(text).filter(Boolean);
  }

  /** One XML element as one typed block. Unknown tags are dropped, as they render as nothing. */
  function element(node) {
    var tag = tagName(node);
    if (tag === 'cosy-instruction') return { type: 'instruction', content: text(node) };
    if (tag === 'p' || tag === 'h3' || tag === 'h4') return { type: 'paragraph', content: text(node) };
    if (tag === 'ul' || tag === 'ol') {
      return { type: 'list', content: byTag(node, 'li').map(text).filter(Boolean).join('\n') };
    }
    if (tag === 'cosy-blockquote') {
      return { type: 'blockquote', content: lines(node, 'cosy-line').join('\n') || text(node) };
    }
    if (tag === 'cosy-reading') {
      // The model reads a passage from a `blockquote`; a reading is the same thing in a paper card.
      var paragraphs = byTag(node, 'cosy-reading-line').map(text).filter(Boolean);
      return {
        type: 'blockquote',
        reading: true,
        title: attr(node, 'title'),
        content: paragraphs.join('\n') || text(node)
      };
    }
    if (tag === 'cosy-test') {
      var questions = byTag(node, 'cosy-test-question').map(function (question) {
        var options = byTag(question, 'cosy-test-item');
        return {
          question: text(byTag(question, 'cosy-test-question-text')[0]) || text(question),
          options: options.map(text).filter(Boolean),
          correct: options.map(function (item) { return attr(item, 'correct') === 'true'; }).indexOf(true)
        };
      }).filter(function (question) { return question.options.length > 1; });
      // The model reads one test per element, so a panel becomes one element per question.
      return questions.map(function (question) {
        return {
          type: 'test',
          content: question.question,
          options: question.options,
          correct: question.correct
        };
      });
    }
    if (tag === 'cosy-vocabulary') {
      return {
        type: 'vocabulary',
        title: attr(node, 'title'),
        items: byTag(node, 'cosy-vocabulary-item').map(function (item) {
          return {
            word: attr(item, 'word'),
            pos: attr(item, 'pos'),
            definition: attr(item, 'definition'),
            example: attr(item, 'example'),
            cosydictionary: attr(item, 'cosydictionary')
          };
        }).filter(function (item) { return item.word; })
      };
    }
    if (tag === 'cosy-table') {
      return {
        type: 'table',
        title: attr(node, 'caption'),
        content: attr(node, 'caption'),
        rows: byTag(node, 'cosy-table-row').map(function (row) {
          return byTag(row, 'cosy-table-cell').map(function (cell) {
            return attr(cell, 'gap') || text(cell);
          });
        })
      };
    }
    if (tag === 'cosy-match') {
      return {
        type: 'match',
        content: byTag(node, 'cosy-match-item').map(function (item) {
          return attr(item, 'answer');
        }).filter(Boolean).join('\n'),
        items: byTag(node, 'cosy-match-item').map(function (item) {
          return { src: attr(item, 'src'), alt: attr(item, 'alt'), answer: attr(item, 'answer') };
        })
      };
    }
    if (tag === 'cosy-pairs') {
      return {
        type: 'pairs',
        content: byTag(node, 'cosy-pair').map(function (pair) {
          return attr(pair, 'left') + ' — ' + attr(pair, 'right');
        }).join('\n'),
        items: byTag(node, 'cosy-pair').map(function (pair) {
          return { left: attr(pair, 'left'), right: attr(pair, 'right') };
        })
      };
    }
    if (tag === 'cosy-sort') {
      return {
        type: 'sort',
        content: byTag(node, 'cosy-sort-item').map(text).filter(Boolean).join('\n'),
        items: byTag(node, 'cosy-sort-item').map(function (item) {
          return { text: text(item), box: attr(item, 'box') };
        })
      };
    }
    if (tag === 'cosy-essay') {
      return { type: 'essay', content: text(byTag(node, 'cosy-essay-topic')[0]) || text(node) };
    }
    if (tag === 'cosy-record') {
      return { type: 'record', content: '', time: attr(node, 'time') };
    }
    if (tag === 'cosy-embed') {
      return {
        type: 'embed',
        content: attr(node, 'title'),
        provider: attr(node, 'provider'),
        id: attr(node, 'id'),
        url: attr(node, 'url')
      };
    }
    if (tag === 'cosy-link') {
      return { type: 'link', content: attr(node, 'label'), href: attr(node, 'href') };
    }
    return null;
  }

  /** Flatten a slide's elements; a panel that yields several blocks yields several elements. */
  function slideElements(node) {
    var out = [];
    children(node).forEach(function (child) {
      var mapped = element(child);
      if (!mapped) return;
      if (Array.isArray(mapped)) Array.prototype.push.apply(out, mapped);
      else out.push(mapped);
    });
    return out;
  }

  function isXml(body) {
    return typeof body === 'string' && body.replace(/^\uFEFF/, '').trimStart().charAt(0) === '<';
  }

  /**
   * `<cosy-lesson>` XML -> deck object. `links.vocabulary` is the deck's own word list, because that is
   * the first place the model looks and the XML carries the words on the slide.
   */
  function fromXml(body) {
    if (!isXml(body)) throw new Error('Not an XML lesson body.');
    var Parser = root && root.DOMParser;
    if (typeof Parser !== 'function') throw new Error('DOMParser is unavailable.');
    var doc = new Parser().parseFromString(body, 'application/xml');
    var error = doc.getElementsByTagName('parsererror')[0];
    if (error) throw new Error(PARSER_ERROR);
    var lesson = doc.documentElement;
    if (tagName(lesson) !== 'cosy-lesson') throw new Error('Not a <cosy-lesson> deck.');

    var slides = byTag(lesson, 'cosy-slide').map(function (slide, index) {
      return {
        id: attr(slide, 'id') || 'slide-' + (index + 1),
        title: attr(slide, 'title'),
        stage: attr(slide, 'stage'),
        duration: attr(slide, 'duration'),
        banner: attr(slide, 'banner'),
        homework: attr(slide, 'homework') === 'true',
        elements: slideElements(slide)
      };
    });

    var vocabulary = [];
    var grammar = [];
    var essay = '';
    slides.forEach(function (slide) {
      slide.elements.forEach(function (el) {
        if (el.type === 'vocabulary') el.items.forEach(function (item) { vocabulary.push(item.word); });
        if (el.type === 'essay' && !essay) essay = el.content;
        if (el.type === 'link' && /grammar|topics/i.test(el.href)) {
          grammar.push({ id: el.href.split('/').pop().replace(/\.html$/, ''), title: el.content, url: el.href });
        }
      });
    });

    return {
      id: attr(lesson, 'id'),
      title: attr(lesson, 'title'),
      level: attr(lesson, 'level'),
      language: attr(lesson, 'language'),
      unit: attr(lesson, 'unit'),
      canDo: attr(lesson, 'can-do'),
      // A homework deck writes its hand-in as the essay prompt, and that is the writing task the
      // homework page should ask for; without it the page falls back to "write about <title>".
      homework: attr(lesson, 'homework-note') || essay,
      links: { vocabulary: vocabulary, grammar: grammar },
      slides: slides
    };
  }

  return { fromXml: fromXml, isXml: isXml };
});
