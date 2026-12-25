const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');

// Lesson 6 opens on the things («book», «music», «film») and then gives each one a page of its
// kinds: five genres of book, five of music, six of film. The pages sit between the twelve words
// and the first grammar slide, so a learner meets the list before the rule.
const DECKS = {
  en: 'lessons/general-english-a1/en-a1-w1-l6-i-love-these-things.xml',
  fr: 'lessons/general-french-a1/fr-a1-w1-l6-jadore-ces-choses.xml',
  it: 'lessons/general-italian-a1/it-a1-w1-l6-adoro-queste-cose.xml',
  ru: 'lessons/general-russian-a1/ru-a1-w1-l6-ya-lyublyu-eti-veshchi.xml',
  el: 'lessons/general-greek-a1/el-a1-w1-l6-agapo-afta.xml',
};

const WORDS = [5, 5, 6];

function load(file) {
  const xml = fs.readFileSync(path.join(root, file), 'utf8');
  return new JSDOM(xml, { contentType: 'application/xml' }).window.document;
}

for (const [lang, file] of Object.entries(DECKS)) {
  test(`${lang}: lesson 6 gives books, music and films a page of their own`, () => {
    const doc = load(file);
    const slides = [...doc.querySelectorAll('cosy-slide')];

    const words = slides.findIndex((s) => s.querySelector('cosy-match'));
    assert.ok(words >= 0, 'the twelve-word page is there');
    const grammar = slides.findIndex((s) => s.getAttribute('stage') === 'grammar');
    const pages = slides.slice(words + 1, grammar);

    assert.equal(pages.length, 3, 'three genre pages, and they sit before the first rule');
    pages.forEach((page, index) => {
      const lists = page.querySelectorAll('cosy-vocabulary');
      assert.equal(lists.length, 1, `page ${index + 1} carries one list`);
      assert.equal(lists[0].querySelectorAll('cosy-vocabulary-item').length, WORDS[index],
        `page ${index + 1} teaches ${WORDS[index]} genres`);

      // No dictionary link on a genre row: COSYdictionary files «rock» as a piece of stone, so the page
      // keeps its own definition until the genre sense is authored there.
      for (const row of lists[0].querySelectorAll('cosy-vocabulary-item')) {
        assert.equal(row.getAttribute('cosydictionary'), '',
          `${row.getAttribute('word')} carries no dictionary id`);
        assert.ok((row.getAttribute('definition') || '').length > 5,
          `${row.getAttribute('word')} says what it means`);
      }

      const questions = [...page.querySelectorAll('cosy-test-question')];
      assert.equal(questions.length, 2, `page ${index + 1} checks two of its words`);
      for (const question of questions) {
        assert.equal(question.querySelectorAll('cosy-test-item[correct="true"]').length, 1,
          'every question has exactly one right answer');
      }
      assert.equal(page.querySelectorAll('cosy-record').length, 1, 'the learner says it aloud');
    });

    const titles = pages.map((p) => p.getAttribute('title'));
    assert.deepEqual(titles.map((t) => t.split('.')[0]), ['3', '4', '5'],
      'the pages are numbered in place');

    const closing = slides[slides.length - 1].textContent;
    assert.match(closing, /—/, 'the closing card names the new kinds beside the twelve words');
  });
}
