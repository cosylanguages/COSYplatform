const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const Teach = require('../shared/js/lesson-teach.js');

function page(html, lang) {
  const dom = new JSDOM(`<!doctype html><html lang="${lang || 'en'}"><body>${html}</body></html>`,
    { pretendToBeVisual: true, url: 'https://example.test/lesson' });
  return dom;
}

const LESSON = `
  <div id="root">
    <input data-match-slot data-answer="γεια σου" />
    <button data-pairs-left data-answer="αντίο">γεια σου</button>
    <button data-pairs-right data-word="αντίο">αντίο</button>
    <input data-answer="είναι" />
    <div class="cosy-test-question"><strong>Τι είναι;</strong>
      <label class="cosy-test-option"><input type="radio"> καφές</label>
      <label class="cosy-test-option" data-correct="1"><input type="radio"> τσάι</label>
    </div>
    <div class="cosy-match__bank"><div data-match-chip data-answer="x">x</div></div>
  </div>`;

test('collects every answerable task and skips the word bank', () => {
  const dom = page(LESSON);
  const found = Teach.collectAnswers(dom.window.document.getElementById('root'));
  const answers = found.map((el) => Teach.answerOf(el));
  assert.deepEqual(answers, ['γεια σου', 'αντίο', 'είναι', 'τσάι']);
});

test('a question resolves to its correct option', () => {
  const dom = page(LESSON);
  const q = dom.window.document.querySelector('.cosy-test-question');
  assert.equal(Teach.answerOf(q), 'τσάι');
});

test('mount starts in student mode and reveals answers on hover only in teacher mode', () => {
  const dom = page(`<div id="root">${LESSON.replace('id="root"', '')}</div>`, 'el');
  const { window } = dom;
  const root = window.document.getElementById('root');
  const api = Teach.mount(root, { language: 'el' });
  assert.equal(api.getMode(), 'student');
  assert.equal(window.document.querySelector('.cosy-teach').dataset.mode, 'student');

  const slot = root.querySelector('[data-match-slot]');
  slot.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true }));
  assert.equal(window.document.querySelector('.cosy-peek').hidden, true, 'no peek while a student');

  api.setMode('teacher');
  assert.equal(window.document.documentElement.classList.contains('cosy-teacher'), true);
  slot.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true }));
  const chip = window.document.querySelector('.cosy-peek');
  assert.equal(chip.hidden, false);
  assert.match(chip.textContent, /Απάντηση: γεια σου/);
});

test('show-all pins the answers and toggling back removes them', () => {
  const dom = page(`<div id="root">${LESSON.replace('id="root"', '')}</div>`, 'en');
  const { window } = dom;
  const api = Teach.mount(window.document.getElementById('root'), { language: 'en' });
  api.setMode('teacher');
  api.showAll(true);
  const badges = window.document.querySelectorAll('.cosy-peek-badge');
  assert.equal(badges.length, 4);
  assert.deepEqual([...badges].map((b) => b.textContent), ['γεια σου', 'αντίο', 'είναι', 'τσάι']);
  api.showAll(false);
  assert.equal(window.document.querySelectorAll('.cosy-peek-badge').length, 0);
});

test('the button says what it does, then flips to Student', () => {
  for (const [lang, answers] of [['en', 'Answers'], ['fr', 'Réponses'], ['it', 'Risposte'], ['ru', 'Ответы'], ['el', 'Απαντήσεις']]) {
    const dom = page('<div id="root"></div>', lang);
    const api = Teach.mount(dom.window.document.getElementById('root'), { language: lang });
    const btn = dom.window.document.querySelector('.cosy-teach__label');
    assert.equal(btn.textContent, answers, lang);
    api.setMode('teacher');
    assert.equal(btn.textContent, Teach.labels(lang).student);
  }
});

test('hovering the picture reveals the slot answer under it', () => {
  const dom = page(`
    <div id="root"><div class="cosy-match">
      <div class="cosy-match__bank"><button data-match-chip data-word="x">x</button></div>
      <ol class="cosy-match__grid">
        <li class="cosy-match__item">
          <figure class="cosy-match__pic"><img src="x.svg" alt=""></figure>
          <input class="cosy-match__slot" data-match-slot data-answer="γεια σου">
        </li>
      </ol>
    </div></div>`, 'el');
  const { window } = dom;
  const api = Teach.mount(window.document.getElementById('root'), { language: 'el' });
  api.setMode('teacher');
  const picture = window.document.querySelector('.cosy-match__pic img');
  picture.dispatchEvent(new window.PointerEvent('pointerover', { bubbles: true }));
  const chip = window.document.querySelector('.cosy-peek');
  assert.equal(chip.hidden, false);
  assert.match(chip.textContent, /Απάντηση: γεια σου/);
});

test('a locked bar hides every way to reveal an answer', () => {
  const dom = page(`<div id="root">${LESSON.replace('id="root"', '')}</div>`, 'en');
  const { window } = dom;
  const api = Teach.mount(window.document.getElementById('root'), { language: 'en', locked: true });
  const bar = window.document.querySelector('.cosy-teach');
  assert.equal(bar.classList.contains('is-locked'), true);
  assert.equal(bar.querySelector('.cosy-teach__mode').hidden, true);
  assert.equal(bar.querySelector('.cosy-teach__all').hidden, true);
  assert.equal(api.getMode(), 'student');

  api.showAll(true);
  assert.equal(bar.querySelector('.cosy-teach__all').getAttribute('aria-pressed'), 'false');
  assert.equal(window.document.documentElement.classList.contains('cosy-show-all'), false);

  api.lock(false);
  assert.equal(bar.querySelector('.cosy-teach__all').hidden, false);
});

test('an unlocked bar keeps the teacher controls', () => {
  const dom = page(`<div id="root">${LESSON.replace('id="root"', '')}</div>`, 'en');
  const { window } = dom;
  Teach.mount(window.document.getElementById('root'), { language: 'en', mode: 'teacher' });
  const bar = window.document.querySelector('.cosy-teach');
  assert.equal(bar.querySelector('.cosy-teach__mode').hidden, false);
  assert.equal(bar.classList.contains('is-locked'), false);
});
