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
