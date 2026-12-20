'use strict';

// A homework deck is done alone, so "the teacher opens each lesson after teaching it" must not
// lock it. The student catalog lists homework lessons under "Devoirs — Semaine N"; before this
// rule they all rendered as "Opens after class" and could not be opened at all.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const MODULE = path.join(__dirname, '..', 'shared/js/student-taught-lessons.js');

function load() {
  delete require.cache[require.resolve(MODULE)];
  const mod = { exports: {} };
  // The module is a browser IIFE that assigns to window; give it one.
  const window = {};
  new Function('window', 'module', require('node:fs').readFileSync(MODULE, 'utf8'))(window, mod);
  return window.CosyTaughtLessons;
}

test('a homework deck opens even when the teacher has not taught the lesson', () => {
  const taught = load();
  const state = { paths: new Set(['lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml']), courseIds: new Set() };
  assert.equal(taught.isOpen(state, 'lessons/general-french-a1/fr-a1-w1-hw-phonetique-ou-u.xml'), true);
  assert.equal(taught.isOpen(state, 'lessons/general-french-a1/fr-a1-w1-hw-elision-e-muet.xml'), true);
});

test('a taught lesson opens and an untaught one does not', () => {
  const taught = load();
  const state = { paths: new Set(['lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml']), courseIds: new Set() };
  assert.equal(taught.isOpen(state, 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml'), true);
  assert.equal(taught.isOpen(state, 'lessons/general-french-a1/fr-a1-w1-l2-comment-vas-tu.xml'), false);
});

test('a word that merely contains hw is not a homework deck', () => {
  const taught = load();
  const state = { paths: new Set(), courseIds: new Set() };
  assert.equal(taught.isOpen(state, 'lessons/x/a1/showcase-lesson.xml'), false);
  assert.equal(taught.isOpen(state, 'lessons/x/a1/hardware.xml'), false);
});
