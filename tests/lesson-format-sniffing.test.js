const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { isXmlContent } = require('../shared/js/lesson-resolver.js');

test('isXmlContent decides by the body, not the path', () => {
  assert.equal(isXmlContent('<cosy-lesson id="a"></cosy-lesson>'), true);
  assert.equal(isXmlContent('  \n<?xml version="1.0"?><cosy-lesson/>'), true);
  assert.equal(isXmlContent('﻿<cosy-lesson/>'), true);
  assert.equal(isXmlContent('{"slides":[]}'), false);
  assert.equal(isXmlContent('  {"slides":[]}'), false);
  assert.equal(isXmlContent(''), false);
  assert.equal(isXmlContent(null), false);
  assert.equal(isXmlContent(undefined), false);
});

test('every real lesson file is sniffed as JSON now that all lessons are decks', () => {
  const root = path.join(__dirname, '..', 'lessons');
  let xml = 0, json = 0;
  for (const dir of fs.readdirSync(root)) {
    const dp = path.join(root, dir);
    if (!fs.statSync(dp).isDirectory()) continue;
    for (const f of fs.readdirSync(dp)) {
      if (f === 'manifest.json') continue;
      const ext = path.extname(f);
      if (ext !== '.xml' && ext !== '.json') continue;
      const text = fs.readFileSync(path.join(dp, f), 'utf8');
      assert.equal(isXmlContent(text), ext === '.xml', dir + '/' + f);
      if (ext === '.xml') xml++; else json++;
    }
  }
  assert.equal(xml, 0, 'all lessons are JSON decks now');
  assert.ok(json > 3000, `json ${json}`);
});

test('student, teacher and classroom pick the parser from the content', () => {
  for (const page of ['student.html', 'teacher.html', 'classroom.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    assert.match(html, /CosyLessons\.isXmlContent\(/, page);
    assert.doesNotMatch(html, /lessonPath\.endsWith\('\.xml'\)/, page + ' still branches on the extension');
  }
});

test('answers saved in the browser under an old .xml path are carried to the .json path', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');
  assert.match(html, /cosy_ans_\$\{lessonPath\.replace\(\/\\\.json\$\/, '\.xml'\)\}/);
});
