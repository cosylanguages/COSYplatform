'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const catalog = require('../shared/js/course-catalog.js');

const COURSES = [
  { id: 'general-en-a1', title: 'General English A1', track: 'General', lang: 'en', level: 'a1' },
  { id: 'general-en-b1', title: 'General English B1', track: 'General', lang: 'en', level: 'b1' },
  { id: 'exam-en-b1', title: 'Exam EN B1', track: 'Exam', lang: 'en', level: 'b1' },
  { id: 'general-fr-a1', title: 'General French A1', track: 'General', lang: 'fr', level: 'a1' }
];

function mountCatalog() {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/hub.html' });
  const picked = [];
  const instance = catalog.mount(dom.window.document.getElementById('root'), {
    manifest: COURSES,
    profile: { role: 'teacher', language_access: ['en', 'fr'] },
    role: 'teacher',
    onPick: (course) => picked.push(course.id)
  });
  return { document: dom.window.document, picked, instance };
}

test('clicking a course opens it, even though the course sits inside a family section', () => {
  const { document, picked } = mountCatalog();

  const button = document.querySelector('[data-course-id="general-en-a1"]');
  assert.ok(button, 'the course renders as a button');
  button.click();

  assert.deepEqual(picked, ['general-en-a1'], 'the course is picked, not swallowed by the family filter');
});

test('clicking the course copy inside the button still opens the course', () => {
  const { document, picked } = mountCatalog();

  document.querySelector('[data-course-id="general-en-b1"] strong').click();

  assert.deepEqual(picked, ['general-en-b1']);
});

test('the family chips still filter instead of opening a course', () => {
  const { document, picked } = mountCatalog();

  const examChip = [...document.querySelectorAll('button[data-family]')].find((el) => el.getAttribute('data-family') === 'Exam');
  assert.ok(examChip, 'the Exam family chip renders');
  examChip.click();

  assert.deepEqual(picked, [], 'a filter click never opens a course');
  const results = document.querySelector('[data-results]').textContent;
  assert.match(results, /Exam EN B1/);
  assert.doesNotMatch(results, /General English A1/, 'the family filter applied');
});

test('the family section wrapper does not answer to the filter selector', () => {
  const { document } = mountCatalog();

  const section = document.querySelector('.cosy-explorer__family');
  assert.ok(section);
  assert.equal(section.getAttribute('data-family'), null, 'a section must not shadow the family chips');
});
