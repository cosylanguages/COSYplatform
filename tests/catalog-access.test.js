'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function loadAccessRules() {
  const window = {};
  window.window = window;
  const context = { window, console, String, Array, Object };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, 'shared/js/access-rules.js'), 'utf8'), context);
  return window.CosyAccess;
}

test('staff roles can browse the catalog and students cannot', () => {
  const access = loadAccessRules();
  assert.equal(access.isStaff('teacher'), true);
  assert.equal(access.isStaff('founder'), true);
  assert.equal(access.isStaff('student'), false);
  assert.equal(access.isStaff('unknown'), false);
  assert.equal(access.isStaff('TEACHER'), true);
  assert.equal(access.isStaff(' TEACHER '), true);
  assert.equal(access.isStaff('Student'), false);
});

test('students are sent to their workspace from the catalog', () => {
  const access = loadAccessRules();
  assert.equal(access.catalogRedirect('student', ''), 'student.html');
  assert.equal(access.catalogRedirect('student', '?course=en-b1&level=b1'), 'student.html?course=en-b1&level=b1');
  assert.equal(access.catalogRedirect('teacher', '?course=en-b1'), null);
  assert.equal(access.catalogRedirect('founder', '?course=en-b1'), null);
  assert.equal(access.workspaceForRole('student'), 'student.html');
  assert.equal(access.workspaceForRole('teacher'), 'teacher.html');
  assert.equal(access.workspaceForRole('founder'), 'founder.html');
  assert.equal(access.normalizeRole('STUDENT'), 'student');
  assert.equal(access.normalizeRole('TEACHER'), 'teacher');
  assert.equal(access.normalizeRole('FOUNDER'), 'founder');
});

test('the catalog page delegates its routing to the shared rule', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('const isBareAppRoot ='));
  assert.ok(html.includes('bareRoot: isBareAppRoot && !lessonParam && !courseParam && !levelParam'));
  assert.ok(html.indexOf('catalogRoute({') < html.indexOf('renderPublicCatalog(authState)'));
});

test('a visitor cannot read the catalog, a roadmap or a lesson', () => {
  const access = loadAccessRules();
  for (const options of [
    {},
    { hasCourse: true, hasLevel: true },
    { hasLesson: true },
    { bareRoot: true },
    { bareRoot: true, search: '?lang=fr' }
  ]) {
    const route = access.catalogRoute({ authenticated: false, ...options });
    assert.equal(route.action, 'redirect');
    assert.equal(route.target, 'login.html');
    assert.equal(route.needsLogin, true);
  }
});

test('the bare app root sends a visitor to sign in and a member to their workspace', () => {
  const access = loadAccessRules();
  assert.equal(access.catalogRoute({ authenticated: false, bareRoot: true }).target, 'login.html');
  assert.equal(access.catalogRoute({ authenticated: false, bareRoot: true, search: '?lang=fr' }).target, 'login.html');
  assert.equal(access.catalogRoute({ authenticated: true, role: 'student', bareRoot: true }).target, 'student.html');
  assert.equal(access.catalogRoute({ authenticated: true, role: 'teacher', bareRoot: true }).target, 'teacher.html');
  assert.equal(access.catalogRoute({ authenticated: true, role: 'founder', bareRoot: true }).target, 'founder.html');
});

test('landingForRole maps only known roles', () => {
  const access = loadAccessRules();
  assert.equal(access.landingForRole('student'), 'student.html');
  assert.equal(access.landingForRole('TEACHER'), 'teacher.html');
  assert.equal(access.landingForRole(' founder '), 'founder.html');
  assert.equal(access.landingForRole('visitor'), null);
  assert.equal(access.landingForRole(''), null);
  assert.equal(access.landingForRole(undefined), null);
});

test('signed-in members keep today’s routing', () => {
  const access = loadAccessRules();
  assert.equal(
    access.catalogRoute({ authenticated: true, role: 'student', search: '?course=en-a1' }).target,
    'student.html?course=en-a1'
  );
  assert.equal(
    access.catalogRoute({ authenticated: true, role: 'student', hasLesson: true, search: '?lesson=x' }).target,
    'student.html?lesson=x'
  );
  assert.equal(
    access.catalogRoute({ authenticated: true, role: 'teacher', hasLesson: true, search: '?lesson=x' }).target,
    'teacher.html?lesson=x'
  );
  assert.equal(access.catalogRoute({ authenticated: true, role: 'teacher' }).view, 'catalog');
  assert.equal(access.catalogRoute({ authenticated: true, role: 'founder', hasCourse: true, hasLevel: true }).view, 'roadmap');
});

test('the catalog page delegates its routing to the shared rule', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('shared/js/access-rules.js'));
  assert.ok(html.includes('window.CosyAccess.catalogRoute({'));
  assert.ok(html.indexOf('catalogRoute({') < html.indexOf('renderPublicCatalog(authState)'));
  assert.ok(html.includes('route.needsLogin'));
  assert.ok(html.includes('(route && route.isVisitor)'));
  // A lesson deep link still asks for an account.
  assert.match(html, /if \(route\.needsLogin\) \{\s*window\.location\.href = `login\.html\?redirect=/);
});

test('the sign-in page is the private front door and offers no self sign-up', () => {
  const html = fs.readFileSync(path.join(root, 'login.html'), 'utf8');
  assert.ok(!html.includes('signup.html'));
  assert.ok(!html.includes('data-ecosystem-strip'));
  assert.ok(!html.includes('ecosystem-strip.js'));
  assert.ok(html.includes('login.footerNote'));
  const signup = fs.readFileSync(path.join(root, 'signup.html'), 'utf8');
  assert.ok(!signup.includes('id="signup-form"'));
  assert.ok(signup.includes('Accounts are created by the founder'));
});

test('the hub page checks the signed-in role before rendering', () => {
  const html = fs.readFileSync(path.join(root, 'hub.html'), 'utf8');
  assert.ok(html.includes('shared/js/access-rules.js'));
  assert.ok(html.includes('window.CosyAccess.isStaff(role)'));
  assert.ok(html.includes('window.CosyAccess.catalogRedirect(role, window.location.search)'));
  assert.ok(html.indexOf('if (!isStaff)') < html.indexOf('renderHubCatalog('));
});

test('the React catalog and course routes are staff-only', () => {
  const app = fs.readFileSync(path.join(root, 'web/src/App.jsx'), 'utf8');
  assert.ok(app.includes('function RequireStaff'));
  assert.ok(app.includes("role !== 'teacher' && role !== 'founder'"));
  assert.ok(app.includes('<RequireStaff><Catalog /></RequireStaff>'));
  assert.ok(app.includes('<RequireStaff><Course /></RequireStaff>'));
  const header = fs.readFileSync(path.join(root, 'web/src/components/Header.jsx'), 'utf8');
  assert.ok(header.includes("item.to !== '/catalog' || canBrowseCatalog"));
});

test('the student catalog merges granted courses that the manifest lacks', () => {
  const html = fs.readFileSync(path.join(root, 'student.html'), 'utf8');
  assert.ok(html.includes('async function withGrantedCourses(manifest)'));
  assert.ok(html.includes("from('courses')"));
  assert.ok(html.includes('const fullManifest = await withGrantedCourses(manifest);'));
  assert.ok(html.includes('Array.isArray(window.CosyAuth.FULL_MANIFEST)'));
});

test('a visitor does not see a course the founder hid from the preview', () => {
  const access = loadAccessRules();
  const courses = [{ id: 'general-en-a1' }, { id: 'paid-fr-c1' }];
  const ids = list => list.map(course => course.id).join(',');

  assert.equal(ids(access.visibleCourses(courses, ['paid-fr-c1'], false)), 'general-en-a1');
  assert.equal(ids(access.visibleCourses(courses, new Set(['paid-fr-c1']), false)), 'general-en-a1');
  assert.equal(ids(access.visibleCourses(courses, null, false)), 'general-en-a1,paid-fr-c1');
  assert.equal(ids(access.visibleCourses(courses, ['paid-fr-c1'], true)), 'general-en-a1,paid-fr-c1');
  assert.equal(ids(access.visibleCourses(null, ['x'], false)), '');
});

test('the catalog reads the hidden list and refuses a hidden roadmap', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes("client.rpc('hidden_course_ids')"));
  assert.ok(html.includes('window.CosyAccess.visibleCourses(manifest, hiddenIds, !isVisitor)'));
  assert.ok(html.includes('window.catalogHiddenCourseIds.has(courseParam)'));
});
