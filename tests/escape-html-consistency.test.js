'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', 'dist', '.git', '.agent_tmp']);

const HELPERS = /\bfunction\s+(escapeHtml|esc|escHtml|escapeAttr)\s*\(([^)]*)\)\s*\{/g;

// The contract every copy must meet. Five characters, and null/undefined read as
// empty while numbers and objects stringify: a helper that drops a number is a
// helper that silently blanks a score or a price.
function canonical(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

const FIXTURES = [
  'plain text',
  '&', '<', '>', '"', "'",
  '<script>alert(\'x\')</script>',
  'Tom & Jerry < "quoted" \'single\'',
  "title='broken'",
  null,
  undefined,
  0,
  42,
  false,
  { toString() { return '<object>'; } }
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(js|mjs|html)$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** Brace-matched body of every escaping helper in one file. */
function helpersIn(source) {
  const found = [];
  HELPERS.lastIndex = 0;
  let match;
  while ((match = HELPERS.exec(source))) {
    const start = source.indexOf('{', match.index);
    let depth = 0;
    let index = start;
    for (; index < source.length; index += 1) {
      if (source[index] === '{') depth += 1;
      else if (source[index] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    found.push({
      name: match[1],
      params: match[2],
      body: source.slice(start, index + 1),
      line: source.slice(0, match.index).split('\n').length
    });
  }
  return found;
}

function collect() {
  const copies = [];
  for (const file of walk(ROOT)) {
    const source = fs.readFileSync(file, 'utf8');
    for (const helper of helpersIn(source)) {
      copies.push({ file: path.relative(ROOT, file), ...helper });
    }
  }
  return copies;
}

test('every escaping helper in the repository behaves like the contract', () => {
  const copies = collect();
  // A test that finds no copies would pass for the wrong reason.
  assert.ok(copies.length >= 30, `found only ${copies.length} escaping helpers`);

  const offenders = [];
  for (const copy of copies) {
    let fn;
    try {
      fn = new Function(`return function (${copy.params}) ${copy.body}`)();
    } catch (error) {
      offenders.push(`${copy.file}:${copy.line} ${copy.name} could not be evaluated (${error.message})`);
      continue;
    }
    for (const fixture of FIXTURES) {
      let actual;
      let expected;
      try {
        actual = fn(fixture);
        expected = canonical(fixture);
      } catch (error) {
        offenders.push(`${copy.file}:${copy.line} ${copy.name} threw on ${String(fixture)}`);
        break;
      }
      if (actual !== expected) {
        offenders.push(
          `${copy.file}:${copy.line} ${copy.name}(${JSON.stringify(fixture)}) = ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`
        );
        break;
      }
    }
  }

  assert.deepEqual(offenders, [], `escaping helpers disagree with the contract:\n${offenders.join('\n')}`);
});

test('the canonical contract escapes the five characters and keeps numbers', () => {
  assert.equal(canonical('<a href="x">Tom & Jerry\'s</a>'), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  assert.equal(canonical(null), '');
  assert.equal(canonical(undefined), '');
  assert.equal(canonical(0), '0');
  assert.equal(canonical(false), 'false');
});
