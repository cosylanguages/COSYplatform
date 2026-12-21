const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const skin = require('../shared/js/lesson-skin.js');

// The reading strand starts at lesson 3, the numbers, and grows a line per lesson. A passage that a
// learner cannot check themselves against is a wall of words, so every one carries three true/false
// checks and two questions whose answers are in the text.
const LADDER = [
  { lesson: 3, lines: 6, files: {
    en: 'lessons/general-english-a1/en-a1-w1-l3-one-coffee-two-coffees.xml',
    fr: 'lessons/general-french-a1/fr-a1-w1-l3-un-cafe-deux-cafes.xml',
    it: 'lessons/general-italian-a1/it-a1-w1-l3-un-caffe-due-caffe.xml',
    ru: 'lessons/general-russian-a1/ru-a1-w1-l3-odin-kofe-dva-kofe.xml',
    el: 'lessons/general-greek-a1/el-a1-w1-l3-enan-kafe-dyo-kafedes.xml' } },
  { lesson: 4, lines: 6, files: {
    en: 'lessons/general-english-a1/en-a1-w1-l4-my-family.xml',
    fr: 'lessons/general-french-a1/fr-a1-w1-l4-ma-famille.xml',
    it: 'lessons/general-italian-a1/it-a1-w1-l4-la-mia-famiglia.xml',
    ru: 'lessons/general-russian-a1/ru-a1-w1-l4-moya-semya.xml',
    el: 'lessons/general-greek-a1/el-a1-w1-l4-i-oikogeneia-mou.xml' } },
  { lesson: 5, lines: 7, files: {
    en: 'lessons/general-english-a1/en-a1-w1-l5-good-coffee-cold-tea.xml',
    fr: 'lessons/general-french-a1/fr-a1-w1-l5-bon-cafe-the-froid.xml',
    it: 'lessons/general-italian-a1/it-a1-w1-l5-buon-caffe-te-freddo.xml',
    ru: 'lessons/general-russian-a1/ru-a1-w1-l5-khoroshiy-kofe-kholodnyy-chay.xml',
    el: 'lessons/general-greek-a1/el-a1-w1-l5-kalos-kafes-kryo-tsai.xml' } },
  { lesson: 6, lines: 8, files: {
    en: 'lessons/general-english-a1/en-a1-w1-l6-i-love-these-things.xml',
    fr: 'lessons/general-french-a1/fr-a1-w1-l6-jadore-ces-choses.xml',
    it: 'lessons/general-italian-a1/it-a1-w1-l6-adoro-queste-cose.xml',
    ru: 'lessons/general-russian-a1/ru-a1-w1-l6-ya-lyublyu-eti-veshchi.xml',
    el: 'lessons/general-greek-a1/el-a1-w1-l6-agapo-afta.xml' } },
];

function load(file) {
  const xml = fs.readFileSync(path.join(root, file), 'utf8');
  return { xml, doc: new JSDOM(xml, { contentType: 'application/xml' }).window.document };
}

for (const step of LADDER) {
  for (const [lang, file] of Object.entries(step.files)) {
    test(`${lang}: lesson ${step.lesson} carries a reading passage with checks`, () => {
      const { doc } = load(file);
      const readings = [...doc.querySelectorAll('cosy-reading')];
      assert.equal(readings.length, 1, 'exactly one passage');

      const rd = readings[0];
      const lines = [...rd.querySelectorAll('cosy-reading-line')].map((n) => n.textContent.trim());
      assert.equal(lines.length, step.lines, `the ladder says ${step.lines} lines here`);
      assert.ok(rd.getAttribute('title'), 'the passage has a title');
      assert.equal(Number(rd.getAttribute('words')), lines.join(' ').split(/\s+/).length,
        'the word count is the real count');
      assert.ok(lines.every((l) => l.length > 8), 'no stray line');

      // The passage sits between the sort task and the dialogue, and the card number is its own
      // position: lesson 6 grew three genre pages in front of it, so the number is not a constant.
      const slide = rd.closest('cosy-slide');
      const slides = [...doc.querySelectorAll('cosy-slide')];
      const position = slides.indexOf(slide) + 1;
      assert.match(slide.getAttribute('title'), new RegExp(`^${position}\\.`),
        'the card is numbered by its position in the deck');
      const sortAt = slides.findIndex((s) => s.querySelector('cosy-sort'));
      assert.ok(sortAt >= 0 && sortAt < position - 1, 'the passage comes after the sort task');
      assert.match(slides[position].getAttribute('title'), new RegExp(`^${position + 1}\\.`),
        'the dialogue follows the passage, numbered after it');

      assert.equal(slide.querySelectorAll('cosy-test').length, 2, 'true/false plus find-in-the-text');
      const questions = [...slide.querySelectorAll('cosy-test-question')];
      assert.equal(questions.length, 5, 'three true/false checks and two questions on the text');
      for (const q of questions) {
        assert.ok(q.querySelectorAll('cosy-test-item').length >= 2, 'at least two options');
        assert.equal(q.querySelectorAll('cosy-test-item[correct="true"]').length, 1, 'one right answer');
      }
      assert.ok(slide.querySelectorAll('cosy-record').length >= 1, 'the learner reads it aloud');
    });
  }
}

test('the passages grow: never shorter than the lesson before', () => {
  const counts = LADDER.map((step) => step.lines);
  for (let i = 1; i < counts.length; i += 1) {
    assert.ok(counts[i] >= counts[i - 1], `lesson ${LADDER[i].lesson} is not shorter`);
  }
  assert.ok(counts[counts.length - 1] > counts[0], 'the last passage is longer than the first');
});

test('the skin draws a passage as one card, not as a note', () => {
  const html = skin.reading({
    title: 'Ma famille',
    words: 62,
    lines: ['Je m’appelle Léa.', 'Nous sommes quatre à la maison.'],
  });
  assert.match(html, /class="ls-reading"/);
  assert.match(html, /Ma famille/);
  assert.match(html, /62/);
  assert.equal((html.match(/<p>/g) || []).length, 2, 'one paragraph per line');
  assert.ok(skin.hasBlock('reading'));
  assert.equal(skin.block({ type: 'reading', lines: ['Un.'] }).includes('ls-reading'), true);
});

test('an empty passage draws nothing rather than an empty card', () => {
  assert.equal(skin.reading({ lines: [] }), '');
  assert.equal(skin.reading({}), '');
});

test('the passage is escaped, so a stray angle bracket cannot break the card', () => {
  const html = skin.reading({ title: '<b>x</b>', lines: ['a < b & c'] });
  assert.ok(html.includes('&lt;b&gt;'));
  assert.ok(html.includes('a &lt; b &amp; c'));
});
