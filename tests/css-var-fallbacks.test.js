'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const FILES = ['student.html', 'teacher.html', 'classroom.html', 'index.html', 'hub.html',
  'founder.html', 'profile.html', 'homework.html', 'lesson-studio.html']
  .filter(f => fs.existsSync(path.join(ROOT, f)))
  .concat(fs.readdirSync(path.join(ROOT, 'shared/js')).filter(f => f.endsWith('.js')).map(f => path.join('shared/js', f)));

// `var(--x, var(--x))` reads as "fall back to itself", so it falls back to nothing: if the token
// is missing the declaration is invalid and the property is unset. Sixteen copies of it sat in
// student.html, which is why a deck could show unstyled muted text with no token loaded.
test('no CSS variable falls back to itself', () => {
  const offenders = [];
  for (const file of FILES) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const m of source.matchAll(/var\(\s*(--[a-z0-9-]+)\s*,\s*var\(\s*\1\s*\)\s*\)/g)) {
      offenders.push(`${file}: ${m[0]}`);
    }
  }
  assert.deepEqual(offenders, [], `a variable falls back to itself:\n${offenders.join('\n')}`);
});

test('a fallback names a real colour or a real token', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared/js/lesson-render-xml.js'), 'utf8');
  const fallbacks = [...source.matchAll(/var\(\s*--cosy-color-ink-muted\s*,\s*([^)]+)\)/g)].map(m => m[1].trim());
  assert.ok(fallbacks.length > 0, 'the renderer no longer uses the muted ink token');
  for (const value of fallbacks) assert.match(value, /^#[0-9a-fA-F]{3,8}$/, `a muted-ink fallback is not a colour: ${value}`);
});
