'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const student = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');
const founder = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('student can open a report form from the assigned teacher card', () => {
  assert.match(student, /id="report-teacher-btn"/);
  assert.match(student, /function openTeacherReport/);
  assert.match(student, /id="report-teacher-panel"/);
  assert.match(student, /id="report-teacher-category"/);
  assert.match(student, /function submitTeacherReport/);
  assert.match(student, /\.from\('moderation_reports'\)/);
  assert.match(student, /boundary_violation/);
  assert.match(student, /target_user_id: teacherId/);
});

test('founder has a moderation queue that can triage, resolve and dismiss', () => {
  assert.match(founder, /id="moderation-reports-section"/);
  assert.match(founder, /id="moderation-reports-container"/);
  assert.match(founder, /function loadModerationReports/);
  assert.match(founder, /function reviewModerationReport/);
  assert.match(founder, /\.from\('moderation_reports'\)/);
  assert.match(founder, /await loadModerationReports\(\)/);
  assert.match(founder, /'triaged'/);
  assert.match(founder, /'resolved'/);
  assert.match(founder, /'dismissed'/);
});

test('founder queue filters to open and urgent reports and sorts urgent first', () => {
  assert.match(founder, /id="moderation-report-filter"/);
  assert.match(founder, /filter === 'urgent'/);
  assert.match(founder, /row\.priority === 'urgent' \? 0 : 2/);
  assert.match(founder, /No reports match this filter/);
  assert.match(founder, /id="moderation-report-summary"/);
  assert.match(founder, /openCount/);
});
