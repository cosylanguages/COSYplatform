'use strict';

// The founder runs the school and teaches every language. Nothing in the catalog,
// the access checks or the classroom may depend on a founder's language_access:
// that column is for teachers, who teach one or two languages.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function loadAuthGuard() {
  const sandbox = {
    window: { location: { href: '' } },
    console,
    Set,
    Map,
    Date,
    Promise,
    JSON,
    Math,
    String,
    Array,
    Object
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'shared/js/auth-guard.js'), 'utf8'), sandbox, { filename: 'auth-guard.js' });
  return sandbox.window.CosyAuth;
}

function loadCatalog() {
  const sandbox = { window: {}, console, JSON, Math, String, Array, Object, Set };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'shared/js/course-catalog.js'), 'utf8'), sandbox, { filename: 'course-catalog.js' });
  return sandbox.window.CosyCourseCatalog;
}

const COURSES = [
  { id: 'general-en-a1', title: 'General English A1', track: 'General', lang: 'en', level: 'a1' },
  { id: 'general-fr-a1', title: 'General French A1', track: 'General', lang: 'fr', level: 'a1' },
  { id: 'general-ru-b2', title: 'General Russian B2', track: 'General', lang: 'ru', level: 'b2' },
  { id: 'general-el-a1', title: 'General Greek A1', track: 'General', lang: 'el', level: 'a1' },
  { id: 'general-tt-a1', title: 'General Tatar A1', track: 'General', lang: 'tt', level: 'a1', status: 'not_yet_available' }
];

const founder = { role: 'founder', id: 'f1' };

test('a founder with no language_access sees every course, in every language', () => {
  const catalog = loadCatalog();
  const scoped = catalog.scopeCourses({ courses: COURSES, profile: founder, role: 'founder' });
  assert.deepEqual(scoped.map(c => c.id).sort(), COURSES.map(c => c.id).sort());
});

test('a founder also sees the courses that are not released yet', () => {
  const catalog = loadCatalog();
  const scoped = catalog.scopeCourses({ courses: COURSES, profile: founder, role: 'founder' });
  assert.ok(scoped.some(c => c.id === 'general-tt-a1'));
  assert.equal(catalog.canOpenCourse(COURSES[4], founder, 'founder'), true);
});

test('a teacher is still scoped by language_access', () => {
  const catalog = loadCatalog();
  const teacher = { role: 'teacher', language_access: ['fr'] };
  const scoped = catalog.scopeCourses({ courses: COURSES, profile: teacher, role: 'teacher' });
  assert.deepEqual(scoped.map(c => c.id), ['general-fr-a1']);
});

test('the access check opens any language for a founder', () => {
  const auth = loadAuthGuard();
  for (const course of COURSES) {
    assert.equal(auth.isCourseAccessible(course, founder), true, course.id);
    assert.equal(auth.canAccessCourseId(course.id, founder), true, course.id);
  }
});

test('a founder can open a course the manifest does not list', () => {
  const auth = loadAuthGuard();
  assert.equal(auth.canAccessCourseId('a-course-added-yesterday', founder), true);
});

test('founders count as staff, so the catalog is theirs to browse', () => {
  const sandbox = { window: {}, console, String, Array, Object };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'shared/js/access-rules.js'), 'utf8'), sandbox, { filename: 'access-rules.js' });
  const access = sandbox.window.CosyAccess;
  assert.equal(access.isStaff('founder'), true);
  assert.equal(access.catalogRedirect('founder', '?course=general-el-a1'), null);
  assert.equal(access.workspaceForRole('founder'), 'founder.html');
});

test('the classroom counts a founder as a teaching presence', () => {
  const source = fs.readFileSync(path.join(root, 'web/src/hooks/useClassroomSync.js'), 'utf8');
  assert.match(source, /teacher: role === 'teacher' \|\| role === 'founder' \? 1 : 0/);
  assert.match(source, /entry\.role === 'teacher' \|\| entry\.role === 'founder'/);
});
