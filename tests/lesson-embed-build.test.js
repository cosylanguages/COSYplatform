const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');

function python(code) {
  return execFileSync('python3', ['-c', code], { cwd: root, encoding: 'utf8' });
}

const build = (body) => python(`
import sys
sys.path.insert(0, 'scripts/lesson-build')
from week_decks.common import Deck, embed, CREDIT, ins
slides = [
    ('1. Listen', 'reading-listening', [ins('Listen once.'), ${body}]),
    ('2. The end', 'cool-down', [ins('Done.'), CREDIT]),
]
deck = Deck('en', 'w1', 'embed-demo', 'Demo', 'Demo unit', slides)
print(deck.xml())
`);

test('an embed in a slide reaches the XML as a provider and an id', () => {
  const xml = build(`embed('youtube', 'abc123DEF45', 'Ordering coffee', by='Easy French', minutes=6, start=42)`);
  assert.match(xml, /<cosy-embed provider="youtube" id="abc123DEF45"/);
  assert.ok(xml.includes('title="Ordering coffee"'));
  assert.ok(xml.includes('start="42"'));
});

test('the deck writes one Sources block on the last slide, above the credit line', () => {
  const xml = build(`embed('youtube', 'abc123DEF45', 'Ordering coffee', by='Easy French', minutes=6)`);
  const lastSlide = xml.slice(xml.lastIndexOf('<cosy-slide'));
  assert.match(lastSlide, /<cosy-sources>/);
  const source = lastSlide.slice(lastSlide.indexOf('<cosy-source '), lastSlide.indexOf('/>', lastSlide.indexOf('<cosy-source ')));
  for (const attr of ['provider="youtube"', 'title="Ordering coffee"', 'by="Easy French"', 'minutes="6"',
    'href="https://www.youtube.com/watch?v=abc123DEF45"']) {
    assert.ok(source.includes(attr), `the citation carries ${attr}`);
  }
  assert.ok(lastSlide.indexOf('<cosy-sources>') < lastSlide.indexOf('lesson-credit'),
    'the sources sit above the picture credit');
  assert.equal((xml.match(/<cosy-sources>/g) || []).length, 1, 'one block per deck');
});

test('a track is cited where it is published', () => {
  const xml = build(`embed('spotify', '4uLU6hMCjMI75M1A2tKUQC', 'Coffee jazz', kind='playlist')`);
  assert.ok(xml.includes('href="https://open.spotify.com/playlist/4uLU6hMCjMI75M1A2tKUQC"'));
});

test('the same media twice is cited once', () => {
  const xml = build(`embed('youtube', 'abc123DEF45', 'Ordering coffee') + embed('youtube', 'abc123DEF45', 'Ordering coffee')`);
  assert.equal((xml.match(/<cosy-source /g) || []).length, 1);
  assert.equal((xml.match(/<cosy-embed /g) || []).length, 2, 'both players stay on the slide');
});

test('a deck with no media gets no Sources block', () => {
  const xml = build(`ins('No media here.')`);
  assert.ok(!xml.includes('cosy-sources'));
});

test('a provider the skin cannot draw is refused at build time', () => {
  assert.throws(() => python(`
import sys
sys.path.insert(0, 'scripts/lesson-build')
from week_decks.common import embed
embed('dailymotion', 'x123456', 'Nope')
`), /unsupported provider/);
  assert.throws(() => python(`
import sys
sys.path.insert(0, 'scripts/lesson-build')
from week_decks.common import embed
embed('youtube', 'not an id!', 'Nope')
`), /bad youtube id/);
  assert.throws(() => python(`
import sys
sys.path.insert(0, 'scripts/lesson-build')
from week_decks.common import embed
embed('soundcloud', None, 'Nope', url='https://evil.test/x')
`), /soundcloud needs its share url/);
});
