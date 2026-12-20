'use strict';

// The three pages each implement the deck format. This test runs the real
// renderer functions out of the real pages against a real DOM, so a branch that
// silently drops a deck element fails here instead of in a lesson.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

function functionSource(page, name) {
  const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start !== -1, `${page} has no ${name}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`could not read the body of ${name} in ${page}`);
}

// The pages are browser scripts: they use the page's helpers and the DOM.
// Everything a renderer may reach for is stubbed here, and nothing about the
// renderer itself is replaced.
function loadRenderer(page, name) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const { window } = dom;
  const context = vm.createContext({
    window,
    document: window.document,
    Node: window.Node,
    console,
    escapeHtml: (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch])),
    lessonText: (key, fallback) => {
      const dictionary = { 'lesson.essayTopicFallback': 'Writing Assignment' };
      return dictionary[key] || fallback;
    },
    handleBlankInput: () => {},
    currentRole: 'teacher'
  });
  vm.runInContext(`${functionSource(page, name)}\n;globalThis.__renderer = ${name};`, context);
  return { render: context.__renderer, window };
}

function essayDom(window) {
  const document = window.document;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = '<cosy-essay words="60"><cosy-essay-topic>Parle de ta famille</cosy-essay-topic></cosy-essay>';
  return wrapper;
}

const RENDERERS = [
  { page: 'classroom.html', name: 'renderXmlNodeToClassroomHtml' },
  { page: 'teacher.html', name: 'renderXmlNodeToTeacherHtml' }
];

for (const { page, name } of RENDERERS) {
  test(`${page} renders the topic of an essay task`, () => {
    const { render, window } = loadRenderer(page, name);
    const html = render(essayDom(window), 'essay');
    assert.match(html, /Parle de ta famille/, 'the essay topic is missing from the output');
    assert.match(html, /<textarea/, 'the essay task renders no writing box');
  });

  test(`${page} falls back to a translated label when the topic is missing`, () => {
    const { render, window } = loadRenderer(page, name);
    const wrapper = window.document.createElement('div');
    wrapper.innerHTML = '<cosy-essay></cosy-essay>';
    const html = render(wrapper, 'essay');
    assert.match(html, /Writing Assignment/, 'a topic-less essay renders no label at all');
  });

  test(`${page} escapes the essay topic`, () => {
    const { render, window } = loadRenderer(page, name);
    const wrapper = window.document.createElement('div');
    wrapper.innerHTML = '<cosy-essay><cosy-essay-topic>&lt;img src=x onerror=alert(1)&gt;</cosy-essay-topic></cosy-essay>';
    const html = render(wrapper, 'essay');
    assert.ok(!/<img/i.test(html), 'the topic reached markup as a tag');
    assert.match(html, /&lt;img/, 'the topic was not escaped');
  });
}
