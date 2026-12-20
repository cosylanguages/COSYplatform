'use strict';

// A Studio lesson is slides with stages, not one slide per block. The authoring document
// keeps `slides`; the publish function reads `blocks`, so every block carries the grouping
// (`slideId`, `slideStart`, `slideTitle`, `slideStage`). A draft written before slides
// existed has only `blocks` and must publish exactly as it did.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const deck = require('../shared/js/studio-deck.js');

const ROOT = path.join(__dirname, '..');

function legacyDoc() {
  return {
    schemaVersion: 1,
    title: 'At the restaurant',
    language: 'English',
    level: 'A2',
    blocks: [
      { id: 'b1', type: 'text', content: 'Hello' },
      { id: 'b2', type: 'fill_blank', prompt: '___ a coffee', answers: ["I'd like"] }
    ]
  };
}

test('a legacy document opens as one derived slide per block', () => {
  const doc = deck.ensureSlides(legacyDoc());
  assert.equal(doc.slides.length, 2, 'one slide per block keeps the old published shape');
  assert.deepEqual(doc.slides.map((s) => s.derived), [true, true]);
  assert.deepEqual(doc.blocks.map((b) => b.slideId), [doc.slides[0].id, doc.slides[1].id]);
  const flat = deck.flatten(doc);
  assert.deepEqual(flat.blocks.map((b) => b.slideId), [undefined, undefined], 'a derived slide sends no id');
  assert.deepEqual(flat.blocks.map((b) => b.slideStart), [true, true]);
});

test('ensureSlides repairs a block that points at a slide that is gone', () => {
  const doc = deck.ensureSlides({
    schemaVersion: 1, title: 't', language: 'English', level: 'A2',
    slides: [{ id: 's1', title: '', stage: '' }],
    blocks: [{ id: 'b1', type: 'text', content: 'x', slideId: 'deleted' }]
  });
  assert.equal(doc.blocks[0].slideId, 's1');
});

test('flatten marks the first block of each slide and carries its title and stage', () => {
  const doc = deck.ensureSlides({
    schemaVersion: 1, title: 't', language: 'English', level: 'A2',
    slides: [
      { id: 's1', title: 'Warm-up', stage: 'warm-up' },
      { id: 's2', title: 'Grammar', stage: 'grammar' }
    ],
    blocks: [
      { id: 'b1', type: 'text', content: 'a', slideId: 's2' },
      { id: 'b2', type: 'text', content: 'b', slideId: 's1' },
      { id: 'b3', type: 'text', content: 'c', slideId: 's2' }
    ]
  });
  const flat = deck.flatten(doc);
  assert.deepEqual(flat.blocks.map((b) => b.id), ['b2', 'b1', 'b3'], 'blocks follow the slide order');
  assert.deepEqual(flat.blocks.map((b) => b.slideStart), [true, true, false]);
  assert.deepEqual(flat.blocks.map((b) => b.slideTitle), ['Warm-up', 'Grammar', 'Grammar']);
  assert.deepEqual(flat.blocks.map((b) => b.slideStage), ['warm-up', 'grammar', 'grammar']);
  assert.equal(flat.blocks[0].content, 'b', 'flatten copies blocks, it does not mutate them');
  assert.equal(doc.blocks[0].slideStart, undefined);
});

test('the slide list is refused when it cannot produce a lesson', () => {
  assert.equal(deck.validateSlides({ slides: [], blocks: [] }), 'Add at least one slide.');
  assert.equal(
    deck.validateSlides({ slides: [{ id: 's1', stage: 'warm-up' }], blocks: [] }),
    'Every slide is empty. Add a block to at least one slide.'
  );
  assert.equal(
    deck.validateSlides({ slides: [{ id: 's1', stage: 'nonsense' }], blocks: [{ id: 'b', slideId: 's1' }] }),
    'Slide 1 has an unknown stage.'
  );
  assert.equal(
    deck.validateSlides({ slides: [{ id: 's1' }, { id: 's1' }], blocks: [{ id: 'b', slideId: 's1' }] }),
    'Slide 2 repeats an id.'
  );
  assert.equal(
    deck.validateSlides({ slides: [{ id: 's1', title: 'x'.repeat(121) }], blocks: [{ id: 'b', slideId: 's1' }] }),
    'Slide 1 title is longer than 120 characters.'
  );
  assert.equal(
    deck.validateSlides({ slides: [{ id: 's1', stage: 'warm-up' }], blocks: [{ id: 'b', slideId: 's1' }] }),
    ''
  );
});

test('groupBlocks keeps document order inside a slide', () => {
  const doc = deck.ensureSlides({
    schemaVersion: 1, title: 't', language: 'English', level: 'A2',
    slides: [{ id: 's1', title: '', stage: '' }, { id: 's2', title: '', stage: '' }],
    blocks: [
      { id: 'b1', type: 'text', content: 'a', slideId: 's1' },
      { id: 'b2', type: 'text', content: 'b', slideId: 's2' },
      { id: 'b3', type: 'text', content: 'c', slideId: 's1' }
    ]
  });
  assert.deepEqual(deck.groupBlocks(doc).map((g) => g.blocks.map((b) => b.id)), [['b1', 'b3'], ['b2']]);
});

// The publish function groups with these two rules; the simulation pins the shapes the
// Studio promises so a change on either side is visible in one place.
function published(doc) {
  const flat = deck.flatten(doc);
  const slides = [];
  flat.blocks.forEach((block, index) => {
    if (block.slideStart === true || slides.length === 0) {
      slides.push({
        id: block.slideId || 'slide-' + (index + 1),
        title: (block.slideTitle || '').trim() || 'Part ' + (index + 1),
        stage: block.slideStage || '',
        elements: [block.type]
      });
    } else {
      slides[slides.length - 1].elements.push(block.type);
    }
  });
  return slides;
}

test('two slides of two blocks publish as two slides', () => {
  const doc = deck.ensureSlides({
    schemaVersion: 1, title: 't', language: 'English', level: 'A2',
    slides: [{ id: 's1', title: 'Warm-up', stage: 'warm-up' }, { id: 's2', title: '', stage: 'practice' }],
    blocks: [
      { id: 'b1', type: 'text', content: 'a', slideId: 's1' },
      { id: 'b2', type: 'text', content: 'b', slideId: 's1' },
      { id: 'b3', type: 'text', content: 'c', slideId: 's2' }
    ]
  });
  assert.deepEqual(published(doc), [
    { id: 's1', title: 'Warm-up', stage: 'warm-up', elements: ['text', 'text'] },
    { id: 's2', title: 'Part 3', stage: 'practice', elements: ['text'] }
  ]);
});

test('a legacy document still publishes one slide per block', () => {
  const slides = published(deck.ensureSlides(legacyDoc()));
  assert.equal(slides.length, 2);
  assert.deepEqual(slides.map((s) => s.title), ['Part 1', 'Part 2']);
  assert.deepEqual(slides.map((s) => s.stage), ['', '']);
});

test('the Studio keeps slides and sends the flattened document', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-studio.js'), 'utf8');
  assert.match(source, /CosyStudioDeck\.ensureSlides\(state\.doc\)/, 'the editor never builds slides');
  assert.match(source, /CosyStudioDeck\.validateSlides\(doc\)/, 'a save can ship an empty slide list');
  assert.match(source, /document: window\.CosyStudioDeck \? window\.CosyStudioDeck\.flatten\(doc\) : doc/, 'the stored document is not flattened');
  assert.match(source, /slideId: currentSlideId\(\)/, 'a new block joins no slide');
  assert.match(source, /function renderSlideRail\(/, 'the editor has no slide rail');
  const page = fs.readFileSync(path.join(ROOT, 'lesson-studio.html'), 'utf8');
  assert.match(page, /shared\/js\/studio-deck\.js\?v=/, 'the page does not load the slide model');
});

test('the publish migration groups by slide and keeps the legacy fallback', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261221000000_publish_studio_slides.sql'), 'utf8');
  // The legacy rule is a property of the whole document, not of one block: a draft that
  // carries no slide key at all must still publish one slide per block. Keying off the
  // block alone collapsed every legacy draft to a single slide (STUDIO-3 in CI).
  assert.match(sql, /WHERE g\.block_doc \? 'slideId' OR g\.block_doc \? 'slideStart'/, 'the publish never asks whether the draft uses slides');
  assert.match(sql, /INTO v_grouped/);
  assert.match(sql, /IF NOT v_grouped OR v_block->>'slideStart' = 'true' OR jsonb_array_length\(v_slides\) = 0/, 'a legacy draft must open a slide per block');
  assert.match(sql, /ELSE 'Part ' \|\| v_block_index END/, 'a legacy slide must keep its old title');
  assert.match(sql, /'stage', COALESCE\(v_block->>'slideStage',''\)/);
  assert.match(sql, /jsonb_set\(v_slides,/);
  assert.match(sql, /RAISE EXCEPTION 'Unsupported lesson block type: %'/, 'an unknown block must still fail the publish');
  assert.equal((sql.match(/jsonb_array_length\(v_slides\) - 1,'texts',v_pending/g) || []).length, 2, 'notes must attach to the slide, not the block index');
});
