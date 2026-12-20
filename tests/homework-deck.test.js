/**
 * The first homework deck: French A1 Week 1 phonetics, ou [u] against u [y].
 *
 * A homework deck is assigned, not taught, so every slide must be a homework slide; and it is done
 * alone, so every self-check must carry its answer and the words must be the ones the teacher named.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-phonetique-ou-u.xml');
const source = readFileSync(FILE, 'utf8');

function parse(xml) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => errors.push(error.message));
  const dom = new JSDOM(xml, { contentType: 'application/xml', virtualConsole });
  assert.deepEqual(errors, [], 'well-formed XML');
  return dom.window.document;
}

const doc = parse(source);
const slides = [...doc.querySelectorAll('cosy-slide')];

test('the deck is a homework deck', () => {
  assert.equal(doc.documentElement.getAttribute('id'), 'fr-a1-w1-hw-phonetique-ou-u');
  assert.ok(slides.length >= 6, `${slides.length} slides`);
  for (const slide of slides) {
    assert.equal(slide.getAttribute('homework'), 'true', `${slide.getAttribute('id')} is homework`);
  }
});

test('it teaches exactly the six words the teacher asked for', () => {
  const words = ['vous', 'menu', 'jour', 'université', 'bijouterie', 'lune'];
  for (const word of words) {
    assert.ok(source.includes(`>${word}<`) || source.includes(`>${word} `), `${word} is in the deck`);
  }
  const table = doc.querySelector('cosy-table');
  const firstColumn = [...table.querySelectorAll('cosy-table-row')]
    .map((row) => row.querySelector('cosy-table-cell').textContent.trim());
  assert.deepEqual(firstColumn.sort(), [...words].sort());
});

test('the transcription table has one gap per word, with the answer in the gap', () => {
  const table = doc.querySelector('cosy-table');
  const gaps = [...table.querySelectorAll('cosy-table-cell[gap]')];
  assert.equal(gaps.length, 6);
  const answers = gaps.map((gap) => gap.getAttribute('gap'));
  assert.deepEqual(answers, ['[vu]', '[ʒuʁ]', '[biʒutʁi]', '[məny]', '[ynivɛʁsite]', '[lyn]']);
  assert.notEqual(table.getAttribute('bank'), 'none', 'the chips help a learner alone at home');
});

test('the sort asks for the two sounds, not the words', () => {
  const boxes = [...doc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['ou [u]', 'u [y]']);
  const items = [...doc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 6);
  for (const item of items) {
    const word = item.textContent.trim();
    const expected = ['menu', 'université', 'lune'].includes(word) ? '1' : '0';
    assert.equal(item.getAttribute('box'), expected, `${word} goes to box ${expected}`);
  }
});

test('every self-check carries its answer', () => {
  const questions = [...doc.querySelectorAll('cosy-test-question')];
  assert.ok(questions.length >= 8, `${questions.length} questions`);
  for (const question of questions) {
    const correct = [...question.querySelectorAll('cosy-test-item')]
      .filter((item) => item.getAttribute('correct') === 'true');
    assert.equal(correct.length, 1, question.querySelector('cosy-test-question-text').textContent);
  }
});

test('it explains the [w] trap and the dropped e', () => {
  assert.match(source, /\[w\]/);
  assert.match(source, /oui/);
  assert.match(source, /biʒutʁi/);
});

test('the roadmap lists the deck so it can be opened and assigned', () => {
  const roadmap = JSON.parse(readFileSync(join(ROOT, 'roadmaps', 'general-fr-a1.json'), 'utf8'));
  const entry = roadmap.sequence.find((item) => item.id === 'fr-a1-w1-hw-phonetique-ou-u');
  assert.ok(entry, 'listed');
  assert.equal(entry.lessonFile, 'lessons/general-french-a1/fr-a1-w1-hw-phonetique-ou-u.xml');
  assert.match(entry.unit, /Devoirs/);
});
