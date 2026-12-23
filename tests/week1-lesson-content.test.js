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
    answer: "I'm alright, thank you.",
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
    answer: 'Нормально, спасибо.',
    words: ['собака', 'кошка', 'семья', 'муж', 'жена', 'брат', 'сестра', 'дочь', 'сын', 'отец',
            'мать']
  },
  {
    lang: 'el',
    lesson2: 'lessons/general-greek-a1/el-a1-w1-l2-poios-einai.xml',
    lesson3: 'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml',
    question: 'Τι κάνεις;',
    answer: 'Μια χαρά, ευχαριστώ.',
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

  test(`${deck.lang}: lesson 4 teaches eleven words in the agreed order`, () => {
    const words = slide(read(deck.lesson3), 's2');
    const listed = [...words.matchAll(/<cosy-vocabulary-item\b[^>]*\bword="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(listed, deck.words);
  });

  test(`${deck.lang}: lesson 4 shows one picture per word, in the same order`, () => {
    const s2 = slide(read(deck.lesson3), 's2');
    const pictures = [...s2.matchAll(/<cosy-match-item\b[^>]*\bsrc="([^"]*)"[^>]*\banswer="([^"]*)"/g)]
      .map((m) => m[2]);
    assert.deepEqual(pictures, deck.words);
    for (const [, src] of s2.matchAll(/<cosy-match-item\b[^>]*\bsrc="([^"]*)"/g)) {
      assert.ok(fs.existsSync(path.join(root, src)), `missing picture ${src}`);
    }
  });
}

test('the lesson 4 builder draws the scenes it names', () => {
  const builder = fs.readFileSync(path.join(root, 'scripts/lesson-build/week_decks/l4_family.py'), 'utf8');
  assert.ok(builder.includes("FAMILY = 'family/'"));
  const scenes = ['dog', 'cat', 'family', 'husband', 'wife', 'brother', 'sister', 'daughter', 'son',
    'father', 'mother'];
  for (const scene of scenes) {
    assert.ok(fs.existsSync(path.join(root, 'lessons/_media/family', `${scene}.png`)),
      `missing ${scene}.png`);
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

// Lessons 1 and 2 were hand-written XML until they moved into week_decks/; the move is only worth
// anything if their words reach COSYdata. Every row must carry a record id, and the few words the
// export does not file (or files as another sense: «carte» is a map, «latte» is milk) are named here
// so a regeneration cannot quietly drop a link.
const UNLINKED = {
  'en-a1-w1-l1': ['alright', 'cappuccino', 'latte'],
  'en-a1-w1-l2': ['for me'],
  'fr-a1-w1-l1': ['une carte', 'un thé noir', 'un expresso', 'un cappuccino', 'un latte'],
  'fr-a1-w1-l2': ['la fille', "l'étudiant", 'la professeure', "l'étudiante", 'Enchanté / Enchantée',
                  'pour moi'],
  'el-a1-w1-l1': ['γεια σας', 'εντάξει', 'ένα μαύρο τσάι', 'ένα πράσινο τσάι', 'έναν εσπρέσο',
                  'έναν καπουτσίνο', 'ένα λάτε'],
  'el-a1-w1-l2': ['η μαθήτρια', 'ποιος / ποια / ποιο', 'το πρόσωπο', 'Χαίρω πολύ', 'Κανένα πρόβλημα',
                  'το ποτό', 'για μένα'],
  'it-a1-w1-l1': ['va bene', 'una carta', 'un tè nero', 'un tè verde', 'un latte'],
  'it-a1-w1-l2': ["l'uomo", 'la professoressa', 'la studentessa', 'che cosa', 'la cosa', 'per me'],
  'ru-a1-w1-l1': ['хорошо', 'карта', 'чёрный чай', 'зелёный чай', 'эспрессо', 'капучино', 'латте'],
  'ru-a1-w1-l2': ['учительница', 'студентка', 'предмет', 'Очень приятно', 'Без проблем', 'для меня'],
};

for (const deck of DECKS) {
  for (const lesson of ['1', '2']) {
    test(`${deck.lang}: lesson ${lesson} links its words to COSYdata`, () => {
      const found = fs.readdirSync(path.dirname(path.join(root, deck.lesson2)))
        .find((name) => name.startsWith(`${deck.lang}-a1-w1-l${lesson}-`) && name.endsWith('.xml'));
      assert.ok(found, `no lesson ${lesson} deck for ${deck.lang}`);
      const xml = read(path.join(path.dirname(deck.lesson2), found));
      const rows = [...xml.matchAll(/<cosy-vocabulary-item\b([^>]*)>/g)].map((m) => m[1]);
      assert.ok(rows.length >= 10, `only ${rows.length} rows in ${found}`);
      const unlinked = [];
      for (const attrs of rows) {
        const word = /word="([^"]*)"/.exec(attrs);
        const ident = /cosydata="([^"]*)"/.exec(attrs);
        if (!ident || !ident[1]) unlinked.push(word && word[1]);
      }
      assert.deepEqual(unlinked.sort(), (UNLINKED[`${deck.lang}-a1-w1-l${lesson}`] || []).sort(),
        `${found}: unlinked words changed`);
    });
  }
}

test('every banner a deck names is a file that exists', () => {
  const dirs = fs.readdirSync(path.join(root, 'lessons'))
    .filter((name) => /^general-.*-a1$/.test(name));
  assert.ok(dirs.length >= 5, 'the five A1 course folders are missing');
  const missing = [];
  let banners = 0;
  for (const dir of dirs) {
    const full = path.join(root, 'lessons', dir);
    for (const file of fs.readdirSync(full).filter((n) => n.endsWith('.xml'))) {
      const xml = read(path.join('lessons', dir, file));
      for (const [, src] of xml.matchAll(/\bbanner="([^"]*)"/g)) {
        banners += 1;
        if (!fs.existsSync(path.join(root, src))) missing.push(`${file}: ${src}`);
      }
    }
  }
  assert.ok(banners > 0, 'no deck carries a banner');
  assert.deepEqual(missing, []);
});

test('each language has its three section banners', () => {
  for (const lang of ['en', 'fr', 'it', 'ru', 'el']) {
    for (const section of ['vocabulary', 'dialogue', 'grammar']) {
      const file = path.join(root, 'lessons/_media/banners', `${lang}-${section}.jpg`);
      assert.ok(fs.existsSync(file), `missing ${lang}-${section}.jpg`);
    }
  }
});

// The owner's shape for an opening slide: the cover picture, one exchange whose second turn the
// learner completes about themselves, and the box to type it in. Nothing else - no second picture,
// no stage instruction, no recording task, because the banner is the picture.
const OPENINGS = [
  { lesson: 'w1-l3', cover: 'a1-w1-l3-big-family' },
  { lesson: 'w1-l6', cover: 'a1-w1-l6-i-love-these-things' },
  { lesson: 'w1-l7', cover: 'a1-w1-l7-where-are-you-from' },
  { lesson: 'w2-l1', cover: 'a1-w2-l1-i-love-my-job' },
  { lesson: 'w2-l2', cover: 'a1-w2-l2-i-work-at-a-university' },
];
const LANGS = { en: 'english', fr: 'french', it: 'italian', ru: 'russian', el: 'greek' };

// The four turns of the opening, in the learner's language: two names, then the greeting they swap.
const OPENING_TURNS = {
  en: ['Hello, my name is James. And you?', 'Hello, my name is <cosy-gap/>.', 'Nice to meet you!', 'Nice to meet you too!'],
  fr: ['Bonjour, je m\u2019appelle James. Et toi ?', 'Bonjour, je m\u2019appelle <cosy-gap/>.', 'Enchant\u00e9 !', 'Enchant\u00e9 aussi !'],
  it: ['Ciao, mi chiamo James. E tu?', 'Ciao, mi chiamo <cosy-gap/>.', 'Piacere!', 'Piacere mio!'],
  ru: ['\u0417\u0434\u0440\u0430\u0432\u0441\u0442\u0432\u0443\u0439\u0442\u0435! \u041c\u0435\u043d\u044f \u0437\u043e\u0432\u0443\u0442 \u0414\u0436\u0435\u0439\u043c\u0441. \u0410 \u0432\u0430\u0441?', '\u0417\u0434\u0440\u0430\u0432\u0441\u0442\u0432\u0443\u0439\u0442\u0435! \u041c\u0435\u043d\u044f \u0437\u043e\u0432\u0443\u0442 <cosy-gap/>.', '\u0420\u0430\u0434 \u0437\u043d\u0430\u043a\u043e\u043c\u0441\u0442\u0432\u0443!', '\u0420\u0430\u0434 \u0437\u043d\u0430\u043a\u043e\u043c\u0441\u0442\u0432\u0443 \u0442\u043e\u0436\u0435!'],
  el: ['\u0393\u03b5\u03b9\u03b1 \u03c3\u03bf\u03c5! \u039c\u03b5 \u03bb\u03ad\u03bd\u03b5 \u03a4\u03b6\u03ad\u03b9\u03bc\u03c2. \u0395\u03c3\u03cd;', '\u0393\u03b5\u03b9\u03b1 \u03c3\u03bf\u03c5! \u039c\u03b5 \u03bb\u03ad\u03bd\u03b5 <cosy-gap/>.', '\u03a7\u03ac\u03c1\u03b7\u03ba\u03b1!', '\u039a\u03b9 \u03b5\u03b3\u03ce \u03c7\u03ac\u03c1\u03b7\u03ba\u03b1!'],
};

test('lesson 1 opens on its cover and the exchange, and nothing else', () => {
  // The user asked for the cover and the dialogue only: a separate answer box under the dialogue
  // repeated the blank that is already in it, and a warm-up is spoken, not typed. The exchange is
  // four turns — two names, then "nice to meet you" and its answer — so the learner meets the
  // phrase they will use all week, not only "my name is".
  for (const [lang, folder] of Object.entries(LANGS)) {
    const dir = path.join(root, 'lessons', `general-${folder}-a1`);
    const deck = fs.readdirSync(dir).find((f) => f.includes('-a1-w1-l1-'));
    const xml = read(path.join('lessons', `general-${folder}-a1`, deck));
    const body = /<cosy-slide\b[^>]*>([\s\S]*?)<\/cosy-slide>/.exec(xml)[1];
    // The exchange and the blank inside it: a box is part of the sentence, not a second element.
    const elements = (body.match(/<cosy-[a-z-]+/g) || []).filter((tag) => tag !== '<cosy-gap');
    assert.deepEqual(elements, ['<cosy-blockquote'], `${deck} carries more than the exchange`);
    const turns = /<cosy-blockquote>([\s\S]*?)<\/cosy-blockquote>/.exec(body)[1]
      .split('\n').map((line) => line.trim().replace(/^[^ ]+ /, ''));
    assert.deepEqual(turns, OPENING_TURNS[lang], `${deck} does not carry the four opening turns`);
    assert.match(turns[1], /<cosy-gap\/>/, `${deck} gives the learner no box to say their name into`);
    assert.equal((turns.join(' ').match(/<cosy-gap\/>/g) || []).length, 1,
      `${deck} asks for one name, so it carries one box`);
  }
});

test('every banner lesson opens on its cover and one read-and-fill exchange', () => {
  for (const { lesson, cover } of OPENINGS) {
    for (const [lang, folder] of Object.entries(LANGS)) {
      const banner = path.join(root, 'lessons/_media/banners', `${lang}-${cover}.jpg`);
      assert.ok(fs.existsSync(banner), `missing the ${lang} ${lesson} cover`);

      const dir = path.join(root, 'lessons', `general-${folder}-a1`);
      const decks = fs.readdirSync(dir).filter((f) => f.includes(`-a1-${lesson}-`));
      assert.equal(decks.length, 1, `expected one ${lang} ${lesson} deck, found ${decks.join(', ')}`);

      const xml = read(path.join('lessons', `general-${folder}-a1`, decks[0]));
      const open = /<cosy-slide\b[^>]*>/.exec(xml)[0];
      assert.match(open, new RegExp(`banner="lessons/_media/banners/${lang}-${cover}\\.jpg"`),
        `${decks[0]} does not open on its cover`);

      const body = /<cosy-slide\b[^>]*>([\s\S]*?)<\/cosy-slide>/.exec(xml)[1];
      const quote = /<cosy-blockquote>([\s\S]*?)<\/cosy-blockquote>/.exec(body);
      assert.ok(quote, `${decks[0]} has no opening exchange`);
      assert.equal((body.match(/<cosy-input/g) || []).length, 0,
        `${decks[0]} repeats the blank in a box under the exchange`);
      assert.equal((body.match(/<cosy-record/g) || []).length, 0, `${decks[0]} should not record on slide 1`);
      assert.match(quote[1], /<cosy-gap\/>/, `${decks[0]} exchange has no box for the learner`);
      assert.ok(!quote[1].includes('______'), `${decks[0]} still prints an underscore`);
      assert.equal((quote[1].match(/\bA:|\bB\s*:|\bA\s*:/g) || []).length >= 2, true,
        `${decks[0]} exchange is not two turns`);
    }
  }
});

// A blank in a dialogue is a box, not an underscore. The deck used to print `______` and the learner
// had nothing to type into; `quote()` now writes `<cosy-gap/>` and the renderers draw an input where
// the word goes. Nothing may ship the underscore again, in any language.
test('no deck ships an underscore where the learner should type', () => {
  const decksRoot = path.join(root, 'lessons');
  const decks = fs.readdirSync(decksRoot).flatMap((folder) => {
    const dir = path.join(decksRoot, folder);
    if (!fs.statSync(dir).isDirectory()) return [];
    return fs.readdirSync(dir).filter((f) => f.endsWith('.xml')).map((f) => path.join(dir, f));
  });
  // A quiz prompt may keep `___` as a marker (the options are the input); a dialogue or a paragraph
  // may not, because there the learner types the word into the sentence.
  const offenders = decks.filter((file) => {
    const xml = fs.readFileSync(file, 'utf8');
    const prose = [...xml.matchAll(/<(cosy-blockquote|p|li)>([\s\S]*?)<\/\1>/g)].map((m) => m[2]).join('\n');
    return /_{3,}/.test(prose);
  });
  assert.deepEqual(offenders, [], 'these decks still print a blank instead of a box');
});

test('every week-1 and week-2 opening carries its blanks as boxes', () => {
  const decksRoot = path.join(root, 'lessons');
  const openings = fs.readdirSync(decksRoot, { recursive: true })
    .filter((f) => typeof f === 'string' && /-w[12]-l[1-9].*\.xml$/.test(f))
    .map((f) => path.join(decksRoot, f));
  const withGaps = openings.filter((file) => /<cosy-gap/.test(fs.readFileSync(file, 'utf8')));
  assert.ok(withGaps.length >= 30, `expected the openings to carry boxes, found ${withGaps.length}`);
});
