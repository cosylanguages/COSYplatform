'use strict';

// The student home carried a static "Live classroom" card: an empty icon plate, a sentence about a
// "room code" no screen has ever asked for, and an "Enter Classroom" button in the sage accent on an
// otherwise orange page. The sidebar already offers the same link and the next-lesson hero carries the
// real entry, so the card was duplication with misleading copy.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'student.html'), 'utf8');

test('the student home has no duplicated classroom card', () => {
  assert.doesNotMatch(html, /student-session-card/);
  assert.doesNotMatch(html, /room code/i, 'no screen asks for a room code, so no copy may promise one');
});

test('the classroom entry the student needs is still there', () => {
  assert.match(html, /id: 'classroom'[^}]*href: 'classroom\.html'/, 'the sidebar must still link the classroom');
});

test('no stylesheet styles a card that no longer exists', () => {
  for (const file of ['shared/css/editorial.css', 'shared/css/dashboard-shell.css']) {
    const css = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(css, /student-session-card/, file + ' still styles the removed card');
  }
});
