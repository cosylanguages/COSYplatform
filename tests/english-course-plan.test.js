'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildPlan, renderMarkdown } = require('../scripts/audit-english-courses.js');

const ROOT = path.join(__dirname, '..');
const PLAN_JSON = path.join(ROOT, 'data', 'english-course-plan.json');
const PLAN_MD = path.join(ROOT, 'docs', 'ENGLISH_COMPLETION_PLAN.md');

test('English plan covers only the six core families', () => {
  const plan = buildPlan();
  const families = new Set(['general', 'spoken', 'relocation', 'exam', 'professional', 'travelling']);

  for (const course of plan.courses) {
    assert.equal(course.language, 'en');
    assert.ok(families.has(course.family));
    assert.equal(course.lessons.available + course.lessons.planned, course.lessons.total);
    assert.equal(course.alignment.matched + course.alignment.roadmapOnly, course.lessons.total);
    assert.equal(
      course.alignment.plannedMatched + course.alignment.plannedUnmatched,
      course.lessons.planned
    );
    assert.ok(course.alignment.availableUnmatched <= course.lessons.available);
  }
});

test('committed English plan matches the current content', () => {
  const fresh = buildPlan();
  const committed = JSON.parse(fs.readFileSync(PLAN_JSON, 'utf8'));
  delete fresh.generatedAt;
  delete committed.generatedAt;

  assert.deepEqual(committed, fresh);
  assert.equal(fs.readFileSync(PLAN_MD, 'utf8'), renderMarkdown(buildPlan()) + '\n');
});
