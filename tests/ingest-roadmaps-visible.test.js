const test = require('node:test');
const assert = require('node:assert/strict');
const { getVisibleManifestIds } = require('../scripts/ingest_roadmaps.js');

test('visible-only ingest excludes hidden manifest entries and A0 ids', () => {
  const ids = getVisibleManifestIds();

  assert.ok(ids.has('general-en-a1'));
  assert.ok(ids.has('exam-en-b1'));
  assert.ok(!ids.has('general-en-a1-entry'));
  assert.ok(!ids.has('grammar-en-a1'));
  assert.ok(!ids.has('cinema-en-b1'));
  assert.ok(!ids.has('vocabulary-en-a1'));
  assert.ok([...ids].every(id => !/(^|-)a0($|-)/i.test(id)));
});
