const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const lessonsDir = path.join(root, 'lessons');

// Three courses were built by a generator that emitted an empty blockquote when a manual page had no rule.
// Their rebuild is not reviewed yet, so they carry a fixed budget: it may go down, never up.
const LEGACY = {
  'general-italian-a1': 65,
  'general-italian-a2': 66,
  'general-greek-a1': 65,
};

function decks() {
  const out = [];
  for (const folder of fs.readdirSync(lessonsDir)) {
    const dir = path.join(lessonsDir, folder);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.json') || file === 'manifest.json') continue;
      out.push({ folder, file, path: path.join(dir, file) });
    }
  }
  return out;
}

test('no deck carries an empty element, outside the three legacy courses', () => {
  const offenders = new Map();
  for (const deck of decks()) {
    let json;
    try { json = JSON.parse(fs.readFileSync(deck.path, 'utf8')); } catch { continue; }
    if (!Array.isArray(json.slides)) continue;
    const empties = json.slides
      .flatMap((s) => s.elements || [])
      .filter((e) => typeof e.content === 'string' && e.content.trim() === '').length;
    if (!empties) continue;
    if (!(deck.folder in LEGACY)) {
      assert.fail(`${deck.folder}/${deck.file} has ${empties} empty element(s); no builder should emit one`);
    }
    offenders.set(deck.folder, (offenders.get(deck.folder) || 0) + empties);
  }
  for (const [folder, budget] of Object.entries(LEGACY)) {
    const seen = offenders.get(folder) || 0;
    assert.ok(seen <= budget, `${folder}: ${seen} empty elements, above the recorded ${budget}`);
  }
});

test('the four rebuilt courses carry no empty element at all', () => {
  for (const folder of ['general-english-b2', 'general-russian-a2', 'general-italian-b1', 'general-greek-a2']) {
    for (const deck of decks().filter((d) => d.folder === folder)) {
      const json = JSON.parse(fs.readFileSync(deck.path, 'utf8'));
      const empties = json.slides.flatMap((s) => s.elements || [])
        .filter((e) => typeof e.content === 'string' && e.content.trim() === '');
      assert.equal(empties.length, 0, `${folder}/${deck.file} carries an empty element`);
    }
  }
});
