const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

// A lesson plays external media through the platform's own player. The deck stores a provider and
// an id; the skin builds the frame URL and, at the end of the deck, the citation.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/' });
global.window = dom.window;
global.document = dom.window.document;
const skin = require('../shared/js/lesson-skin.js');

test('youtube is played from youtube-nocookie, with the start time', () => {
  assert.equal(skin.embedSrc({ provider: 'youtube', id: 'abc123DEF45' }),
    'https://www.youtube-nocookie.com/embed/abc123DEF45');
  assert.equal(skin.embedSrc({ provider: 'youtube', id: 'abc123DEF45', start: 42 }),
    'https://www.youtube-nocookie.com/embed/abc123DEF45?start=42');
  assert.equal(skin.embedWatch({ provider: 'youtube', id: 'abc123DEF45', start: 42 }),
    'https://www.youtube.com/watch?v=abc123DEF45&t=42s');
});

test('spotify keeps its kind, soundcloud keeps its share url', () => {
  assert.equal(skin.embedSrc({ provider: 'spotify', kind: 'episode', id: 'abc' }),
    'https://open.spotify.com/embed/episode/abc');
  assert.equal(skin.embedSrc({ provider: 'spotify', id: 'abc' }),
    'https://open.spotify.com/embed/track/abc');
  assert.match(skin.embedSrc({ provider: 'soundcloud', url: 'https://soundcloud.com/x/y' }),
    /^https:\/\/w\.soundcloud\.com\/player\/\?url=https%3A%2F%2Fsoundcloud\.com%2Fx%2Fy/);
});

test('an unknown provider builds nothing, so no other site can become a frame', () => {
  assert.equal(skin.embedSrc({ provider: 'evil', id: 'x' }), '');
  assert.equal(skin.embed({ provider: 'evil', id: 'x' }), '');
  assert.equal(skin.embedSrc({ provider: '', id: 'x' }), '');
  assert.equal(skin.embedSrc(null), '');
});

test('the embed is a poster button, not a live iframe', () => {
  const html = skin.embed({ provider: 'youtube', id: 'abc123DEF45', title: 'Ordering coffee', by: 'Easy French', minutes: 6 });
  assert.match(html, /class="ls-embed__poster"/);
  assert.ok(html.includes('Ordering coffee'));
  assert.ok(html.includes('Easy French'));
  assert.ok(!html.includes('<iframe'), 'no frame until the learner presses play');
  assert.ok(!html.includes('youtube-nocookie.com"'), 'the url rides in the attribute, not in a src');
});

test('a title with markup is escaped, and the payload cannot break the attribute', () => {
  const html = skin.embed({ provider: 'youtube', id: 'abc123DEF45', title: '"><script>alert(1)</script>' });
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('pressing play swaps the poster for the player', () => {
  document.body.innerHTML = skin.embed({ provider: 'youtube', id: 'abc123DEF45', title: 'Ordering coffee' });
  const poster = document.querySelector('[data-ls-load]');
  poster.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  const frame = document.querySelector('iframe.ls-embed__frame');
  assert.ok(frame, 'the frame is created on click');
  assert.equal(frame.getAttribute('src'), 'https://www.youtube-nocookie.com/embed/abc123DEF45');
  assert.equal(frame.getAttribute('referrerpolicy'), 'strict-origin-when-cross-origin');
  assert.equal(frame.getAttribute('loading'), 'lazy');
});

test('a tampered payload cannot load another site', () => {
  document.body.innerHTML =
    '<section data-ls="embed"><button data-ls-load="{&quot;src&quot;:&quot;https://evil.test/x&quot;}">x</button></section>';
  document.querySelector('[data-ls-load]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  assert.equal(document.querySelector('iframe'), null);
});

test('sources list the media, linked only over https', () => {
  const html = skin.sources({ items: [
    { provider: 'youtube', title: 'Ordering coffee', by: 'Easy French', minutes: 6, href: 'https://www.youtube.com/watch?v=abc123DEF45' },
    { provider: 'spotify', title: 'Coffee jazz', href: 'javascript:alert(1)' },
  ] });
  assert.match(html, /class="ls-sources"/);
  assert.equal((html.match(/<a /g) || []).length, 1, 'the javascript: href gets no link');
  assert.ok(html.includes('Easy French · YouTube · 6 min'));
  assert.ok(html.includes('Linked, not copied'));
});

test('no sources, no block', () => {
  assert.equal(skin.sources({ items: [] }), '');
  assert.equal(skin.sources({}), '');
  assert.ok(skin.hasBlock('embed'));
  assert.ok(skin.hasBlock('sources'));
});
