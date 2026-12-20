const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The five languages the platform publishes. A language the authoring tool
// cannot name is a language whose lessons cannot be published: normalizeLanguage
// in lesson-studio.js knows 'ru' and 'el', but the select used to offer neither.
const SHIPPED = ['English', 'French', 'Italian', 'Russian', 'Greek'];

test('Lesson Studio offers every language the platform publishes', () => {
  const html = fs.readFileSync(path.join(ROOT, 'lesson-studio.html'), 'utf8');
  const options = [...html.matchAll(/<option value="([^"]+)">/g)].map((m) => m[1]);
  for (const language of SHIPPED) {
    assert.ok(options.includes(language), `lesson-studio.html has no "${language}" option`);
  }
});

test('normalizeLanguage maps every offered language to a manifest code', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'lesson-studio.js'), 'utf8');
  const expected = { English: 'en', French: 'fr', Italian: 'it', Russian: 'ru', Greek: 'el' };
  for (const [label, code] of Object.entries(expected)) {
    assert.match(source, new RegExp(`${label.toLowerCase()}: '${code}'`), `${label} is not normalised to ${code}`);
  }
});
