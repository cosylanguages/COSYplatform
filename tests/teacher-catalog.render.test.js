'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'teacher.html'), 'utf8');
const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]).join('\n');

const manifest = [
  { id: 'general-en-a1', title: 'General English A1', level: 'a1', lang: 'en', track: 'General' },
  { id: 'general-en-b1', title: 'General English B1', level: 'b1', lang: 'en', track: 'General' },
  { id: 'grammar-en-b1', title: 'Grammar Practice B1', level: 'b1', lang: 'en', track: 'Grammar' },
  { id: 'professional-en-b2', title: 'Professional EN B2', level: 'b2', lang: 'en', track: 'Professional' },
  { id: 'exam-en-c1', title: 'Exam EN C1', level: 'c1', lang: 'en', track: 'Exam', status: 'not_yet_available' },
  { id: 'general-fr-a2', title: 'General FR A2', level: 'a2', lang: 'fr', track: 'General' }
];

async function renderCatalog() {
  const dom = new JSDOM(html, {
    url: 'https://cosylanguages.github.io/COSYplatform/teacher.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;
  window.eval(fs.readFileSync(path.join(root, 'shared/js/dashboard-shell.js'), 'utf8'));
  window.eval(fs.readFileSync(path.join(root, 'shared/js/course-catalog.js'), 'utf8'));
  window.eval(inline + `
    window.renderTeacherCatalog = renderTeacherCatalog;
  `);
  window.onload = null;
  window.currentTeacherName = 'Damir';
  window.CosyAuth = { isCourseAccessible: () => true, requireRole: async () => null };
  await window.renderTeacherCatalog({ role: 'teacher', language_access: ['en', 'fr'], course_level: '*' }, manifest);
  return { dom, window, document: window.document };
}

test('teacher catalog uses the shared explorer and limits languages, not levels', async () => {
  const { window, document } = await renderCatalog();

  assert.ok(document.querySelector('.teacher-catalog-panel'));
  assert.ok(document.querySelector('.cosy-shell__side'));
  assert.ok(document.querySelector('.cosy-shell__nav').textContent.includes('Lesson catalog'));
  assert.ok(document.querySelector('.cosy-explorer'));
  assert.equal(document.querySelectorAll('[data-lang]').length, 2);
  assert.ok(document.querySelector('[data-lang="en"]').classList.contains('is-active'));
  assert.ok(document.querySelector('[data-results]').textContent.includes('General English A1'));
  assert.ok(document.querySelector('[data-results]').textContent.includes('General English B1'));
  assert.ok(document.querySelector('[data-results]').textContent.includes('Grammar Practice B1'));
  assert.ok(document.querySelector('[data-results]').textContent.includes('Soon'));
  assert.ok(!document.querySelector('[data-results]').textContent.includes('General FR A2'));

  const search = document.querySelector('[data-search]');
  search.value = 'grammar';
  search.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.ok(document.querySelector('[data-results]').textContent.includes('Grammar Practice B1'));
  assert.ok(!document.querySelector('[data-results]').textContent.includes('General English A1'));

  document.querySelector('[data-lang="fr"]').click();
  assert.ok(document.querySelector('[data-results]').textContent.includes('General FR A2'));
  assert.ok(!document.querySelector('[data-results]').textContent.includes('General English A1'));
  assert.ok(window.location.search.includes('lang=fr'));
});

test('a teacher with one language sees every level in that language', async () => {
  const { window, document } = await renderCatalog();
  // Re-render with a narrow level entitlement: visibility stays language-wide.
  window.CosyAuth = { isCourseAccessible: () => false, requireRole: async () => null };
  await window.renderTeacherCatalog({ role: 'teacher', language_access: ['en'], course_level: 'a1' }, manifest);
  assert.equal(document.querySelectorAll('[data-lang]').length, 1);
  assert.equal(document.querySelectorAll('[data-course-id]').length, 5);
  assert.equal(document.querySelectorAll('[data-course-id].is-locked').length, 1);
});
