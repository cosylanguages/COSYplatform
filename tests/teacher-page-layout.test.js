'use strict';

// Two layout rules the teacher pages depend on, both learned from a measured layout shift:
//
//  * the roadmap paints the "Mark as taught" markers with the rows, because a marker adds ~63 px to a
//    lesson row and 177 rows of that moved the whole page (CLS 0.238 -> 0.004);
//  * the dashboard reads the data its "Needs you" queue is built from before it paints, because the
//    queue appearing a moment later pushed every card below it down (CLS 0.116 -> 0.049).
//
// The check is on the order of the calls, which is the thing that regressed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'teacher.html'), 'utf8');

function functionBody(name) {
  const start = HTML.indexOf(`function ${name}(`);
  assert.ok(start > -1, `${name} not found in teacher.html`);
  const next = HTML.indexOf('\n    function ', start + 10);
  const nextAsync = HTML.indexOf('\n    async function ', start + 10);
  const end = Math.min(...[next, nextAsync].filter(i => i > -1));
  return HTML.slice(start, end > -1 ? end : undefined);
}

test('the roadmap reads the taught-lesson data before it writes the rows', () => {
  const body = functionBody('renderCourseRoadmap');
  const load = body.indexOf('CosyTeacherTaughtLessons.load(');
  const write = body.indexOf('appRoot.innerHTML = html');
  assert.ok(load > -1, 'renderCourseRoadmap must call CosyTeacherTaughtLessons.load');
  assert.ok(write > -1, 'renderCourseRoadmap must write the roadmap html');
  assert.ok(load < write, 'the taught-lesson data must be read before the roadmap is written');
  assert.ok(body.includes('taughtMarker(lessonPath'), 'the lesson row must paint its marker inline');
  assert.ok(body.includes('data: taughtData'), 'mount must receive the data already read');
});

test('the dashboard reads the queue data before it paints the shell', () => {
  const body = functionBody('renderTeacherOverview');
  const read = body.indexOf('loadMyStudentsProgress()');
  const mount = body.indexOf('mountTeacherShell(');
  assert.ok(read > -1 && mount > -1, 'renderTeacherOverview must load the progress and mount the shell');
  assert.ok(read < mount, 'the queue data must be read before the shell is painted');
  assert.ok(/await Promise\.all\(\[loadMyStudentsProgress\(\)/.test(body),
    'the three queue reads must be awaited together');
});

test('the taught-lesson module offers the preload mount uses', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'shared/js/teacher-taught-lessons.js'), 'utf8');
  assert.ok(/async function load\(\{ client, profile, courseId \}\)/.test(src), 'load() must exist');
  assert.ok(src.includes('options.data'), 'mount() must accept preloaded data');
});
