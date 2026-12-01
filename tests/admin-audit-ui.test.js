'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const founder = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('the founder portal shows the admin change log', () => {
  assert.match(founder, /id="admin-audit-section"/);
  assert.match(founder, /id="admin-audit-container"/);
  assert.match(founder, /from\('admin_audit_log'\)/);
  assert.match(founder, /function loadAdminAudit/);
  assert.match(founder, /function auditStateSummary/);
});

test('the audit labels cover profile and teacher-link events', () => {
  assert.match(founder, /profile\.access_changed/);
  assert.match(founder, /teacher_link\.created/);
  assert.match(founder, /teacher_link\.status_changed/);
  assert.match(founder, /teacher_link\.deleted/);
  assert.match(founder, /user_block\.created/);
  assert.match(founder, /user_block\.deleted/);
});

test('admin actions refresh the change log', () => {
  assert.match(founder, /await loadAdminAudit\(\)\.catch/);
  assert.match(founder, /await loadAdminAudit\(\);/);
});
