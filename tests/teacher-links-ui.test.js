'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('the founder portal exposes a teacher-student link form and table', () => {
  assert.match(html, /id="link-teacher"/);
  assert.match(html, /id="link-student"/);
  assert.match(html, /id="teacher-links-container"/);
  assert.match(html, /async function loadTeacherLinks\(\)/);
  assert.match(html, /async function linkTeacherStudent\(\)/);
  assert.match(html, /async function unlinkTeacherStudent\(/);
});

test('teacher links use the canonical teacher_students table', () => {
  assert.match(html, /\.from\('teacher_students'\)\.select\('teacher_id, student_id, status, created_at'\)/);
  assert.match(html, /\.from\('teacher_students'\)\s*\.upsert\(/);
  assert.match(html, /\.from\('teacher_students'\)\s*\.delete\(\)/);
});
