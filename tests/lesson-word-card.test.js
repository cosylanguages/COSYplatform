'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const CARD = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-word-card.js'), 'utf8');
const RENDER = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8');

function load() {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  dom.window.eval(CARD);
  return dom.window;
}

const ENTRY = {
  id: 'en:tea:noun',
  word: 'tea',
  form: 'noun',
  gender: '',
  transcription: '/tiː/',
  plural_form: '',
  levels: {
    a1: { definitions: ['a hot drink made from leaves', 'an afternoon meal'], examples: [{ sentence: 'Two teas, please.' }] }
  }
};

test('the card model reads the senses, the example, the transcription and the gender', () => {
  const win = load();
  const model = win.CosyWordCard.model(ENTRY, 'a1');
  assert.equal(model.word, 'tea');
  assert.equal(model.pos, 'noun');
  assert.deepEqual(model.senses, ['a hot drink made from leaves', 'an afternoon meal']);
  assert.deepEqual(model.examples, ['Two teas, please.']);
  assert.equal(model.transcription, '/tiː/');
});

test('a gendered entry carries its gender and article into the card', () => {
  const win = load();
  const model = win.CosyWordCard.model({ id: 'fr:thé:noun', word: 'thé', gender: 'masculin', article: 'le', levels: { a1: { definitions: ['boisson chaude'] } } });
  assert.equal(model.gender, 'masculin');
  assert.equal(model.article, 'le');
});

test('a word with an id is located by that id, not by the first row that shares the word', () => {
  const win = load();
  win.CosyVocabIndex = {
    work: [
      { id: 'en:work:noun', pos: 'noun', file: 'b2/work.json' },
      { id: 'en:work:verb', pos: 'verb', file: 'a1/jobs.json' }
    ]
  };
  assert.equal(win.CosyWordCard.locate('work', 'en:work:verb').file, 'a1/jobs.json');
  assert.equal(win.CosyWordCard.locate('work', '').file, 'b2/work.json');
  assert.equal(win.CosyWordCard.locate('nothing', ''), null);
});

// The wordlist row is the word and its meaning. Position, example, synonyms and the raw COSYdictionary id
// used to be printed in the row, which is the dictionary's job, not the lesson's.
test('the row prints the word and its meaning, and the word opens the card', () => {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  dom.window.eval(RENDER);
  const xml = `<?xml version="1.0"?>
<cosy-lesson><cosy-slide><cosy-vocabulary title="Words" language="en">
  <cosy-vocabulary-item word="tea" pos="noun" cosydictionary="en:tea:noun" definition="a hot drink" example="Two teas, please." synonyms="cha, chai" icon="lessons/_media/week1/cafe-4-tea.png"/>
</cosy-vocabulary></cosy-slide></cosy-lesson>`;
  const doc = new dom.window.DOMParser().parseFromString(xml, 'application/xml');
  const html = dom.window.CosyLessonRenderXml.render(doc.querySelector('cosy-slide'), { mode: 'student', lessonText: (k, f) => f, getSavedInput: () => '' }, 'k');
  const out = new JSDOM(`<div>${html}</div>`).window.document;

  const term = out.querySelector('.cosy-vocab-item__term');
  assert.equal(term.textContent, 'tea');
  assert.equal(term.getAttribute('data-word-card'), 'tea');
  assert.equal(term.getAttribute('data-word-card-id'), 'en:tea:noun');
  assert.equal(out.querySelector('.cosy-vocab-item__def').textContent, 'a hot drink');
  assert.equal(out.querySelector('.cosy-vocab-item__pos'), null, 'position belongs to the card');
  assert.equal(out.querySelector('.cosy-vocab-item__ex'), null, 'the example belongs to the card');
  assert.equal(out.querySelector('.cosy-vocab-item__src'), null, 'the raw id is not learner copy');
  assert.match(html, /cosy-vocab-item__icon/, 'the picture stays, it is what the word means');
  assert.match(html, /add-vocab-btn/, 'the word can still be added to the learner list');
});

test('the three lesson pages load the card', () => {
  for (const page of ['student.html', 'teacher.html', 'classroom.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(html, /shared\/js\/lesson-word-card\.js\?v=/, `${page} must load the word card`);
  }
});
