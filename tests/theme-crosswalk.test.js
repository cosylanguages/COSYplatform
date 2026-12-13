const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const crosswalk = JSON.parse(
  fs.readFileSync(path.join(root, 'scripts', 'data', 'theme-crosswalk.json'), 'utf8'),
);
const platformThemes = JSON.parse(
  fs.readFileSync(path.join(root, 'cefr', 'data', 'themes.json'), 'utf8'),
).map((t) => t.id);

const DICTIONARY_THEMES = Array.from({ length: 25 }, (_, i) => `V${String(i + 1).padStart(2, '0')}`);
const map = crosswalk.platform_to_dictionary;

test('every platform theme is mapped, and nothing else is', () => {
  assert.deepEqual(Object.keys(map).sort(), platformThemes.slice().sort());
});

test('each mapping states a known status and the targets match it', () => {
  for (const [id, entry] of Object.entries(map)) {
    assert.match(id, /^t\d{2}$/);
    assert.ok(['exact', 'split', 'gap'].includes(entry.status), `${id}: ${entry.status}`);
    assert.ok(Array.isArray(entry.targets), id);
    for (const target of entry.targets) assert.match(target, /^V\d{2}(\.\d{2})?$/, `${id} -> ${target}`);
    if (entry.status === 'exact') assert.equal(entry.targets.length, 1, id);
    if (entry.status === 'split') assert.ok(entry.targets.length >= 2, id);
    if (entry.status === 'gap') assert.deepEqual(entry.targets, [], id);
    if (entry.status !== 'exact') assert.ok(entry.note && entry.note.length > 20, `${id} needs a note`);
  }
});

test('the two grids cover each other: no dictionary theme is unreachable, none is invented', () => {
  const reached = new Set();
  for (const entry of Object.values(map)) {
    for (const target of entry.targets) reached.add(target.slice(0, 3));
  }
  const diffuse = new Set(Object.keys(crosswalk.dictionary_only));
  const union = [...reached, ...diffuse].sort();
  assert.deepEqual(union, DICTIONARY_THEMES, 'union of targets and dictionary_only must be V01-V25');
  for (const [id, entry] of Object.entries(crosswalk.dictionary_only)) {
    assert.match(id, /^V\d{2}$/);
    assert.equal(entry.status, 'diffuse', id);
    assert.ok(entry.platform.length >= 1, id);
    for (const t of entry.platform) assert.ok(platformThemes.includes(t), `${id} -> ${t}`);
  }
});

test('a proposed theme is not silently in use', () => {
  for (const [id, proposal] of Object.entries(crosswalk.proposed.dictionary)) {
    assert.match(id, /^V\d{2}$/);
    assert.ok(!DICTIONARY_THEMES.includes(id), `${id} is proposed, so it must be beyond the current 25`);
    assert.ok(proposal.name && proposal.reason && proposal.subthemes.length >= 3, id);
    for (const entry of Object.values(map)) assert.ok(!entry.targets.includes(id), `${id} mapped before approval`);
  }
});
