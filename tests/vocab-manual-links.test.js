const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function fixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-vocab-links-'));
  const topics = path.join(base, 'manuals', 'en', 'vocabulary', 'a1', 'topics');
  fs.mkdirSync(topics, { recursive: true });
  fs.mkdirSync(path.join(base, 'COSYdata', 'vocabulary', 'en', 'a1'), { recursive: true });
  const entries = [
    { id: 'en:dog:noun', word: 'dog', level: 'A1' },
    { id: 'en:cat:noun', word: 'cat', level: 'A1' },
    { id: 'en:bird:noun', word: 'bird', level: 'A1' },
  ];
  fs.writeFileSync(path.join(base, 'COSYdata', 'vocabulary', 'en', 'a1', 'animals.json'),
    JSON.stringify(entries), 'utf8');
  fs.writeFileSync(path.join(topics, 'animals.html'), `<html><body><main>
    <span class="vocab-word">bird</span>
    <span class="vocab-word">dog / cat</span>
    <span class="vocab-word">unicorn</span>
    <div class="v-word">le chien</div>
  </main></body></html>`, 'utf8');
  return base;
}

function run(base) {
  return spawnSync('python3', ['scripts/audit-vocab-manual-links.py', '--manuals', base,
    '--cosydata', path.join(base, 'COSYdata'), '--languages', 'en', '--write'],
  { cwd: root, encoding: 'utf8' });
}

test('a resolvable row and a group row both get ids, an unresolvable one gets none', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  const first = run(base);
  assert.equal(first.status, 0, first.stderr);
  const page = fs.readFileSync(path.join(base, 'manuals', 'en', 'vocabulary', 'a1', 'topics', 'animals.html'), 'utf8');
  assert.match(page, /<span class="vocab-word" data-vocab-id="en:bird:noun">bird<\/span>/);
  assert.match(page, /<span class="vocab-word" data-vocab-ids="en:dog:noun en:cat:noun">dog \/ cat<\/span>/,
    'a row that holds two words carries two ids, not one invented for the pair');
  assert.match(page, /<span class="vocab-word">unicorn<\/span>/, 'a word the dictionary lacks is left unlinked');
  assert.match(page, /<div class="v-word">le chien<\/div>/, 'a French row is not resolved against the English dictionary');
  assert.match(first.stdout, /stamped 2 rows/, 'one single row plus one group row');
  fs.rmSync(base, { recursive: true, force: true });
});

test('a second run changes nothing, so the report is a measurement and not a counter', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  assert.equal(run(base).status, 0);
  const first = fs.readFileSync(path.join(base, 'manuals', 'en', 'vocabulary', 'a1', 'topics', 'animals.html'), 'utf8');
  const second = run(base);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /stamped 0 rows/);
  assert.equal(fs.readFileSync(path.join(base, 'manuals', 'en', 'vocabulary', 'a1', 'topics', 'animals.html'), 'utf8'), first);
  assert.match(second.stdout, /\| 4 \| A1 \| 2 \| 0 \| 2 \| 1 \|/,
    'four rows: two linked, one merged, two unresolved, none stamped again');
  fs.rmSync(base, { recursive: true, force: true });
});
