const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findSupersedingDeck, isSupersedingDeck } = require('../scripts/publish_to_supabase.js');
const { sanitizeStudentLessonContent } = require('../scripts/sanitize-student-lesson.js');

const REPO = path.join(__dirname, '..');
const XML = (id, level = 'B1', lang = 'en') => `<cosy-lesson id="${id}" level="${level}" language="${lang}" title="T"><cosy-slide id="s" stage="warm-up"><cosy-instruction>Hi.</cosy-instruction></cosy-slide></cosy-lesson>`;

/** Run fn inside a scratch repo whose cwd is the root, as the publisher expects. */
function inScratch(files, fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'supersede-'));
  const before = process.cwd();
  try {
    for (const [rel, body] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), body);
    }
    process.chdir(root);
    return fn(root);
  } finally { process.chdir(before); fs.rmSync(root, { recursive: true, force: true }); }
}

const deck = (extra) => JSON.stringify({ id: 'a', level: 'B1', language: 'en', slides: [], ...extra });

test('a deck that names the XML it replaces supplies the body for that lesson', () => {
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({ supersedes: 'lessons/spoken-en/a.xml' }) }, (root) => {
    const xmlPath = path.join(root, 'lessons/spoken-en/a.xml');
    const hit = findSupersedingDeck(xmlPath, fs.readFileSync(xmlPath, 'utf8'));
    assert.equal(hit.relativePath, 'lessons/spoken-en/a.json');
    assert.equal(JSON.parse(hit.content).id, 'a');
    // students get the JSON sanitiser, so the stored body must be sanitised as JSON, not as the .xml path
    assert.doesNotThrow(() => sanitizeStudentLessonContent(hit.relativePath, hit.content));
  });
});

test('a sibling JSON without the stamp, or with another target, is never used', () => {
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({}) }, (root) => {
    const p = path.join(root, 'lessons/spoken-en/a.xml');
    assert.equal(findSupersedingDeck(p, fs.readFileSync(p, 'utf8')), null);
  });
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({ supersedes: 'lessons/spoken-en/other.xml' }) }, (root) => {
    const p = path.join(root, 'lessons/spoken-en/a.xml');
    assert.equal(findSupersedingDeck(p, fs.readFileSync(p, 'utf8')), null);
  });
});

test('no JSON, a non-XML file, or broken JSON all leave the lesson as it is', () => {
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/b.xml': XML('b'), 'lessons/spoken-en/b.json': '{nope' }, (root) => {
    const a = path.join(root, 'lessons/spoken-en/a.xml');
    const b = path.join(root, 'lessons/spoken-en/b.xml');
    assert.equal(findSupersedingDeck(a, fs.readFileSync(a, 'utf8')), null);
    assert.equal(findSupersedingDeck(b, fs.readFileSync(b, 'utf8')), null);
    assert.equal(findSupersedingDeck(path.join(root, 'lessons/spoken-en/a.json'), '{}'), null);
  });
});

test('a deck that would change the lesson id or level is refused', () => {
  for (const [label, body] of [['id', deck({ id: 'z', supersedes: 'lessons/spoken-en/a.xml' })],
    ['level', deck({ level: 'C1', supersedes: 'lessons/spoken-en/a.xml' })]]) {
    inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': body }, (root) => {
      const p = path.join(root, 'lessons/spoken-en/a.xml');
      assert.throws(() => findSupersedingDeck(p, fs.readFileSync(p, 'utf8')), /differs/, label);
    });
  }
});

test('the row language comes from the course folder, so a deck language field cannot change it', () => {
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({ language: 'fr', supersedes: 'lessons/spoken-en/a.xml' }) }, (root) => {
    const p = path.join(root, 'lessons/spoken-en/a.xml');
    assert.ok(findSupersedingDeck(p, fs.readFileSync(p, 'utf8')));
  });
});

test('the three hand-built JSON lessons that share a name with an XML lesson are not taken over', () => {
  const before = process.cwd();
  process.chdir(REPO);
  try {
    for (const rel of ['lessons/english-b2/relaxation-and-hygge', 'lessons/english-c1/opposites-attract', 'lessons/introductory/introductory-b1']) {
      const xmlPath = path.join(REPO, rel + '.xml');
      assert.ok(fs.existsSync(xmlPath) && fs.existsSync(path.join(REPO, rel + '.json')), rel);
      assert.equal(findSupersedingDeck(xmlPath, fs.readFileSync(xmlPath, 'utf8')), null, rel);
    }
  } finally { process.chdir(before); }
});

test('a stamped deck for a live XML lesson is not counted as a separate draft lesson', () => {
  const files = { 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({ supersedes: 'lessons/spoken-en/a.xml' }) };
  inScratch(files, (root) => {
    const json = path.join(root, 'lessons/spoken-en/a.json');
    assert.equal(isSupersedingDeck(json, new Set(['lessons/spoken-en/a.xml'])), true);
    // XML not live: the twin is still not a lesson of its own
    assert.equal(isSupersedingDeck(json, new Set()), true);
    assert.equal(isSupersedingDeck(path.join(root, 'lessons/spoken-en/a.xml'), new Set(['lessons/spoken-en/a.xml'])), false);
  });
  // unstamped sibling, or a stamp naming another file: still treated as its own (draft) lesson
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({}) }, (root) => {
    assert.equal(isSupersedingDeck(path.join(root, 'lessons/spoken-en/a.json'), new Set(['lessons/spoken-en/a.xml'])), false);
  });
  inScratch({ 'lessons/spoken-en/a.xml': XML('a'), 'lessons/spoken-en/a.json': deck({ supersedes: 'lessons/spoken-en/x.xml' }) }, (root) => {
    assert.equal(isSupersedingDeck(path.join(root, 'lessons/spoken-en/a.json'), new Set(['lessons/spoken-en/a.xml'])), false);
  });
});
