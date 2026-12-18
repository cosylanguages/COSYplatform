const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'shared/js/lesson-sound.js'), 'utf8');

function boot(html) {
  const dom = new JSDOM(`<!doctype html><html lang="fr"><body>${html}</body></html>`, {
    url: 'https://example.test/lesson',
    pretendToBeVisual: true,
    runScripts: 'outside-only'
  });
  const played = [];
  const tones = [];
  dom.window.Audio = class {
    constructor(src) { this.src = src; this.volume = 1; played.push(src); }
    play() { return Promise.resolve(); }
  };
  dom.window.AudioContext = class {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() {
      return { type: '', frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
    close() {}
  };
  dom.window.eval(SOURCE);
  const sound = dom.window.CosyLessonSound;
  sound.init({ language: 'fr', base: 'shared/audio/reactions/' });
  return { dom, sound, played, tones };
}

const QUIZ = `
  <div class="slide-card">
    <div class="cosy-test-question">
      <label class="cosy-test-option" data-correct="1"><input type="radio" name="q1"></label>
      <label class="cosy-test-option"><input type="radio" name="q1"></label>
    </div>
    <div class="cosy-test-question">
      <label class="cosy-test-option"><input type="radio" name="q2"></label>
      <label class="cosy-test-option" data-correct="1"><input type="radio" name="q2"></label>
    </div>
  </div>`;

function choose(dom, name, correct) {
  const input = dom.window.document.querySelector(
    `.cosy-test-question .cosy-test-option${correct ? '[data-correct="1"]' : ':not([data-correct="1"])'} input[name="${name}"]`
  );
  input.checked = true;
  input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

test('a French right answer plays one of the French reactions', () => {
  const { dom, played } = boot(QUIZ);
  choose(dom, 'q1', true);
  assert.equal(played.length, 1);
  assert.match(played[0], /shared\/audio\/reactions\/(bien-sur|ouioui|ouais)\.ogg$/);
});

test('the reaction varies and never repeats the previous one', () => {
  const { sound, played } = boot(QUIZ);
  for (let i = 0; i < 12; i++) {
    sound._state.lastPlayed = 0;
    sound.play('correct');
  }
  const names = played.map((src) => src.split('/').pop());
  assert.ok(new Set(names).size > 1, 'more than one reaction is used');
  for (let i = 1; i < names.length; i++) assert.notEqual(names[i], names[i - 1], 'no immediate repeat');
});

test('a wrong answer plays a wrong reaction', () => {
  const { dom, played } = boot(QUIZ);
  choose(dom, 'q1', false);
  assert.match(played[0], /(mais-non-ca-va-pas|mais-pourquoi)\.ogg$/);
});

test('the last correct answer of a panel plays the completion flourish, not a voice', () => {
  const { dom, sound, played } = boot(QUIZ);
  choose(dom, 'q1', true);
  sound._state.lastPlayed = 0;
  const before = played.length;
  choose(dom, 'q2', true);
  assert.equal(played.length, before, 'completion is a tone, so no audio file is requested');
  assert.equal(sound.panelComplete(dom.window.document.querySelector('.slide-card')), true);
});

test('languages without recordings fall back to the tones', () => {
  const { dom, sound, played } = boot(QUIZ);
  sound.setLanguage('ru');
  choose(dom, 'q1', true);
  assert.equal(played.length, 0);
  assert.equal(sound.pickReaction('correct', 'ru', ''), '', 'no Russian recordings yet');
});

test('muting silences the lesson and is remembered', () => {
  const { dom, sound, played } = boot(QUIZ);
  sound.setEnabled(false);
  choose(dom, 'q1', true);
  assert.equal(played.length, 0);
  assert.equal(dom.window.localStorage.getItem('cosy-lesson-sound'), 'off');
  assert.equal(sound.toggle(), true);
  assert.equal(dom.window.localStorage.getItem('cosy-lesson-sound'), 'on');
});

test('teacher mode stays quiet while the class watches', () => {
  const { dom, sound, played } = boot(QUIZ);
  dom.window.document.documentElement.classList.add('cosy-teacher');
  choose(dom, 'q1', true);
  assert.equal(played.length, 0);
  assert.equal(sound.play('correct', { force: true }), true, 'a forced play still works');
});

test('tone shapes rotate through every variant', () => {
  const { sound } = boot(QUIZ);
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const shape = sound.pickTone('correct', sound._state.lastTone);
    sound._state.lastTone = shape.index;
    seen.add(shape.index);
    assert.notEqual(shape.index, -1);
  }
  assert.equal(seen.size, 3);
});

test('a panel is complete only when every group is answered correctly', () => {
  const { dom, sound } = boot(QUIZ);
  const panel = dom.window.document.querySelector('.slide-card');
  assert.equal(sound.panelComplete(panel), false);
  choose(dom, 'q1', true);
  assert.equal(sound.panelComplete(panel), false);
  choose(dom, 'q2', false);
  assert.equal(sound.panelComplete(panel), false);
});

test('the audio folder is found beside shared/js and beside a flat copy', () => {
  for (const [src, expected] of [
    ['https://x.test/shared/js/lesson-sound.js', 'https://x.test/shared/audio/reactions/'],
    ['https://x.test/lessons/_media/lesson-sound.js', 'https://x.test/lessons/_media/audio/reactions/']
  ]) {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://x.test/lesson', runScripts: 'outside-only' });
    const tag = dom.window.document.createElement('script');
    tag.src = src;
    dom.window.document.body.appendChild(tag);
    dom.window.eval(SOURCE);
    dom.window.CosyLessonSound.init({ language: 'fr' });
    assert.equal(dom.window.CosyLessonSound._state.base, expected);
  }
});
