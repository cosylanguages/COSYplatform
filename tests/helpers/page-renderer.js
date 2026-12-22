'use strict';

// Runs a page's real deck renderer against a real DOM. The pages are browser
// scripts with no build step, so this is the only way to exercise a branch
// without opening a lesson by hand.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', '..');

function functionSource(page, name) {
  const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const start = source.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`${page} has no ${name}`);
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

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

// Only the page's helpers are stubbed; the renderer itself is the real code. `extras` names the
// page functions the renderer calls, so a renderer that delegates to a local helper is still
// exercised as the page runs it.
function loadRenderer(page, name, translations = {}, extras = [], globals = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const { window } = dom;
  const context = vm.createContext({
    window,
    document: window.document,
    Node: window.Node,
    console,
    escapeHtml,
    lessonText: (key, fallback) => (key in translations ? translations[key] : fallback),
    handleBlankInput: () => {},
    answersMap: {},
    currentRole: 'teacher',
    ...globals
  });
  // A page's renderer delegates to the shared module; load it first so the page function
  // is exercised on its real path rather than on a stub.
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8'), context);
  const sources = extras.map((extra) => functionSource(page, extra)).join('\n');
  vm.runInContext(`${sources}\n${functionSource(page, name)}\n;globalThis.__renderer = ${name};`, context);
  // `context` lets a test read the page globals the renderer writes to, such as the classroom's
  // answer key (`answersMap`), which is the only place a graded blank's answer is recorded.
  return { render: context.__renderer, window, document: window.document, context };
}

function nodeFrom(document, html) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  return wrapper;
}

module.exports = { loadRenderer, nodeFrom, functionSource, ROOT };
