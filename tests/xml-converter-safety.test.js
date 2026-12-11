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
