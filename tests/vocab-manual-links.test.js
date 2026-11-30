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

test('the house markup - class="word" on a strong - is read, not only the older class names', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-vocab-house-'));
  const topics = path.join(base, 'manuals', 'fr', 'vocabulary', 'b1', 'topics');
  fs.mkdirSync(topics, { recursive: true });
  fs.mkdirSync(path.join(base, 'COSYdata', 'vocabulary', 'fr', 'b1'), { recursive: true });
  fs.writeFileSync(path.join(base, 'COSYdata', 'vocabulary', 'fr', 'b1', 'adjectives.json'),
    JSON.stringify([{ id: 'fr:independant:adjective', word: 'indépendant', level: 'B1' }]), 'utf8');
  fs.writeFileSync(path.join(topics, 'adjectives.html'), `<html><body><main>
    <div class="word-line"><strong class="word">indépendant</strong><span class="emoji">👨‍💻</span></div>
  </main></body></html>`, 'utf8');
  const result = spawnSync('python3', ['scripts/audit-vocab-manual-links.py', '--manuals', base,
    '--cosydata', path.join(base, 'COSYdata'), '--languages', 'fr', '--write'],
  { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const page = fs.readFileSync(path.join(topics, 'adjectives.html'), 'utf8');
  assert.match(page, /<strong class="word" data-vocab-id="fr:independant:adjective">indépendant<\/strong>/,
    'the 414 hand-written pages use this markup, and reading only div.v-word left them counted as empty');
  fs.rmSync(base, { recursive: true, force: true });
});

test('an antonym annotation and a UK/US variant tag are not part of the headword', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-vocab-annotation-'));
  const topics = path.join(base, 'manuals', 'en', 'vocabulary', 'a1', 'topics');
  fs.mkdirSync(topics, { recursive: true });
  fs.mkdirSync(path.join(base, 'COSYdata', 'vocabulary', 'en', 'a1'), { recursive: true });
  fs.writeFileSync(path.join(base, 'COSYdata', 'vocabulary', 'en', 'a1', 'adjectives.json'),
    JSON.stringify([
      { id: 'en:big:adjective', word: 'big', level: 'A1' },
      { id: 'en:cinema:noun', word: 'cinema', level: 'A1' },
    ]), 'utf8');
  fs.writeFileSync(path.join(topics, 'adjectives.html'), `<html><body><main>
    <div class="word-line"><strong class="word">big <span class="antonym">≠ small</span></strong></div>
    <div class="word-line"><strong class="word">cinema UK</strong></div>
  </main></body></html>`, 'utf8');
  const result = spawnSync('python3', ['scripts/audit-vocab-manual-links.py', '--manuals', base,
    '--cosydata', path.join(base, 'COSYdata'), '--languages', 'en', '--write'],
  { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const page = fs.readFileSync(path.join(topics, 'adjectives.html'), 'utf8');
  assert.match(page, /<strong class="word" data-vocab-id="en:big:adjective">big <span class="antonym">/,
    'the opposite is an annotation on the row, not a second headword');
  assert.match(page, /<strong class="word" data-vocab-id="en:cinema:noun">cinema UK<\/strong>/,
    'UK and US tag the form the page teaches, not the word');
  fs.rmSync(base, { recursive: true, force: true });
});

function generatedFixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-vocab-generated-'));
  const data = path.join(base, 'COSYdata', 'vocabulary', 'fr');
  fs.mkdirSync(path.join(data, 'a0'), { recursive: true });
  fs.mkdirSync(path.join(data, 'a1'), { recursive: true });
  fs.writeFileSync(path.join(data, 'a0', 'animals.json'),
    JSON.stringify([{ id: 'fr:chat:noun', word: 'chat', level: 'A0' }]), 'utf8');
  fs.writeFileSync(path.join(data, 'a1', 'animals.json'),
    JSON.stringify([{ id: 'fr:chien:noun', word: 'chien', level: 'A1' }]), 'utf8');
  const page = path.join(base, 'manuals', 'fr', 'vocabulary', 'a1', 'generated');
  fs.mkdirSync(page, { recursive: true });
  fs.writeFileSync(path.join(page, 'animals.html'), `<html><body>
    <div class="word" data-vocab-id="fr:chat:noun">chat</div>
    <div class="word">chien</div>
  </body></html>`, 'utf8');
  return base;
}

test('the generated layer is measured, and the A0 shelf counts towards A1', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = generatedFixture();
  const run = spawnSync('python3', ['scripts/audit-vocab-manual-links.py', '--manuals', base,
    '--cosydata', path.join(base, 'COSYdata'), '--languages', 'fr'],
  { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /\| fr \| 1 \| A1 \| 2 \| 1 \| 2 \| 50\.0% \| 1 \|/,
    'one page, two rows, one stamped, two entries wanted because A0 folds into A1, one projected, one missing');
  assert.match(run.stdout, /1 generated pages carry 2 rows, every one of them stamped; 1 of 2 dictionary entries/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a language with no generated pages reports zero missing, not the whole dictionary', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  const run = spawnSync('python3', ['scripts/audit-vocab-manual-links.py', '--manuals', base,
    '--cosydata', path.join(base, 'COSYdata'), '--languages', 'en'],
  { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /\| en \| 0 \| - \| 0 \| 0 \| 0 \| 0\.0% \| 0 \|/);
  fs.rmSync(base, { recursive: true, force: true });
});
