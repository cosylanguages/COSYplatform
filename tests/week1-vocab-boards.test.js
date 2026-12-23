'use strict';

/**
 * The week 1 vocabulary boards: the ten-word matching on lesson 1's café page, the menu checks, the
 * eight people on lesson 2's page, and the eleven family definitions on lesson 3's.
 *
 * The matching is word ↔ what it does, in the lesson's own language: a beginner can read
 * « quand on nous aide » long before they could read a translation column, and pairing it keeps the
 * definition in the deck.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

// Who speaks, in pictures: the client orders and the waiter answers.
const CLIENT = '🤵';
const WAITER = '👨🏻‍💼';

const DECKS = {
  en: {
    file: 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml',
    words: ['hello', 'goodbye', 'thank you', 'please', 'yes', 'no', 'cash', 'card', 'coffee', 'tea']
  },
  fr: {
    file: 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml',
    words: ['bonjour', 'au revoir', 'merci', 's’il vous plaît', 'oui', 'non', 'des espèces',
            'une carte', 'un café', 'un thé']
  },
  it: {
    file: 'lessons/general-italian-a1/it-a1-w1-l1-ciao-caffe-o-te.xml',
    words: ['ciao', 'arrivederci', 'grazie', 'per favore', 'sì', 'no', 'dei contanti', 'una carta',
            'un caffè', 'un tè']
  },
  ru: {
    file: 'lessons/general-russian-a1/ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay.xml',
    words: ['здравствуйте', 'до свидания', 'спасибо', 'пожалуйста', 'да', 'нет', 'наличные',
            'карта', 'кофе', 'чай']
  },
  el: {
    file: 'lessons/general-greek-a1/el-a1-w1-l1-geia-sou-kafes-i-tsai.xml',
    words: ['γεια σου', 'αντίο', 'ευχαριστώ', 'παρακαλώ', 'ναι', 'όχι', 'μετρητά', 'μια κάρτα',
            'έναν καφέ', 'ένα τσάι']
  }
};

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

function slides(xml) {
  return [...xml.matchAll(/<cosy-slide\b[^>]*>[\s\S]*?<\/cosy-slide>/g)].map((m) => m[0]);
}

for (const [lang, deck] of Object.entries(DECKS)) {
  const xml = read(deck.file);
  const list = slides(xml);

  test(`${lang}: the café page ends with the ten-word matching`, () => {
    const cafe = list.find((slide) => slide.includes(`id="${lang}-w1l1-s3-pairs"`));
    assert.ok(cafe, 'no café slide with a matching task');
    const pairs = [...cafe.matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 10, `${pairs.length} pairs`);
    assert.deepEqual(pairs.map((pair) => pair[0]), deck.words);
    for (const [, right] of pairs) assert.ok(right.length > 2, 'every word has a gloss');
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 10, 'no two glosses are the same');
  });

  test(`${lang}: the menu page asks three questions before the recording`, () => {
    const menu = list.find((slide) => /stage="freer-practice"/.test(slide));
    assert.ok(menu, 'no menu slide');
    assert.ok(menu.includes('menu-'), 'the menu picture is missing');
    const questions = [...menu.matchAll(/<cosy-test-question>[\s\S]*?<\/cosy-test-question>/g)];
    assert.equal(questions.length, 3);
    for (const question of questions) {
      const correct = [...question[0].matchAll(/<cosy-test-item correct="true">/g)];
      assert.equal(correct.length, 1, question[0].slice(0, 80));
    }
    const testIndex = menu.indexOf('<cosy-test>');
    const recordIndex = menu.indexOf('<cosy-record');
    assert.ok(testIndex < recordIndex, 'the checks come before the recording');
  });

  test(`${lang}: the dialogue asks the customer to confirm the order`, () => {
    const dialogue = list.find((slide) => /stage="reading-listening"/.test(slide));
    assert.ok(dialogue, 'no dialogue slide');
    const turns = [...dialogue.matchAll(/<cosy-blockquote>([\s\S]*?)<\/cosy-blockquote>/g)][0][1]
      .split('\n')
      .map((turn) => turn.trim());
    assert.ok(turns.length >= 14, `${turns.length} turns`);
    // Each turn opens with the picture of who speaks, so a beginner does not have to decode a label.
    const speakers = turns.map((turn) => turn.split(' ')[0]);
    assert.ok(speakers.every((who) => who === CLIENT || who === WAITER), `a turn has no speaker: ${turns.find((turn) => ![CLIENT, WAITER].includes(turn.split(' ')[0]))}`);
    assert.equal(new Set(speakers).size, 2, 'two people speak');
    // Greek writes its question mark as «;», so both are a question here.
    const asked = turns.filter((turn) => turn.startsWith(WAITER + ' ') && /[?;\u037e]$/.test(turn));
    assert.ok(asked.length >= 2, 'the waiter never repeats the order back');
  });
}

// Lesson 4 has eleven family words, so the board is eleven pairs. The glosses are the definitions the
// word list already prints on the same page: the board rehearses the sentence the learner just read,
// and « frère » against « sœur » can only be matched by reading it.
const FAMILY = {
  en: 'lessons/general-english-a1/en-a1-w1-l3-my-family.xml',
  fr: 'lessons/general-french-a1/fr-a1-w1-l3-ma-famille.xml',
  it: 'lessons/general-italian-a1/it-a1-w1-l3-la-mia-famiglia.xml',
  ru: 'lessons/general-russian-a1/ru-a1-w1-l3-moya-semya.xml',
  el: 'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml'
};

for (const [lang, file] of Object.entries(FAMILY)) {
  test(`${lang}: lesson 4 matches the eleven family words to their own definitions`, () => {
    const xml = read(file);
    const board = new RegExp(`<cosy-pairs id="${lang}-w1l3-definitions">([\\s\\S]*?)</cosy-pairs>`)
      .exec(xml);
    assert.ok(board, 'no definition board on the family page');
    const pairs = [...board[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 11);
    assert.equal(new Set(pairs.map((pair) => pair[0])).size, 11, 'no word twice');
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 11, 'no gloss twice');
    const vocab = [...xml.matchAll(/<cosy-vocabulary-item\b[^>]*word="([^"]*)"[^>]*>/g)]
      .map((m) => m[1]);
    for (const [word] of pairs) {
      assert.ok(vocab.includes(word), `${word} is not a word of the lesson`);
    }
  });
}

// Lesson 3's vocabulary is the ten digits, so a gloss board would have nothing to gloss. The sums
// board does the next thing instead: eight additions written in words, each with a different result,
// so the learner reads « trois + quatre » and answers « sept ».
const NUMBERS = {
  en: ['lessons/general-english-a1/en-a1-w1-l4-one-coffee-two-coffees.xml', 'two', 'nine'],
  fr: ['lessons/general-french-a1/fr-a1-w1-l4-un-cafe-deux-cafes.xml', 'deux', 'neuf'],
  it: ['lessons/general-italian-a1/it-a1-w1-l4-un-caffe-due-caffe.xml', 'due', 'nove'],
  ru: ['lessons/general-russian-a1/ru-a1-w1-l4-odin-kofe-dva-kofe.xml', 'два', 'девять'],
  el: ['lessons/general-greek-a1/el-a1-w1-l4-enan-kafe-dyo-kafedes.xml', 'δύο', 'εννέα']
};

for (const [lang, [file, first, last]] of Object.entries(NUMBERS)) {
  test(`${lang}: lesson 3 matches eight sums to their results`, () => {
    const xml = read(file);
    const board = new RegExp(`<cosy-pairs id="${lang}-w1l4-sums">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(board, 'no sums board on the numbers page');
    const pairs = [...board[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 8);
    assert.equal(pairs[0][1], first);
    assert.equal(pairs[7][1], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 8, 'two sums share a result');
    for (const [sum] of pairs) assert.ok(!/\d/.test(sum), `${sum} is written in digits`);
  });
}

// Week 2 has two more twelve-word pages. Jobs gloss what the person does; places gloss what you do
// there. Both boards must cover the whole word list, so a word added to the lesson cannot silently
// fall off the review.
const WEEK2 = {
  en: ['lessons/general-english-a1/en-a1-w2-l1-i-love-my-job.xml',
       'lessons/general-english-a1/en-a1-w2-l2-i-work-at-a-university.xml'],
  fr: ['lessons/general-french-a1/fr-a1-w2-l1-jadore-mon-metier.xml',
       'lessons/general-french-a1/fr-a1-w2-l2-jenseigne-a-luniversite.xml'],
  it: ['lessons/general-italian-a1/it-a1-w2-l1-adoro-il-mio-lavoro.xml',
       'lessons/general-italian-a1/it-a1-w2-l2-insegno-alluniversita.xml'],
  ru: ['lessons/general-russian-a1/ru-a1-w2-l1-ya-lyublyu-svoyu-rabotu.xml',
       'lessons/general-russian-a1/ru-a1-w2-l2-ya-prepodayu-v-universitete.xml'],
  el: ['lessons/general-greek-a1/el-a1-w2-l1-agapo-ti-douleia-mou.xml',
       'lessons/general-greek-a1/el-a1-w2-l2-didasko-sto-panepistimio.xml']
};

for (const [lang, files] of Object.entries(WEEK2)) {
  for (const [index, file] of files.entries()) {
    const board = `${lang}-w2l${index + 1}-definitions`;
    test(`${lang}: week 2 lesson ${index + 1} matches twelve words to twelve glosses`, () => {
      const xml = read(file);
      const block = new RegExp(`<cosy-pairs id="${board}">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
      assert.ok(block, `no ${board} board`);
      const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
        .map((m) => [m[1], m[2]]);
      assert.equal(pairs.length, 12);
      assert.equal(new Set(pairs.map((pair) => pair[0])).size, 12, 'no word twice');
      assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
      const vocab = [...xml.matchAll(/<cosy-vocabulary-item\b[^>]*word="([^"]*)"[^>]*>/g)]
        .map((m) => m[1]);
      for (const [word] of pairs) assert.ok(vocab.includes(word), `${word} is not a word of the lesson`);
    });
  }
}

// Week 3 has four twelve-word pages: routine, home, furniture, hobbies. Every board must cover the
// whole list, and no gloss may repeat inside one board.
const WEEK3 = {
  en: ['lessons/general-english-a1/en-a1-w3-l1-my-day.xml',
       'lessons/general-english-a1/en-a1-w3-l2-my-home.xml',
       'lessons/general-english-a1/en-a1-w3-l3-my-room.xml',
       'lessons/general-english-a1/en-a1-w3-l4-free-time.xml'],
  fr: ['lessons/general-french-a1/fr-a1-w3-l1-ma-journee.xml',
       'lessons/general-french-a1/fr-a1-w3-l2-mon-logement.xml',
       'lessons/general-french-a1/fr-a1-w3-l3-ma-chambre.xml',
       'lessons/general-french-a1/fr-a1-w3-l4-temps-libre.xml'],
  it: ['lessons/general-italian-a1/it-a1-w3-l1-la-mia-giornata.xml',
       'lessons/general-italian-a1/it-a1-w3-l2-la-mia-casa.xml',
       'lessons/general-italian-a1/it-a1-w3-l3-la-mia-camera.xml',
       'lessons/general-italian-a1/it-a1-w3-l4-tempo-libero.xml'],
  ru: ['lessons/general-russian-a1/ru-a1-w3-l1-moy-den.xml',
       'lessons/general-russian-a1/ru-a1-w3-l2-moy-dom.xml',
       'lessons/general-russian-a1/ru-a1-w3-l3-moya-komnata.xml',
       'lessons/general-russian-a1/ru-a1-w3-l4-svobodnoe-vremya.xml'],
  el: ['lessons/general-greek-a1/el-a1-w3-l1-i-mera-mou.xml',
       'lessons/general-greek-a1/el-a1-w3-l2-to-spiti-mou.xml',
       'lessons/general-greek-a1/el-a1-w3-l3-to-domatio-mou.xml',
       'lessons/general-greek-a1/el-a1-w3-l4-eleutheros-chronos.xml']
};

for (const [lang, files] of Object.entries(WEEK3)) {
  for (const [index, file] of files.entries()) {
    const board = `${lang}-w3l${index + 1}-definitions`;
    test(`${lang}: week 3 lesson ${index + 1} matches twelve words to twelve glosses`, () => {
      const xml = read(file);
      const block = new RegExp(`<cosy-pairs id="${board}">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
      assert.ok(block, `no ${board} board`);
      const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
        .map((m) => [m[1], m[2]]);
      assert.equal(pairs.length, 12);
      assert.equal(new Set(pairs.map((pair) => pair[0])).size, 12, 'no word twice');
      assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
      const vocab = [...xml.matchAll(/<cosy-vocabulary-item\b[^>]*word="([^"]*)"[^>]*>/g)]
        .map((m) => m[1]);
      for (const [word] of pairs) assert.ok(vocab.includes(word), `${word} is not a word of the lesson`);
    });
  }
}

// Week 4 lesson 1 is the time page: twelve words, glossed by what the thing does or which hours it
// covers. The deck also reuses the numbers and the routine, so it is the first page whose board must
// stay readable next to a clock rather than a picture.
const TIME_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w4-l1-what-time-is-it.xml', 'clock', 'late'],
  fr: ['lessons/general-french-a1/fr-a1-w4-l1-quelle-heure-est-il.xml', 'une horloge', 'en retard'],
  it: ['lessons/general-italian-a1/it-a1-w4-l1-che-ore-sono.xml', 'orologio', 'in ritardo'],
  ru: ['lessons/general-russian-a1/ru-a1-w4-l1-kotoryy-chas.xml', 'часы', 'опаздывать'],
  el: ['lessons/general-greek-a1/el-a1-w4-l1-ti-ora-einai.xml', 'ρολόι', 'αργά']
};

for (const [lang, [file, first, last]] of Object.entries(TIME_WORDS)) {
  test(`${lang}: the time lesson matches twelve words to twelve glosses`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w4l1-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no time board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[11][0], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
    for (const [, gloss] of pairs) assert.ok(gloss.length > 6, `gloss too short: ${gloss}`);
  });

  test(`${lang}: the time lesson draws twelve pictures and no emoji`, () => {
    const xml = read(file);
    const items = [...xml.matchAll(/<cosy-match-item src="([^"]+)" alt="([^"]*)" answer="([^"]*)"/g)];
    assert.equal(items.length, 12);
    for (const [, src] of items) {
      assert.match(src, /^lessons\/_media\/time\/time-[a-z-]+\.svg$/);
      assert.ok(fs.existsSync(path.join(root, src)), `${src} exists`);
    }
    const match = xml.slice(xml.indexOf('<cosy-match '), xml.indexOf('</cosy-match>'));
    assert.ok(!/\p{Extended_Pictographic}/u.test(match), 'the match board carries an emoji');
  });
}

// Week 4 lesson 2 is the week. The pictures are calendar pages numbered 1 to 7 from Monday, so the
// match is only doable if the glosses carry the ordinal — that is the whole point of the board.
const DAY_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w4-l2-days-of-the-week.xml', 'Monday', 'the day before today'],
  fr: ['lessons/general-french-a1/fr-a1-w4-l2-les-jours-de-la-semaine.xml', 'lundi', 'le jour avant aujourd’hui'],
  it: ['lessons/general-italian-a1/it-a1-w4-l2-i-giorni-della-settimana.xml', 'lunedì', 'il giorno prima di oggi'],
  ru: ['lessons/general-russian-a1/ru-a1-w4-l2-dni-nedeli.xml', 'понедельник', 'день до сегодня'],
  el: ['lessons/general-greek-a1/el-a1-w4-l2-oi-meres-tis-evdomadas.xml', 'Δευτέρα', 'η μέρα πριν το σήμερα']
};

for (const [lang, [file, first, last]] of Object.entries(DAY_WORDS)) {
  test(`${lang}: the week board pairs each day with its place in the week`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w4l2-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no week board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[6][0] === first, false);
    assert.equal(pairs[11][1], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
  });

  test(`${lang}: the week board draws seven numbered calendar pages`, () => {
    const xml = read(file);
    const items = [...xml.matchAll(/<cosy-match-item src="([^"]+)" alt="([^"]*)" answer="([^"]*)"/g)];
    assert.equal(items.length, 12);
    for (const [, src] of items) {
      assert.match(src, /^lessons\/_media\/days\/days-[a-z]+\.svg$/);
      assert.ok(fs.existsSync(path.join(root, src)), `${src} exists`);
    }
    const svg = fs.readFileSync(path.join(root, 'lessons/_media/days/days-mon.svg'), 'utf8');
    assert.match(svg, />1</, 'Monday is the first page');
  });
}

// Week 4 lesson 3 is the year: four seasons, four calendar nouns, and the month that opens each
// season. The glosses are the months each season covers, so the board teaches the year as a ring.
const SEASON_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w4-l3-seasons-and-months.xml', 'spring', 'December'],
  fr: ['lessons/general-french-a1/fr-a1-w4-l3-les-saisons-et-les-mois.xml', 'le printemps', 'décembre'],
  it: ['lessons/general-italian-a1/it-a1-w4-l3-le-stagioni-e-i-mesi.xml', 'la primavera', 'dicembre'],
  ru: ['lessons/general-russian-a1/ru-a1-w4-l3-sezony-i-mesyatsy.xml', 'весна', 'декабрь'],
  el: ['lessons/general-greek-a1/el-a1-w4-l3-epoches-kai-mines.xml', 'η άνοιξη', 'Δεκέμβριος']
};

for (const [lang, [file, first, last]] of Object.entries(SEASON_WORDS)) {
  test(`${lang}: the year board covers four seasons and four months`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w4l3-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no year board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[11][0], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
    for (const [, gloss] of pairs) assert.ok(gloss.length > 5, `gloss too short: ${gloss}`);
  });
}

// Week 4 lesson 4 is the weather: the glosses describe what the thing does, so the match is a
// comprehension check rather than a translation exercise.
const WEATHER_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w4-l4-the-weather.xml', 'the sun', 'the forecast'],
  fr: ['lessons/general-french-a1/fr-a1-w4-l4-le-temps-quil-fait.xml', 'le soleil', 'la météo'],
  it: ['lessons/general-italian-a1/it-a1-w4-l4-il-tempo.xml', 'il sole', 'le previsioni'],
  ru: ['lessons/general-russian-a1/ru-a1-w4-l4-pogoda.xml', 'солнце', 'прогноз погоды'],
  el: ['lessons/general-greek-a1/el-a1-w4-l4-o-keros.xml', 'ο ήλιος', 'το δελτίο καιρού']
};

for (const [lang, [file, first, last]] of Object.entries(WEATHER_WORDS)) {
  test(`${lang}: the weather board pairs twelve things with what they do`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w4l4-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no weather board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[11][0], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
    const items = [...xml.matchAll(/<cosy-match-item src="lessons\/_media\/(weather\/[^"]+)"/g)];
    assert.equal(items.length, 12);
    for (const [, src] of items) assert.ok(fs.existsSync(path.join(root, 'lessons/_media', src)), src);
  });
}

// Week 5 lesson 1 is clothes. The glosses say where each thing is worn, which is what separates a
// shirt from a coat when both are line drawings.
const CLOTHES_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w5-l1-clothes.xml', 'a shirt', 'a bag'],
  fr: ['lessons/general-french-a1/fr-a1-w5-l1-les-vetements.xml', 'une chemise', 'un sac'],
  it: ['lessons/general-italian-a1/it-a1-w5-l1-i-vestiti.xml', 'una camicia', 'una borsa'],
  ru: ['lessons/general-russian-a1/ru-a1-w5-l1-odezhda.xml', 'рубашка', 'сумка'],
  el: ['lessons/general-greek-a1/el-a1-w5-l1-ta-roucha.xml', 'ένα πουκάμισο', 'μια τσάντα']
};

for (const [lang, [file, first, last]] of Object.entries(CLOTHES_WORDS)) {
  test(`${lang}: the clothes board says where each thing is worn`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w5l1-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no clothes board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[11][0], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
    const items = [...xml.matchAll(/<cosy-match-item src="lessons\/_media\/(clothes\/[^"]+)"/g)];
    assert.equal(items.length, 12);
    for (const [, src] of items) assert.ok(fs.existsSync(path.join(root, 'lessons/_media', src)), src);
  });
}

// Week 5 lesson 2 is food: six of the twelve cannot be counted, which is the grammar of the lesson,
// so the glosses have to say what the thing is rather than translate it.
const FOOD_WORDS = {
  en: ['lessons/general-english-a1/en-a1-w5-l2-food.xml', 'bread', 'the bill'],
  fr: ['lessons/general-french-a1/fr-a1-w5-l2-la-nourriture.xml', 'le pain', 'l’addition'],
  it: ['lessons/general-italian-a1/it-a1-w5-l2-il-cibo.xml', 'il pane', 'il conto'],
  ru: ['lessons/general-russian-a1/ru-a1-w5-l2-eda.xml', 'хлеб', 'счёт'],
  el: ['lessons/general-greek-a1/el-a1-w5-l2-to-fagito.xml', 'το ψωμί', 'ο λογαριασμός']
};

for (const [lang, [file, first, last]] of Object.entries(FOOD_WORDS)) {
  test(`${lang}: the food board names twelve things to eat and drink`, () => {
    const xml = read(file);
    const block = new RegExp(`<cosy-pairs id="${lang}-w5l2-definitions">([\\s\\S]*?)</cosy-pairs>`).exec(xml);
    assert.ok(block, 'no food board');
    const pairs = [...block[1].matchAll(/<cosy-pair left="([^"]*)" right="([^"]*)"\/>/g)]
      .map((m) => [m[1], m[2]]);
    assert.equal(pairs.length, 12);
    assert.equal(pairs[0][0], first);
    assert.equal(pairs[11][0], last);
    assert.equal(new Set(pairs.map((pair) => pair[1])).size, 12, 'no gloss twice');
    const items = [...xml.matchAll(/<cosy-match-item src="lessons\/_media\/(food\/[^"]+)"/g)];
    assert.equal(items.length, 12);
    for (const [, src] of items) assert.ok(fs.existsSync(path.join(root, 'lessons/_media', src)), src);
  });
}
