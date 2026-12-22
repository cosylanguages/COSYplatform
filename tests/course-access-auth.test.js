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

test('a hidden course is refused to a student deep link and open to the founder', () => {
  const auth = loadAuthGuard();
  const profile = { role: 'student', language_access: ['en'], course_level: 'a1' };
  const course = { id: 'pronunciation-en-a1', lang: 'en', level: 'a1', status: 'not_yet_available' };
  auth.grantedCourseIds = new Set(['pronunciation-en-a1']);

  // Hiding closes discovery and the deep link. It does not revoke a grant that
  // already exists, because the hidden legacy A2 course still has learners on it.
  assert.equal(auth.canAccessCourseId('pronunciation-en-a1', profile), false);
  assert.equal(auth.isCourseAccessible(course, profile), true);
  assert.equal(auth.isCourseAccessible(course, { role: 'founder' }), true);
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

test('active enrollments are cached as separate learning products', async () => {
  const auth = loadAuthGuard();
  let called = null;
  auth.client = {
    rpc: async (name) => {
      called = name;
      return {
        data: [
          { enrollment_id: 'e-fr', course_id: 'general-fr-a1', language: 'fr', cefr: 'a1', course_type: 'general' },
          { enrollment_id: 'e-it', course_id: 'general-it-a2', language: 'it', cefr: 'a2', course_type: 'general' }
        ],
        error: null
      };
    }
  };

  const rows = await auth.loadActiveEnrollments();
  assert.equal(called, 'list_my_active_enrollments');
  assert.deepEqual(rows.map(row => row.course_id), ['general-fr-a1', 'general-it-a2']);
  assert.deepEqual([...auth.enrollmentCourseIds], ['general-fr-a1', 'general-it-a2']);
});

test('an enrollment can open its course even without a language_access match', () => {
  const auth = loadAuthGuard();
  auth.enrollmentCourseIds = new Set(['general-it-a2']);
  assert.equal(
    auth.isCourseAccessible({ id: 'general-it-a2', lang: 'it', level: 'a2' }, { role: 'student', language_access: ['fr'], course_level: 'a1' }),
    true
  );
});

test('a teacher can open every level in a language they teach', () => {
  const auth = loadAuthGuard();
  const teacher = { role: 'teacher', language_access: ['en'], course_level: 'a1' };
  assert.equal(auth.isCourseAccessible({ id: 'general-en-b2', lang: 'en', level: 'b2' }, teacher), true);
  assert.equal(auth.isCourseAccessible({ id: 'general-fr-b2', lang: 'fr', level: 'b2' }, teacher), false);
});
