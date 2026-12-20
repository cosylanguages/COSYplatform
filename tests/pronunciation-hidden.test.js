'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalog = require('../shared/js/course-catalog.js');

function readManifest() {
  const source = fs.readFileSync(path.join(__dirname, '..', 'shared', 'js', 'auth-guard.js'), 'utf8');
  const sandbox = {
    window: { location: { href: '' } },
    console, Set, Date, Promise, JSON, Math, String, Array, Object
  };
  vm.runInNewContext(source, sandbox, { filename: 'auth-guard.js' });
  return sandbox.window.CosyAuth.FULL_MANIFEST;
}

// The 105 decks are three-slide `Gabarit 14 Champs` fiches, not lessons, so the
// family is parked (see data/course-plan.json `hidden_ok`) rather than deleted.
test('the pronunciation family is hidden from visitors and from granted students', () => {
  const courses = readManifest();
  const pronunciation = courses.filter((course) => course.track === 'Pronunciation');

  assert.equal(pronunciation.length, 18);
  assert.ok(pronunciation.every((course) => course.status === 'not_yet_available'));

  const granted = new Set(pronunciation.map((course) => course.id));
  for (const role of ['visitor', 'student']) {
    // The manifest comes from another vm realm, so compare counts, not array identity.
    const scoped = catalog.scopeCourses({ role, courses, grants: granted });
    assert.equal(scoped.filter((course) => course.track === 'Pronunciation').length, 0, role);
  }
});

test('a founder still sees the parked family and can open it', () => {
  const courses = readManifest();
  const founder = catalog.scopeCourses({ role: 'founder', courses });
  const pronunciation = founder.filter((course) => course.track === 'Pronunciation');

  assert.equal(pronunciation.length, 18);
  assert.ok(pronunciation.every((course) => catalog.canOpenCourse(course, { role: 'founder' }, 'founder')));
});

test('a teacher sees the family listed but cannot open it', () => {
  const courses = readManifest();
  const profile = { role: 'teacher', language_access: ['en'] };
  const listed = catalog.scopeCourses({ role: 'teacher', courses, profile })
    .filter((course) => course.track === 'Pronunciation');

  assert.equal(listed.length, 6);
  assert.ok(listed.every((course) => !catalog.canOpenCourse(course, profile, 'teacher')));
});
