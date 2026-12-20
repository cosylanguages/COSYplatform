#!/usr/bin/env node
'use strict';

// GitHub Pages serves shared/js and shared/css with a long cache life, so every reference carries
// ?v=<date>-<n>. That only works if the number changes when the file changes: an unchanged number
// keeps the old file in a returning browser's cache, and a page that calls a function the cached
// copy does not have dies with "This lesson could not be loaded" for everyone who visited before.
//
// This keeps a hash per versioned asset. A changed file with an unchanged version fails the build.
// `--update` rewrites the record; bump the ?v= first, then record.

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RECORD = path.join(ROOT, 'data', 'asset_versions.json');
const SKIP_DIRS = new Set(['node_modules', 'vendor', 'test-results', '.git']);

function htmlFiles(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function references() {
  const refs = new Map();
  for (const file of htmlFiles()) {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src)="([^"?:]+)\?v=([0-9A-Za-z._-]+)"/g)) {
      const asset = path.relative(ROOT, path.resolve(path.dirname(file), m[1])).split(path.sep).join('/');
      if (!refs.has(asset)) refs.set(asset, new Set());
      refs.get(asset).add(m[2]);
    }
  }
  return refs;
}

function sha(asset) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, asset))).digest('hex').slice(0, 16);
}

function bump(version) {
  const [date, n] = version.split('-');
  return `${date}-${Number(n || 1) + 1}`;
}

const update = process.argv.includes('--update');
const refs = references();
const previous = fs.existsSync(RECORD) ? JSON.parse(fs.readFileSync(RECORD, 'utf8')) : { assets: {} };
const next = { assets: {} };
const failures = [];
const notes = [];

for (const [asset, versions] of [...refs].sort()) {
  const sorted = [...versions].sort();
  const version = sorted.pop();
  if (!fs.existsSync(path.join(ROOT, asset))) {
    notes.push(`${asset}: referenced with ?v=${version} but the file does not exist`);
    continue;
  }
  if (sorted.length) notes.push(`${asset}: referenced with ${[...sorted, version].join(' and ')}`);
  const hash = sha(asset);
  next.assets[asset] = { version, sha: hash };
  const was = previous.assets[asset];
  if (!was) {
    // A new asset used to be recorded on the next --update and never checked in between, so the
    // one file nobody had a hash for was the one that could drift. Record it in the same commit.
    failures.push(`${asset}: referenced with ?v=${version} but not recorded — run --update`);
  } else if (was.sha !== hash && was.version === version) {
    failures.push(`${asset}: content changed, ?v= is still ${version} — bump it to ${bump(version)}`);
  }
}

for (const asset of Object.keys(previous.assets)) {
  if (!next.assets[asset]) notes.push(`${asset}: no longer referenced with ?v=`);
}

if (update) {
  fs.writeFileSync(RECORD, JSON.stringify(next, null, 2) + '\n');
  console.log(`asset versions: recorded ${Object.keys(next.assets).length} asset(s)`);
} else if (failures.length) {
  console.error('asset versions:');
  for (const line of failures) console.error('  ' + line);
  process.exit(1);
} else {
  console.log(`asset versions: ${Object.keys(next.assets).length} asset(s) match their recorded content`);
}
if (notes.length) {
  console.log(`asset versions: ${notes.length} note(s)`);
  for (const line of notes.slice(0, 8)) console.log('  ' + line);
}
