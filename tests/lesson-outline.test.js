'use strict';

// The lesson rail (shared/js/lesson-outline.js): a lesson is the deck, its homework and the
// material it points at, and the rail is the one place a teacher checks all three. These tests run
// the real module over a real XML deck and a JSON deck, then over the rail markup.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const Skin = require('../shared/js/lesson-skin.js');
const HomeworkModel = require('../shared/js/homework-model.js');

global.CosyLessonSkin = Skin;
global.CosyHomeworkModel = HomeworkModel;
global.DOMParser = new JSDOM('').window.DOMParser;

const outline = require('../shared/js/lesson-outline.js');
global.CosyXmlDeck = require('../shared/js/lesson-xml-deck.js');
global.CosyGrammarFocus = require('../shared/js/grammar-focus.js');

const DICT = {
  'teacher.outline.title': 'Lesson',
  'teacher.outline.cards': '{n} cards',
  'teacher.outline.minutes': '{n} min',
  'teacher.outline.tabLesson': 'Lesson',
  'teacher.outline.tabHomework': 'Homework',
  'teacher.outline.tabMaterials': 'Materials',
  'teacher.outline.items': '{n} items',
  'teacher.outline.homeworkLead': 'The homework page builds these five tasks from this deck.',
  'teacher.outline.openHomework': 'Open the homework page',
  'teacher.outline.materialsLead': 'Everything this deck points at.',
  'teacher.outline.grammar': 'Grammar pages',
  'teacher.outline.words': 'Words',
  'teacher.outline.media': 'Media',
  'teacher.outline.noGrammar': 'This lesson cites no manual page.',
  'teacher.outline.noWords': 'This lesson lists no words.',
  'teacher.outline.noMedia': 'This lesson loads no pictures or media.',
  'homework.speaking': 'Speaking',
  'homework.writing': 'Writing',
  'homework.listening': 'Listening',
  'homework.grammar': 'Grammar practice',
  'homework.vocabulary': 'Vocabulary practice'
};

function t(key, params, fallback) {
  const value = DICT[key] != null ? DICT[key] : (fallback != null ? fallback : key);
  return String(value).replace(/\{(\w+)\}/g, (m, name) => (params && params[name] != null ? params[name] : m));
}

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<cosy-lesson id="en-a1-w1-l2-who-is-it" level="A1" language="en" title="Week 1 · Lesson 2 — How are you?">
  <cosy-slide id="s1" title="1. How are you?" stage="warm-up" banner="lessons/_media/banners/en-a1-w1-l2.jpg" duration="60">
    <cosy-instruction>👀 Look. 🎧 Listen.</cosy-instruction>
    <p><strong>How are you?</strong></p>
    <cosy-blockquote>A: Hello, Anna! How are you?</cosy-blockquote>
  </cosy-slide>
  <cosy-slide id="s2" title="2. People: eight new words" stage="input">
    <cosy-match id="m1">
      <cosy-match-item src="lessons/_media/people/girl.png" alt="1" answer="girl"/>
      <cosy-match-item src="lessons/_media/people/boy.png" alt="2" answer="boy"/>
    </cosy-match>
    <cosy-vocabulary title="People around us">
      <cosy-vocabulary-item word="girl" pos="noun" definition="a young female child" example="The girl is a student."/>
      <cosy-vocabulary-item word="boy" pos="noun" definition="a young male child" example="The boy is a student."/>
    </cosy-vocabulary>
    <cosy-link href="https://cosylanguages.github.io/COSYmanuals/manuals/en/grammar/a1/topics/articles-a-an-the.html" label="The full rule: a, an, the"/>
  </cosy-slide>
</cosy-lesson>`;

const JSON_DECK = {
  id: 'en-b2-budget',
  title: 'A Budget You Can Defend',
  level: 'B2',
  language: 'en',
  canDo: 'I can defend a budget to someone who shares it.',
  homework: 'Write ten lines using dependent prepositions.',
  links: {
    vocabulary: ['budget', 'rent', 'budget'],
    grammar: [
      { topic_id: 'dependent-prepositions-noun-preposition', manual_url: 'https://manuals.test/dependent.html' },
      { topic_id: 'dependent-prepositions-noun-preposition', manual_url: 'https://manuals.test/dependent.html' }
    ]
  },
  slides: [
    {
      id: 'a', title: '1. Warm-up', stage: 'warm-up', duration: 120,
      elements: [{ type: 'instruction', content: 'Look.' }]
    },
    {
      id: 'b', title: '2. Grammar focus', stage: 'grammar', duration: 60,
      elements: [
        { type: 'grammar-focus', grammarId: 'dependent-prepositions-noun-preposition' },
        { type: 'test', content: 'There is no evidence ___ the claim.', options: ['for', 'of', 'to'] }
      ]
    }
  ]
};

test('the model lists the deck as cards with the stage icon and the declared minutes', () => {
  const model = outline.model({ text: XML });
  assert.equal(model.cards.length, 2);
  assert.equal(model.cards[0].title, 'How are you?', 'the number is shown in its own column');
  assert.equal(model.cards[0].minutes, 1, '60 seconds is one minute');
  assert.equal(model.cards[1].minutes, 0, 'an undeclared duration prints nothing rather than a guess');
  assert.ok(model.cards[0].icon, 'the stage carries an icon');
  assert.equal(model.counts.cards, 2);
});

test('the model reads the manual pages, the words and the pictures out of an XML deck', () => {
  const model = outline.model({ text: XML });
  assert.equal(model.materials.grammar.length, 1);
  assert.match(model.materials.grammar[0].url, /manuals\/en\/grammar\/a1\/topics\/articles-a-an-the\.html$/);
  assert.equal(model.materials.grammar[0].title, 'The full rule: a, an, the');

  assert.deepEqual(model.materials.words.map((w) => w.word), ['girl', 'boy']);
  assert.equal(model.materials.words[0].definition, 'a young female child');

  const media = model.materials.media.map((m) => m.src);
  assert.ok(media.includes('lessons/_media/banners/en-a1-w1-l2.jpg'), 'the banner is media');
  assert.ok(media.includes('lessons/_media/people/girl.png'), 'a match picture is media');
  assert.equal(media.length, new Set(media).size, 'media is deduped');
});

test('the model reads a JSON deck the same way and dedupes its links', () => {
  const model = outline.model({ deck: JSON_DECK });
  assert.equal(model.cards.length, 2);
  assert.equal(model.cards[0].minutes, 2, '120 seconds is two minutes');
  assert.equal(model.materials.grammar.length, 1, 'the same page cited twice is one row');
  assert.equal(model.materials.grammar[0].title, 'Dependent prepositions noun preposition');
  assert.deepEqual(model.materials.words.map((w) => w.word), ['budget', 'rent']);
});

test('the homework tab summarises the five sections the homework page builds', () => {
  const model = outline.model({ deck: JSON_DECK, meta: { lessonPath: 'lessons/x.json' } });
  assert.ok(model.homework, 'a deck with slides gets a homework model');
  assert.equal(model.homework.sections.length, 5);
  assert.deepEqual(model.homework.sections.map((s) => s.id), ['speaking', 'writing', 'listening', 'grammar', 'vocabulary']);
  const grammar = model.homework.sections.find((s) => s.id === 'grammar');
  assert.equal(grammar.count, 1, 'the one test on a grammar slide becomes one question');
  assert.equal(grammar.unit, 'questions');
  assert.equal(model.counts.homework, 5);
});

test('a deck the model cannot read still renders the rail, with empty states', () => {
  const model = outline.model({});
  assert.deepEqual(model.cards, []);
  const html = outline.renderRail({ model, tab: 'materials', t });
  assert.match(html, /This lesson cites no manual page\./);
  assert.match(html, /This lesson lists no words\./);
  assert.match(html, /This lesson loads no pictures or media\./);
});

test('the rail shows the three tabs, marks the active one and counts what is behind it', () => {
  const model = outline.model({ text: XML });
  const html = outline.renderRail({ model, tab: 'lesson', currentIdx: 1, t });
  const tabs = html.match(/data-lo-tab="(\w+)"/g) || [];
  assert.deepEqual(tabs, ['data-lo-tab="lesson"', 'data-lo-tab="homework"', 'data-lo-tab="materials"']);
  assert.match(html, /class="lo-tab is-active"[^>]*data-lo-tab="lesson"/);
  assert.match(html, /class="sections-title">Lesson/);
  assert.match(html, /· 2 cards/, 'the header counts what the active tab lists');
});

test('the lesson panel keeps the outline rows the page already had', () => {
  const model = outline.model({ text: XML });
  const html = outline.renderRail({ model, tab: 'lesson', currentIdx: 1, t });
  const rows = html.match(/class="section-row[^"]*"/g) || [];
  assert.equal(rows.length, 2);
  assert.match(html, /<span class="section-index">1<\/span>/);
  assert.match(html, /data-lo-card="0"/);
  const active = html.match(/class="section-row is-active"[\s\S]*?<\/li>/)[0];
  assert.match(active, /People: eight new words/);
  assert.match(html, /<span class="section-time">1 min<\/span>/);
});

test('the grid toggle lists the same cards as cells', () => {
  const model = outline.model({ text: XML });
  const html = outline.renderRail({ model, tab: 'lesson', currentIdx: 0, grid: true, t });
  assert.match(html, /class="lo-grid"/);
  assert.equal((html.match(/class="lo-cell(?: is-active)?"/g) || []).length, 2);
  assert.match(html, /class="lo-cell is-active" data-lo-card="0"/);
  assert.match(html, /class="lo-view is-on" data-lo-grid aria-pressed="true"/);
  assert.ok(!/class="section-list"/.test(html), 'the grid replaces the list');
});

test('the homework tab names the five tasks and links to the homework page', () => {
  const model = outline.model({ deck: JSON_DECK });
  const html = outline.renderRail({
    model, tab: 'homework', t,
    homeworkHref: 'homework.html?course=general-en-b2&lesson=lessons%2Fx.json'
  });
  assert.match(html, /class="lo-tab is-active"[^>]*data-lo-tab="homework"/);
  assert.match(html, /· 5 items/, 'the header counts the five tasks');
  for (const title of ['Speaking', 'Writing', 'Listening', 'Grammar practice', 'Vocabulary practice']) {
    assert.ok(html.includes(title), `the homework tab names ${title}`);
  }
  assert.match(html, /href="homework\.html\?course=general-en-b2&amp;lesson=lessons%2Fx\.json"/);
  assert.match(html, /The homework page builds these five tasks from this deck\./);
});

test('the materials tab groups grammar pages, words and media, and links out safely', () => {
  const model = outline.model({ text: XML });
  const html = outline.renderRail({ model, tab: 'materials', t });
  assert.match(html, /<h4 class="lo-group">Grammar pages<\/h4>/);
  assert.match(html, /<h4 class="lo-group">Words<\/h4>/);
  assert.match(html, /<h4 class="lo-group">Media<\/h4>/);
  assert.match(html, /<a class="lo-link" href="https:\/\/cosylanguages\.github\.io[^"]+" target="_blank" rel="noopener">The full rule: a, an, the<\/a>/);
  assert.match(html, /<strong>girl<\/strong> <span class="lo-word__pos">noun<\/span> — <span class="lo-word__def">a young female child<\/span>/);
  assert.match(html, /class="lo-tab is-active"[^>]*data-lo-tab="materials"/);
  assert.match(html, /· \d+ items/, 'the header counts the material rows');
});

test('every string the rail prints is escaped', () => {
  const deck = {
    id: 'x', title: 'X', slides: [
      { id: 's', title: '<img src=x onerror=alert(1)>', stage: 'input', elements: [
        { type: 'vocabulary', items: [{ word: '<script>alert(1)</script>', pos: 'noun', definition: '"quoted" & <b>' }] },
        { type: 'grammar-focus', grammarId: 'en-a1-x', title: '<b>bold</b>' }
      ] }
    ],
    links: { grammar: [{ topic_id: 'en-a1-x', manual_url: 'https://x.test/?a=1&b=2' }] }
  };
  const model = outline.model({ deck });
  const html = outline.renderRail({ model, tab: 'materials', currentIdx: 0, t });
  assert.ok(!html.includes('<script>'), 'a word cannot open a script tag');
  assert.ok(!html.includes('<img src=x'), 'a title cannot inject an image');
  assert.match(html, /&lt;b&gt;bold&lt;\/b&gt;/);
  assert.match(html, /href="https:\/\/x\.test\/\?a=1&amp;b=2"/);
});

test('the page asks the module for the rail and binds the three actions', () => {
  const source = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(source, /<script src="shared\/js\/lesson-outline\.js\?v=/);
  assert.match(source, /<link rel="stylesheet" href="shared\/css\/lesson-outline\.css\?v=/);
  assert.match(source, /renderTeacherOutlineRail\(currentIdx, totalSlides, t\)/);
  assert.match(source, /function bindTeacherOutline\(appRoot\)/);
  assert.match(source, /data-lo-tab/);
  assert.match(source, /data-lo-grid/);
  assert.match(source, /data-lo-card/);
  // A stale cached module leaves the old outline in place instead of an empty rail.
  assert.match(source, /function legacyTeacherOutline\(/);
});
