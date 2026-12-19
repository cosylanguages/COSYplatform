'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

const DECKS = [
  {
    lang: 'en',
    lesson2: 'lessons/general-english-a1/en-a1-w1-l2-who-is-it.xml',
    lesson3: 'lessons/general-english-a1/en-a1-w1-l3-my-family.xml',
    question: 'How are you?',
    answer: "I'm fine, thank you.",
    words: ['family', 'cat', 'dog', 'pet']
  },
  {
    lang: 'fr',
    lesson2: 'lessons/general-french-a1/fr-a1-w1-l2-qui-est-ce.xml',
    lesson3: 'lessons/general-french-a1/fr-a1-w1-l3-ma-famille.xml',
    question: 'Comment vas-tu ?',
    answer: 'Je vais bien, merci.',
    words: ['famille', 'chat', 'chien', 'animal de compagnie']
  },
  {
    lang: 'it',
    lesson2: 'lessons/general-italian-a1/it-a1-w1-l2-chi-e.xml',
    lesson3: 'lessons/general-italian-a1/it-a1-w1-l3-la-mia-famiglia.xml',
    question: 'Come stai?',
    answer: 'Sto bene, grazie.',
    words: ['famiglia', 'gatto', 'cane', 'animale domestico']
  },
  {
    lang: 'ru',
    lesson2: 'lessons/general-russian-a1/ru-a1-w1-l2-kto-eto.xml',
    lesson3: 'lessons/general-russian-a1/ru-a1-w1-l3-moya-semya.xml',
    question: 'Как дела?',
    answer: 'Хорошо, спасибо.',
    words: ['семья', 'кошка', 'собака', 'домашнее животное']
  },
  {
    lang: 'el',
    lesson2: 'lessons/general-greek-a1/el-a1-w1-l2-poios-einai.xml',
    lesson3: 'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml',
    question: 'Τι κάνεις;',
    answer: 'Καλά, ευχαριστώ.',
    words: ['οικογένεια', 'γάτα', 'σκύλος', 'κατοικίδιο']
  }
];

function read(relative) {
  return fs.readFileSync(path.join(root, relative), 'utf8');
}

function slide(xml, id) {
  const match = xml.match(new RegExp(`<cosy-slide id="[^"]*-${id}"[\\s\\S]*?</cosy-slide>`));
  assert.ok(match, `slide ${id} missing`);
  return match[0];
}

for (const deck of DECKS) {
  test(`${deck.lang}: lesson 2 opens with the how-are-you exchange`, () => {
    const first = slide(read(deck.lesson2), 's1');
    assert.ok(first.includes(deck.question), `missing question in ${deck.lesson2}`);
    assert.ok(first.includes(deck.answer), `missing answer in ${deck.lesson2}`);
  });

  test(`${deck.lang}: lesson 3 wordlist carries family, cat, dog and pet`, () => {
    const words = slide(read(deck.lesson3), 's2');
    for (const word of deck.words) {
      assert.match(words, new RegExp(`<cosy-vocabulary-item\\b[^>]*\\bword="${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    }
    assert.equal((words.match(/<cosy-vocabulary-item\b/g) || []).length, 13);
  });
}

test('the lesson 3 builder keeps the four extra words', () => {
  const builder = fs.readFileSync(path.join(root, 'scripts/lesson-build/week_decks/l3_family.py'), 'utf8');
  assert.ok(builder.includes('EXTRA_WORDS'));
  assert.ok(builder.includes('for text, icon, fallback, example in EXTRA_WORDS[lang]'));
});

test('the roadmap is grouped into unit sections with their lessons', () => {
  const html = read('index.html');
  assert.ok(html.includes('const units = [];'));
  assert.ok(html.includes('units.forEach(group => {'));
  assert.ok(html.includes('group.lessons.forEach(item => {'));
  assert.ok(html.includes('class="roadmap-unit"'));
  const hub = read('hub.html');
  assert.ok(hub.includes('const units = [];'));
  assert.ok(hub.includes('units.forEach(group => {'));
  assert.ok(hub.includes('class="roadmap-unit"'));
  const teacher = read('teacher.html');
  assert.ok(teacher.includes('const units = [];'));
  assert.ok(teacher.includes('units.forEach(group => {'));
  assert.ok(teacher.includes('class="roadmap-unit"'));
  assert.ok(teacher.includes('CosyTeacherTaughtLessons.placeholderHtml(lessonPath'));
});
