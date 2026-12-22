'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The renderers used to hardcode these English strings, so every Russian, French,
// Italian and Greek deck showed "Type here..." and "Question". The translations
// existed in all five locales and nothing referenced them.
// The student and teacher views are one renderer (shared/js/lesson-render-xml.js), so the
// copy they ask for lives there; the classroom keeps its own skin.
const RENDERER = 'shared/js/lesson-render-xml.js';
const WIRED = [
  { page: 'classroom.html', key: 'lesson.typeHere', literal: '"Type here..."' },
  { page: 'classroom.html', key: 'lesson.questionFallback', literal: '"Question"' },
  { page: RENDERER, key: 'lesson.typeHere', literal: '"Type here..."' },
  { page: RENDERER, key: 'lesson.questionFallback', literal: '"Question"' },
  { page: RENDERER, key: 'lesson.selectPlaceholder', literal: '-- Select option --' },
  { page: RENDERER, key: 'lesson.essayTopicFallback', literal: '"Writing Assignment"' },
  { page: RENDERER, key: 'lesson.studentInputPlaceholder', literal: '"Student input..."' },
  { page: RENDERER, key: 'lesson.correctAnswer', literal: "'Correct Answer'" }
];

test('renderer UI strings come from the locale dictionaries', () => {
  for (const { page, key, literal } of WIRED) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.ok(new RegExp(`lessonText\\(\\s*["']${key.replace('.', '\\.')}["']`).test(source), `${page} never asks for ${key}`);
    const fallback = literal.replace(/^["']|["']$/g, '');
    const usage = new RegExp(`lessonText\\(\\s*["']${key.replace('.', '\\.')}["']\\s*,\\s*["']${fallback.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`);
    assert.match(source, usage, `${page} does not fall back to the English string for ${key}`);
  }
});

test('every lesson.* key the renderers ask for exists in all five locales', () => {
  const pages = ['classroom.html', 'shared/js/lesson-render-xml.js'];
  const keys = new Set();
  for (const page of pages) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const match of source.matchAll(/lessonText\(\s*["']([\w.]+)["']/g)) keys.add(match[1]);
  }
  assert.ok(keys.size >= 6, `only ${keys.size} keys found`);

  for (const lang of ['en', 'fr', 'ru', 'it', 'el']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${lang}.json`), 'utf8'));
    for (const key of keys) {
      assert.ok(dictionary[key], `${lang}.json has no ${key}`);
    }
  }
});
