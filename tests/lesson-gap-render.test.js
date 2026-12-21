'use strict';

// A blank in a sentence is a box: `J’ai <cosy-gap/> frères et <cosy-gap/> sœurs.` has to reach the
// learner as two controls inside the bubble, in the order the sentence asks for them. The classroom
// draws the same deck with its own renderer and its own grading (`answersMap`), so both are checked
// here against real page code.

const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const Skin = require('../shared/js/lesson-skin.js');
const { loadRenderer } = require('./helpers/page-renderer');

// The pages parse a deck with DOMParser in `text/xml`, where `<cosy-gap/>` is an empty element. An
// HTML parse would treat the self-closing slash as an opening tag and swallow the rest of the line,
// so the fixture is built the same way the page builds it.
const XML_DOM = new JSDOM('').window;
function xmlNode(markup) {
  const doc = new XML_DOM.DOMParser().parseFromString(`<slide>${markup}</slide>`, 'text/xml');
  return doc.documentElement;
}

// The classroom's renderer delegates the blank to these two, so they load with it.
const CLASSROOM = ['classroomQuoteSource', 'classroomGapLine'];

// Both renderers draw a quote through the skin, which the page provides as a global.
function page(pageFile, name, extras = [], globals = {}) {
  const loaded = loadRenderer(pageFile, name, {}, extras, globals);
  loaded.window.CosyLessonSkin = Skin;
  return loaded;
}

const QUOTE = `<cosy-blockquote>A : Bonjour !
    B : J’ai <cosy-gap/> frères et <cosy-gap answer="trois"/> sœurs.</cosy-blockquote>`;

test('the classroom draws one box per blank, inside the bubble', () => {
  const { render } = page('classroom.html', 'renderXmlNodeToClassroomHtml', CLASSROOM, { currentRole: 'student' });
  const html = render(xmlNode(QUOTE), 's1');

  assert.equal((html.match(/class="cosy-gap__input"/g) || []).length, 2, 'two blanks, not two underscores');
  assert.ok(!html.includes('______'), 'an underscore survived');
  // The words around the blank are still the sentence, in the order the deck wrote them.
  assert.match(html, /J’ai <span class="cosy-gap">.*?<\/span> frères et <span class="cosy-gap">/);
  assert.match(html, /<\/span> sœurs\./);
  // Stable, slide-scoped ids: the room restores a saved answer by id.
  // Stable, slide-scoped ids: the room restores a saved answer by id, so the key must not move
  // between renders of the same slide.
  const ids = [...html.matchAll(/id="([^"]+_gap_\d)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['s1_cosy-blockquote_0_gap_0', 's1_cosy-blockquote_0_gap_1']);
  // A blank with an authored answer is graded; a personal one only saves.
  assert.ok(!/gap_0"[^>]*data-answer/.test(html), 'a personal blank was given an answer key');
  assert.match(html, /gap_1"[^>]*data-answer="trois"/);
  assert.match(html, /oninput="handleBlankInput\('s1_cosy-blockquote_0_gap_1'/);
});

test('the classroom registers an authored answer so the room can mark it', () => {
  const { render, context } = page('classroom.html', 'renderXmlNodeToClassroomHtml', CLASSROOM, { currentRole: 'student' });
  render(xmlNode(QUOTE), 's2');
  // `answersMap` is the room's answer key: checkAnswerForField returns immediately without it.
  const key = (n) => `s2_cosy-blockquote_0_gap_${n}`;
  assert.equal(context.answersMap[key(1)], 'trois');
  assert.equal(context.answersMap[key(0)], undefined, 'a personal blank was registered as graded');
});

test('the classroom teacher view shows the answer in the box and marks it', () => {
  const { render } = page('classroom.html', 'renderXmlNodeToClassroomHtml', CLASSROOM);
  const html = render(xmlNode(QUOTE), 's3');
  assert.match(html, /class="cosy-gap__input"[^>]*value="trois"[^>]*disabled/);
  assert.match(html, /class="cosy-gap__key">trois</);
});

test('the teacher view of a lesson draws the box with the answer and no control to type in', () => {
  const { render } = page('teacher.html', 'renderXmlNodeToTeacherHtml');
  const html = render(xmlNode(QUOTE), 's1');
  assert.equal((html.match(/class="cosy-gap__input"/g) || []).length, 2);
  assert.match(html, /value="trois" disabled/);
  assert.ok(!html.includes('______'), 'an underscore survived');
});

test('a quote with no blanks still renders as a dialogue', () => {
  const { render } = page('classroom.html', 'renderXmlNodeToClassroomHtml', CLASSROOM);
  const html = render(xmlNode('<cosy-blockquote>A : Bonjour !\nB : Bonjour !</cosy-blockquote>'), 's4');
  assert.match(html, /ls-bubble/);
  assert.ok(!html.includes('cosy-gap'), 'a plain quote grew a box');
});
