const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const studentHtml = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');

test('student.html saves progress through the one correct saveAnswer signature', () => {
  const calls = [...studentHtml.matchAll(/CosyProgress\.saveAnswer\(([^)]*)\)/g)];
  assert.equal(calls.length, 1, 'expected exactly one saveAnswer call');
  assert.match(calls[0][1], /lessonPath,\s*key,\s*val/, 'saveAnswer must receive (lessonPath, key, value)');
});

test('lesson renderers do not call saveAnswer from inline handlers', () => {
  assert.doesNotMatch(
    studentHtml,
    /on(?:input|change|click)="[^"]*CosyProgress\.saveAnswer/,
    'inline handlers must use saveStudentInput, which owns the lesson id'
  );
});
