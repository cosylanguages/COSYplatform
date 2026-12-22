'use strict';

// A `grammar-spotlight` element is one block of authored text: a rule, a word bank,
// numbered tasks with ___ gaps and a speaking prompt. The parser lived in student.html
// and teacher.html as two copies whose marker strings had lost their emoji, so
// `line.startsWith("")` was always true and every line became the speaking prompt.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const spotlight = require('../shared/js/grammar-spotlight.js');

const ROOT = path.join(__dirname, '..');
const CONTENT = [
  'Relative clauses describe a noun.',
  '🧩 Interactive Word Bank:',
  'Tap a word chip below, then tap any empty bracket [_____] to place it!',
  'where', 'who', 'which',
  '📝 Task 1 : Part A: Rule Formulation:',
  'Use _____ for possession and _____ for places.',
  'Check Answers', 'Reset Board',
  '🗣️ Task 2 : Interactive Speaking:',
  'Describe a skill you learned.'
].join('\n');

test('the spotlight renders its rule, word bank, tasks and speaking prompt', () => {
  const html = spotlight.render('Relative clauses', CONTENT);
  assert.match(html, /Relative clauses describe a noun\./, 'the rule line was dropped');
  assert.equal((html.match(/class="word-bank-chip"/g) || []).length, 3, 'the word bank lost chips');
  assert.equal((html.match(/grammar-task-block/g) || []).length, 1, 'the task block was not built');
  assert.equal((html.match(/grammar-gap/g) || []).length, 2, 'the gaps were not marked');
  assert.match(html, /grammar-speaking-box/, 'the speaking prompt was dropped');
  assert.ok(!/Check Answers|Reset Board|Tap a word chip/.test(html), 'widget chrome leaked into the block');
});

test('the spotlight escapes its content', () => {
  const html = spotlight.render('t', '<img src=x onerror=alert(1)>\n📝 Task 1:\n<script>x</script>');
  assert.ok(!/<img|<script/.test(html), 'content reached markup as a tag');
});

test('the student and teacher pages share one spotlight implementation', () => {
  for (const page of ['student.html', 'teacher.html', 'classroom.html']) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(source, /grammar-spotlight\.js\?v=/, `${page} does not load the shared module`);
  }
  for (const page of ['student.html', 'teacher.html']) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(source, /CosyGrammarSpotlight\.render/, `${page} does not delegate to the shared module`);
    assert.ok(!/line\.startsWith\(""\)/.test(source), `${page} still carries the copy with empty markers`);
  }
});
