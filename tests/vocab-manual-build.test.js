const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function fixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-vocab-manual-'));
  const dir = path.join(base, 'COSYdictionary', 'vocabulary', 'it', 'a2');
  fs.mkdirSync(dir, { recursive: true });
  const level = path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2');
  fs.mkdirSync(path.join(level, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(level, 'assets', 'app.js'),
    "document.querySelectorAll('.flashcard').forEach(c => c.classList.toggle('flipped'));\n", 'utf8');
  fs.writeFileSync(path.join(dir, 'food.json'), JSON.stringify([
    { id: 'it:anguria:noun', word: 'anguria', language: 'it', form: 'noun', gender: 'feminine',
      level: 'A2', theme: 'food', sub_theme: 'general', transcription: '/anˈɡuː.rja/',
      definitions: ['Grande frutto estivo con polpa rossa.'], examples: ["Mangiamo una fetta d'anguria."] },
    { id: 'it:cuocere-al-forno:phrase', word: 'cuocere al forno', language: 'it', form: 'phrase',
      level: 'A2', theme: 'food', sub_theme: 'general',
      definitions: ['Cuocere dentro il forno caldo.'], examples: ['Mamma cuoce il pane.'] },
  ]), 'utf8');
  fs.writeFileSync(path.join(dir, 'noise.json'), JSON.stringify([
    { id: 'it:stanza:noun', word: 'stanza', language: 'it', form: 'noun', gender: 'feminine',
      level: 'A1', theme: 'housing', definitions: ['Parte di un edificio.'], examples: [] },
  ]), 'utf8');
  return base;
}

function run(base, extra = []) {
  return spawnSync('python3', ['scripts/build-vocab-manual.py',
    '--cosydictionary', path.join(base, 'COSYdictionary'),
    '--manuals', path.join(base, 'COSYManuals'),
    '--lang', 'it', '--level', 'a2', ...extra], { cwd: root, encoding: 'utf8' });
}

test('one page per theme, and the entries of other levels are not projected', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  const out = run(base, ['--write']);
  assert.equal(out.status, 0, out.stderr);
  const dir = path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2', 'generated');
  assert.deepEqual(fs.readdirSync(dir).sort(), ['food.html', 'index.html']);
  const food = fs.readFileSync(path.join(dir, 'food.html'), 'utf8');
  assert.match(food, /data-vocab-id="it:anguria:noun"/);
  assert.match(food, /data-vocab-id="it:cuocere-al-forno:phrase"/);
  assert.doesNotMatch(food, /it:stanza:noun/, 'an A1 entry is not part of the A2 projection');
  fs.rmSync(base, { recursive: true, force: true });
});

test('the page is monolingual: the theme name comes from the label table, not the slug', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  run(base, ['--write']);
  const food = fs.readFileSync(path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2',
    'generated', 'food.html'), 'utf8');
  assert.match(food, /<h1>Cibo e bevande<\/h1>/);
  assert.doesNotMatch(food, /<h1>Food<\/h1>/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a row carries the dictionary definition, its gender and its identifier', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  run(base, ['--write']);
  const food = fs.readFileSync(path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2',
    'generated', 'food.html'), 'utf8');
  assert.match(food, /s\.f\. · Grande frutto estivo con polpa rossa\./);
  assert.match(food, /frase · Cuocere dentro il forno caldo\./);
  assert.match(food, /<div class="tag">\/anˈɡuː\.rja\/<\/div>/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('writing twice produces the same bytes', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  run(base, ['--write']);
  const file = path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2', 'generated', 'food.html');
  const first = fs.readFileSync(file, 'utf8');
  run(base, ['--write']);
  assert.equal(fs.readFileSync(file, 'utf8'), first);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a level whose engine cannot flip a card is refused instead of shipping invisible definitions', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  fs.writeFileSync(path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2', 'assets', 'app.js'),
    '/* no flashcard handler */\n', 'utf8');
  const out = run(base, ['--write']);
  assert.equal(out.status, 3);
  assert.match(out.stdout + out.stderr, /no flashcard handler/);
  assert.equal(fs.existsSync(path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2', 'generated')), false);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a language without page strings is refused rather than printing another language', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  const out = spawnSync('python3', ['scripts/build-vocab-manual.py',
    '--cosydictionary', path.join(base, 'COSYdictionary'), '--manuals', path.join(base, 'COSYManuals'),
    '--lang', 'de', '--level', 'a2'], { cwd: root, encoding: 'utf8' });
  assert.equal(out.status, 2);
  assert.match(out.stdout, /no ui strings/);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a dry run writes nothing', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture();
  const out = run(base);
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /food\s+2\s+Cibo e bevande/);
  assert.equal(fs.existsSync(path.join(base, 'COSYManuals', 'manuals', 'it', 'vocabulary', 'a2', 'generated')), false);
  fs.rmSync(base, { recursive: true, force: true });
});
