#!/usr/bin/env node
'use strict';

/**
 * Fails when a lesson XML is not well-formed.
 *
 * A browser recovers from malformed markup by dropping the rest of the document, so a stray
 * quote in one tag silently removes every slide after it: the classroom showed 8 of 10 French
 * slides and no error anywhere. jsdom's XML mode is strict, which is what a review needs.
 */

const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.resolve(__dirname, '..', 'lessons');

function findXml(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findXml(full, out);
    else if (entry.name.endsWith('.xml')) out.push(full);
  }
  return out;
}

function parseError(source) {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', (e) => errors.push(e.message));
  try {
    new JSDOM(source, { contentType: 'application/xml', virtualConsole: console });
  } catch (e) {
    errors.push(e.message);
  }
  return errors;
}

const files = findXml(ROOT);
const failures = [];

for (const file of files) {
  const rel = path.relative(path.resolve(__dirname, '..'), file);
  const source = fs.readFileSync(file, 'utf8');
  const errors = parseError(source);
  if (errors.length) {
    const first = errors[0].split('\n')[0];
    failures.push(`${rel}: ${first}`);
    continue;
  }
  const dom = new JSDOM(source, { contentType: 'application/xml' });
  const slides = dom.window.document.querySelectorAll('cosy-slide').length;
  if (!slides) failures.push(`${rel}: parsed but holds no <cosy-slide>`);
}

if (failures.length) {
  console.error(`❌ lesson XML: ${failures.length} of ${files.length} file(s) not usable`);
  failures.forEach((f) => console.error('   ' + f));
  process.exit(1);
}

console.log(`✅ lesson XML: ${files.length} file(s) well-formed`);
