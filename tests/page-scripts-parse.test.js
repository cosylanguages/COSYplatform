'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The root pages carry thousands of lines of inline JavaScript and no build step,
// so a broken template literal only shows up when someone opens the page. This
// parses every inline script without running it.
const SCRIPT = /<script([^>]*)>([\s\S]*?)<\/script>/g;

function inlineScripts(source) {
  const found = [];
  let match;
  SCRIPT.lastIndex = 0;
  while ((match = SCRIPT.exec(source))) {
    const [, attributes, code] = match;
    if (/\bsrc\s*=/.test(attributes)) continue;
    const type = /\btype\s*=\s*["']([^"']+)["']/.exec(attributes);
    if (type && !/javascript|ecmascript/i.test(type[1])) continue;
    if (!code.trim()) continue;
    found.push({
      code,
      line: source.slice(0, match.index).split('\n').length
    });
  }
  return found;
}

test('every inline script in the root pages parses', () => {
  const pages = fs.readdirSync(ROOT).filter((name) => name.endsWith('.html'));
  assert.ok(pages.length >= 10, `only ${pages.length} pages found`);

  const offenders = [];
  let checked = 0;
  let largest = 0;

  for (const page of pages) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const script of inlineScripts(source)) {
      checked += 1;
      largest = Math.max(largest, script.code.length);
      try {
        // Parsing only: the function is never called, so DOM globals are irrelevant.
        new Function(script.code);
      } catch (error) {
        offenders.push(`${page}:${script.line} ${error.name}: ${error.message}`);
      }
    }
  }

  assert.ok(checked >= 10, `only ${checked} inline scripts found`);
  // classroom.html, student.html and teacher.html each carry one script of about
  // 200 KB: the guard must be reading those, not a handful of one-liners.
  assert.ok(largest > 100000, `largest inline script is only ${largest} characters`);
  assert.deepEqual(offenders, [], `inline scripts that do not parse:\n${offenders.join('\n')}`);
});
