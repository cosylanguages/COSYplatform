const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'xml-lesson-to-json.py');
const XML = (id) => `<cosy-lesson id="${id}" level="B1" language="en" title="T ${id}">
  <cosy-slide id="s1" stage="warm-up"><cosy-instruction>Say hello.</cosy-instruction></cosy-slide></cosy-lesson>`;

function run(args) {
  return spawnSync('python3', [SCRIPT, ...args], { encoding: 'utf8' });
}

test('--beside writes next to the XML and never overwrites an existing JSON', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    fs.writeFileSync(path.join(dir, 'new.xml'), XML('new'));
    fs.writeFileSync(path.join(dir, 'taken.xml'), XML('taken'));
    fs.writeFileSync(path.join(dir, 'taken.json'), '{"keep":"me"}');
    const r = run(['--convert', path.join(dir, 'new.xml'), path.join(dir, 'taken.xml'), '--beside']);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stdout, /SKIPPED .*taken\.xml/);
    assert.equal(fs.readFileSync(path.join(dir, 'taken.json'), 'utf8'), '{"keep":"me"}');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'new.json'), 'utf8')).id, 'new');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('two sources with one basename do not silently merge in --out', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    fs.mkdirSync(path.join(dir, 'a')); fs.mkdirSync(path.join(dir, 'b'));
    fs.writeFileSync(path.join(dir, 'a', 'same.xml'), XML('a'));
    fs.writeFileSync(path.join(dir, 'b', 'same.xml'), XML('b'));
    const out = path.join(dir, 'out');
    const r = run(['--convert', path.join(dir, 'a', 'same.xml'), path.join(dir, 'b', 'same.xml'), '--out', out]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stdout, /SKIPPED/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'same.json'), 'utf8')).id, 'a');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('--force replaces an existing file only when asked', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    fs.writeFileSync(path.join(dir, 'x.xml'), XML('x'));
    fs.writeFileSync(path.join(dir, 'x.json'), '{}');
    const r = run(['--convert', path.join(dir, 'x.xml'), '--beside', '--force']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'x.json'), 'utf8')).id, 'x');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('cosy-vocabulary and cosy-record become blocks; the record keeps its legacy field key', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    // A comment inside the slide shifts the XML page's position counter: instruction 0, comment 1, vocabulary 2, record 3.
    fs.writeFileSync(path.join(dir, 'w.xml'), `<cosy-lesson id="w" level="B1" language="en" title="W">
  <cosy-slide id="a" stage="warm-up"><cosy-instruction>One.</cosy-instruction></cosy-slide>
  <cosy-slide id="b" stage="warm-up">
    <cosy-instruction>Say it.</cosy-instruction>
    <!-- a comment -->
    <cosy-vocabulary><cosy-vocabulary-item word="burnout" definition="exhaustion"/></cosy-vocabulary>
    <cosy-record time="90" counts="3"/>
  </cosy-slide></cosy-lesson>`);
    const r = run(['--convert', path.join(dir, 'w.xml'), '--beside']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const deck = JSON.parse(fs.readFileSync(path.join(dir, 'w.json'), 'utf8'));
    const els = deck.slides[1].elements;
    assert.deepEqual(els.find((e) => e.type === 'vocab-cards').items, [{ word: 'burnout', definition: 'exhaustion' }]);
    const rec = els.find((e) => e.type === 'record');
    assert.equal(rec.time, 90);
    assert.equal(rec.fieldKey, 'slide_1_cosy-record_3');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the real discussion-en/4-day-work-week lesson converts with its widgets intact', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    const src = path.join(__dirname, '..', 'lessons', 'discussion-en', '4-day-work-week.xml');
    const r = run(['--convert', src, '--out', dir]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const els = JSON.parse(fs.readFileSync(path.join(dir, '4-day-work-week.json'), 'utf8')).slides.flatMap((s) => s.elements);
    assert.equal(els.filter((e) => e.type === 'record').length, 1);
    assert.equal(els.find((e) => e.type === 'record').fieldKey, 'slide_1_cosy-record_1');
    assert.equal(els.find((e) => e.type === 'vocab-cards').items[0].word, 'Burnout');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('--beside stamps the deck with the XML it replaces; --out does not', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xmlconv-'));
  try {
    fs.writeFileSync(path.join(dir, 's.xml'), XML('s'));
    run(['--convert', path.join(dir, 's.xml'), '--beside']);
    const stamped = JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8'));
    assert.match(stamped.supersedes, /s\.xml$/);
    assert.ok(!path.isAbsolute(stamped.supersedes) || stamped.supersedes.startsWith('..'), 'relative to the repo root');
    fs.rmSync(path.join(dir, 's.json'));
    run(['--convert', path.join(dir, 's.xml'), '--out', dir]);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8')).supersedes, undefined);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
