'use strict';

// The teacher's lesson view is the page a teacher opens from the catalog. It is built by
// renderTeacherLessonUI, so the test runs that function in jsdom rather than reading the source:
// the outline, the pager and the slide card are assertions about what a teacher actually sees.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { functionSource, ROOT } = require('./helpers/page-renderer.js');
const Skin = require('../shared/js/lesson-skin.js');
const HomeworkModel = require('../shared/js/homework-model.js');
const Outline = require('../shared/js/lesson-outline.js');

// In a browser `window` is the global the module reads; in this test the module is required by
// Node, so the page globals it looks for are set here too.
global.CosyLessonSkin = Skin;
global.CosyHomeworkModel = HomeworkModel;

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

const DICT = {
  'teacher.outline.title': 'Lesson',
  'teacher.outline.cards': '{n} cards',
  'teacher.outline.minutes': '{n} min',
  'teacher.outline.position': '{n} of {total}',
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

// The rail functions the page owns; the module they call is the real one.
const PAGE_FUNCTIONS = [
  'renderTeacherSlideCard',
  'outlineText',
  'teacherHomeworkHref',
  'teacherOutlineModel',
  'renderTeacherOutlineRail',
  'legacyTeacherOutline',
  'setTeacherOutlineTab',
  'toggleTeacherOutlineGrid',
  'bindTeacherOutline',
  'revealTeacherSlide',
  'renderTeacherLessonUI',
  'goToTeacherSlide',
  'navigateTeacherSlide'
];

function renderTeacherView(slides, options = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="app-root"></div></body></html>');
  const { window } = dom;
  const t = (key, params) => {
    const value = DICT[key] != null ? DICT[key] : key;
    return String(value).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] != null ? params[k] : m));
  };
  window.CosyI18n = { t };
  window.CosyLessonSkin = Skin;
  window.CosyHomeworkModel = HomeworkModel;
  window.CosyLessonOutline = Outline;
  window.currentTeacherDeckSource = options.deckSource === null
    ? null
    : { deck: options.deckSource || { id: 'x', title: 'Hello, friend!', slides: slides.map((s) => ({ ...s })) } };
  window.currentTeacherLessonPath = 'lessons/general-english-a1/en-a1-w1-l2-who-is-it.xml';
  window.currentTeacherSlides = slides;
  window.currentTeacherLessonTitle = 'Hello, friend!';
  window.currentTeacherSlideIdx = options.currentIdx || 0;
  window.teacherViewModeAll = Boolean(options.all);
  window.activeDrawer = null;

  const context = vm.createContext({
    window,
    document: window.document,
    console,
    escapeHtml,
    urlParams: { get: () => null },
    applyTeacherFilters: () => {},
    renderTeacherSlideCard: null,
    renderTeacherLessonUI: null
  });
  PAGE_FUNCTIONS.forEach((name) => {
    vm.runInContext(`${functionSource('teacher.html', name)}\n;globalThis.${name} = ${name};`, context);
  });
  context.renderTeacherLessonUI();
  return {
    html: window.document.getElementById('app-root').innerHTML,
    window,
    context,
    rerender: () => {
      context.renderTeacherLessonUI();
      return window.document.getElementById('app-root').innerHTML;
    }
  };
}

const SLIDES = [
  { id: 's1', title: '1. Hello! I am …', stage: 'warm-up', banner: 'lessons/_media/banners/en-a1-w1-l1-hello.jpg', duration: '60', durationLabel: '60', mode: 'all', htmlContent: '<p>Hi</p>' },
  { id: 's2', title: '2. First words', stage: 'input', banner: 'lessons/_media/banners/en-vocabulary.jpg', duration: '50', durationLabel: '', mode: 'all', htmlContent: '<p>Words</p>' },
  { id: 's3', title: '3. Sounds', stage: 'pronunciation', banner: '', duration: '50', durationLabel: '', mode: 'all', htmlContent: '<p>Sounds</p>' }
];

test('the outline lists every card with its number, stage icon and title', () => {
  const { html } = renderTeacherView(SLIDES);
  assert.match(html, /class="sections-title">Lesson/);
  assert.match(html, /· 3 cards/);
  const rows = html.match(/class="section-row[^"]*"/g) || [];
  assert.equal(rows.length, 3);
  assert.match(html, /<span class="section-index">1<\/span>/);
  assert.match(html, /<span class="section-icon" aria-hidden="true">/);
  // The number column already prints the position, so the title loses its own "1." prefix.
  assert.match(html, /class="section-name"[^>]*>Hello! I am …</);
  assert.ok(!/class="section-name"[^>]*>1\. Hello/.test(html), 'the title is not numbered twice');
});

test('only the card the teacher is on is marked, and a declared duration is printed in minutes', () => {
  const { html } = renderTeacherView(SLIDES, { currentIdx: 1 });
  const active = html.match(/class="section-row is-active"[\s\S]*?<\/li>/);
  assert.ok(active, 'the current card is marked');
  assert.match(active[0], /First words/);
  // Card 1 declares 60 seconds, the other two declare nothing.
  assert.equal((html.match(/class="section-time"/g) || []).length, 1);
  assert.match(html, /<span class="section-time">1 min<\/span>/);
});

test('a single card carries the position pill, the scroll-all view does not', () => {
  const single = renderTeacherView(SLIDES, { currentIdx: 1 });
  assert.match(single.html, /class="lesson-pager"/);
  assert.match(single.html, /class="pager-count">2 of 3</);
  assert.match(single.html, /class="pager-arrow"/);

  const all = renderTeacherView(SLIDES, { all: true });
  assert.ok(!/lesson-pager/.test(all.html), 'no pager while every card is on the page');
});

test('the card renders the banner edge to edge and the picture credit under the body', () => {
  const { html } = renderTeacherView(SLIDES);
  assert.match(html, /class="ls-banner"><img src="lessons\/_media\/banners\/en-a1-w1-l1-hello.jpg"/);
  assert.match(html, /class="ls-credit"/);
  assert.match(html, /Images generated with Gemini/);
  assert.ok(html.indexOf('ls-credit') > html.indexOf('ls-body'), 'the credit closes the slide');
});

test('each card carries its index, which is what the outline scrolls to', () => {
  const { html } = renderTeacherView(SLIDES, { currentIdx: 1 });
  assert.match(html, /class="slide-card" data-slide-idx="1"/);
  const source = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(source, /function revealTeacherSlide\(idx\)/);
  assert.match(source, /revealTeacherSlide\(nextIdx\)/);
});

test('the page CSS lets the banner reach the card edges', () => {
  const css = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(css, /\.slide-card \{[^}]*padding: 0;/);
  assert.match(css, /\.slide-card \.ls-body \{ padding:/);
  assert.match(css, /\.slide-card \.ls-credit \{ margin:/);
  const skin = fs.readFileSync(path.join(ROOT, 'shared/css/lesson-skin.css'), 'utf8');
  assert.match(skin, /\.ls-banner img \{[^}]*width: 100%/);
});

test('the rail switches to the homework tab, which names the five tasks', () => {
  const view = renderTeacherView(SLIDES);
  assert.match(view.html, /data-lo-tab="homework"/);
  view.context.setTeacherOutlineTab('homework');
  const html = view.window.document.getElementById('app-root').innerHTML;
  assert.match(html, /class="lo-tab is-active"[^>]*data-lo-tab="homework"/);
  assert.match(html, /sections-title">Homework/);
  for (const title of ['Speaking', 'Writing', 'Listening', 'Grammar practice', 'Vocabulary practice']) {
    assert.ok(html.includes(title), `the homework tab names ${title}`);
  }
  // The teacher can open the same homework the learner gets, from the lesson they are reading.
  assert.match(html, /href="homework\.html\?course=&amp;lesson=lessons%2Fgeneral-english-a1%2Fen-a1-w1-l2-who-is-it\.xml"/);
});

test('the rail switches to the materials tab, which lists the deck\'s grammar page', () => {
  const deck = {
    id: 'x', title: 'Hello, friend!',
    links: {
      vocabulary: ['coffee', 'tea'],
      grammar: [{ topic_id: 'articles-a-an-the', manual_url: 'https://cosylanguages.github.io/COSYManuals/manuals/en/grammar/a1/topics/articles-a-an-the.html' }]
    },
    slides: SLIDES.map((slide) => ({ ...slide, elements: [] }))
  };
  const view = renderTeacherView(SLIDES, { deckSource: deck });
  view.context.setTeacherOutlineTab('materials');
  const html = view.window.document.getElementById('app-root').innerHTML;
  assert.match(html, /<h4 class="lo-group">Grammar pages<\/h4>/);
  assert.match(html, /articles-a-an-the\.html" target="_blank" rel="noopener"/);
  assert.match(html, /<h4 class="lo-group">Words<\/h4>/);
  assert.match(html, /<strong>coffee<\/strong>/);
});

test('the grid toggle turns the outline into cells and back', () => {
  const view = renderTeacherView(SLIDES);
  assert.match(view.html, /class="section-list"/);
  view.context.toggleTeacherOutlineGrid();
  const grid = view.window.document.getElementById('app-root').innerHTML;
  assert.match(grid, /class="lo-grid"/);
  assert.match(grid, /class="lo-cell is-active" data-lo-card="0"/);
  assert.match(grid, /class="lo-view is-on" data-lo-grid(?:="")? aria-pressed="true"/);
  view.context.toggleTeacherOutlineGrid();
  assert.match(view.window.document.getElementById('app-root').innerHTML, /class="section-list"/);
});

test('clicking a card in the rail moves the teacher to that card', () => {
  const view = renderTeacherView(SLIDES);
  const card = view.window.document.querySelector('[data-lo-card="2"]');
  assert.ok(card, 'the third card is in the rail');
  card.dispatchEvent(new view.window.MouseEvent('click', { bubbles: true }));
  const html = view.window.document.getElementById('app-root').innerHTML;
  assert.match(html, /class="pager-count">3 of 3/);
});

test('a deck the rail cannot read keeps the outline the page always had', () => {
  const view = renderTeacherView(SLIDES, { deckSource: null });
  assert.match(view.html, /class="section-list"/);
  assert.equal((view.html.match(/class="section-row[^"]*"/g) || []).length, 3);
  assert.ok(!/data-lo-tab/.test(view.html), 'no tabs without a deck to fill them');
});

test('the outline labels exist in all five locales', () => {
  for (const lang of ['en', 'fr', 'ru', 'it', 'el']) {
    const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${lang}.json`), 'utf8'));
    for (const key of ['teacher.outline.title', 'teacher.outline.cards', 'teacher.outline.minutes', 'teacher.outline.position']) {
      assert.ok(dict[key], `${lang}.json lacks ${key}`);
    }
  }
});
