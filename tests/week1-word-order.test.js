/**
 * Week 1, lesson 1 teaches word order: a table of the three sentence types, and under it the same
 * three sentences to build from chips. These are the facts a rebuild can break silently, so they are
 * checked in all five languages: the practice follows the table, every chip is a word of its own
 * answer, and no two gap answers differ only in case — a bank where two chips both fit a hole marks
 * a wrong placement right.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const DECKS = {
  en: 'english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml',
  fr: 'french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml',
  it: 'italian-a1/it-a1-w1-l1-ciao-caffe-o-te.xml',
  ru: 'russian-a1/ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay.xml',
  el: 'greek-a1/el-a1-w1-l1-geia-sou-kafes-i-tsai.xml',
};

const read = (lang) => readFileSync(join(ROOT, 'lessons', 'general-' + DECKS[lang]), 'utf8');

const fold = (text) => String(text)
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ς/g, 'σ').replace(/ё/g, 'е')
  .replace(/[.,!?;:…«»„“”"]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

for (const lang of Object.keys(DECKS)) {
  test(`${lang}: the word-order table names the three sentence types and leaves holes`, () => {
    const xml = read(lang);
    const table = (xml.match(/<cosy-table\b[\s\S]*?<\/cosy-table>/) || [''])[0];
    assert.ok(table, 'the deck carries a table');
    assert.match(table, /caption="[^"]+"/, 'a table without a caption is a grid');
    const answers = [...table.matchAll(/<cosy-table-cell gap="([^"]+)"\/>/g)].map((m) => m[1]);
    assert.ok(answers.length >= 3, 'three or more holes');
    const seen = new Map();
    for (const answer of answers) {
      const key = fold(answer);
      assert.ok(!seen.has(key) || seen.get(key) === answer,
        `${lang}: «${answer}» and «${seen.get(key)}» differ only in case, so both chips fit both holes`);
      seen.set(key, answer);
    }
  });

  test(`${lang}: the practice sits under the table, on the grammar slide`, () => {
    const xml = read(lang);
    const tableAt = xml.indexOf('<cosy-table');
    const orderAt = xml.indexOf('<cosy-order');
    assert.ok(tableAt > 0 && orderAt > 0, 'both widgets are in the deck');
    assert.ok(orderAt > tableAt, 'the practice comes after the table');
    const slideStart = xml.lastIndexOf('<cosy-slide', tableAt);
    const slideEnd = xml.indexOf('</cosy-slide>', orderAt);
    assert.equal(xml.slice(slideStart, slideEnd).includes('stage="grammar"'), true, 'both live on the grammar slide');
  });

  test(`${lang}: every chip is a word of its own sentence`, () => {
    const xml = read(lang);
    const order = (xml.match(/<cosy-order\b[\s\S]*?<\/cosy-order>/) || [''])[0];
    assert.ok(order.includes(`id="${lang}-w1l1-order"`), 'stable id per language');
    const items = [...order.matchAll(/<cosy-order-item answer="([^"]*)" words="([^"]*)"\/>/g)];
    assert.equal(items.length, 3, 'three sentences: question, yes, no');
    for (const [, answer, words] of items) {
      const chips = words.split('|').map((w) => w.trim()).filter(Boolean);
      assert.equal(chips.join(' '), answer, `«${answer}» is not what its chips spell`);
      assert.ok(chips.length >= 3, `«${answer}» is too short to be a word-order task`);
    }
  });
}
