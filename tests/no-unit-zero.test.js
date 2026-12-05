'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const SKIP = new Set(['_archive', '_out_of_scope']);
const EXT = new Set(['.html', '.md', '.json', '.js']);
const PATTERNS = [
  /Unit\s*0\s*:/i,
  /Unità\s*0\s*:/i,
  /Unité\s*0\s*:/i,
  /Unidad\s*0\s*:/i,
  /Unidade\s*0\s*:/i,
  /Ενότητα\s*0\s*:/i,
  /Раздел\s*0\s*:/i,
  /Модуль\s*0\s*\./i,
  /0-се бүлек/i,
  /0 нче бүлек/i,
];

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (EXT.has(path.extname(entry.name))) files.push(full);
  }
}
for (const dir of ['curriculums', 'lessons', 'roadmaps', 'templates']) {
  walk(path.join(root, dir));
}

test('curricula, lessons, roadmaps and templates have no numbered-zero unit labels', () => {
  const hits = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of PATTERNS) {
      if (pattern.test(text)) hits.push(`${path.relative(root, file)}: ${pattern}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('A1 curriculum viewers do not print a number for the introductory unit', () => {
  for (const lang of ['it', 'fr', 'el', 'ru']) {
    const file = path.join(root, 'curriculums', lang, 'general', 'A1.html');
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, /u\.num === 0 \?/, `${lang} A1 viewer has no intro-unit guard`);
  }
});
