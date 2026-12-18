const test = require('node:test');
const assert = require('node:assert/strict');
const Match = require('../shared/js/lesson-match.js');

const ITEMS = [
  { src: 'lessons/_media/week1/greeting-1-hello.png', answer: 'γεια σου' },
  { src: 'lessons/_media/week1/greeting-2-goodbye.png', answer: 'αντίο' },
  { src: 'lessons/_media/week1/greeting-4-welcome.svg', answer: 'παρακαλώ' },
  { src: 'lessons/_media/week1/greeting-7-please.svg', answer: 'παρακαλώ' },
];

test('normalize ignores case, accents, final sigma and stray spaces', () => {
  assert.equal(Match.normalize('  ΑΝΤΙΟ '), 'αντιο');
  assert.equal(Match.normalize('Ευχαριστώ!'), 'ευχαριστω!');
  assert.equal(Match.normalize('ΣΥΓΝΩΜΗ'), Match.normalize('συγνωμη'));
  assert.equal(Match.normalize("s'il vous plaît"), Match.normalize("S'IL VOUS PLAIT"));
  assert.equal(Match.normalize('  чёрный   чай '), Match.normalize('черный чай'));
  assert.equal(Match.normalize(null), '');
});

test('score counts only filled, matching answers', () => {
  const result = Match.score(['γεια σου', 'αντίο', '', 'λάθος'], ['γεια σου', 'αντίο', 'παρακαλώ', 'παρακαλώ']);
  assert.deepEqual(result.per, [true, true, false, false]);
  assert.equal(result.correct, 2);
  assert.equal(result.total, 4);
});

test('score accepts a typed answer that differs only in case and accents', () => {
  const result = Match.score(['ΕΥΧΑΡΙΣΤΩ'], ['ευχαριστώ']);
  assert.equal(result.correct, 1);
});

test('render builds a chip bank, one input per picture and no Check button', () => {
  const html = Match.render(ITEMS, { id: 'el-w1l1-s2-match', language: 'el' });
  assert.equal((html.match(/data-match-chip/g) || []).length, 3, 'duplicate answers share one chip');
  assert.equal((html.match(/data-match-slot/g) || []).length, 4, 'one slot per picture');
  assert.equal((html.match(/data-answer=/g) || []).length, 4);
  assert.ok(!html.includes('data-match-check'), 'each insert is graded on the spot');
  assert.match(html, /data-match-clear/);
  assert.match(html, /<img src="lessons\/_media\/week1\/greeting-1-hello\.png"/);
  assert.match(html, /aria-label="Εικόνα 1"/);
});

test('render pre-fills saved answers and marks teacher mode', () => {
  const html = Match.render(ITEMS, { id: 'm', language: 'en', saved: ['γεια σου'], showAnswers: true });
  assert.match(html, /value="γεια σου"/);
  assert.equal((html.match(/cosy-match__answer/g) || []).length, 4);
});

test('render escapes quotes in answers and attribute values', () => {
  const html = Match.render([{ src: 'a.svg"onerror="x', answer: 'you\'re welcome' }], { id: 'm', language: 'en' });
  assert.ok(!html.includes('a.svg"onerror'));
  assert.match(html, /data-word="you&#39;re welcome"/);
});

test('chip order is stable per widget id and differs between ids', () => {
  const a = Match.seededShuffle(['a', 'b', 'c', 'd', 'e'], 'widget-1');
  const b = Match.seededShuffle(['a', 'b', 'c', 'd', 'e'], 'widget-1');
  const c = Match.seededShuffle(['a', 'b', 'c', 'd', 'e'], 'widget-2');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual(a.slice().sort(), ['a', 'b', 'c', 'd', 'e']);
});

test('renderPairs builds two columns, one button per word, answers hidden by default', () => {
  const pairs = [
    { left: 'γεια σου', right: 'αντίο' },
    { left: 'ευχαριστώ', right: 'παρακαλώ' },
    { left: 'ναι', right: 'όχι' },
  ];
  const html = Match.renderPairs(pairs, { id: 'el-s2-pairs', language: 'el' });
  assert.equal((html.match(/data-pairs-left/g) || []).length, 3);
  assert.equal((html.match(/data-pairs-right/g) || []).length, 3);
  assert.equal((html.match(/<cosy|cosy-pairs__key/g) || []).length, 0);
  assert.ok(!html.includes('data-pairs-check'), 'a pair is graded when it is made');
  assert.match(html, /data-pairs-clear/);
  assert.match(html, /cosy-pairs__lines/);
});

test('renderPairs keeps the left order and shuffles the right column deterministically', () => {
  const pairs = [
    { left: 'a', right: 'b' }, { left: 'c', right: 'd' }, { left: 'e', right: 'f' }, { left: 'g', right: 'h' },
  ];
  const html = Match.renderPairs(pairs, { id: 'pairs-1', language: 'en' });
  const lefts = [...html.matchAll(/data-pairs-left data-key="L\d" data-answer="([^"]+)"/g)].map(m => m[1]);
  const rights = [...html.matchAll(/data-pairs-right data-key="R\d" data-word="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(lefts, ['b', 'd', 'f', 'h']);
  assert.deepEqual(rights.slice().sort(), ['b', 'd', 'f', 'h']);
  const again = Match.renderPairs(pairs, { id: 'pairs-1', language: 'en' });
  assert.equal(again, html);
});

test('renderPairs shows the answer key for teachers', () => {
  const html = Match.renderPairs([{ left: 'γεια σου', right: 'αντίο' }], { id: 'p', language: 'el', showAnswers: true });
  assert.match(html, /cosy-pairs__key/);
  assert.match(html, /γεια σου ↔ αντίο/);
});

test('scorePairs marks correct, wrong and empty connections', () => {
  const pairs = [{ left: 'a', right: 'b' }, { left: 'c', right: 'd' }, { left: 'e', right: 'f' }];
  const result = Match.scorePairs(pairs, ['b', 'f', '']);
  assert.deepEqual(result.per, [true, false, false]);
  assert.equal(result.correct, 1);
  assert.equal(result.total, 3);
});

test('a typed article does not fail the match — the wordlist teaches the noun with it', () => {
  assert.equal(Match.score(['un café'], ['café'], 'fr').correct, 1);
  assert.equal(Match.score(['une carte'], ['carte'], 'fr').correct, 1);
  assert.equal(Match.score(['dei contanti'], ['contanti'], 'it').correct, 1);
  assert.equal(Match.score(['μια κάρτα'], ['κάρτα'], 'el').correct, 1);
  assert.equal(Match.score(['κάρτα'], ['μια κάρτα'], 'el').correct, 1);
  assert.equal(Match.score(['a card'], ['card'], 'en').correct, 1);
  assert.equal(Match.score(['a cup'], ['card'], 'en').correct, 0);
});

test('each insertion is graded at once: colour, score and sound', () => {
  const { JSDOM } = require('jsdom');
  const calls = [];
  globalThis.CosyLessonSound = { play: (kind) => calls.push(kind) };
  const html = Match.render(ITEMS, { id: 'match-sound', language: 'el' });
  const dom = new JSDOM(`<!doctype html><body>${html}</body>`, { url: 'https://example.test/lesson' });
  const doc = dom.window.document;
  Match.bind(doc);

  const click = (el) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  const chip = (word) => [...doc.querySelectorAll('[data-match-chip]')].find(c => c.getAttribute('data-word') === word);
  const slot = (answer) => [...doc.querySelectorAll('[data-match-slot]')].find(s => s.getAttribute('data-answer') === answer);

  const score = () => doc.querySelector('[data-match-score]').textContent;

  click(chip('αντίο'));
  click(slot('γεια σου'));
  assert.ok(slot('γεια σου').classList.contains('is-wrong'), 'a wrong word is marked red at once');
  assert.equal(slot('γεια σου').getAttribute('aria-invalid'), 'true');
  assert.deepEqual(calls, ['wrong'], 'and says so out loud');
  assert.equal(score(), '0 / 4');

  click(chip('αντίο'));
  click(slot('αντίο'));
  assert.ok(slot('αντίο').classList.contains('is-right'), 'the right word is marked green at once');
  assert.equal(slot('αντίο').getAttribute('aria-invalid'), 'false');
  assert.deepEqual(calls, ['wrong', 'correct']);
  assert.equal(score(), '1 / 4');

  click(chip('γεια σου'));
  click(slot('γεια σου'));
  click(chip('παρακαλώ'));
  click(slot('παρακαλώ'));
  assert.equal(score(), '3 / 4', 'the running score follows every insert');
  delete globalThis.CosyLessonSound;
});

test('a typed answer is graded on change, not on every keystroke', () => {
  const { JSDOM } = require('jsdom');
  const calls = [];
  globalThis.CosyLessonSound = { play: (kind) => calls.push(kind) };
  const dom = new JSDOM(`<!doctype html><body>${Match.render(ITEMS, { id: 'typed', language: 'el' })}</body>`,
    { url: 'https://example.test/lesson' });
  const doc = dom.window.document;
  Match.bind(doc);
  const slot = [...doc.querySelectorAll('[data-match-slot]')].find((s) => s.getAttribute('data-answer') === 'αντίο');

  slot.value = 'αντ';
  slot.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(calls, [], 'half a word is not graded');
  assert.ok(!slot.classList.contains('is-wrong'));

  slot.value = 'αντίο';
  slot.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(slot.classList.contains('is-right'));
  assert.deepEqual(calls, ['correct']);
  delete globalThis.CosyLessonSound;
});

test('a pair is marked right or wrong the moment it is connected', () => {
  const { JSDOM } = require('jsdom');
  const calls = [];
  globalThis.CosyLessonSound = { play: (kind) => calls.push(kind) };
  const pairs = [{ left: 'γεια σου', right: 'αντίο' }, { left: 'ναι', right: 'όχι' }];
  const dom = new JSDOM(`<!doctype html><body>${Match.renderPairs(pairs, { id: 'pairs-live', language: 'el' })}</body>`,
    { url: 'https://example.test/lesson' });
  const doc = dom.window.document;
  Match.bind(doc);
  const left = (word) => [...doc.querySelectorAll('[data-pairs-left]')].find((b) => b.textContent === word);
  const right = (word) => [...doc.querySelectorAll('[data-pairs-right]')].find((b) => b.textContent === word);
  const click = (el) => el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));

  click(left('γεια σου'));
  click(right('όχι'));
  assert.ok(left('γεια σου').classList.contains('is-wrong'), 'a wrong pair turns red');
  assert.deepEqual(calls, ['wrong']);

  click(left('γεια σου'));      // the wrong connection breaks on click
  click(left('γεια σου'));      // select it again
  click(right('αντίο'));
  assert.ok(left('γεια σου').classList.contains('is-right'), 'a right pair turns green');
  assert.equal(doc.querySelector('[data-pairs-score]').textContent, '1 / 2');
  assert.deepEqual(calls, ['wrong', 'correct']);
  delete globalThis.CosyLessonSound;
});

test('each graded answer is announced for the live classroom', () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM(`<!doctype html><body>${Match.render(ITEMS, { id: 'announce', language: 'el' })}</body>`,
    { url: 'https://example.test/lesson' });
  const doc = dom.window.document;
  const seen = [];
  doc.addEventListener('cosy-answer', (ev) => seen.push(ev.detail));
  Match.bind(doc);
  const slot = [...doc.querySelectorAll('[data-match-slot]')].find((s) => s.getAttribute('data-answer') === 'αντίο');

  slot.value = 'λάθος';
  slot.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  slot.value = 'αντίο';
  slot.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

  assert.deepEqual(seen.map((d) => d.correct), [false, true]);
  assert.equal(seen[0].id, 'announce-1', 'the id names the task and the picture');
  assert.equal(seen[1].value, 'αντίο');
});

// ---- sort task -------------------------------------------------------------

const BOXES = [
  { label: 'Ποιος', emoji: '👨' },
  { label: 'Τι', emoji: '📦' },
];
const SORT_ITEMS = [
  { text: 'ο άντρας', box: 0 },
  { text: 'ο καφές', box: 1 },
  { text: 'η γυναίκα', box: 0 },
];

test('renderSort draws one chip per word, one box per label and no Check button', () => {
  const html = Match.renderSort(BOXES, SORT_ITEMS, { id: 'el-w1l2-s7-sort', language: 'el' });
  assert.equal((html.match(/data-sort-item/g) || []).length, 3);
  assert.equal((html.match(/data-sort-box/g) || []).length, 2);
  assert.equal((html.match(/data-sort-drop/g) || []).length, 2);
  assert.ok(!html.includes('data-sort-check'), 'each chip is graded as it lands');
  assert.match(html, /data-sort-clear/);
  assert.match(html, /👆 Πάτησε λέξη, μετά το κουτί\./);
});

test('renderSort carries the expected box on every chip', () => {
  const html = Match.renderSort(BOXES, SORT_ITEMS, { id: 's', language: 'en' });
  const chips = html.match(/<button[^>]*data-sort-item[^>]*>[^<]*<\/button>/g) || [];
  assert.equal(chips.length, 3);
  for (const chip of chips) {
    assert.match(chip, /data-box="[01]"/);
  }
  assert.match(html, /ο άντρας/);
});

test('renderSort shows the key only for the teacher', () => {
  const student = Match.renderSort(BOXES, SORT_ITEMS, { id: 's', language: 'el' });
  const teacher = Match.renderSort(BOXES, SORT_ITEMS, { id: 's', language: 'el', showAnswers: true });
  assert.ok(!student.includes('cosy-sort__key'));
  assert.match(teacher, /cosy-sort__key/);
  assert.match(teacher, /ο καφές → Τι/);
});

test('renderSort escapes the words it prints', () => {
  const html = Match.renderSort(BOXES, [{ text: '<b>x</b>', box: 0 }], { id: 's', language: 'en' });
  assert.ok(!html.includes('<b>x</b>'));
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test('renderSort keeps chip order stable per widget id', () => {
  const many = SORT_ITEMS.concat([
    { text: 'το τσάι', box: 1 },
    { text: 'η κάρτα', box: 1 },
    { text: 'ο δάσκαλος', box: 0 },
  ]);
  const a = Match.renderSort(BOXES, many, { id: 'one', language: 'en' });
  const b = Match.renderSort(BOXES, many, { id: 'one', language: 'en' });
  const c = Match.renderSort(BOXES, many, { id: 'two', language: 'en' });
  const order = html => (html.match(/data-key="S\d"[^>]*>[^<]*/g) || []).join('|');
  assert.equal(order(a), order(b));
  assert.notEqual(order(a), order(c));
});
