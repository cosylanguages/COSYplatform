import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { gapIsCorrect, validateGapBlock, validateMatchingBlock } from '../web/src/utils/answers.js';
import { selectedWord, wordAtPoint } from '../web/src/utils/wordAtPoint.js';

const gapBlock = {
  gaps: [
    { id: 'g1', answers: ['looking forward to', 'looking forward'] },
    { id: 'g2', answers: ['put off', 'postpone'] }
  ]
};

test('a gap accepts every pipe-separated answer after normalising case and spacing', () => {
  assert.equal(gapIsCorrect(gapBlock.gaps[0], '  Looking   Forward To  '), true);
  assert.equal(gapIsCorrect(gapBlock.gaps[0], 'looking forward'), true);
  assert.equal(gapIsCorrect(gapBlock.gaps[0], 'looking'), false);
  assert.equal(gapIsCorrect(gapBlock.gaps[0], ''), false);
});

test('validateGapBlock marks empty values neutral unless markEmpty is requested', () => {
  assert.deepEqual(validateGapBlock(gapBlock, { g1: 'looking forward to' }), { g1: 'ok', g2: '' });
  assert.deepEqual(validateGapBlock(gapBlock, { g1: 'wrong' }), { g1: 'bad', g2: '' });
  assert.deepEqual(validateGapBlock(gapBlock, { g1: '' }, { markEmpty: true }), { g1: 'bad', g2: 'bad' });
});

test('validateMatchingBlock compares each left item with its right value', () => {
  const block = {
    pairs: [
      { left: 'put off', right: 'postpone' },
      { left: 'run out of', right: 'have none left' }
    ]
  };
  assert.deepEqual(validateMatchingBlock(block, { 'put off': 'postpone' }), {
    'put off': 'ok',
    'run out of': ''
  });
  assert.deepEqual(validateMatchingBlock(block, { 'put off': 'have none left', 'run out of': 'postpone' }), {
    'put off': 'bad',
    'run out of': 'bad'
  });
});

function domWithText(text) {
  const dom = new JSDOM(`<p id="line">${text}</p>`);
  const paragraph = dom.window.document.getElementById('line');
  return { dom, doc: dom.window.document, textNode: paragraph.firstChild };
}

test('wordAtPoint expands from a caret to the surrounding word', () => {
  const { doc, textNode } = domWithText('Hello world today');
  doc.caretRangeFromPoint = () => ({ startContainer: textNode, startOffset: 8 });
  assert.equal(wordAtPoint(10, 10, doc), 'world');
});

test('wordAtPoint keeps apostrophes and strips edge punctuation', () => {
  const { doc, textNode } = domWithText('“Don’t” stop.');
  doc.caretPositionFromPoint = () => ({ offsetNode: textNode, offset: 3 });
  assert.equal(wordAtPoint(10, 10, doc), 'Don’t');
});

test('wordAtPoint supports non-Latin letters', () => {
  const { doc, textNode } = domWithText('Мы говорим по-русски');
  doc.caretRangeFromPoint = () => ({ startContainer: textNode, startOffset: 4 });
  assert.equal(wordAtPoint(10, 10, doc), 'говорим');
});

test('selectedWord returns the first selected token', () => {
  const dom = new JSDOM('<p>look forward to the weekend</p>');
  const selection = dom.window.getSelection();
  const range = dom.window.document.createRange();
  range.selectNodeContents(dom.window.document.querySelector('p'));
  selection.addRange(range);
  assert.equal(selectedWord(dom.window.document), 'look');
});
