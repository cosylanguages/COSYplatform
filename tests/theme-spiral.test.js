const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function words(prefix, count) {
  return Array.from({ length: count }, (_, i) => `${prefix}${i}`);
}

function fixture(a2Items) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-spiral-'));
  fs.mkdirSync(path.join(base, 'curriculums', 'en', 'general'), { recursive: true });
  fs.mkdirSync(path.join(base, 'COSYdictionary', 'vocabulary', 'en', 'a1'), { recursive: true });
  const entries = words('word', 40).map((word) => ({ id: `en:${word}:noun`, word, level: 'A1' }));
  fs.writeFileSync(path.join(base, 'COSYdictionary', 'vocabulary', 'en', 'a1', 'x.json'),
    JSON.stringify(entries), 'utf8');
  fs.writeFileSync(path.join(base, 'themes.json'),
    JSON.stringify([{ id: 't01', name: 'Identity', by_level: { a1: 'name', a2: 'age' } }]), 'utf8');
  const lesson = (list) => ({ title: 'x', vocabulary: list });
  fs.writeFileSync(path.join(base, 'curriculums', 'en', 'general', 'A1.json'), JSON.stringify({
    units: [{ title: 'Who I am', theme: 't01', lessons: [lesson(words('word', 20))] }],
  }), 'utf8');
  fs.writeFileSync(path.join(base, 'curriculums', 'en', 'general', 'A2.json'), JSON.stringify({
    units: [
      { title: 'Again', theme: 't01', lessons: [lesson(words('word', a2Items))] },
      { title: 'Untagged', lessons: [lesson(['word39'])] },
    ],
  }), 'utf8');
  return base;
}

function run(base) {
  return spawnSync('python3', ['scripts/audit-theme-spiral.py',
    '--curricula', path.join(base, 'curriculums'),
    '--cosydictionary', path.join(base, 'COSYdictionary'),
    '--themes', path.join(base, 'themes.json'),
    '--languages', 'en'], { cwd: root, encoding: 'utf8' });
}

test('a theme that returns with words filed below its level reads as a return without growth', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture(20);
  const out = run(base);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /\| English \| 20w 0↓ \| 20w 100↓ \|/, 'A1 in band, A2 recycles A1 words');
  assert.match(out.stdout, /return at a higher level with half or more of their vocabulary filed/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('an untagged unit is counted as unthemed, so a gap is not blamed on the theme', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture(20);
  const out = run(base);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /\| English \| A2 \| 2 \| 1 \|/, 'two A2 units, one tagged');
  assert.match(out.stdout, /\| English \| A1 \| 1 \| 1 \|/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a share on fewer than twenty resolved items is marked rather than printed', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture(5);
  const out = run(base);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /\| English \| 20w 0↓ \| 5w –↓ \|/, 'five resolved items do not carry a percentage');
  assert.doesNotMatch(out.stdout, /return at a higher level/);
  fs.rmSync(base, { recursive: true, force: true });
});
