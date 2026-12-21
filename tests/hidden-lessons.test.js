'use strict';

// The pronunciation decks stay in the repository but must not be offered anywhere. The one list a
// picker reads is data/lesson-index.json, so hiding lives there: the folder is inventoried (its roadmaps
// name its decks) and marked hidden, and the classroom's search skips it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hidden-lessons.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/lesson-index.json'), 'utf8'));

test('the hidden list names the pronunciation folders and nothing else', () => {
  assert.deepEqual([...spec.folders].sort(), ['english-pronunciation', 'french-pronunciation', 'russian-pronunciation']);
  assert.deepEqual(spec.paths, []);
});

test('the decks are still on disk, all 105 of them', () => {
  const files = spec.folders.flatMap(folder => fs.readdirSync(path.join(ROOT, 'lessons', folder), { recursive: true })
    .filter(name => /\.(json|xml)$/.test(name) && !name.endsWith('manifest.json')));
  assert.equal(files.length, 105, 'expected 105 decks, got ' + files.length);
});

test('the index marks those folders hidden and keeps their lessons listed', () => {
  for (const folder of spec.folders) {
    const row = index.courses.find(c => c.folder === folder);
    assert.ok(row, folder + ' is missing from the index');
    assert.equal(row.hidden, true, folder + ' is not marked hidden');
    assert.ok(row.lessons.length > 0, folder + ' lists no lessons');
  }
  const visible = index.courses.filter(c => !c.hidden);
  assert.ok(visible.every(c => !spec.folders.includes(c.folder)), 'a hidden folder is also visible');
});

test('no other folder is hidden', () => {
  const hidden = index.courses.filter(c => c.hidden).map(c => c.folder).sort();
  assert.deepEqual(hidden, [...spec.folders].sort());
});

test('the classroom search skips a hidden folder', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /idx\.courses\.filter\(c => !c\.hidden\)/, 'loadLessonIndex must skip hidden folders');
});
