'use strict';

// Eleven escaping helpers live across the root pages and shared modules. They are
// deliberately left as copies (each module must work when loaded alone, in the
// browser and under `require`), but a copy that stops escaping a quote is a hole,
// so every copy has to escape the same five characters.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// An apostrophe may be written &#39; or &#039;; both are the same character.
const REQUIRED = [['&amp;'], ['&lt;'], ['&gt;'], ['&quot;'], ['&#39;', '&#039;']];

function sources() {
  const files = fs.readdirSync(ROOT).filter((name) => name.endsWith('.html'));
  const shared = fs.readdirSync(path.join(ROOT, 'shared', 'js'))
    .filter((name) => name.endsWith('.js'))
    .map((name) => path.join('shared', 'js', name));
  return [...files, ...shared];
}

function helperBodies() {
  const found = [];
  for (const file of sources()) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const pattern = /function\s+(escapeHtml|escapeAttr|escapeText|esc)\s*\([^)]*\)\s*\{|const\s+(escapeHtml|escapeAttr|escapeText|esc)\s*=\s*\(/g;
    let match;
    while ((match = pattern.exec(source)) !== null) {
      const open = source.indexOf('{', match.index);
      const end = source.indexOf('};', open) === -1 ? source.indexOf('\n    }', open) : source.indexOf('};', open);
      found.push({ file, name: match[1] || match[2], body: source.slice(match.index, end === -1 ? open + 400 : end) });
    }
  }
  return found;
}

test('every escaping helper escapes & < > " and \'', () => {
  const helpers = helperBodies();
  assert.ok(helpers.length >= 20, `only ${helpers.length} escaping helpers found`);
  const lax = [];
  for (const { file, name, body } of helpers) {
    const missing = REQUIRED.filter((variants) => !variants.some((entity) => body.includes(entity))).map((variants) => variants[0]);
    if (missing.length) lax.push(`${file} ${name}: missing ${missing.join(', ')}`);
  }
  assert.deepEqual(lax, [], 'escaping helpers that leave a character unescaped:\n' + lax.join('\n'));
});

test('an escaping helper is defined in every page that renders deck or database text', () => {
  for (const page of ['classroom.html', 'student.html', 'teacher.html', 'founder.html']) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(source, /function\s+(escapeHtml|escapeText)|(escapeHtml|escapeText)\s*=/, `${page} renders text with no escaping helper`);
  }
});
