'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('the founder portal exposes a course access form and grant table', () => {
  assert.match(html, /id="grant-student"/);
  assert.match(html, /id="grant-course"/);
  assert.match(html, /id="grant-valid-until"/);
  assert.match(html, /id="grants-table-container"/);
  assert.match(html, /async function loadCourseAccess\(\)/);
  assert.match(html, /async function grantCourseAccess\(\)/);
  assert.match(html, /async function revokeCourseAccess\(/);
});

test('grant and revoke write the canonical access_grants table', () => {
  assert.match(html, /\.from\('access_grants'\)\.insert\(payload\)/);
  assert.match(html, /\.from\('access_grants'\)\.update\(payload\)/);
  assert.match(html, /revoked_at: new Date\(\)\.toISOString\(\)/);
  assert.doesNotMatch(html, /\.from\('access_grants'\)\.delete\(/);
  assert.match(html, /valid_until: validUntil \|\| null/);
  assert.match(html, /granted_by: window\.currentUserId \|\| null/);
  assert.match(html, /id="grant-show-revoked"/);
});

test('user-management values are escaped before they reach an attribute', () => {
  assert.match(html, /const langsValue = escapeText\(langsStr\)/);
  assert.match(html, /const levelValue = escapeText\(p\.course_level \|\| '\*'\)/);
  assert.match(html, /const sessionsValue = escapeText\(sessionsStr\)/);
  assert.match(html, /value="\$\{langsValue\}"/);
  assert.match(html, /value="\$\{levelValue\}"/);
  assert.match(html, /value="\$\{sessionsValue\}"/);
});

test('the founder course picker hides announced-only courses', () => {
  assert.match(html, /manifestById/);
  assert.match(html, /manifestCourse\.status !== 'not_yet_available'/);
  assert.match(html, /openableCourses/);
});

test('the founder teacher-language sync expands a wildcard instead of throwing', () => {
  assert.match(html, /requested\.includes\('\*'\)/);
  assert.match(html, /fallbackLanguages/);
  assert.doesNotMatch(html, /Wildcard teacher access cannot be represented/);
});

test('the old fake balance top-up is gone', () => {
  assert.doesNotMatch(html, /topUpStudentBalance/);
  assert.doesNotMatch(html, /\+ 8 Lessons/);
  assert.doesNotMatch(html, /founder-student-id/);
});
