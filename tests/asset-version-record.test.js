'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The check is what stops a cached copy of a module from breaking every lesson. It had a hole:
// an asset that was referenced with ?v= but absent from the record passed silently, so the three
// modules added in one week were the only ones nothing had a hash for. The check now fails on them,
// and this test runs the check so the record cannot fall behind again.
test('every versioned asset is recorded and matches its content', () => {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts/check_asset_versions.js')], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('the record carries the modules the pages load', () => {
  const record = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/asset_versions.json'), 'utf8')).assets;
  for (const asset of ['shared/js/lesson-render-xml.js', 'shared/js/lesson-grading.js', 'shared/js/studio-deck.js']) {
    assert.ok(record[asset], `${asset} is not in the record`);
    assert.match(record[asset].version, /^\d{8}-\d+$/, `${asset} has no dated version`);
    assert.match(record[asset].sha, /^[0-9a-f]{16}$/, `${asset} has no hash`);
  }
});
