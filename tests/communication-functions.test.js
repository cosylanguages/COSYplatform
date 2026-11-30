const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'data', 'communication-functions.json'), 'utf8'));
const bands = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const shipped = ['en', 'fr', 'ru', 'it', 'el'];
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function run(...args) {
  return spawnSync('python3', ['scripts/audit-functions.py', ...args], { cwd: root, encoding: 'utf8' });
}

test('every function has an id, a band, a known family and a label', () => {
  const ids = new Set();
  for (const fn of registry.functions) {
    assert.match(fn.id, /^f\d{2}$/, fn.id);
    assert.ok(!ids.has(fn.id), `duplicate id ${fn.id}`);
    ids.add(fn.id);
    assert.ok(bands.includes(fn.band), `${fn.id}: ${fn.band}`);
    assert.ok(registry.families[fn.family], `${fn.id}: ${fn.family}`);
    assert.ok(fn.label && fn.label.length > 4, `${fn.id} has no label`);
  }
  assert.equal(ids.size, registry.functions.length);
});

test('every function carries keywords in each of the five shipped languages', () => {
  for (const fn of registry.functions) {
    for (const language of shipped) {
      const words = fn.keywords[language];
      assert.ok(Array.isArray(words) && words.length, `${fn.id} has no ${language} keyword`);
      for (const word of words) {
        // a keyword is a string, or { all: [...] } when the function's verb and object can be separated
        const parts = typeof word === 'string' ? [word] : word.all;
        assert.ok(Array.isArray(parts) && parts.length, `${fn.id}/${language}: malformed keyword`);
        for (const part of parts) {
          assert.equal(part, part.toLowerCase(), `${fn.id}/${language}: ${part} is not lowercase`);
          assert.ok(part.length >= 3, `${fn.id}/${language}: "${part}" is too short to classify anything`);
        }
      }
    }
  }
});

test('each band declares its functions and no band is empty', () => {
  for (const band of bands) {
    const own = registry.functions.filter((fn) => fn.band === band);
    assert.ok(own.length >= 5, `${band} has ${own.length} functions`);
  }
});

test('a can-do resolves to the function it performs', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const result = run('--course', 'general-it-b1', '--show', '3');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /general-it-b1: \d+ decks, \d+ measured, \d+ matched/);
  assert.match(result.stdout, /f\d{2}\s+\w+\s+\d+/);
});

test('the committed report matches the run, so it is a measurement and not a memory', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const result = run('--check');
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const report = fs.readFileSync(path.join(root, 'docs', 'COMMUNICATION_FUNCTIONS.md'), 'utf8');
  assert.match(report, /## Coverage of each band's own functions/);
  assert.match(report, /## Can-dos that resolve to no function/);
});
