'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'founder.html'), 'utf8');

test('the founder portal carries the shared course catalog', () => {
  for (const marker of [
    'course-catalog.css',
    'course-catalog.js',
    'founder-catalog-section',
    'founder-catalog-root',
    'mountFounderCatalog',
    "id: 'catalog'",
    'shell.nav.courseCatalog',
    'CosyCourseCatalog.mount'
  ]) {
    assert.ok(html.includes(marker), `${marker} is present`);
  }
  assert.ok(html.includes("role: 'founder'"));
  assert.ok(html.includes('Every course in the manifest, including hidden entries.'));
});
