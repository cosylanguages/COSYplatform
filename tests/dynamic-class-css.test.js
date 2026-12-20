'use strict';

// A class name that appears nowhere in the markup can still be live: the page
// builds it by concatenation, as in `'teacher-event teacher-event--' + event.tone`.
// Deleting that rule as "dead CSS" strips the colour from every schedule row.
// So: every class prefix the script concatenates must still have a rule.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function cssClasses(css) {
  return new Set([...css.matchAll(/\.([a-z][a-z0-9_-]+)/g)].map((m) => m[1]));
}

// Only a class attribute can build a class: `class="teacher-event teacher-event--' + tone`
// is one, `getElementById('sidebar-tab-' + tab)` is an id and is not. The attribute
// may be closed by " or by the quote of the string it lives in, and the page writes
// it both ways.
function concatenatedPrefixes(script) {
  const prefixes = new Set();
  for (let at = script.indexOf('class="'); at !== -1; at = script.indexOf('class="', at + 7)) {
    const from = at + 7;
    const stop = script.slice(from).search(/["'`]/);
    if (stop === -1) continue;
    const literal = script.slice(from, from + stop).trim();
    if (!literal || script.slice(from + stop + 1).trimStart()[0] !== '+') continue;
    const last = literal.split(/\s+/).pop();
    if (last.endsWith('-')) prefixes.add(last);
  }
  return prefixes;
}

for (const page of ['teacher.html', 'student.html', 'classroom.html', 'founder.html', 'hub.html', 'index.html']) {
  test(`${page} keeps a rule for every class prefix its script builds`, () => {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const style = source.match(/<style[^>]*>([\s\S]*?)<\/style>/);
    if (!style) return;
    const defined = [...cssClasses(style[1])];
    const prefixes = [...concatenatedPrefixes(source)];
    const missing = prefixes.filter((prefix) => !defined.some((name) => name.startsWith(prefix)));
    assert.deepEqual(missing, [], `${page} builds these classes at runtime with no CSS rule: ${missing.join(', ')}`);
  });
}
