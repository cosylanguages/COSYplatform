'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const css = fs.readFileSync(path.join(__dirname, '..', 'shared/css/lesson-skin.css'), 'utf8');

function channel(hex, i) {
  const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
const luminance = hex => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const tokensCss = fs.readFileSync(path.join(__dirname, '..', 'shared/css/tokens.css'), 'utf8');
const rootTokens = Object.fromEntries([...tokensCss.slice(tokensCss.indexOf(':root')).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
// Resolve a custom property the way the browser does: its own value, following var(--token, fallback).
function resolve(value, depth = 0) {
  const match = /^var\((--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(String(value || '').trim());
  if (!match || depth > 6) return String(value || '').trim();
  return resolve(rootTokens[match[1]] || match[2], depth + 1);
}
const token = name => {
  const own = (css.match(new RegExp(`${name}:\\s*([^;]+);`)) || [])[1];
  const value = resolve(own);
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : undefined;
};

test('the lesson skin\'s small teal text is readable on the surfaces it sits on (WCAG AA, 4.5:1)', () => {
  const text = token('--ls-accent-text');
  assert.ok(text, '--ls-accent-text is defined');
  for (const surface of ['--ls-paper', '--ls-cream']) {
    const background = token(surface);
    assert.ok(background, `${surface} is defined`);
    const ratio = contrast(text, background);
    assert.ok(ratio >= 4.5, `${text} on ${background} is ${ratio.toFixed(2)}:1, below 4.5:1`);
  }
});

test('the two small text labels use the readable teal, and the brand teal stays on borders', () => {
  const rule = selector => (css.match(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[^}]*\\}`)) || [''])[0];
  for (const selector of ['.ls-insight__tag', '.ls-notes summary']) {
    const body = rule(selector);
    assert.match(body, /color:\s*var\(--ls-accent-text\)/, `${selector} text uses --ls-accent-text`);
    assert.doesNotMatch(body.replace(/border[^;]*;/g, ''), /color:\s*var\(--ls-accent\)\s*[;}]/, `${selector} text does not use the light brand teal`);
  }
  assert.match(rule('.ls-insight'), /border-left:\s*6px solid var\(--ls-accent\)/, 'the insight border keeps the brand teal');
  assert.match(rule('.ls-notes'), /border:\s*1px solid var\(--ls-accent\)/, 'the notes border keeps the brand teal');
});
