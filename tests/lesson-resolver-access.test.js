'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'shared', 'js', 'lesson-resolver.js'),
  'utf8'
);

test('the student resolver never falls through to lessons.body', () => {
  const start = source.indexOf('// 2. Try canonical');
  const end = source.indexOf('// 3. Fallback');
  assert.ok(start >= 0 && end > start, 'resolver keeps the canonical/legacy sections');
  const canonical = source.slice(start, end);
  assert.match(canonical, /if \(!studentView\)/);
  assert.match(canonical, /\.from\('lessons'\)/);
});
