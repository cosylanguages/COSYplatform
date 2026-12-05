'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildMatrix, renderMarkdown } = require('../scripts/audit-course-families.js');

const ROOT = path.join(__dirname, '..');
const MATRIX_JSON = path.join(ROOT, 'data', 'course-family-matrix.json');
const MATRIX_MD = path.join(ROOT, 'docs', 'COURSE_FAMILY_MATRIX.md');

test('course family matrix keeps availability states consistent', () => {
  const matrix = buildMatrix();

  assert.deepEqual(matrix.coreFamilies, [
    'general',
    'spoken',
    'relocation',
    'exam',
    'professional',
    'travelling'
  ]);
  assert.equal(matrix.families.diagnostic.kind, 'diagnostic');
  assert.equal(matrix.families.cinema.kind, 'addon');
  assert.equal(matrix.families.discussion.kind, 'addon');
  assert.equal(matrix.families.pronunciation.kind, 'addon');
  assert.equal(matrix.families.grammar.kind, 'practice');
  assert.ok(!matrix.families.general.courses.some(row => row.courseId === 'introductory-english'));

  for (const family of Object.values(matrix.families)) {
    const summary = family.summary;
    assert.equal(summary.activeCourses + summary.hiddenCourses, summary.courses);
    assert.equal(
      summary.completeCourses + summary.partialCourses + summary.announcedCourses
        + summary.noRoadmapCourses + summary.emptyCourses,
      summary.activeCourses
    );

    for (const row of family.courses) {
      assert.equal(row.lessons.available + row.lessons.planned, row.lessons.total);
      if (row.status === 'hidden') assert.equal(row.state, 'hidden');
      if (row.state === 'complete') assert.equal(row.lessons.available, row.lessons.total);
      if (row.state === 'partial') {
        assert.ok(row.lessons.available > 0);
        assert.ok(row.lessons.available < row.lessons.total);
      }
      if (row.state === 'announced') assert.equal(row.lessons.available, 0);
    }
  }
});

test('committed course family matrix matches the current content', () => {
  const fresh = buildMatrix();
  const committed = JSON.parse(fs.readFileSync(MATRIX_JSON, 'utf8'));
  delete fresh.generatedAt;
  delete committed.generatedAt;

  assert.deepEqual(committed, fresh);
  assert.equal(fs.readFileSync(MATRIX_MD, 'utf8'), renderMarkdown(buildMatrix()) + '\n');
});
