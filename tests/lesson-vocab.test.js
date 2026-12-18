const test = require('node:test');
const assert = require('node:assert/strict');
const Vocab = require('../shared/js/lesson-vocab.js');

test('normalise keeps term, definition and example and drops empty words', () => {
  assert.equal(Vocab.normalise({ word: '   ' }), null);
  assert.deepEqual(Vocab.normalise({ word: ' γεια σου ', definition: ' χαιρετισμός ', pos: 'φράση' }), {
    id: '',
    term: 'γεια σου',
    meaning: 'χαιρετισμός',
    example: '',
    pos: 'φράση',
    source: ''
  });
});

test('mergeWords dedupes by id, then by term, and keeps the existing entry first', () => {
  const existing = [{ id: 'en:hello:phrase', term: 'hello', meaning: 'a greeting' }];
  const merged = Vocab.mergeWords(existing, [
    { id: 'en:hello:phrase', term: 'hello', meaning: 'a greeting' },
    { term: 'Hello ', meaning: 'the same word, no id' },
    { term: 'coffee', meaning: 'a drink' }
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].term, 'hello');
  assert.equal(merged[1].term, 'coffee');
});

test('addWords without a session keeps the words on the device copy', async () => {
  const store = {};
  global.localStorage = {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = value; }
  };
  const vocabPath = require.resolve('../shared/js/lesson-vocab.js');
  delete require.cache[vocabPath];
  const DeviceVocab = require('../shared/js/lesson-vocab.js');

  const first = await DeviceVocab.addWords([{ term: 'καφές', meaning: 'ζεστό ρόφημα' }], { language: 'el' });
  assert.deepEqual([first.added, first.where], [1, 'device']);
  const again = await DeviceVocab.addWords([{ term: 'καφές', meaning: 'ζεστό ρόφημα' }], { language: 'el' });
  assert.deepEqual([again.added, again.where], [0, 'device']);
  assert.equal(DeviceVocab.localWords('el').length, 1);
  delete global.localStorage;
});

test('synonymLine prints a muted "= ..." line and nothing when the list is empty', () => {
  assert.equal(Vocab.synonymLine(''), '');
  assert.equal(Vocab.synonymLine(null), '');
  assert.equal(Vocab.synonymLine(' , '), '');
  assert.equal(Vocab.synonymLine('hi'), '<div class="cosy-vocab-item__syn">= hi</div>');
  assert.equal(Vocab.synonymLine('hi, hey'), '<div class="cosy-vocab-item__syn">= hi, hey</div>');
});

test('synonymLine drops repeats, caps the line at three words and escapes the text', () => {
  assert.equal(Vocab.synonymLine('hi, Hi , hey, hi'), '<div class="cosy-vocab-item__syn">= hi, hey</div>');
  assert.equal(Vocab.synonymLine('a, b, c, d'), '<div class="cosy-vocab-item__syn">= a, b, c</div>');
  assert.equal(Vocab.synonymLine('a & b'), '<div class="cosy-vocab-item__syn">= a &amp; b</div>');
});
