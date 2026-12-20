'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// Scan the renderers only: elsewhere in these 5,000-line pages `title`, `pos` and
// `word` are page titles and generated text, not deck content.
const RENDERERS = [
  { page: 'classroom.html', fn: 'renderXmlNodeToClassroomHtml' },
  { page: 'student.html', fn: 'renderXmlNodeToStudentHtml' },
  { page: 'teacher.html', fn: 'renderXmlNodeToTeacherHtml' }
];

// Attributes a deck author writes.
const DECK_ATTRIBUTES = [
  'alt', 'caption', 'placeholder', 'word', 'pos', 'definition', 'example',
  'synonyms', 'title', 'gap', 'answer', 'label', 'name'
];

// These helpers escape internally, so a call to them is not an offender.
const ESCAPES = /escapeHtml\(|escapeAttr\(|synonymLine\(|safeMediaSrc\(|blockquote\(|CosyI18n\.t\(/;

/** Every `${ ... }` in a template literal, brace matched, nested ones included. */
function expressions(source, offset = 0) {
  const found = [];
  let index = 0;
  while ((index = source.indexOf('${', index)) !== -1) {
    let depth = 0;
    let cursor = index + 1;
    for (; cursor < source.length; cursor += 1) {
      if (source[cursor] === '{') depth += 1;
      else if (source[cursor] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const text = source.slice(index + 2, cursor);
    found.push({ text, at: offset + index });
    found.push(...expressions(text, offset + index + 2));
    index = cursor + 1;
  }
  return found;
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

/** Brace-matched body of a named function. */
function functionBody(source, name) {
  const start = source.indexOf(`function ${name}`);
  assert.notEqual(start, -1, `${name} not found`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    else if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open, index + 1);
    }
  }
  throw new Error(`${name} is not closed`);
}

function rendererBodies() {
  return RENDERERS.map(({ page, fn }) => {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const body = functionBody(source, fn);
    return { page, source, body, offset: source.indexOf(body) };
  });
}

/**
 * Locals that hold deck content unescaped. A local assigned through escapeHtml
 * (classroom does this) is safe and is not collected.
 */
function taintedLocals(body, matches, pick) {
  const names = new Set();
  const assignment = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]*)/g;
  let match;
  while ((match = assignment.exec(body))) {
    const [, name, value] = match;
    const found = matches(value);
    if (!found) continue;
    if (ESCAPES.test(value)) continue;
    names.add(pick ? `${name}\u0000${found}` : name);
  }
  return names;
}

function offendersFor(matches, pick, label) {
  const offenders = [];
  for (const { page, source, body, offset } of rendererBodies()) {
    const tainted = taintedLocals(body, matches, pick);
    const bareNames = new Set([...tainted].map((entry) => entry.split('\u0000')[0]));
    const barePattern = bareNames.size
      ? new RegExp(`^\\s*(${[...bareNames].join('|')})\\s*$`)
      : null;

    for (const expression of expressions(body)) {
      if (ESCAPES.test(expression.text)) continue;
      const inline = matches(expression.text);
      const bare = barePattern ? barePattern.exec(expression.text) : null;
      if (!inline && !bare) continue;
      if (pick && !inline) {
        const name = bare[1];
        const known = [...tainted].find((entry) => entry.split('\u0000')[0] === name);
        if (!known || known.split('\u0000')[1] !== pick(expression.text)) continue;
      }
      offenders.push(`${page}:${lineOf(source, offset + expression.at)} \${${expression.text.trim()}}`);
    }
  }
  assert.deepEqual(offenders, [], `${label}:\n${offenders.join('\n')}`);
}

test('deck text never reaches markup unescaped', () => {
  offendersFor((value) => /textContent/.test(value), null, 'deck text rendered without escaping');
});

test('a deck attribute never reaches markup unescaped', () => {
  const attributeIn = (value) => {
    const match = /getAttribute\(\s*['"]([a-z-]+)['"]/.exec(value);
    return match && DECK_ATTRIBUTES.includes(match[1]) ? match[1] : null;
  };
  offendersFor(attributeIn, attributeIn, 'deck attributes rendered without escaping');
});
