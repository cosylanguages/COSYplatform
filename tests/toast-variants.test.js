'use strict';

// CosyUI.toast(message, type) takes a type and 65 call sites pass one, but the
// stylesheet styled only the base toast, so 'error' and 'success' looked the same.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', 'dist', '.git', '.agent_tmp']);
const TYPES = ['success', 'error', 'warning', 'info'];

function sourceFiles(dir = '') {
  const files = [];
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.startsWith('.')) continue;
    const rel = dir ? path.join(dir, entry.name) : entry.name;
    if (entry.isDirectory()) files.push(...sourceFiles(rel));
    else if (/\.(html|js|mjs)$/.test(entry.name)) files.push(rel);
  }
  return files;
}

test('every toast type the pages use has a rule in the stylesheet', () => {
  const css = fs.readFileSync(path.join(ROOT, 'shared', 'styles', 'style.css'), 'utf8');
  const files = sourceFiles();
  const used = new Set();
  for (const file of files) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const match of source.matchAll(/\.toast\([^)]*?,\s*'([a-z]+)'/g)) used.add(match[1]);
  }
  assert.ok(used.size >= 3, `found only ${used.size} toast types across ${files.length} files`);
  const missing = [...used].filter((type) => TYPES.includes(type) && !css.includes(`.cosy-toast-${type}`));
  assert.deepEqual(missing, [], `toast types with no colour rule: ${missing.join(', ')}`);
});
