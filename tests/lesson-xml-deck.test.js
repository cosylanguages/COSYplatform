/**
 * The homework page reads `<cosy-lesson>` XML.
 *
 * It used to load `.json` only, and every homework deck is XML, so the page built its sections from a
 * stub deck: the French phonetics homework existed in the catalogue and the learner was asked to
 * "talk about <title>". `shared/js/lesson-xml-deck.js` is the bridge, and these tests run the real
 * decks through it and then through the real homework model.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// The module reads `DOMParser` from its root, which is `window` in a browser and `globalThis` here.
globalThis.DOMParser = new JSDOM('').window.DOMParser;
const XmlDeck = require('../shared/js/lesson-xml-deck.js');
const Model = require('../shared/js/homework-model.js');

const deckOf = (file) => XmlDeck.fromXml(readFileSync(join(ROOT, 'lessons', 'general-french-a1', file), 'utf8'));
const CLASSE = 'fr-a1-w1-hw-mots-de-la-classe.xml';
const PHONETICS = 'fr-a1-w1-hw-phonetique-ou-u.xml';

test('a deck keeps its own metadata and one slide per <cosy-slide>', () => {
  const deck = deckOf(CLASSE);
  assert.equal(deck.id, 'fr-a1-w1-hw-mots-de-la-classe');
  assert.equal(deck.language, 'fr');
  assert.equal(deck.level, 'A1');
  assert.equal(deck.title, 'Semaine 1 · Devoir — Les quatre mots de la classe');
  assert.equal(deck.slides.length, 7);
  assert.deepEqual(deck.slides.map((slide) => slide.stage),
    ['warm-up', 'input', 'practice', 'pronunciation', 'practice', 'freer-practice', 'wrap-up']);
  for (const slide of deck.slides) assert.equal(slide.homework, true);
});

test('the elements the homework model reads survive the conversion', () => {
  const deck = deckOf(CLASSE);
  const elements = deck.slides.flatMap((slide) => slide.elements);
  const types = new Set(elements.map((el) => el.type));
  for (const type of ['instruction', 'paragraph', 'list', 'match', 'vocabulary', 'pairs', 'table',
                      'test', 'blockquote', 'record', 'essay']) {
    assert.ok(types.has(type), `${type} is converted`);
  }
  const vocabulary = elements.find((el) => el.type === 'vocabulary');
  assert.deepEqual(vocabulary.items.map((item) => item.word), ['écouter', 'lire', 'écrire', 'parler']);
  assert.deepEqual(vocabulary.items.map((item) => item.cosydictionary),
    ['fr:ecouter:verb', 'fr:lire:verb', 'fr:ecrire:verb', 'fr:parler:verb']);
  assert.deepEqual(deck.links.vocabulary, ['écouter', 'lire', 'écrire', 'parler']);
});

test('a quiz panel becomes one test element per question, with its options', () => {
  const deck = deckOf(CLASSE);
  const tests = deck.slides.flatMap((slide) => slide.elements).filter((el) => el.type === 'test');
  assert.equal(tests.length, 7, '3 on the practice slide, 4 on the check slide');
  assert.equal(tests[0].content, 'Le professeur dit « Lisez le menu ». Tu …');
  assert.deepEqual(tests[0].options, ['regardes des mots écrits', 'parles', 'écoutes']);
  assert.equal(tests[0].correct, 0);
});

test('the essay topic becomes the writing task, as plain text', () => {
  const deck = deckOf(CLASSE);
  assert.match(deck.homework, /^Écris quatre phrases/);
  assert.ok(!/[<>]/.test(deck.homework), 'the prompt is text, not markup');
});

test('the homework model builds real sections from the XML deck', () => {
  const homework = Model.buildHomework(deckOf(CLASSE), { courseId: 'general-fr-a1', lessonId: 'x' });
  assert.deepEqual(homework.vocabulary, ['écouter', 'lire', 'écrire', 'parler']);
  const section = (id) => homework.sections.find((item) => item.id === id);
  assert.equal(section('grammar').questions.length, 6, 'the six self-checks become practice questions');
  assert.deepEqual(section('vocabulary').words, ['écouter', 'lire', 'écrire', 'parler']);
  assert.equal(section('vocabulary').gaps.length, 4, 'one gap per word, from the deck’s own sentences');
  const writing = section('writing').tasks[0];
  assert.match(writing.prompt, /^Écris quatre phrases/);
  assert.deepEqual(writing.targetWords, ['écouter', 'lire', 'écrire', 'parler']);
});

test('the French phonetics homework reaches the page as material, not as a stub', () => {
  const homework = Model.buildHomework(deckOf(PHONETICS), { courseId: 'general-fr-a1', lessonId: 'x' });
  assert.ok(homework.reading.length > 100, 'the minimal pairs are a reading');
  const section = (id) => homework.sections.find((item) => item.id === id);
  assert.ok(section('grammar').questions.length >= 6);
  assert.ok(section('writing').tasks.length >= 2, 'the essay and the summary');
  assert.match(section('speaking').tasks[0].prompt, /./);
});

test('a body that is not XML is refused, and a broken one says so', () => {
  assert.equal(XmlDeck.isXml('{"slides": []}'), false);
  assert.equal(XmlDeck.isXml('  <cosy-lesson/>'), true);
  assert.throws(() => XmlDeck.fromXml('{"slides": []}'), /Not an XML lesson body/);
  assert.throws(() => XmlDeck.fromXml('<cosy-lesson><cosy-slide></cosy-lesson>'), /not well-formed/);
  assert.throws(() => XmlDeck.fromXml('<lesson><slide/></lesson>'), /Not a <cosy-lesson> deck/);
});

test('the homework page loads an XML lesson body and the script is on the page', () => {
  const page = readFileSync(join(ROOT, 'shared', 'js', 'homework-page.js'), 'utf8');
  assert.match(page, /\\\.\(json\|xml\)/, 'the loader accepts both formats');
  assert.match(page, /CosyXmlDeck\.fromXml\(body\)/);
  const html = readFileSync(join(ROOT, 'homework.html'), 'utf8');
  assert.match(html, /shared\/js\/lesson-xml-deck\.js\?v=/);
  assert.ok(html.indexOf('lesson-xml-deck.js') < html.indexOf('homework-page.js'),
    'the bridge loads before the page that calls it');
});
