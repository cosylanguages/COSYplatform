'use strict';

// cosy-record appears in 613 decks and is self-closing: the prompt is the
// instruction above it, so the branch has to name the task and its limit. Both
// views used to render nothing at all for it.

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadRenderer, nodeFrom } = require('./helpers/page-renderer');

const RENDERERS = [
  { page: 'classroom.html', name: 'renderXmlNodeToClassroomHtml' },
  { page: 'teacher.html', name: 'renderXmlNodeToTeacherHtml' }
];

for (const { page, name } of RENDERERS) {
  test(`${page} renders a recording task as a speaking card`, () => {
    const { render, document } = loadRenderer(page, name);
    const html = render(nodeFrom(document, '<cosy-record time="90"/>'), 'rec');
    assert.match(html, /Speaking task/, 'the task is not named');
    assert.match(html, /1:30/, 'the time limit is not shown as m:ss');
    assert.match(html, /Record it in your lesson view/, 'the learner is not told where to record');
  });

  test(`${page} shows a one-minute default when the deck names no time`, () => {
    const { render, document } = loadRenderer(page, name);
    const html = render(nodeFrom(document, '<cosy-record/>'), 'rec');
    assert.match(html, /1:00/, 'a task without a time renders no limit');
  });

  test(`${page} uses the page language for the card`, () => {
    const { render, document } = loadRenderer(page, name, {
      'lesson.speakingTask': 'Tâche orale',
      'lesson.speakingTaskHint': 'Dis-le à voix haute.'
    });
    const html = render(nodeFrom(document, '<cosy-record time="60"/>'), 'rec');
    assert.match(html, /Tâche orale/, 'the card ignored the translated label');
    assert.ok(!/Speaking task/.test(html), 'the English fallback leaked into a translated card');
  });
}
