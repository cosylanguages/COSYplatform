const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const DECKS = {
  en: 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml',
  fr: 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml',
  it: 'lessons/general-italian-a1/it-a1-w1-l1-ciao-caffe-o-te.xml',
  ru: 'lessons/general-russian-a1/ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay.xml',
  el: 'lessons/general-greek-a1/el-a1-w1-l1-geia-sou-kafes-i-tsai.xml'
};

test('the grammar slide cites the COSYmanuals page it was extracted from', () => {
  for (const [code, file] of Object.entries(DECKS)) {
    const xml = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const links = [...xml.matchAll(/<cosy-link href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(links.length, 1, `${code} should carry one manual link`);
    assert.match(links[0], /^https:\/\/cosylanguages\.github\.io\/COSYmanuals\/manuals\//);
    assert.ok(links[0].includes(`/manuals/${code}/grammar/a1/topics/`), `${code} links its own language`);
  }
});

test('every deck renderer can draw a cosy-link', () => {
  // The student and teacher views share one renderer; the classroom keeps its own skin.
  for (const file of ['shared/js/lesson-render-xml.js', 'classroom.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.ok(html.includes('"cosy-link"'), `${file} renders cosy-link`);
    assert.ok(html.includes('rel="noopener"'), `${file} opens the manual safely`);
  }
});
