// The audits that read the dictionary through scripts/audit-lesson-lexicon-anchor.py resolve an item by looking it up
// in an index keyed on a folded headword. Two things had to agree for that to work, and neither did: the anchor looked
// up the raw lowercased item against accent-stripped keys, so no accented item ever resolved (Greek was measured at
// 4.5 % instead of 60 %), and the fold itself removed the breve from й and the diaeresis from ё, turning
// здравствуйте into здраствуите and giving мой and мои one key.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = (() => {
  try {
    execFileSync('python3', ['--version'], { stdio: 'ignore' });
    return true;
  } catch (_) {
    return false;
  }
})();

function probe() {
  const script = `
import importlib.util, json, os
root = ${JSON.stringify(root)}
spec = importlib.util.spec_from_file_location('anchor', os.path.join(root, 'scripts', 'audit-lesson-lexicon-anchor.py'))
anchor = importlib.util.module_from_spec(spec); spec.loader.exec_module(anchor)
matcher = anchor.load_matcher()
out = {
    'fr': matcher.strip_accents('souveraineté'),
    'el': matcher.strip_accents('χρόνος'),
    'ru_breve': matcher.strip_accents('здравствуйте'),
    'ru_yo': matcher.strip_accents('ёлка'),
    'ru_pair': [matcher.strip_accents('мой'), matcher.strip_accents('мои')],
    'fold': anchor.fold('Souveraineté'),
    'bare': anchor.bare('здравствуйте'),
}
index = anchor.folded_index([
    {'plain': 'souverainete', 'id': 'fr:souverainete:noun', 'theme': 'politics', 'level': 'B2'},
    {'plain': 'здравствуйте', 'id': 'ru:zdravstvuyte:phrase', 'theme': 'communication', 'level': 'A1'},
])
out['hit_fr'] = (anchor.resolve('souveraineté', index, {}) or {}).get('id')
out['hit_ru'] = (anchor.resolve('Здравствуйте', index, {}) or {}).get('id')
out['miss'] = anchor.resolve('inconnu', index, {})
print(json.dumps(out, ensure_ascii=False))
`;
  return JSON.parse(execFileSync('python3', ['-c', script], { encoding: 'utf8' }));
}

test('latin and greek accents fold away', { skip: !hasPython }, () => {
  const out = probe();
  assert.equal(out.fr, 'souverainete');
  assert.equal(out.el, 'χρονος');
  assert.equal(out.fold, 'souverainete');
});

test('cyrillic keeps the breve and the diaeresis, because they are letters', { skip: !hasPython }, () => {
  const out = probe();
  assert.equal(out.ru_breve, 'здравствуйте');
  assert.equal(out.ru_yo, 'ёлка');
  assert.notEqual(out.ru_pair[0], out.ru_pair[1], 'мой and мои must not share a key');
  assert.equal(out.bare, 'здравствуите', 'the older fold is still available for the form-lemma tables');
});

test('an accented item finds its folded key', { skip: !hasPython }, () => {
  const out = probe();
  assert.equal(out.hit_fr, 'fr:souverainete:noun');
  assert.equal(out.hit_ru, 'ru:zdravstvuyte:phrase');
  assert.equal(out.miss, null);
});
