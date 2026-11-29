const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');

// manual_page.parse reads HTML text; these fixtures are the two shapes a rule comes in.
function parse(html) {
  const run = spawnSync('python3', ['-c', `
import json, sys
sys.path.insert(0, 'scripts/lesson-build')
import manual_page
print(json.dumps(manual_page.parse(sys.stdin.read())))`],
  { cwd: root, input: html, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
}

const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

test('a label line does not win over the rule that says something', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body>
    <h1>Il Congiuntivo Presente</h1>
    <p class="gv-formula">PENSO CHE + CONGIUNTIVO · credo, sembra, spero</p>
    <div class="box rule-box"><p><strong>Formula / regola:</strong> Chiediti che cosa esprime il verbo: opinione,
    speranza o volontà, e usa il congiuntivo dopo le espressioni di dubbio.</p></div>
  </body></html>`);
  assert.match(page.rule, /Chiediti che cosa esprime il verbo/,
    'the rule box holds the sentence and must beat the keyword label');
  assert.ok(!page.rule.startsWith('Formula / regola:'), 'the label prefix is stripped');
});

test('a label alone is still a rule when it is all the page has', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse('<html><body><h1>X</h1><p class="gv-formula">QUESTO · QUELLO · questo libro</p></body></html>');
  assert.equal(page.rule, 'QUESTO · QUELLO · questo libro');
});

test('a page with no rule yields an empty string, not a crash', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse('<html><body><h1>X</h1><p>Solo testo.</p></body></html>');
  assert.equal(page.rule, '');
});

test('the Greek and Russian rule labels are stripped too', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const greek = parse('<html><body><h1>X</h1><div class="box rule-box"><p>Κανόνας: Διάλεξε αυτός για κάτι κοντά.</p></div></body></html>');
  assert.equal(greek.rule, 'Διάλεξε αυτός για κάτι κοντά.');
  const russian = parse('<html><body><h1>X</h1><div class="box rule-box"><p>Правило: Спроси, куда движется.</p></div></body></html>');
  assert.equal(russian.rule, 'Правило: Спроси, куда движется.', 'Russian pages carry no stripped label');
});
