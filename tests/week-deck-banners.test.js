'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIRS = ['general-english-a1', 'general-french-a1', 'general-italian-a1', 'general-russian-a1', 'general-greek-a1'];

function weekDecks() {
  const out = [];
  for (const dir of DIRS) {
    const abs = path.join(ROOT, 'lessons', dir);
    for (const name of fs.readdirSync(abs)) {
      if (name.endsWith('.xml') && !name.includes('-hw-')) out.push(path.join(abs, name));
    }
  }
  return out;
}

// Lessons 1-3 are the template every deck is meant to follow, and art on every page is part of it.
// The reading page (lesson 3 onward) and a homework deck's last page were the only stages with no
// banner kind, so they were the only slides in the week decks with no picture, though task-reading
// and task-outro were already in the tree.
//
// The rule is «every slide shows a picture», not «every slide has a banner». A page whose own
// subject is the picture — the three genre pages of lesson 6, which open on the drawing of the book,
// the notes or the film frame — shows it as an image at the size the subject deserves instead of
// repeating it in a band at the top.
test('every slide of a week deck shows a picture, and the file exists', () => {
  const missing = [];
  for (const file of weekDecks()) {
    const xml = fs.readFileSync(file, 'utf8');
    for (const m of xml.matchAll(/<cosy-slide\b([^>]*)>([\s\S]*?)<\/cosy-slide>/g)) {
      const attrs = m[1];
      const title = (attrs.match(/title="([^"]*)"/) || [])[1] || '';
      const banner = (attrs.match(/banner="([^"]*)"/) || [])[1];
      const image = (m[2].match(/<cosy-image\b[^>]*src="([^"]*)"/) || [])[1];
      if (!banner && !image) { missing.push(`${path.basename(file)}: "${title}" shows no picture`); continue; }
      const src = banner || image;
      if (!fs.existsSync(path.join(ROOT, src))) missing.push(`${path.basename(file)}: ${src} does not exist`);
    }
  }
  assert.deepEqual(missing, [], `week decks with a slide that shows no picture:\n  ${missing.join('\n  ')}`);
});

test('the reading page takes the reading art, not the generic task art', () => {
  const file = path.join(ROOT, 'lessons/general-english-a1/en-a1-w1-l3-my-family.xml');
  const xml = fs.readFileSync(file, 'utf8');
  const slide = xml.match(/<cosy-slide\b[^>]*stage="reading"[^>]*>/)[0];
  assert.match(slide, /banner="lessons\/_media\/banners\/task-reading\.jpg"/);
});
