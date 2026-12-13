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

test('the Italian labels the platform ships are read, not skipped', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body>
    <h1>X</h1>
    <div class="outcome-banner">🎯 <strong>Obiettivo comunicativo:</strong> Sai dire che cosa pensi.</div>
    <div class="box mint"><h3>👀 Cosa osservi?</h3><p>Il congiuntivo compare nella subordinata.</p></div>
    <div class="box why"><h3>★ Perché conta</h3><p>Distingue chi parla con precisione.</p></div>
    <div class="box native"><h3>💭 Pensa come un madrelingua</h3><p>Nel parlato l'indicativo compare.</p></div>
    <div class="examples"><span class="label">Altri esempi</span><ul><li>Credo che sia giusto.</li></ul></div>
    <div class="mistakes"><div class="wrong-line">❌ <span class="wrong-text">Penso che è</span></div>
    <div class="right-line">✅ <span>Penso che sia</span></div></div>
  </body></html>`);
  assert.equal(page.outcome, 'Sai dire che cosa pensi.');
  assert.match(page.observe, /Il congiuntivo compare/);
  assert.match(page.why, /Distingue chi parla/);
  assert.match(page.native, /Nel parlato/);
  assert.equal(page.extra.length, 1);
  assert.equal(page.traps.length, 1, 'the Italian error pair uses a plain span for the correction');
  assert.equal(page.traps[0].wrong, 'Penso che è');
  assert.equal(page.traps[0].right, 'Penso che sia');
});

test('the de/es/pt house style is read: explanation box and attributed table cells', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body>
    <h1>Modalverben</h1>
    <div class="table-wrap"><table><thead><tr><th>Person</th><th>können</th><th>müssen</th></tr></thead>
    <tbody><tr><td>ich</td><td>kann</td><td>muss</td></tr></tbody></table></div>
    <div class="box mint"><h3>👀 Hinweis</h3><p>Im Singular haben Modalverben Vokalwechsel.</p></div>
    <div class="box native"><h3>💡 Eselsbrücke</h3><p>Ich kann Deutsch sprechen.</p></div>
    <div class="mistakes"><div class="wrong-line"><span class="x">❌</span> <span class="wrong-text">Ich kann sprechen Deutsch</span></div>
    <div class="right-line"><span class="c">✅</span> <span>Ich kann Deutsch sprechen</span></div></div>
    <div class="g-card"><table class="gtable"><tr><td class="row-label">ich</td><td class="content">bin</td><td class="content">Ich bin hier.</td></tr></table></div>
  </body></html>`);
  assert.match(page.observe, /Vokalwechsel/, 'the Hinweis box is the explanation the builder falls back to');
  assert.match(page.native, /Deutsch sprechen/, 'Eselsbrücke is the mnemonic');
  assert.equal(page.traps.length, 1);
  assert.ok(page.table.some((r) => r.element === 'ich'), 'a cell carrying a class is still a cell');
  assert.ok(page.table.some((r) => r.element === 'ich' && r.role === 'bin'),
            'the legacy gtable row maps to element/role/example');
});

test('the Russian A2 formula box is a rule, not an empty string', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body><h1>Будущее время</h1>
    <div class="box"><h3>📌 Главная формула</h3><p>Будущее НСВ = буду + инфинитив. Будущее СВ = спряжение СВ-глагола.</p></div>
    <div class="box"><h3>Пример в предложении</h3><p>Вечером я <strong>буду готовить</strong> ужин.</p></div>
  </body></html>`);
  assert.equal(page.rule, 'Будущее НСВ = буду + инфинитив. Будущее СВ = спряжение СВ-глагола.');
  assert.equal(page.examples.length, 1, 'the example box supplies the missing example');
  assert.match(page.examples[0].text, /буду готовить/);
});

test('a six-column conjugation grid is carried whole, not dropped', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body><h1>Verbes irréguliers</h1>
    <table>
      <thead><tr><th>Infinitif</th><th>Je</th><th>Il / elle</th><th>Nous</th><th>Ils / elles</th><th>Participe passé</th></tr></thead>
      <tbody>
        <tr><td>faire</td><td>fais</td><td>fait</td><td>faisons</td><td>font</td><td>fait</td></tr>
        <tr><td>dire</td><td>dis</td><td>dit</td><td>disons</td><td>disent</td><td>dit</td></tr>
      </tbody>
    </table></body></html>`);
  assert.equal(page.table.length, 0, 'a six-column row does not fit element / role / example');
  assert.deepEqual(page.table_grid.columns, ['Infinitif', 'Je', 'Il / elle', 'Nous', 'Ils / elles', 'Participe passé']);
  assert.deepEqual(page.table_grid.rows[0], ['faire', 'fais', 'fait', 'faisons', 'font', 'fait']);
  assert.equal(page.table_grid.rows.length, 2);
});

test('a three-column table still fills the element / role / example shape', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const page = parse(`<html><body><h1>X</h1><table><tbody>
    <tr><td>haben</td><td>most verbs</td><td>Ich habe gemacht.</td></tr></tbody></table></body></html>`);
  assert.deepEqual(page.table, [{ element: 'haben', role: 'most verbs', example: 'Ich habe gemacht.' }]);
  assert.deepEqual(page.table_grid.rows, [], 'a narrow table is not also a grid');
});
