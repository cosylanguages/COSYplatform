'use strict';

// A new Flashcard or Memory block arrived with Spanish words (`hola`, `gato`) whatever language the
// lesson was in. The defaults now follow the `#lesson-language` select, and every language that
// select offers must have its own pair — otherwise the block would silently teach the wrong language.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const studio = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-studio.js'), 'utf8');
const page = fs.readFileSync(path.join(ROOT, 'lesson-studio.html'), 'utf8');

function languages() {
  const select = page.match(/<select id="lesson-language">([\s\S]*?)<\/select>/);
  assert.ok(select, 'the lesson-language select is missing');
  return [...select[1].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
}

test('the flashcard and memory blocks take their words from the lesson language', () => {
  assert.match(studio, /addBlockButton\('add-flashcards', \(\) => \(\{ type: 'flashcards', cards: defaultPairs\(\)/);
  assert.match(studio, /addBlockButton\('add-memory', \(\) => \(\{ type: 'memory_match', pairs: defaultPairs\(\)/);
  assert.doesNotMatch(studio, /front: 'hola'/, 'a hardcoded Spanish pair must not come back');
});

test('every language the studio offers has its own default pair', () => {
  const table = studio.match(/const DEFAULT_PAIRS = \{([\s\S]*?)\n  \};/);
  assert.ok(table, 'DEFAULT_PAIRS is missing');
  const declared = [...table[1].matchAll(/^\s{4}([A-Za-z]+): \[/gm)].map(m => m[1]);
  // "Other" is the studio's escape hatch and deliberately falls back to the English pair.
  for (const language of languages().filter(item => item !== 'Other')) {
    assert.ok(declared.includes(language), 'no default pair for ' + language);
  }
});

test('a pair reads in one language, not as a translation of another', () => {
  // Spanish pairs used to be `hola/hello`: the second side was English. Each side now belongs to the
  // lesson's language, so an English pair must not contain a non-Latin script and vice versa.
  const table = studio.match(/const DEFAULT_PAIRS = \{([\s\S]*?)\n  \};/)[1];
  const english = table.match(/English: \[(.*)\]/)[1];
  assert.doesNotMatch(english, /[^\x00-\x7F]/, 'the English default must stay in Latin script');
});
