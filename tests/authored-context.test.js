const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(
  path.join(root, 'scripts', 'lesson-build', 'data', 'en-b2-authored-context.json'), 'utf8'));

function slug(title) {
  return title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const curriculum = JSON.parse(fs.readFileSync(
  path.join(root, 'curriculums', 'en', 'general', 'B2.json'), 'utf8'));
const lessons = curriculum.units.flatMap((u) => u.lessons);
const bySlug = new Map(lessons.map((l) => [slug(l.title), l]));

test('every authored context belongs to a lesson of the course', () => {
  for (const key of Object.keys(data)) {
    assert.ok(bySlug.has(key), `no lesson in English B2 has the slug ${key}`);
  }
});

test('every authored context carries a text, a title and one question', () => {
  for (const [key, value] of Object.entries(data)) {
    assert.ok(value.title && value.title.length > 3, `${key}: title missing`);
    assert.ok(value.text && value.text.length > 200, `${key}: text is too short to be a reading`);
    assert.ok(value.question && value.question.question, `${key}: question missing`);
    assert.ok(Array.isArray(value.question.options) && value.question.options.length >= 2,
      `${key}: needs at least two options`);
  }
});

test('the deck built from each authored lesson carries its text', () => {
  for (const [key, value] of Object.entries(data)) {
    const file = path.join(root, 'lessons', 'general-english-b2', `en-b2-${key}.json`);
    assert.ok(fs.existsSync(file), `${key}: deck missing`);
    const deck = JSON.parse(fs.readFileSync(file, 'utf8'));
    const texts = deck.slides.flatMap((s) => s.elements || [])
      .map((e) => e.content).filter((c) => typeof c === 'string');
    assert.ok(texts.includes(value.text), `${key}: the deck does not carry the authored text`);
    assert.ok(texts.includes(value.question.question), `${key}: the deck does not carry the question`);
  }
});
