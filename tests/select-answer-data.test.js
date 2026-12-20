'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function xmlDecks(dir = path.join(ROOT, 'lessons'), out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) xmlDecks(full, out);
    else if (entry.name.endsWith('.xml')) out.push(full);
  }
  return out;
}

// A `cosy-select` is graded from the items marked correct, so a block with none is an exercise that
// can never be right. The audit reported 254 of these; measured, there are none — the count had been
// taken before the renderer learned `cosy-select-item-title`. Two right answers is legitimate (31
// decks ask which sentence is correct and two of them are), and the renderer accepts both.
test('every cosy-select names at least one right answer', () => {
  const offenders = [];
  let blocks = 0;
  for (const file of xmlDecks()) {
    const source = fs.readFileSync(file, 'utf8');
    for (const m of source.matchAll(/<cosy-select\b[^>]*>([\s\S]*?)<\/cosy-select>/g)) {
      blocks += 1;
      const right = [...m[1].matchAll(/<cosy-select-item(?:-title)?\b[^>]*\bcorrect="true"/g)].length;
      if (right < 1) offenders.push(`${path.relative(ROOT, file)}: ${right} right answers`);
    }
  }
  assert.ok(blocks > 50, `only ${blocks} select blocks found, the scan is not reaching the decks`);
  assert.deepEqual(offenders, [], `a select cannot be graded:\n${offenders.join('\n')}`);
});
