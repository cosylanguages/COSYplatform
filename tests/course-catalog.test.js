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
