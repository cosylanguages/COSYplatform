'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/ui-icons.js');
const { svg, paths } = global.window.CosyIcons;

const ROOT = path.join(__dirname, '..');

test('an icon is a decorative inline svg that inherits the text colour', () => {
  const mark = svg('check');
  assert.match(mark, /^<svg class="cosy-icon"/);
  assert.match(mark, /aria-hidden="true"/);
  assert.match(mark, /focusable="false"/);
  assert.match(mark, /stroke="currentColor"/);
  assert.match(mark, new RegExp(`<path d="${paths.check.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.doesNotMatch(mark, />[A-Za-z]{3,}</, 'no words leak into the glyph');
});

test('an unknown name falls back instead of rendering an empty box', () => {
  assert.match(svg('not-an-icon'), new RegExp(paths.check.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(svg('clock', 'custom'), /class="custom"/);
});

test('the signed-in pages load the helper before the modules that draw icons', () => {
  for (const [page, consumer] of [
    ['teacher.html', 'shared/js/teacher-attention.js'],
    ['founder.html', 'shared/js/founder-live-floor.js']
  ]) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const helperAt = html.indexOf('shared/js/ui-icons.js');
    const consumerAt = html.indexOf(consumer);
    assert.ok(helperAt > -1, `${page} loads the icon helper`);
    assert.ok(consumerAt > helperAt, `${page} loads ${consumer} after the helper`);
  }
});

test('the queue and the live floor draw icons instead of word placeholders', () => {
  const attention = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'teacher-attention.js'), 'utf8');
  assert.doesNotMatch(attention, />Timer</);
  assert.doesNotMatch(attention, /teacher-attention__icon" aria-hidden="true">…</);
  assert.match(attention, /CosyIcons\.svg/);

  const floor = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'founder-live-floor.js'), 'utf8');
  assert.doesNotMatch(floor, /aria-hidden="true">Done</);
  assert.match(floor, /CosyIcons\.svg/);
});
