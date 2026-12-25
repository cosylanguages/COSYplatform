const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function fixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-refile-'));
  const curricula = path.join(base, 'curriculums');
  fs.mkdirSync(path.join(curricula, 'fr', 'general'), { recursive: true });
  const lessons = (words) => words.map((vocabulary, i) => ({ title: `L${i}`, vocabulary }));
  fs.writeFileSync(path.join(curricula, 'fr', 'general', 'A1.json'), JSON.stringify({
    units: [
      { lessons: lessons([['chat'], ['chat', 'chien'], ['voiture']]) },
      { lessons: lessons([['unique']]) },
    ],
  }), 'utf8');

  const data = path.join(base, 'COSYdictionary', 'vocabulary', 'fr', 'b2');
  fs.mkdirSync(data, { recursive: true });
  fs.writeFileSync(path.join(data, 'animals.json'), JSON.stringify([
    // taught by two A1 lessons, nothing at A1 -> proposed A1
    { id: 'fr:chat:noun', word: 'chat', level: 'B2' },
    // a lower sense exists, so the A1 lesson is answered and the B2 sense stays
    { id: 'fr:chien:noun', word: 'chien', level: 'A1' },
    { id: 'fr:chien-hotdog:noun', word: 'chien', level: 'B2' },
    // taught once, which is not evidence
    { id: 'fr:voiture:noun', word: 'voiture', level: 'B2' },
    // taught below its band and at its band: a spiral, not a misfiling
    { id: 'fr:maison:noun', word: 'maison', level: 'B1' },
  ]), 'utf8');
  fs.writeFileSync(path.join(data, 'spiral.json'), JSON.stringify([
    { id: 'fr:maison:noun', word: 'maison', level: 'B1' },
  ]), 'utf8');
  return base;
}

function run(base) {
  return spawnSync('python3', ['scripts/propose-level-refile.py', '--cosydictionary', path.join(base, 'COSYdictionary'),
    '--curricula', path.join(base, 'curriculums'), '--languages', 'fr'],
  { cwd: root, encoding: 'utf8' });
}

test('a word taught twice at A1 with no A1 entry is proposed at A1', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  try {
    const out = run(base);
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, /\| chat \| B2 \| A1 \| 2 \|/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('a higher sense is not proposed when the headword already has an entry at the lower level', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  try {
    const out = run(base);
    assert.doesNotMatch(out.stdout, /chien-hotdog/, 'the A1 lesson is answered by fr:chien:noun, so the B2 sense stays');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('one lesson is not evidence, and a spiral is not a misfiling', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  try {
    const out = run(base);
    assert.doesNotMatch(out.stdout, /voiture/, 'taught by one lesson only');
    assert.doesNotMatch(out.stdout, /maison/, 'taught at B1 and at A1 is the spiral the method wants');
    assert.match(out.stdout, /fr: 1 entries taught at least one band below/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
