'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const student = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');
const founder = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('the student workspace exposes a course request form and own-request list', () => {
  assert.match(student, /id="course-request-card"/);
  assert.match(student, /id="course-request-select"/);
  assert.match(student, /id="course-request-list"/);
  assert.match(student, /from\('course_access_requests'\)\.insert/);
  assert.match(student, /status: 'cancelled'/);
  assert.match(student, /window\.currentStudentManifest/);
  assert.match(student, /function requestCourseAccessFromDenied/);
  assert.match(student, /id="denied-request-status"/);
});

test('the student request text is escaped before it is rendered', () => {
  assert.match(student, /function escapeStudentHtml/);
  assert.match(student, /escapeStudentHtml\(request\.note\)/);
  assert.match(student, /escapeStudentHtml\(request\.review_note\)/);
});

test('the founder portal exposes a pending request queue', () => {
  assert.match(founder, /id="access-requests-container"/);
  assert.match(founder, /function renderCourseAccessRequests/);
  assert.match(founder, /rpc\('approve_course_access_request'/);
  assert.match(founder, /rpc\('decline_course_access_request'/);
  assert.match(founder, /course_access_requests/);
});
