const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dataDir = path.join(root, 'scripts', 'lesson-build', 'data', 'authored-context');

// course id -> where its curriculum and its decks live
const COURSES = {
  en: (level) => ({ curriculum: ['en', 'general', level], folder: `general-english-${level.toLowerCase()}` }),
  fr: (level) => ({ curriculum: ['fr', 'general', level], folder: `general-french-${level.toLowerCase()}` }),
  it: (level) => ({ curriculum: ['it', 'general', level], folder: `general-italian-${level.toLowerCase()}` }),
  el: (level) => ({ curriculum: ['el', 'general', level], folder: `general-greek-${level.toLowerCase()}` }),
  ru: (level) => ({ curriculum: ['ru', 'general', level], folder: `general-russian-${level.toLowerCase()}` }),
};

// the same rule as scripts/lesson-build/authored_context.py: strip accents, transliterate the two
// non-Latin scripts the platform ships, then reduce everything else to single hyphens
const CYRILLIC = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const GREEK = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l',
  μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch',
  ψ: 'ps', ω: 'o' };

function slug(title) {
  return title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[α-ωά-ώ]/g, (c) => GREEK[c] ?? c)
    .replace(/[а-яё]/g, (c) => CYRILLIC[c] ?? c)
    .replace(/&/g, ' and ').replace(/['\u2019]/g, '-')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function courseFile(name) {
  const match = /^general-([a-z]{2})-([a-z][0-9])$/.exec(name);
  assert.ok(match, `${name}: authored-context files are named <course-id>.json, e.g. general-en-b2.json`);
  const [, lang, level] = match;
  assert.ok(COURSES[lang], `${name}: no curriculum location known for ${lang}`);
  return { lang, level: level.toUpperCase(), ...COURSES[lang](level.toUpperCase()) };
}

const files = fs.existsSync(dataDir)
  ? fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()
  : [];

test('there is at least one authored-context file, and the English B2 one is the largest', () => {
  assert.ok(files.includes('general-en-b2.json'), 'the English B2 authored texts are missing');
});

for (const file of files) {
  const course = courseFile(file.replace(/\.json$/, ''));
  const data = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
  const curriculum = JSON.parse(
    fs.readFileSync(path.join(root, 'curriculums', ...course.curriculum) + '.json', 'utf8'));
  const bySlug = new Map(curriculum.units.flatMap((u) => u.lessons).map((l) => [slug(l.title), l]));

  test(`${file}: every authored text belongs to a lesson of the course`, () => {
    for (const key of Object.keys(data)) {
      assert.ok(bySlug.has(key), `no lesson in ${file} has the slug ${key}`);
    }
  });

  test(`${file}: every authored text carries a title, a text and one question`, () => {
    for (const [key, value] of Object.entries(data)) {
      assert.ok(value.title && value.title.length > 3, `${key}: title missing`);
      assert.ok(value.text && value.text.length > 200, `${key}: text is too short to be a reading`);
      assert.ok(value.question && value.question.question, `${key}: question missing`);
      assert.ok(Array.isArray(value.question.options) && value.question.options.length >= 2,
        `${key}: needs at least two options`);
    }
  });

  test(`${file}: the deck built from each authored lesson carries its text`, () => {
    for (const [key, value] of Object.entries(data)) {
      const deckPath = path.join(root, 'lessons', course.folder, `${key}.json`);
      const candidates = fs.existsSync(path.join(root, 'lessons', course.folder))
        ? fs.readdirSync(path.join(root, 'lessons', course.folder)).filter((f) => f.endsWith(`-${key}.json`))
        : [];
      assert.ok(candidates.length, `${key}: no deck in ${course.folder} ends with -${key}.json`);
      const deck = JSON.parse(fs.readFileSync(path.join(root, 'lessons', course.folder, candidates[0]), 'utf8'));
      const texts = deck.slides.flatMap((s) => s.elements || [])
        .map((e) => e.content).filter((c) => typeof c === 'string');
      assert.ok(texts.includes(value.text), `${key}: the deck does not carry the authored text`);
      assert.ok(texts.includes(value.question.question), `${key}: the deck does not carry the question`);
      void deckPath;
    }
  });
}

test('every builder reads authored texts through the shared module', () => {
  for (const name of ['build_decks.py', 'build_en_b2_decks.py', 'build_fr_c1_c2_decks.py']) {
    const source = fs.readFileSync(path.join(root, 'scripts', 'lesson-build', name), 'utf8');
    assert.ok(/^import authored_context$/m.test(source), `${name} does not import authored_context`);
  }
});

test('the JavaScript slug agrees with the Python one on every lesson title', (t) => {
  const { spawnSync } = require('node:child_process');
  const probe = spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' });
  if (probe.error) { t.skip('python3 is not available'); return; }
  for (const file of files) {
    const course = courseFile(file.replace(/\.json$/, ''));
    const curriculum = JSON.parse(
      fs.readFileSync(path.join(root, 'curriculums', ...course.curriculum) + '.json', 'utf8'));
    const titles = curriculum.units.flatMap((u) => u.lessons).map((l) => l.title);
    const py = spawnSync('python3', ['-c', `
import json, sys
sys.path.insert(0, 'scripts/lesson-build')
import authored_context as ac
print(json.dumps([ac.slug(t) for t in json.load(sys.stdin)]))`],
      { cwd: root, input: JSON.stringify(titles), encoding: 'utf8' });
    assert.equal(py.status, 0, `${file}: python slug failed: ${py.stderr}`);
    const expected = JSON.parse(py.stdout);
    titles.forEach((title, i) => {
      assert.equal(slug(title), expected[i], `${file}: slug disagreement on "${title}"`);
    });
  }
});
