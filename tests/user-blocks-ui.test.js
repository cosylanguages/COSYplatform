'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const student = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');

test('student can block the assigned teacher and remove the block', () => {
  assert.match(student, /id="block-teacher-btn"/);
  assert.match(student, /function blockCurrentTeacher/);
  assert.match(student, /\.from\('user_blocks'\)\s*\.insert/);
  assert.match(student, /id="student-blocks-card"/);
  assert.match(student, /function loadStudentBlocks/);
  assert.match(student, /function unblockUser/);
  assert.match(student, /\.from\('user_blocks'\)\s*\.delete/);
});
