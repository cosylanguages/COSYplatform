'use strict';

// The banner is the first thing a learner sees on a slide, so an English word on a French lesson is
// a wrong-language header. Every kind is lettered in the five languages by
// scripts/lesson-build/localise_banners.py; a deck must use its own language's file.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BANNERS = path.join(ROOT, 'lessons/_media/banners');
const KINDS = ['warm-up', 'practice', 'pronunciation', 'speaking', 'writing', 'reading', 'listening', 'outro', 'homework'];
const LANGS = ['fr', 'it', 'ru', 'el'];

function decks() {
  const found = [];
  for (const folder of fs.readdirSync(path.join(ROOT, 'lessons'))) {
    const dir = path.join(ROOT, 'lessons', folder);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.xml')) continue;
      const text = fs.readFileSync(path.join(dir, file), 'utf8');
      const lang = (text.match(/<cosy-lesson[^>]*\blanguage="([a-z]{2})"/) || [])[1] || '';
      found.push({ file: path.join(folder, file), lang, banners: [...text.matchAll(/banner="([^"]+)"/g)].map((m) => m[1]) });
    }
  }
  return found;
}

test('every task banner is lettered in the four non-English languages', () => {
  const missing = [];
  for (const lang of LANGS) {
    for (const kind of KINDS) {
      if (!fs.existsSync(path.join(BANNERS, `${lang}-${kind}.jpg`))) missing.push(`${lang}-${kind}.jpg`);
    }
  }
  assert.deepEqual(missing, [], 'run scripts/lesson-build/localise_banners.py --write');
});

test('no non-English deck opens on an English banner', () => {
  const wrong = [];
  for (const deck of decks()) {
    if (!deck.lang || deck.lang === 'en') continue;
    for (const banner of deck.banners) {
      if (/\/task-/.test(banner)) wrong.push(`${deck.file}: ${banner}`);
    }
  }
  assert.deepEqual(wrong, [], 'a lesson must not show another language\'s word');
});

test('every banner a deck names is a file that exists', () => {
  const missing = [];
  for (const deck of decks()) {
    for (const banner of deck.banners) {
      if (!fs.existsSync(path.join(ROOT, banner))) missing.push(`${deck.file}: ${banner}`);
    }
  }
  assert.deepEqual(missing, []);
});
