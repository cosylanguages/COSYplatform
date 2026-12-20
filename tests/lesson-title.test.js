'use strict';

// The catalog lists the roadmap title; the lesson page used to print the deck's own title, so the
// same lesson had two names. This module is the one lookup both sides share.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const MODULE = path.join(__dirname, '..', 'shared/js/lesson-title.js');
const ROADMAP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'roadmaps/general-fr-a1.json'), 'utf8'));

function load(fetchImpl) {
  const globalish = { fetch: fetchImpl };
  const mod = { exports: {} };
  new Function('window', 'module', fs.readFileSync(MODULE, 'utf8'))(globalish, mod);
  return { api: globalish.CosyLessonTitle, fetches: () => globalish.__count };
}

test('the roadmap title wins over the deck title', async () => {
  let calls = 0;
  const { api } = load(async (url) => {
    calls += 1;
    return { ok: url === 'roadmaps/general-fr-a1.json', json: async () => ROADMAP };
  });
  const title = await api.forLesson('general-fr-a1', 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml');
  assert.equal(title, "1.1 Bonjour ! Je m'appelle … Un café ou un thé ?");
  assert.equal(calls, 1);
});

test('a lesson the roadmap does not list keeps the deck title', async () => {
  const { api } = load(async () => ({ ok: true, json: async () => ROADMAP }));
  assert.equal(await api.forLesson('general-fr-a1', 'lessons/general-french-a1/not-in-the-roadmap.xml'), null);
});

test('one roadmap fetch serves every lesson of the course', async () => {
  let calls = 0;
  const { api } = load(async () => { calls += 1; return { ok: true, json: async () => ROADMAP }; });
  await api.forLesson('general-fr-a1', 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml');
  await api.forLesson('general-fr-a1', 'lessons/general-french-a1/fr-a1-w1-l2-comment-vas-tu.xml');
  assert.equal(calls, 1);
});

test('a missing roadmap or an empty course id is not an error', async () => {
  const { api } = load(async () => ({ ok: false }));
  assert.equal(await api.forLesson('no-such-course', 'lessons/x/y.xml'), null);
  assert.equal(await api.forLesson('', 'lessons/x/y.xml'), null);
  assert.equal(await api.forLesson('general-fr-a1', ''), null);
});
