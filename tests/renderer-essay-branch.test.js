'use strict';

// cosy-essay appears in 111 decks. The teacher view had no branch at all, and the
// classroom branch printed a fixed label instead of the task's own topic.

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadRenderer, nodeFrom } = require('./helpers/page-renderer');

const RENDERERS = [
  { page: 'classroom.html', name: 'renderXmlNodeToClassroomHtml' },
  { page: 'teacher.html', name: 'renderXmlNodeToTeacherHtml' }
];

for (const { page, name } of RENDERERS) {
  test(`${page} renders the topic of an essay task`, () => {
    const { render, document } = loadRenderer(page, name);
    const html = render(nodeFrom(document, '<cosy-essay words="60"><cosy-essay-topic>Parle de ta famille</cosy-essay-topic></cosy-essay>'), 'essay');
    assert.match(html, /Parle de ta famille/, 'the essay topic is missing from the output');
    assert.match(html, /<textarea/, 'the essay task renders no writing box');
  });

  test(`${page} labels an essay that carries no topic`, () => {
    const { render, document } = loadRenderer(page, name);
    const html = render(nodeFrom(document, '<cosy-essay></cosy-essay>'), 'essay');
    assert.match(html, /Writing Assignment/, 'a topic-less essay renders no label at all');
  });

  test(`${page} escapes the essay topic`, () => {
    const { render, document } = loadRenderer(page, name);
    const html = render(nodeFrom(document, '<cosy-essay><cosy-essay-topic>&lt;img src=x onerror=alert(1)&gt;</cosy-essay-topic></cosy-essay>'), 'essay');
    assert.ok(!/<img/i.test(html), 'the topic reached markup as a tag');
    assert.match(html, /&lt;img/, 'the topic was not escaped');
  });
}
