const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Skin = require('../shared/js/lesson-skin.js');
const { build } = require('../scripts/build-lesson-index.js');

const ROOT = path.join(__dirname, '..');
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lesson-index.json'), 'utf8'));
const all = index.courses.flatMap((c) => c.lessons);

test('the committed lesson index matches the lessons folder (run npm run index:build)', () => {
  assert.equal(JSON.stringify(build()) + '\n', fs.readFileSync(path.join(ROOT, 'data', 'lesson-index.json'), 'utf8'));
});

test('every lesson file is in the index and every roadmap lesson is selectable', () => {
  assert.ok(all.length > 4000, 'expected the whole catalog, got ' + all.length);
  const paths = new Set(all.map((l) => l[0]));
  let checked = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'roadmaps')).filter((x) => x.endsWith('.json'))) {
    const rm = JSON.parse(fs.readFileSync(path.join(ROOT, 'roadmaps', f), 'utf8'));
    for (const it of rm.sequence || []) {
      const p = it.lessonFile || it.lesson_file;
      if (p && p.endsWith('.json') && fs.existsSync(path.join(ROOT, p))) { assert.ok(paths.has(p), p); checked++; }
    }
  }
  assert.ok(checked > 1000, 'checked ' + checked);
});

test('every indexed path passes the classroom path rule (accents included)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  const m = html.match(/return (\/\^lessons[^\n]*\/u)\.test\(p\);/);
  assert.ok(m, 'path rule not found');
  const re = eval(m[1]); // eslint-disable-line no-eval
  for (const l of all) assert.ok(re.test(l[0]) && !l[0].split('/').some((s) => s === '..' || s === '.') && !l[0].includes('//'), l[0]);
});

test('the classroom catalog searches every lesson and opens the chosen one', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /data\/lesson-index\.json/);
  assert.match(html, /seg === '\.\.'/, 'traversal is rejected by path segment');
  assert.match(html, /id="catalog-lesson-results"/);
  assert.match(html, /selectAndBroadcastLesson\(b\.getAttribute\('data-lesson-path'\)\)/);
});

/** Slide count and blockquote texts of an XML deck (the pages parse the same markup with DOMParser). */
function readXmlDeck(file) {
  const text = fs.readFileSync(file, 'utf8');
  const slides = [...text.matchAll(/<cosy-slide\b[\s\S]*?<\/cosy-slide>/g)].map((m) => m[0]);
  return slides.map((slide) => ({
    elements: [...slide.matchAll(/<cosy-blockquote>([\s\S]*?)<\/cosy-blockquote>/g)]
      .map((m) => ({ type: 'blockquote', content: m[1] })),
  }));
}

test('every lesson in the catalog renders in the lesson skin without throwing', () => {
  let slides = 0;
  for (const [p] of all) {
    const isXml = p.endsWith('.xml');
    const deck = isXml ? { slides: readXmlDeck(path.join(ROOT, p)) } : JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
    assert.ok(Array.isArray(deck.slides) && deck.slides.length, p + ' has no slides');
    deck.slides.forEach((s, i) => {
      assert.ok(Skin.slideHeader(s, i, deck.slides.length).includes('ls-'), p);
      slides++;
      for (const el of s.elements || []) {
        if (el.type === 'blockquote' && String(el.content || '').trim()) assert.ok(Skin.blockquote(el.content), p);
        else if (Skin.hasBlock(el.type)) assert.equal(typeof Skin.block(el), 'string', p);
      }
    });
  }
  assert.ok(slides > 20000, 'slides ' + slides);
});
