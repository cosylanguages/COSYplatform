'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototypes');

function stagingKeys() {
  const dictionary = JSON.parse(fs.readFileSync(path.join(PROTO, 'shared', 'i18n', 'en.json'), 'utf8'));
  return new Set(Object.keys(dictionary).filter(key => !key.startsWith('_')));
}

function prototypeFiles() {
  return fs.readdirSync(PROTO).filter(name => name.endsWith('.html'));
}

test('every prototype data-i18n key exists in the staging dictionary', () => {
  const keys = stagingKeys();
  const used = new Set();
  for (const file of prototypeFiles()) {
    const html = fs.readFileSync(path.join(PROTO, file), 'utf8');
    for (const match of html.matchAll(/data-i18n(?:-[a-z]+)?=["']([^"'${}]+)["']/g)) {
      used.add(match[1]);
    }
  }
  assert.ok(used.size > 0, 'no data-i18n keys found in prototypes');
  const missing = [...used].filter(key => !keys.has(key)).sort();
  assert.deepEqual(missing, [], 'prototype keys missing from prototypes/shared/i18n/en.json');
});

test('no prototype prints a raw proto.* key in visible text', () => {
  for (const file of prototypeFiles()) {
    const html = fs.readFileSync(path.join(PROTO, file), 'utf8');
    assert.ok(!/>\s*proto\.[a-z0-9.]+\s*</i.test(html), `${file} prints a raw proto.* key`);
  }
});
