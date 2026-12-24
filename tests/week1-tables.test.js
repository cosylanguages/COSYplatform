/**
 * Week 1, lessons 1-7 carry one grammar table each, in all five languages, and the table has real
 * holes: a table with no gaps is a picture of a rule, not something the learner can work with.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const DECKS = {
  en: [
    'english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml',
    'english-a1/en-a1-w1-l2-who-is-it.xml',
    'english-a1/en-a1-w1-l3-my-family.xml',
    'english-a1/en-a1-w1-l4-one-coffee-two-coffees.xml',
    'english-a1/en-a1-w1-l5-good-coffee-cold-tea.xml',
    'english-a1/en-a1-w1-l6-i-love-these-things.xml',
    'english-a1/en-a1-w1-l7-where-are-you-from.xml',
  ],
  fr: [
    'french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml',
    'french-a1/fr-a1-w1-l2-qui-est-ce.xml',
    'french-a1/fr-a1-w1-l3-ma-famille.xml',
    'french-a1/fr-a1-w1-l4-un-cafe-deux-cafes.xml',
    'french-a1/fr-a1-w1-l5-bon-cafe-the-froid.xml',
    'french-a1/fr-a1-w1-l6-jadore-ces-choses.xml',
    'french-a1/fr-a1-w1-l7-tu-viens-dou.xml',
  ],
  it: [
    'italian-a1/it-a1-w1-l1-ciao-caffe-o-te.xml',
    'italian-a1/it-a1-w1-l2-chi-e.xml',
    'italian-a1/it-a1-w1-l3-la-mia-famiglia.xml',
    'italian-a1/it-a1-w1-l4-un-caffe-due-caffe.xml',
    'italian-a1/it-a1-w1-l5-buon-caffe-te-freddo.xml',
    'italian-a1/it-a1-w1-l6-adoro-queste-cose.xml',
    'italian-a1/it-a1-w1-l7-di-dove-sei.xml',
  ],
  ru: [
    'russian-a1/ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay.xml',
    'russian-a1/ru-a1-w1-l2-kto-eto.xml',
    'russian-a1/ru-a1-w1-l3-moya-semya.xml',
    'russian-a1/ru-a1-w1-l4-odin-kofe-dva-kofe.xml',
    'russian-a1/ru-a1-w1-l5-khoroshiy-kofe-kholodnyy-chay.xml',
    'russian-a1/ru-a1-w1-l6-ya-lyublyu-eti-veshchi.xml',
    'russian-a1/ru-a1-w1-l7-otkuda-ty.xml',
  ],
  el: [
    'greek-a1/el-a1-w1-l1-geia-sou-kafes-i-tsai.xml',
    'greek-a1/el-a1-w1-l2-poios-einai.xml',
    'greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml',
    'greek-a1/el-a1-w1-l4-enan-kafe-dyo-kafedes.xml',
    'greek-a1/el-a1-w1-l5-kalos-kafes-kryo-tsai.xml',
    'greek-a1/el-a1-w1-l6-agapo-afta.xml',
    'greek-a1/el-a1-w1-l7-apo-pou-eisai.xml',
  ],
};

const read = (rel) => readFileSync(join(ROOT, 'lessons', 'general-' + rel), 'utf8');

for (const [lang, paths] of Object.entries(DECKS)) {
  for (const [i, rel] of paths.entries()) {
    test(`${lang} week 1 lesson ${i + 1} has a table with at least three gaps`, () => {
      const xml = read(rel);
      const tables = [...xml.matchAll(/<cosy-table\b[\s\S]*?<\/cosy-table>/g)].map((m) => m[0]);
      assert.equal(tables.length, 1, 'one table per lesson');
      const table = tables[0];
      assert.ok((table.match(/<cosy-table-cell gap="/g) || []).length >= 3, 'three or more holes');
      assert.match(table, /caption="[^"]+"/);
      assert.ok(table.includes(`id="${lang}-w1l${i + 1}-table"`), 'stable id per lesson and language');
    });
  }
}

test('no table ships with a gap that has no answer', () => {
  for (const paths of Object.values(DECKS)) {
    for (const rel of paths) {
      for (const m of read(rel).matchAll(/<cosy-table-cell gap="([^"]*)"\/>/g)) {
        assert.ok(m[1].trim().length > 0, `${rel} has an empty gap`);
      }
    }
  }
});
