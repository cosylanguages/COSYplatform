// The five commissioned verb drawings live in two places: the deck reads them from
// `lessons/_media/likes/`, and the dictionary entry carries the same file as `images/words/…`.
// `scripts/publish-word-images.py` is the only thing that writes the second copy, so this test runs
// it against a fixture COSYdictionary tree: the stamp, the copied drawing, the dry run that writes
// nothing, and an entry whose drawing is absent.
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const SCRIPT = join(ROOT, 'scripts', 'publish-word-images.py');
const LIKES = join(ROOT, 'lessons', '_media', 'likes');

const python = spawnSync('python3', ['--version']).status === 0;

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'cosydictionary-'));
  const vocabulary = join(dir, 'vocabulary', 'en', 'a1');
  mkdirSync(vocabulary, { recursive: true });
  writeFileSync(join(vocabulary, 'actions.json'), JSON.stringify({
    domain: 'actions',
    entries: [
      { id: 'en:read:verb', word: 'read', pos: 'verb', definition: 'to look at words' },
      { id: 'en:watch:verb', word: 'watch', pos: 'verb', definition: 'to look at a film',
        image: 'images/words/old-watch.png' },
      { id: 'en:sing:verb', word: 'sing', pos: 'verb', definition: 'to make music with the voice' },
      // «watch» is also a wristwatch: the picture belongs to the action, so the noun must not take it.
      { id: 'en:watch:noun', word: 'watch', form: 'noun', definition: 'a small clock you wear' },
    ],
  }, null, 2) + '\n');
  return dir;
}

function run(args) {
  return spawnSync('python3', [SCRIPT, ...args], { encoding: 'utf8' });
}

test('the drawing is stamped on the entry that has the headword', { skip: !python && 'python3 absent' }, () => {
  const dir = fixture();
  try {
    const dry = run(['--cosydictionary', dir]);
    assert.equal(dry.status, 0, dry.stderr);
    assert.match(dry.stdout, /actions\.json: en:read:verb -> images\/words\/like-read\.png/);
    assert.match(dry.stdout, /run with --write to apply/);
    const before = JSON.parse(readFileSync(join(dir, 'vocabulary', 'en', 'a1', 'actions.json'), 'utf8'));
    assert.equal(before.entries[0].image, undefined, 'a dry run writes nothing');
    assert.equal(existsSync(join(dir, 'images')), false, 'a dry run copies nothing');

    const write = run(['--cosydictionary', dir, '--write']);
    assert.equal(write.status, 0, write.stderr);
    const after = JSON.parse(readFileSync(join(dir, 'vocabulary', 'en', 'a1', 'actions.json'), 'utf8'));
    assert.equal(after.entries[0].image, 'images/words/like-read.png');
    assert.equal(after.entries[1].image, 'images/words/like-watch.png', 'an old drawing is replaced');
    assert.equal(after.entries[2].image, undefined, 'an unrelated verb is left alone');
    assert.equal(after.entries[3].image, undefined, 'the noun sense of watch keeps its emoji');
    assert.match(write.stdout, /skipped \(wrong form\): en:watch:noun/);
    assert.equal(after.entries[0].definition, 'to look at words', 'nothing else in the entry moves');
    assert.ok(existsSync(join(dir, 'images', 'words', 'like-read.png')), 'the drawing is copied');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the file keeps its own indentation and a second run changes nothing', { skip: !python && 'python3 absent' }, () => {
  const dir = fixture();
  try {
    const path = join(dir, 'vocabulary', 'en', 'a1', 'actions.json');
    const before = readFileSync(path, 'utf8');
    run(['--cosydictionary', dir, '--write']);
    const once = readFileSync(path, 'utf8');
    assert.equal(once.split('\n')[1], before.split('\n')[1], 'the two-space indent survives');
    const second = run(['--cosydictionary', dir, '--write']);
    assert.match(second.stdout, /wrote 0 image fields/);
    assert.equal(readFileSync(path, 'utf8'), once, 'idempotent');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a language with no drawing is reported, not stamped', { skip: !python && 'python3 absent' }, () => {
  const dir = fixture();
  try {
    const vocabulary = join(dir, 'vocabulary', 'el', 'a1');
    mkdirSync(vocabulary, { recursive: true });
    writeFileSync(join(vocabulary, 'actions.json'), JSON.stringify(
      { entries: [{ id: 'el:read:verb', word: 'διαβάζω', pos: 'verb' }] }, null, 2) + '\n');
    const source = mkdtempSync(join(tmpdir(), 'drawings-'));
    copyFileSync(join(LIKES, 'like-read.png'), join(source, 'like-read.png'));
    const result = run(['--cosydictionary', dir, '--source', source, '--write']);
    const greek = JSON.parse(readFileSync(join(vocabulary, 'actions.json'), 'utf8'));
    assert.equal(greek.entries[0].image, 'images/words/like-read.png', 'the Greek headword matches');
    const english = JSON.parse(readFileSync(join(dir, 'vocabulary', 'en', 'a1', 'actions.json'), 'utf8'));
    assert.equal(english.entries[0].image, 'images/words/like-read.png', 'read has its drawing');
    assert.equal(english.entries[1].image, 'images/words/old-watch.png',
                 'watch has no drawing in the source, so its entry keeps the old one');
    assert.match(result.stdout, /missing drawing: images\/words\/like-watch\.png \(1 entries left alone\)/);
    rmSync(source, { recursive: true, force: true });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
