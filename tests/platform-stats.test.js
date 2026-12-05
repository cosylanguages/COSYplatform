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
    stats.lessons.available + stats.lessons.planned + stats.lessons.hidden + stats.lessons.unlisted,
    stats.lessons.total
  );
  assert.equal(
    stats.lessons.coreAvailable + stats.lessons.corePlanned + stats.lessons.coreHidden,
    stats.lessons.coreTotal
  );
  assert.equal(
    stats.lessons.addOnAvailable + stats.lessons.addOnPlanned + stats.lessons.addOnHidden,
    stats.lessons.addOnTotal
  );
  assert.equal(
    stats.lessons.coreTotal + stats.lessons.addOnTotal + stats.lessons.unlistedTotal,
    stats.lessons.total
  );
  assert.equal(
    stats.lessons.available,
    stats.lessons.coreAvailable + stats.lessons.addOnAvailable
  );
  assert.ok(stats.lessons.available <= stats.lessonFilesOnDisk);

  assert.equal(
    stats.courses.complete + stats.courses.partial + stats.courses.empty + stats.courses.withoutRoadmap,
    stats.courses.available
  );
  assert.equal(stats.courses.available + stats.courses.hidden, stats.courses.total);
  assert.equal(
    stats.tracks.complete + stats.tracks.partial + stats.tracks.empty + stats.tracks.withoutRoadmap,
    stats.tracks.available
  );
  assert.equal(stats.tracks.available + stats.tracks.hidden, stats.tracks.total);
  assert.equal(stats.courses.total + stats.tracks.total, stats.manifestEntries);
});

test('committed platform stats match the current manifest and roadmaps', () => {
  const committed = JSON.parse(fs.readFileSync(STATS, 'utf8'));
  const fresh = buildStats();
  delete committed.generatedAt;
  delete fresh.generatedAt;

  assert.deepEqual(committed, fresh);
});
