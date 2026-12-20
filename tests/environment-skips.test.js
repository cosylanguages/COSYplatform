'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// Two suites read the sibling COSYpractice checkout. Without it they used to throw while loading,
// so the whole suite read as "2 failed" on every machine that had only this repo. The failure was
// indistinguishable from a regression, which is the worst property a test can have.
const GUARDED = ['tests/course-daily.test.js', 'tests/student-daily.render.test.js'];

test('a suite that needs the sibling checkout skips instead of failing', () => {
  for (const file of GUARDED) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(source, /const PRACTICE = path\.join\(__dirname, '\.\.\/\.\.\/COSYpractice\/data\/daily'\)/,
      `${file} does not look for the sibling checkout before reading it`);
    assert.match(source, /if \(!fs\.existsSync\(PRACTICE\)\) \{/, `${file} reads the bank without checking it exists`);
    assert.match(source, /\{ skip: '[^']+' \}/, `${file} does not skip with a reason`);
    const guardAt = source.indexOf('if (!fs.existsSync(PRACTICE))');
    const readAt = source.indexOf('COSYpractice/data/daily/en/speaking.json');
    assert.ok(guardAt !== -1 && readAt !== -1 && guardAt < readAt, `${file} guards after the read, so the throw still happens`);
  }
});

test('the skip is a skip, not a silent pass', () => {
  for (const file of GUARDED) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(source, /if \(!fs\.existsSync\(PRACTICE\)\) \{\s*return;\s*\}/, `${file} returns without registering a skipped test`);
  }
});
