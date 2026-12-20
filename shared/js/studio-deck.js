/**
 * COSYplatform - Studio document shape: slides and stages
 *
 * A lesson is a list of slides, each with a title and a stage, and each slide holds
 * blocks. The Studio keeps `slides` as the authoring truth and flattens them into the
 * `blocks` array the publish function validates, carrying the grouping on every block:
 * `slideId`, `slideStart` (first block of its slide), `slideTitle`, `slideStage`.
 *
 * A document written before slides existed has only `blocks`; `ensureSlides` wraps them
 * in one untitled slide, so an old draft opens and publishes exactly as it did.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CosyStudioDeck = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // The stage vocabulary the classroom journey rail already labels.
  var STAGES = [
    { id: 'warm-up', label: 'Warm-up' },
    { id: 'recycling', label: 'Recycling' },
    { id: 'input', label: 'Input' },
    { id: 'pronunciation', label: 'Pronunciation' },
    { id: 'grammar', label: 'Grammar' },
    { id: 'reading-listening', label: 'Reading & listening' },
    { id: 'practice', label: 'Practice' },
    { id: 'freer-practice', label: 'Freer practice' },
    { id: 'production', label: 'Production' },
    { id: 'cool-down', label: 'Cool-down' }
  ];

  var STAGE_IDS = STAGES.map(function (s) { return s.id; });

  function newSlide(index) {
    return { id: 'slide-' + (index + 1) + '-' + Math.random().toString(36).slice(2, 7), title: '', stage: '' };
  }

  /**
   * Legacy `blocks`-only document -> slides. One slide per block, marked `derived`, so an
   * untouched old draft republishes exactly as it did (slide ids `slide-<n>`, titles
   * 'Part N'). The first edit on the slide rail makes the slides the author's own.
   */
  function ensureSlides(doc) {
    if (!doc || typeof doc !== 'object') return doc;
    if (!Array.isArray(doc.blocks)) doc.blocks = [];
    if (!Array.isArray(doc.slides) || !doc.slides.length) {
      doc.slides = doc.blocks.map(function (block, index) {
        var slide = newSlide(index);
        slide.derived = true;
        block.slideId = slide.id;
        return slide;
      });
      if (!doc.slides.length) {
        var only = newSlide(0);
        only.derived = true;
        doc.slides = [only];
      }
      return doc;
    }
    var known = {};
    doc.slides.forEach(function (slide) { known[slide.id] = true; });
    var fallback = doc.slides[0].id;
    doc.blocks.forEach(function (block) {
      if (!block.slideId || !known[block.slideId]) block.slideId = fallback;
    });
    return doc;
  }

  /** Blocks in document order, grouped by their slide. */
  function groupBlocks(doc) {
    var slides = (doc && doc.slides) || [];
    return slides.map(function (slide) {
      return {
        slide: slide,
        blocks: (doc.blocks || []).filter(function (block) { return block.slideId === slide.id; })
      };
    });
  }

  /**
   * The publish payload: the document with `blocks` rewritten so every block carries
   * its slide. `slides` stays on the document; the publish function validates `blocks`.
   */
  function flatten(doc) {
    var out = Object.assign({}, doc);
    out.blocks = [];
    groupBlocks(doc).forEach(function (group) {
      var derived = group.slide.derived === true;
      group.blocks.forEach(function (block, index) {
        var copy = Object.assign({}, block);
        delete copy.derived;
        // A derived slide sends no grouping: the publish function then builds one slide per
        // block with its old id and title, which is what this draft published before slides.
        if (derived) {
          copy.slideStart = true;
          delete copy.slideId;
        } else {
          copy.slideId = group.slide.id;
          copy.slideStart = index === 0;
          copy.slideTitle = group.slide.title || '';
          copy.slideStage = group.slide.stage || '';
        }
        out.blocks.push(copy);
      });
    });
    return out;
  }

  /** Any deliberate edit on the rail turns derived slides into the author's own. */
  function markAuthored(doc) {
    (doc.slides || []).forEach(function (slide) { delete slide.derived; });
    return doc;
  }

  /** '' when the slide list is usable, otherwise a sentence for the author. */
  function validateSlides(doc) {
    if (!doc || !Array.isArray(doc.slides) || !doc.slides.length) return 'Add at least one slide.';
    var ids = {};
    for (var i = 0; i < doc.slides.length; i += 1) {
      var slide = doc.slides[i];
      if (!slide || typeof slide !== 'object' || typeof slide.id !== 'string' || !slide.id) return 'Slide ' + (i + 1) + ' needs an id.';
      if (ids[slide.id]) return 'Slide ' + (i + 1) + ' repeats an id.';
      ids[slide.id] = true;
      if (typeof slide.title === 'string' && slide.title.length > 120) return 'Slide ' + (i + 1) + ' title is longer than 120 characters.';
      if (slide.stage && STAGE_IDS.indexOf(slide.stage) === -1) return 'Slide ' + (i + 1) + ' has an unknown stage.';
    }
    var counts = {};
    (doc.blocks || []).forEach(function (block) {
      if (!block.slideId || !ids[block.slideId]) return;
      counts[block.slideId] = (counts[block.slideId] || 0) + 1;
    });
    var empty = doc.slides.filter(function (slide) { return !counts[slide.id]; });
    if (empty.length === doc.slides.length) return 'Every slide is empty. Add a block to at least one slide.';
    return '';
  }

  function stageLabel(id) {
    for (var i = 0; i < STAGES.length; i += 1) if (STAGES[i].id === id) return STAGES[i].label;
    return id || '';
  }

  return {
    STAGES: STAGES,
    stageLabel: stageLabel,
    newSlide: newSlide,
    ensureSlides: ensureSlides,
    groupBlocks: groupBlocks,
    flatten: flatten,
    markAuthored: markAuthored,
    validateSlides: validateSlides
  };
});
