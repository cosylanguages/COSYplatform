'use strict';

// A week deck is only reachable once its course roadmap names it: the catalog, the classroom
// picker, the homework pages and the teacher roadmap all read roadmaps/<course>.json. Twelve
// decks per language were built and never listed, so they existed as files and nowhere else.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const COURSES = {
  'general-en-a1': 'general-english-a1',
  'general-fr-a1': 'general-french-a1',
  'general-it-a1': 'general-italian-a1',
  'general-ru-a1': 'general-russian-a1',
  'general-el-a1': 'general-greek-a1'
};

const readRoadmap = (course) => JSON.parse(fs.readFileSync(path.join(ROOT, 'roadmaps', `${course}.json`), 'utf8'));

const weekDecks = (directory) => fs.readdirSync(path.join(ROOT, 'lessons', directory))
  .filter((name) => /^[a-z]{2}-a1-w\d-l\d-.*\.xml$/.test(name))
  .sort();

test('every week deck is listed in its course roadmap', () => {
  for (const [course, directory] of Object.entries(COURSES)) {
    const listed = new Set(readRoadmap(course).sequence.map((item) => item.lessonFile));
    for (const deck of weekDecks(directory)) {
      assert.ok(listed.has(`lessons/${directory}/${deck}`), `${course} does not list ${deck}`);
    }
  }
});

test('weeks 1 to 3 lead the roadmap, one unit per week', () => {
  for (const course of Object.keys(COURSES)) {
    const sequence = readRoadmap(course).sequence;
    const weeks = sequence.slice(0, 14);
    assert.equal(new Set(weeks.map((item) => item.unit)).size, 3, `${course} week units`);
    assert.deepEqual(
      weeks.map((item) => item.title.split(' ')[0]),
      ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '2.1', '2.2', '2.3',
       '3.1', '3.2', '3.3', '3.4'],
      course
    );
    assert.ok(weeks.every((item) => item.lessonFile.endsWith('.xml')));
  }
});

test('lesson numbers and ids stay unique and dense', () => {
  for (const course of Object.keys(COURSES)) {
    const roadmap = readRoadmap(course);
    const numbers = roadmap.sequence.map((item) => item.lessonNumber);
    const ids = roadmap.sequence.map((item) => item.id);
    assert.deepEqual(numbers, numbers.map((_, index) => index + 1), `${course} numbering`);
    assert.equal(new Set(ids).size, ids.length, `${course} duplicate id`);
    assert.equal(roadmap.totalLessons, roadmap.sequence.length, `${course} totalLessons`);
  }
});

test('the sync script reports the roadmaps current', () => {
  const script = path.join(ROOT, 'scripts/lesson-build/sync_week_roadmaps.py');
  const output = execFileSync('python3', [script, '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(output, /general-el-a1: current/);
});
