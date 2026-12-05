'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildStats } = require('../scripts/build-platform-stats.js');

const ROOT = path.join(__dirname, '..');
const STATS = path.join(ROOT, 'data', 'platform-stats.json');

test('platform stats keep available, planned and hidden lessons separate', () => {
  const stats = buildStats();

  assert.equal(
    stats.lessons.available + stats.lessons.planned + stats.lessons.hidden,
    stats.lessons.total
  );
  assert.ok(stats.lessons.available <= stats.lessonFilesOnDisk);

  assert.equal(
    stats.courses.complete + stats.courses.partial + stats.courses.empty + stats.courses.withoutRoadmap,
    stats.courses.available
  );
  assert.equal(stats.courses.available + stats.courses.hidden, stats.courses.total);
});

test('committed platform stats match the current manifest and roadmaps', () => {
  const committed = JSON.parse(fs.readFileSync(STATS, 'utf8'));
  const fresh = buildStats();
  delete committed.generatedAt;
  delete fresh.generatedAt;

  assert.deepEqual(committed, fresh);
});
