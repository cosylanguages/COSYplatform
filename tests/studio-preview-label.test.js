'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(ROOT, 'lesson-studio.html'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-studio.js'), 'utf8');

// The panel draws the author's blocks, not the converted lesson. It used to be titled "Student
// preview — Exactly what students will see", which was false: publishing turns every block into a
// different element. An author checking their lesson against a shape it will never have is worse
// than no preview, so the panel says what it is and the student view is one link away.
test('the block check does not claim to be the student view', () => {
  assert.doesNotMatch(page, /Exactly what students will see/, 'the page still promises the student shape');
  assert.doesNotMatch(js, /Exactly what students will see/, 'the script still promises the student shape');
  assert.match(page, /<h2 id="preview-title">Block check<\/h2>/);
  assert.match(page, /A learner sees the converted lesson/);
  assert.match(js, /A learner sees the converted lesson/);
});

test('the student view is one link away, once the lesson is published', () => {
  assert.match(page, /<a id="preview-as-student" href="student.html" hidden>Open the published lesson<\/a>/,
    'the panel carries no link to the published lesson');
  assert.match(page, /<span id="preview-as-student-hint">Publish the lesson to open what a learner sees\.<\/span>/,
    'nothing explains why the link is hidden before publishing');
  assert.match(js, /link\.href = 'student\.html\?lesson=' \+ encodeURIComponent\(state\.publishedLessonId\)/,
    'the link does not point at the published lesson');
  assert.match(js, /state\.publishedLessonId = publishedId;\s*\n\s*updateStudentPreviewLink\(\);/, 'publishing does not reveal the link');
});

test('the toolbar and the toggle speak the same language as the panel', () => {
  assert.match(page, /<button id="preview-button"[^>]*>Block check<\/button>/);
  assert.match(page, /<button id="preview-mode-student" type="button" aria-pressed="true">Blocks<\/button>/);
  assert.match(page, /<button id="preview-mode-teacher" type="button" aria-pressed="false">Blocks \+ keys<\/button>/);
});
