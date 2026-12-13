// Guards the theme label table against the gap that let `administration` and `customs` reach the manual unnamed: a
// theme without a label is printed as its slug, which is a foreign heading on a monolingual page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const script = path.join(__dirname, '..', 'scripts', 'build-vocab-manual.py');
const python = process.env.PYTHON || 'python3';

function fixture(themes) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-labels-'));
  fs.mkdirSync(path.join(base, 'COSYdata', 'schemas'), { recursive: true });
  fs.writeFileSync(
    path.join(base, 'COSYdata', 'schemas', 'themes.json'),
    JSON.stringify({ themes: Object.fromEntries(themes.map(theme => [theme, ['general']])) }),
  );
  return base;
}

function check(base) {
  return spawnSync(python, [script, '--cosydata', path.join(base, 'COSYdata'), '--check-labels'], {
    encoding: 'utf8',
  });
}

test('a theme the label table does not name is reported', () => {
  const base = fixture(['food', 'invented-theme']);
  try {
    const run = check(base);
    assert.equal(run.status, 1, run.stdout + run.stderr);
    assert.match(run.stdout, /no label for: invented-theme/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('a label for a theme the schema does not have is reported', () => {
  const base = fixture(['food']);
  try {
    const run = check(base);
    // The real table labels many themes, so the fixture schema leaves almost all of them dead - which is the point:
    // the check reports them rather than passing silently.
    assert.equal(run.status, 1, run.stdout + run.stderr);
    assert.match(run.stdout, /label for a theme the schema does not have: .*administration/);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('the shipped table labels every theme of the shipped schema when both checkouts are present', t => {
  const cosydata = process.env.COSYDATA || path.join(__dirname, '..', '..', 'COSYdata');
  if (!fs.existsSync(path.join(cosydata, 'schemas', 'themes.json'))) {
    t.skip('no COSYdata checkout beside the platform');
    return;
  }
  const run = spawnSync(python, [script, '--cosydata', cosydata, '--check-labels'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});
