'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const teacher = fs.readFileSync(path.join(__dirname, '..', 'teacher.html'), 'utf8');

test('teacher can report a concern from the student progress table', () => {
  assert.match(teacher, /id="teacher-report-panel"/);
  assert.match(teacher, /id="teacher-report-category"/);
  assert.match(teacher, /function openTeacherStudentReport/);
  assert.match(teacher, /function submitTeacherStudentReport/);
  assert.match(teacher, /\.from\('moderation_reports'\)\s*\.insert/);
  assert.match(teacher, /surface: 'teacher_student_progress'/);
  assert.match(teacher, /data-student-id="\$\{escapeHtml\(r\.student_id\)\}"/);
  assert.match(teacher, /target_user_id: teacherReportTarget\.id/);
});

test('teacher can block and unblock a student from the progress table', () => {
  assert.match(teacher, /id="teacher-blocks-card"/);
  assert.match(teacher, /function blockTeacherStudent/);
  assert.match(teacher, /function unblockTeacherStudent/);
  assert.match(teacher, /Blocked from the teacher student table/);
  assert.match(teacher, /onclick="unblockTeacherStudent\(/);
});
