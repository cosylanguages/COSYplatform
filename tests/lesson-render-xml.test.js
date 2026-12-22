'use strict';

// One renderer, two views. The student page and the teacher page each carried their own
// copy of the lesson renderer (326 and 245 lines), and the teacher copy tested `tag` where
// it meant `tagName`, so it threw on every table, sort, image and link - which put
// "This lesson could not be loaded" in front of the teacher. Both pages now call
// shared/js/lesson-render-xml.js with a mode.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window;
global.Node = dom.window.Node;
global.document = dom.window.document;
dom.window.CosyLessonSkin = require('../shared/js/lesson-skin.js');
dom.window.CosyLessonMatch = require('../shared/js/lesson-match.js');
dom.window.CosyLessonTable = require('../shared/js/lesson-table.js');
dom.window.CosyLessonOrder = require('../shared/js/lesson-order.js');
const renderXml = require('../shared/js/lesson-render-xml.js');

function parse(xml) {
  return new dom.window.DOMParser().parseFromString(`<cosy-slide>${xml}</cosy-slide>`, 'application/xml').documentElement;
}

const student = (xml, prefix) => renderXml.render(parse(xml), { mode: 'student' }, prefix || 's');
const teacher = (xml, prefix) => renderXml.render(parse(xml), { mode: 'teacher' }, prefix || 't');

test('the student view keeps every answer in the markup', () => {
  const gap = student('<cosy-input answer="went"><cosy-input-item>went</cosy-input-item></cosy-input>');
  assert.match(gap, /data-answer="went"/, 'a gap without its answer cannot be graded');
  const select = student('<cosy-select><cosy-select-item correct="true">Я из Греции.</cosy-select-item><cosy-select-item>Я с Греции.</cosy-select-item></cosy-select>');
  assert.match(select, /data-correct-value="Я из Греции\."/, 'a select without its right option cannot be graded');
  const quiz = student('<cosy-test><cosy-test-question><cosy-test-question-text>Q</cosy-test-question-text><cosy-test-item correct="true">right</cosy-test-item><cosy-test-item>wrong</cosy-test-item></cosy-test-question></cosy-test>');
  assert.match(quiz, /data-correct="1"/, 'a quiz option without the flag cannot be marked');
  assert.equal((quiz.match(/type="radio"/g) || []).length, 2, 'the student gets controls');
});

test('the word-order practice renders in both views and only the teacher sees the sentence', () => {
  const xml = '<cosy-order id="en-w1l1-order"><cosy-order-item answer="Is it coffee?" words="Is | it | coffee?"/></cosy-order>';
  const pupil = student(xml);
  assert.match(pupil, /data-order-item/, 'the widget is mounted, not dropped as an unknown tag');
  assert.match(pupil, /data-word="coffee\?"/, 'the chips are the sentence');
  assert.doesNotMatch(pupil, /cosy-order__answer/, 'a student never receives the answer');
  assert.match(pupil, /data-answer="Is it coffee\?"/, 'teacher mode reads [data-answer] off the item');
  const tutor = teacher(xml);
  assert.match(tutor, /cosy-order__answer/, 'the teacher gets the sentence under the task');
});

test('the teacher view shows the answer key instead of a control', () => {
  const gap = teacher('<cosy-input answer="went"><cosy-input-item>went</cosy-input-item></cosy-input>');
  assert.match(gap, /Answer Key:/);
  assert.match(gap, /disabled/, 'a teacher does not type into the exercise');
  const select = teacher('<cosy-select><cosy-select-item correct="true">right</cosy-select-item><cosy-select-item>wrong</cosy-select-item></cosy-select>');
  assert.match(select, /Answer Key:/);
  assert.match(select, /right/);
});

test('teacher notes are the teacher view only', () => {
  const xml = '<cosy-teacher-notes type="instruction" title="Stage aim"><p>Elicit the rule</p></cosy-teacher-notes><p>Student text</p>';
  assert.doesNotMatch(student(xml), /Elicit the rule/, 'a student must never receive a teacher note');
  const shown = teacher(xml);
  assert.match(shown, /teacher-note-box/);
  assert.match(shown, /Elicit the rule/);
  assert.match(shown, /Student text/, 'the rest of the slide still renders');
});

test('a table, a sort and an image render in the teacher view', () => {
  // The old teacher renderer threw here: `tag` is undefined, so the branch itself raised.
  const table = teacher('<cosy-table id="t1"><cosy-table-row><cosy-table-cell>je</cosy-table-cell><cosy-table-cell gap="suis"/></cosy-table-row></cosy-table>');
  assert.ok(table.length > 40, 'a table slide must render');
  const sort = teacher('<cosy-sort id="s1"><cosy-sort-box label="Past"/><cosy-sort-item box="0">went</cosy-sort-item></cosy-sort>');
  assert.ok(sort.length > 40, 'a sort slide must render');
  const image = teacher('<cosy-image src="lessons/_media/people/girl.svg" alt="girl"/>');
  assert.match(image, /<img/, 'the teacher sees the same picture the student sees');
});

test('an element the renderer does not know is passed through, not dropped', () => {
  const html = student('<p>before</p><cosy-unknown>kept</cosy-unknown>');
  assert.match(html, /kept/);
});

test('both pages call the one renderer', () => {
  const studentPage = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');
  const teacherPage = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  for (const [name, page] of [['student.html', studentPage], ['teacher.html', teacherPage]]) {
    assert.match(page, /shared\/js\/lesson-render-xml\.js\?v=/, `${name} does not load the renderer`);
  }
  assert.match(studentPage, /CosyLessonRenderXml\.render\(node, \{\n\s+escapeHtml,/, 'the student page keeps its own renderer');
  assert.match(teacherPage, /mode: "teacher"/, 'the teacher page does not ask for the teacher view');

  // A copy would come back as a long function body; a delegation is a few lines.
  for (const [name, page, fn] of [
    ['student.html', studentPage, 'renderXmlNodeToStudentHtml'],
    ['teacher.html', teacherPage, 'renderXmlNodeToTeacherHtml']
  ]) {
    const start = page.indexOf(`function ${fn}(`);
    assert.notEqual(start, -1, `${name} has no ${fn}`);
    let depth = 0, end = start;
    for (let i = page.indexOf('{', start); i < page.length; i += 1) {
      if (page[i] === '{') depth += 1;
      else if (page[i] === '}') { depth -= 1; if (depth === 0) { end = i + 1; break; } }
    }
    const lines = page.slice(start, end).split('\n').length;
    assert.ok(lines <= 14, `${name}: ${fn} is ${lines} lines, so it is a second renderer again`);
  }
});

test('the renderer carries no page-specific helper of its own', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8');
  assert.doesNotMatch(source, /function saveStudentInput|function getSavedStudentInput|function escapeHtml\(/, 'the page helpers must stay on the page');
  assert.match(source, /ctx\.escapeHtml/);
  assert.match(source, /ctx\.getSavedInput/);
});

// A dialogue blank is a box, not an underscore: the learner types the missing words into the line.
test('a blank inside a dialogue is a box the learner types into', () => {
  const xml = '<cosy-blockquote>🧑 Hello, my name is James. And you?\n🙋 Hello, my name is <cosy-gap/>.</cosy-blockquote>';
  const html = student(xml);
  assert.equal((html.match(/class="cosy-gap__input"/g) || []).length, 1, 'the blank did not become a box');
  assert.match(html, /Hello, my name is <span class="cosy-gap"><input/, 'the box is not inside the sentence');
  assert.ok(!html.includes('______'), 'an underscore survived');
  assert.match(html, /oninput="saveStudentInput\('s_cosy-blockquote_0_gap_0', this\.value\)"/, 'the box does not save');
});

test('a blank with an authored answer is graded, a personal one is not', () => {
  const xml = '<cosy-blockquote>A: J’ai <cosy-gap/> frères.\nB: J’en ai <cosy-gap answer="deux|2"/>.</cosy-blockquote>';
  const html = student(xml);
  assert.equal((html.match(/data-answer=/g) || []).length, 1, 'only the keyed blank may carry an answer');
  assert.match(html, /data-answer="deux\|2"/, 'a keyed blank lost its answer');
});

test('a personal blank stays typeable for the teacher, a keyed one shows its key', () => {
  const html = teacher('<cosy-blockquote>A: Bonjour, je m’appelle James.\nB: Bonjour, je m’appelle <cosy-gap/>.</cosy-blockquote>');
  assert.match(html, /class="cosy-gap__input"[^>]*aria-label/, 'the teacher got no box to demonstrate with');
  assert.ok(!/disabled/.test(html), 'a blank with no key cannot be answered, so a teacher must be able to type in it');
  assert.ok(!/saveStudentInput/.test(html), 'the teacher view must never save an answer');
});

test('the teacher sees the answer in the box and cannot type in it', () => {
  const xml = '<cosy-blockquote>A: J’ai <cosy-gap answer="deux"/> frères.\nB: Bien !</cosy-blockquote>';
  const html = teacher(xml);
  assert.match(html, /class="cosy-gap__input"[^>]*value="deux"[^>]*disabled/);
  assert.ok(!/oninput="saveStudentInput/.test(html), 'the teacher view asked the teacher to save an answer');
});
