'use strict';

// The Lesson Studio's pipeline crosses three files that nothing keeps in step:
// the migration whitelist (what may be saved), the conversion branches (what a
// block becomes), and the renderers (what a learner sees). A block type in the
// whitelist with no branch makes publishing throw; a block type with a branch
// whose element nobody renders ships a slide with a hole in it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const MIGRATIONS = path.join(ROOT, 'supabase', 'migrations');

const publishMigrations = fs.readdirSync(MIGRATIONS)
  .filter(name => /publish.*\.sql$/.test(name))
  .sort()
  .map(name => ({ name, sql: fs.readFileSync(path.join(MIGRATIONS, name), 'utf8') }));

function blockWhitelist() {
  for (const { sql } of [...publishMigrations].reverse()) {
    const match = sql.match(/block_doc->>'type' NOT IN \(([^)]*)\)/s);
    if (match) return new Set(match[1].match(/'[a-z_]+'/g).map(v => v.replace(/'/g, '')));
  }
  return new Set();
}

function convertedBlockTypes() {
  const handled = new Set();
  for (const { sql } of publishMigrations) {
    for (const match of sql.matchAll(/v_block->>'type'\s*=\s*'([a-z_]+)'/g)) handled.add(match[1]);
    for (const match of sql.matchAll(/v_block->>'type'\s*=\s*ANY\s*\(ARRAY\[([^\]]*)\]/g)) {
      for (const value of match[1].match(/'[a-z_]+'/g) || []) handled.add(value.replace(/'/g, ''));
    }
    for (const match of sql.matchAll(/v_block->>'type'\s+IN\s*\(([^)]*)\)/g)) {
      for (const value of match[1].match(/'[a-z_]+'/g) || []) handled.add(value.replace(/'/g, ''));
    }
  }
  return handled;
}

function emittedElementTypes() {
  const emitted = new Set();
  for (const { sql } of publishMigrations) {
    for (const match of sql.matchAll(/jsonb_build_object\('type',\s*'([a-z_-]+)'/g)) emitted.add(match[1]);
  }
  return emitted;
}

function renderedElementTypes() {
  const rendered = new Set();
  for (const page of ['classroom.html', 'student.html', 'teacher.html']) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const match of source.matchAll(/el\.type === ["']([a-z_-]+)["']/g)) rendered.add(match[1]);
    for (const match of source.matchAll(/\[([^\]]*)\]\.includes\(el\.type\)/g)) {
      for (const value of match[1].match(/["'][a-z_-]+["']/g) || []) rendered.add(value.replace(/["']/g, ''));
    }
  }
  const skin = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'lesson-skin.js'), 'utf8');
  const blocks = skin.split('var BLOCKS')[1].split('};')[0];
  for (const match of blocks.matchAll(/'([a-z-]+)':\s*[A-Za-z]+/g)) rendered.add(match[1]);
  for (const module of ['studio-games.js', 'studio-media.js']) {
    const source = fs.readFileSync(path.join(ROOT, 'shared', 'js', module), 'utf8');
    for (const match of source.matchAll(/type === ["']([a-z_-]+)["']/g)) rendered.add(match[1]);
  }
  return rendered;
}

test('every block type the Studio may save has a conversion branch', () => {
  const whitelist = blockWhitelist();
  assert.ok(whitelist.size >= 20, `only ${whitelist.size} whitelisted block types found`);
  const converted = convertedBlockTypes();
  const missing = [...whitelist].filter(type => !converted.has(type)).sort();
  assert.deepEqual(missing, [], 'whitelisted block types with no publish branch: ' + missing.join(', '));
});

test('every element type publish can emit is rendered by the three surfaces', () => {
  const emitted = emittedElementTypes();
  assert.ok(emitted.size >= 10, `only ${emitted.size} emitted element types found`);
  const rendered = renderedElementTypes();
  const missing = [...emitted].filter(type => !rendered.has(type)).sort();
  assert.deepEqual(
    missing,
    [],
    'element types no renderer handles: ' + missing.join(', ') +
    ' — add a branch to classroom.html, student.html and teacher.html, or to shared/js/lesson-skin.js'
  );
});
