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
    words: ['dog', 'cat', 'family', 'husband', 'wife', 'brother', 'sister', 'daughter', 'son',
            'father', 'mother']
  },
  {
    lang: 'fr',
    lesson2: 'lessons/general-french-a1/fr-a1-w1-l2-qui-est-ce.xml',
    lesson3: 'lessons/general-french-a1/fr-a1-w1-l3-ma-famille.xml',
    question: 'Comment vas-tu ?',
    answer: 'Je vais bien, merci.',
    words: ['chien', 'chat', 'famille', 'mari', 'femme', 'frère', 'sœur', 'fille', 'fils',
            'père', 'mère']
  },
  {
    lang: 'it',
    lesson2: 'lessons/general-italian-a1/it-a1-w1-l2-chi-e.xml',
    lesson3: 'lessons/general-italian-a1/it-a1-w1-l3-la-mia-famiglia.xml',
    question: 'Come stai?',
    answer: 'Sto bene, grazie.',
    words: ['cane', 'gatto', 'famiglia', 'marito', 'moglie', 'fratello', 'sorella', 'figlia',
            'figlio', 'padre', 'madre']
  },
  {
    lang: 'ru',
    lesson2: 'lessons/general-russian-a1/ru-a1-w1-l2-kto-eto.xml',
    lesson3: 'lessons/general-russian-a1/ru-a1-w1-l3-moya-semya.xml',
    question: 'Как дела?',
    answer: 'Хорошо, спасибо.',
    words: ['собака', 'кошка', 'семья', 'муж', 'жена', 'брат', 'сестра', 'дочь', 'сын', 'отец',
            'мать']
  },
  {
    lang: 'el',
    lesson2: 'lessons/general-greek-a1/el-a1-w1-l2-poios-einai.xml',
    lesson3: 'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml',
    question: 'Τι κάνεις;',
    answer: 'Καλά, ευχαριστώ.',
    words: ['σκύλος', 'γάτα', 'οικογένεια', 'σύζυγος', 'γυναίκα', 'αδερφός', 'αδερφή', 'κόρη',
            'γιος', 'πατέρας', 'μητέρα']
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

  test(`${deck.lang}: lesson 3 teaches eleven words in the agreed order`, () => {
    const words = slide(read(deck.lesson3), 's2');
    const listed = [...words.matchAll(/<cosy-vocabulary-item\b[^>]*\bword="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(listed, deck.words);
  });

  test(`${deck.lang}: lesson 3 shows one picture per word, in the same order`, () => {
    const s2 = slide(read(deck.lesson3), 's2');
    const pictures = [...s2.matchAll(/<cosy-match-item\b[^>]*\bsrc="([^"]*)"[^>]*\banswer="([^"]*)"/g)]
      .map((m) => m[2]);
    assert.deepEqual(pictures, deck.words);
    for (const [, src] of s2.matchAll(/<cosy-match-item\b[^>]*\bsrc="([^"]*)"/g)) {
      assert.ok(fs.existsSync(path.join(root, src)), `missing picture ${src}`);
    }
  });
}

test('the lesson 3 builder draws the scenes it names', () => {
  const builder = fs.readFileSync(path.join(root, 'scripts/lesson-build/week_decks/l3_family.py'), 'utf8');
  assert.ok(builder.includes("SCENES = 'family-scenes/'"));
  const scenes = ['dog', 'cat', 'family', 'husband', 'wife', 'brother', 'sister', 'daughter', 'son',
    'father', 'mother'];
  for (const scene of scenes) {
    assert.ok(fs.existsSync(path.join(root, 'lessons/_media/family-scenes', `${scene}.svg`)),
      `missing ${scene}.svg`);
  }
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
