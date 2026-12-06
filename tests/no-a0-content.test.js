'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const A0_TEXT = /(?<![A-Za-z0-9])a0(?![A-Za-z0-9])/i;
const A0_PATH = /(^|[-_/])a0($|[-_/.])/i;

function files(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}

test('authored content has no CEFR A0 references', () => {
  const offenders = [];
  const curricula = files(path.join(ROOT, 'curriculums'));
  const lessons = files(path.join(ROOT, 'lessons'));

  for (const file of [...curricula, ...lessons]) {
    const relative = path.relative(ROOT, file);
    if (A0_PATH.test(relative)) offenders.push(`${relative} (path)`);
  }

  for (const file of [...curricula, path.join(ROOT, 'data', 'course-plan.json')]) {
    const relative = path.relative(ROOT, file);
    if (A0_TEXT.test(fs.readFileSync(file, 'utf8'))) offenders.push(`${relative} (content)`);
  }

  assert.deepEqual(offenders, []);
});
