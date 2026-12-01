'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadAuthGuard() {
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'shared', 'js', 'auth-guard.js'),
    'utf8'
  );
  const sandbox = {
    window: { location: { href: '' } },
    console,
    Set,
    Date,
    Promise,
    JSON,
    Math,
    String,
    Array,
    Object,
  };
  vm.runInNewContext(source, sandbox, { filename: 'auth-guard.js' });
  return sandbox.window.CosyAuth;
}

test('an active per-course grant opens a course outside the profile language and level', () => {
  const auth = loadAuthGuard();
  const profile = { role: 'student', language_access: ['fr'], course_level: 'a1' };
  const course = { id: 'general-en-b2', lang: 'en', level: 'b2' };

  assert.equal(auth.isCourseAccessible(course, profile), false);
  auth.grantedCourseIds = new Set(['general-en-b2']);
  assert.equal(auth.isCourseAccessible(course, profile), true);
});

test('a granted course can be opened by id even when the static manifest lacks it', () => {
  const auth = loadAuthGuard();
  const profile = { role: 'student', language_access: [], course_level: 'a1' };

  assert.equal(auth.canAccessCourseId('granted-only-course', profile), false);
  auth.grantedCourseIds = new Set(['granted-only-course']);
  assert.equal(auth.canAccessCourseId('granted-only-course', profile), true);
});

test('the grant cache comes from the server predicate, not browser date maths', async () => {
  const auth = loadAuthGuard();
  let called = null;
  auth.client = {
    rpc: async (name) => {
      called = name;
      return { data: [{ course_id: 'a' }, { course_id: 'b' }], error: null };
    }
  };

  const ids = await auth.loadAccessGrants();
  assert.equal(called, 'list_my_active_course_grants');
  assert.deepEqual([...ids], ['a', 'b']);
});

test('a founder still has unrestricted access', () => {
  const auth = loadAuthGuard();
  assert.equal(
    auth.isCourseAccessible({ id: 'general-en-c2', lang: 'en', level: 'c2' }, { role: 'founder' }),
    true
  );
});
