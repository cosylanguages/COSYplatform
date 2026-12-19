'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const catalog = require('../shared/js/course-catalog.js');

const COURSES = [
  { id: 'general-en-b1', title: 'General English B1', track: 'General', lang: 'en', level: 'b1' },
  { id: 'general-en-a1', title: 'General English A1', track: 'General', lang: 'en', level: 'a1' },
  { id: 'exam-en-b1', title: 'Exam EN B1', track: 'Exam', lang: 'en', level: 'b1' },
  { id: 'spoken-en-a2', title: 'Spoken EN A2', track: 'Spoken', lang: 'en', level: 'a2' },
  { id: 'intro-en', title: 'Introductory Diagnostic', track: 'General', lang: 'en', level: 'introductory-english' },
  { id: 'general-fr-a1', title: 'General French A1', track: 'General', lang: 'fr', level: 'a1' }
];

test('one language at a time, one column per family, levels in CEFR order', () => {
  const families = catalog.group(COURSES, 'en');
  assert.deepEqual(families.map(f => f.key), ['General', 'Speaking', 'Exam']);
  const general = families[0];
  assert.deepEqual(general.rows.map(r => r.id), ['general-en-a1', 'general-en-b1', 'intro-en']);
  assert.deepEqual(families[2].rows.map(r => r.id), ['exam-en-b1']);
});

test('empty families are dropped so the grid has no blank columns', () => {
  const families = catalog.group(COURSES, 'fr');
  assert.deepEqual(families.map(f => f.key), ['General']);
});

test('manifest tracks map onto the six product families', () => {
  assert.equal(catalog.familyOf({ track: 'General' }), 'General');
  assert.equal(catalog.familyOf({ track: 'Spoken' }), 'Speaking');
  assert.equal(catalog.familyOf({ track: 'Exam' }), 'Exam');
  assert.equal(catalog.familyOf({ track: 'Travelling' }), 'Travelling');
  assert.equal(catalog.familyOf({ track: 'Relocation' }), 'Relocation');
  assert.equal(catalog.familyOf({ track: 'Professional' }), 'Professional');
  assert.equal(catalog.familyOf({ track: 'Discussion' }), 'Discussion');
});

test('only languages that carry courses are offered', () => {
  assert.deepEqual(catalog.languagesWithCourses(COURSES).map(l => l.code), ['en', 'fr']);
  assert.deepEqual(catalog.languagesWithCourses([]), []);
});

test('unknown levels sort after C2 rather than first', () => {
  assert.equal(catalog.levelRank('a1'), 0);
  assert.equal(catalog.levelRank('c2'), 5);
  assert.ok(catalog.levelRank('introductory-english') > catalog.levelRank('c2'));
  assert.ok(catalog.levelRank('') > catalog.levelRank('c2'));
});

test('teacher scope keeps every level in the languages they teach', () => {
  const scoped = catalog.scopeCourses({
    courses: COURSES,
    role: 'teacher',
    profile: { role: 'teacher', language_access: ['en'], course_level: 'a1' }
  });
  assert.deepEqual(scoped.map(c => c.id), ['general-en-b1', 'general-en-a1', 'exam-en-b1', 'spoken-en-a2', 'intro-en']);
  assert.equal(catalog.canOpenCourse(scoped.find(c => c.id === 'general-en-a1'), { language_access: ['en'], course_level: 'a1' }, 'teacher'), true);
  assert.equal(catalog.canOpenCourse(scoped.find(c => c.id === 'general-en-b1'), { language_access: ['en'], course_level: 'a1' }, 'teacher'), true);
});

test('founder scope includes hidden courses and every language', () => {
  const courses = COURSES.concat([{ id: 'hidden-fr-c1', title: 'Hidden FR C1', track: 'General', lang: 'fr', level: 'c1', status: 'not_yet_available' }]);
  const scoped = catalog.scopeCourses({ courses, role: 'founder', profile: { role: 'founder' } });
  assert.equal(scoped.length, courses.length);
  assert.equal(catalog.canOpenCourse(scoped.find(c => c.id === 'hidden-fr-c1'), { role: 'founder' }, 'founder'), true);
});

test('student scope is the union of grants, enrollments and taught lessons', () => {
  const scoped = catalog.scopeCourses({
    courses: COURSES,
    role: 'student',
    grants: ['general-en-a1'],
    enrollments: [{ course_id: 'general-fr-a1' }],
    taught: ['spoken-en-a2'],
    profile: { role: 'student' }
  });
  assert.deepEqual(scoped.map(c => c.id), ['general-en-a1', 'spoken-en-a2', 'general-fr-a1']);
});

test('the explorer renders a language rail, family shelves and level rows', () => {
  const { JSDOM } = require('jsdom');
  const fs = require('node:fs');
  const path = require('node:path');
  const dom = new JSDOM('<div id="catalog"></div>');
  const { window } = dom;
  window.eval(fs.readFileSync(path.join(__dirname, '..', 'shared/js/course-catalog.js'), 'utf8'));
  const root = window.document.getElementById('catalog');
  const catalogApi = window.CosyCourseCatalog || globalThis.CosyCourseCatalog;
  const explorer = catalogApi.mount(root, {
    manifest: COURSES,
    profile: { role: 'teacher', language_access: ['en'], course_level: '*' },
    role: 'teacher',
    onPick: () => {}
  });
  assert.ok(root.querySelector('.cosy-explorer__rail'));
  assert.equal(root.querySelectorAll('[data-lang]').length, 1);
  assert.equal(root.querySelectorAll('.cosy-explorer__family').length, 3);
  assert.equal(root.querySelectorAll('[data-course-id]').length, 5);
  assert.ok(root.textContent.includes('General English A1'));
  assert.equal(explorer.getLanguage(), 'en');
});

test('the public catalog uses the shared explorer and shows the right account actions', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { JSDOM } = require('jsdom');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]).join('\n');
  const dom = new JSDOM(html, {
    url: 'https://cosylanguages.github.io/COSYplatform/index.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  const labels = {
    'common.signIn': 'Sign in',
    'index.liveClassroom': 'Live classroom',
    'index.badgePublic': 'Public catalog'
  };
  window.CosyI18n = { t: key => labels[key] || key, applyDom: () => {}, ready: Promise.resolve() };
  window.CosyLangSwitcher = { mount: () => {} };
  window.CosyAuth = {
    FULL_MANIFEST: COURSES,
    isCourseAccessible: () => true
  };
  window.CosyAccess = { visibleCourses: manifest => manifest, catalogRoute: () => ({ action: 'allow', role: 'teacher' }) };
  let mounted = null;
  window.CosyCourseCatalog = {
    mount: (root, options) => {
      mounted = options;
      root.innerHTML = '<div class="explorer-stub"></div>';
      return { element: root };
    }
  };
  window.eval(inline + '\nwindow.renderPublicCatalog = renderPublicCatalog;');
  window.onload = null;
  window.renderPublicCatalog({ authenticated: true, role: 'teacher', language_access: ['en'], course_level: '*' });
  assert.equal(mounted.role, 'teacher');
  assert.equal(window.document.querySelectorAll('.explorer-stub').length, 1);
  assert.match(window.document.body.textContent, /Open workspace/);
  assert.doesNotMatch(window.document.body.textContent, /Sign in/);

  window.renderPublicCatalog({ authenticated: false });
  assert.match(window.document.body.textContent, /Sign in/);
  window.close();
});
