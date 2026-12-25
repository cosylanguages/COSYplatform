/**
 * The first homework deck: French A1 Week 1 phonetics, ou [u] against u [y].
 *
 * A homework deck is assigned, not taught, so every slide must be a homework slide; and it is done
 * alone, so every self-check must carry its answer and the words must be the ones the teacher named.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-phonetique-ou-u.xml');
const source = readFileSync(FILE, 'utf8');

function parse(xml) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => errors.push(error.message));
  const dom = new JSDOM(xml, { contentType: 'application/xml', virtualConsole });
  assert.deepEqual(errors, [], 'well-formed XML');
  return dom.window.document;
}

const doc = parse(source);
const slides = [...doc.querySelectorAll('cosy-slide')];

test('the deck is a homework deck', () => {
  assert.equal(doc.documentElement.getAttribute('id'), 'fr-a1-w1-hw-phonetique-ou-u');
  assert.ok(slides.length >= 6, `${slides.length} slides`);
  for (const slide of slides) {
    assert.equal(slide.getAttribute('homework'), 'true', `${slide.getAttribute('id')} is homework`);
  }
});

test('it teaches exactly the six words the teacher asked for', () => {
  const words = ['vous', 'menu', 'jour', 'université', 'bijouterie', 'lune'];
  for (const word of words) {
    assert.ok(source.includes(`>${word}<`) || source.includes(`>${word} `), `${word} is in the deck`);
  }
  const table = doc.querySelector('cosy-table');
  const firstColumn = [...table.querySelectorAll('cosy-table-row')]
    .map((row) => row.querySelector('cosy-table-cell').textContent.trim());
  assert.deepEqual(firstColumn.sort(), [...words].sort());
});

test('the transcription table has one gap per word, with the answer in the gap', () => {
  const table = doc.querySelector('cosy-table');
  const gaps = [...table.querySelectorAll('cosy-table-cell[gap]')];
  assert.equal(gaps.length, 6);
  const answers = gaps.map((gap) => gap.getAttribute('gap'));
  assert.deepEqual(answers, ['[vu]', '[ʒuʁ]', '[biʒutʁi]', '[məny]', '[ynivɛʁsite]', '[lyn]']);
  assert.notEqual(table.getAttribute('bank'), 'none', 'the chips help a learner alone at home');
});

test('the sort asks for the two sounds, not the words', () => {
  const boxes = [...doc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['ou [u]', 'u [y]']);
  const items = [...doc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 6);
  for (const item of items) {
    const word = item.textContent.trim();
    const expected = ['menu', 'université', 'lune'].includes(word) ? '1' : '0';
    assert.equal(item.getAttribute('box'), expected, `${word} goes to box ${expected}`);
  }
});

test('every self-check carries its answer', () => {
  const questions = [...doc.querySelectorAll('cosy-test-question')];
  assert.ok(questions.length >= 8, `${questions.length} questions`);
  for (const question of questions) {
    const correct = [...question.querySelectorAll('cosy-test-item')]
      .filter((item) => item.getAttribute('correct') === 'true');
    assert.equal(correct.length, 1, question.querySelector('cosy-test-question-text').textContent);
  }
});

test('it explains the [w] trap and the dropped e', () => {
  assert.match(source, /\[w\]/);
  assert.match(source, /oui/);
  assert.match(source, /biʒutʁi/);
});

test('the roadmap lists the deck so it can be opened and assigned', () => {
  const roadmap = JSON.parse(readFileSync(join(ROOT, 'roadmaps', 'general-fr-a1.json'), 'utf8'));
  const entry = roadmap.sequence.find((item) => item.id === 'fr-a1-w1-hw-phonetique-ou-u');
  assert.ok(entry, 'listed');
  assert.equal(entry.lessonFile, 'lessons/general-french-a1/fr-a1-w1-hw-phonetique-ou-u.xml');
  assert.match(entry.unit, /Devoirs/);
});

// The second deck follows lesson 2, so it is named for the two rules it drills and every word in it
// comes from the lesson's own people list. The trap is « femme »: a learner who has just been told
// that final e is silent will read it « fèm », and it is [fam].
const ELISION = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-elision-e-muet.xml');
const elisionSource = readFileSync(ELISION, 'utf8');
const elisionDoc = parse(elisionSource);
const elisionSlides = [...elisionDoc.querySelectorAll('cosy-slide')];

test('the elision deck is a homework deck that follows lesson 2', () => {
  assert.equal(elisionDoc.documentElement.getAttribute('id'), 'fr-a1-w1-hw-elision-e-muet');
  assert.equal(elisionDoc.documentElement.getAttribute('homework-order'), '2');
  assert.ok(elisionSlides.length >= 6, `${elisionSlides.length} slides`);
  for (const slide of elisionSlides) {
    assert.equal(slide.getAttribute('homework'), 'true', `${slide.getAttribute('id')} is homework`);
  }
});

test('the elision deck sorts the eight people by article, not by meaning', () => {
  const boxes = [...elisionDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['l’', 'le / la']);
  const items = [...elisionDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 8);
  for (const item of items) {
    const word = item.textContent.trim();
    const expected = word.startsWith('l’') ? '0' : '1';
    assert.equal(item.getAttribute('box'), expected, `${word} goes to box ${expected}`);
  }
});

test('the elision deck transcribes all eight words, answer inside the gap', () => {
  const table = elisionDoc.querySelector('cosy-table');
  const rows = [...table.querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 8);
  const gaps = rows.map((row) => row.querySelector('cosy-table-cell[gap]').getAttribute('gap'));
  assert.deepEqual(gaps, ['[lɔm]', '[letydjɑ̃]', '[letydjɑ̃t]', '[lə ɡaʁsɔ̃]', '[la fij]', '[la fam]',
                          '[lə pʁɔfɛsœʁ]', '[la pʁɔfɛsœʁ]']);
  assert.notEqual(table.getAttribute('bank'), 'none');
});

test('the elision deck warns that « femme » is [fam]', () => {
  assert.match(elisionSource, /\[la fam\]/);
  assert.match(elisionSource, /le e se lit \[a\]/);
  const questions = [...elisionDoc.querySelectorAll('cosy-test-question')];
  assert.ok(questions.length >= 8, `${questions.length} questions`);
  for (const question of questions) {
    const correct = [...question.querySelectorAll('cosy-test-item')]
      .filter((item) => item.getAttribute('correct') === 'true');
    assert.equal(correct.length, 1, question.querySelector('cosy-test-question-text').textContent);
  }
});

test('the roadmap hands out the week 1 homework in lesson order', () => {
  const roadmap = JSON.parse(readFileSync(join(ROOT, 'roadmaps', 'general-fr-a1.json'), 'utf8'));
  const homework = roadmap.sequence.filter((item) => /-hw-/.test(item.id));
  assert.deepEqual(homework.map((item) => item.id),
    ['fr-a1-w1-hw-mots-de-la-classe', 'fr-a1-w1-hw-phonetique-ou-u', 'fr-a1-w1-hw-elision-e-muet',
     'fr-a1-w1-hw-possessifs-mon-ma-mes', 'fr-a1-w1-hw-nombres-prix-age',
     'fr-a1-w2-hw-metiers-feminin', 'fr-a1-w2-hw-travail-a-dans-en-ligne',
     'fr-a1-w2-hw-ville-il-y-a',
     'fr-a1-w3-hw-routine-pronominaux-heure', 'fr-a1-w3-hw-logement-il-y-a-accord',
     'fr-a1-w3-hw-meubles-sur-sous-a-cote', 'fr-a1-w3-hw-loisirs-aimer-jouer-faire',
     'fr-a1-w4-hw-heure-lire-et-dire', 'fr-a1-w4-hw-jours-le-lundi-ou-lundi',
     'fr-a1-w4-hw-saisons-mois-et-date',
     'fr-a1-w4-hw-meteo-il-fait-ou-il-pleut',
     'fr-a1-w5-hw-vetements-couleurs-et-porter',
     'fr-a1-w5-hw-nourriture-partitifs-et-negation']);
  for (const entry of homework) assert.match(entry.unit, /Devoirs — Semaine \d/);
});

// Lesson 1's other page is the vocabulary of the classroom itself: écouter, lire, écrire, parler are the
// four instructions every later page is written in. The four drawings are one set and the dictionary
// holds the same four words, so the deck links each row to its COSYdictionary id.
const CLASSE = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-mots-de-la-classe.xml');
const classeSource = readFileSync(CLASSE, 'utf8');
const classeDoc = parse(classeSource);
const classeSlides = [...classeDoc.querySelectorAll('cosy-slide')];

test('the classroom-verbs deck is lesson 1 homework, sorted before the phonetics page', () => {
  assert.equal(classeDoc.documentElement.getAttribute('id'), 'fr-a1-w1-hw-mots-de-la-classe');
  assert.equal(classeDoc.documentElement.getAttribute('homework-order'), '1');
  assert.ok(classeSlides.length >= 6, `${classeSlides.length} slides`);
  for (const slide of classeSlides) {
    assert.equal(slide.getAttribute('homework'), 'true', `${slide.getAttribute('id')} is homework`);
  }
});

test('the classroom-verbs deck matches four pictures to the four verbs', () => {
  const items = [...classeDoc.querySelectorAll('cosy-match-item')];
  assert.deepEqual(items.map((item) => item.getAttribute('answer')),
    ['écouter', 'lire', 'écrire', 'parler']);
  const expected = ['listen.png', 'read.png', 'write.png', 'speak.png'];
  assert.deepEqual(items.map((item) => item.getAttribute('src').split('/').pop()), expected);
  for (const item of items) {
    const src = item.getAttribute('src');
    assert.match(src, /^lessons\/_media\/skills\//, `${src} stays inside lessons/`);
    assert.ok(existsSync(join(ROOT, src)), `${src} exists`);
  }
});

test('the classroom-verbs deck links every row to the dictionary', () => {
  const rows = [...classeDoc.querySelectorAll('cosy-vocabulary-item')];
  assert.deepEqual(rows.map((row) => row.getAttribute('word')),
    ['écouter', 'lire', 'écrire', 'parler']);
  assert.deepEqual(rows.map((row) => row.getAttribute('cosydictionary')),
    ['fr:ecouter:verb', 'fr:lire:verb', 'fr:ecrire:verb', 'fr:parler:verb']);
  for (const row of rows) {
    assert.equal(row.getAttribute('pos'), 'verbe');
    assert.ok(row.getAttribute('definition'), 'a definition, not a translation');
    assert.ok(row.getAttribute('example'), 'an example');
  }
});

test('the classroom-verbs deck asks for the imperative the course itself uses', () => {
  const table = classeDoc.querySelector('cosy-table');
  const rows = [...table.querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map((row) => row.querySelector('cosy-table-cell').textContent.trim()),
    ['écouter', 'lire', 'écrire', 'parler']);
  assert.deepEqual(rows.map((row) => row.querySelector('cosy-table-cell[gap]').getAttribute('gap')),
    ['Écoutez', 'Lisez', 'Écrivez', 'Parlez']);
  assert.notEqual(table.getAttribute('bank'), 'none', 'the chips help a learner alone at home');
});

test('every self-check in the classroom-verbs deck carries its answer', () => {
  const questions = [...classeDoc.querySelectorAll('cosy-test-question')];
  assert.equal(questions.length, 7);
  for (const question of questions) {
    const correct = [...question.querySelectorAll('cosy-test-item')]
      .filter((item) => item.getAttribute('correct') === 'true');
    assert.equal(correct.length, 1, question.querySelector('cosy-test-question-text').textContent);
  }
});

// Homework 4 follows lesson 4 and drills the possessives on the lesson's own family words. The trap
// is « mon amie »: a feminine noun starting with a vowel still takes « mon », and the n is heard.
const POSS = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-possessifs-mon-ma-mes.xml');
const possSource = readFileSync(POSS, 'utf8');
const possDoc = parse(possSource);

test('the possessive deck is a homework deck that follows lesson 3', () => {
  assert.equal(possDoc.documentElement.getAttribute('id'), 'fr-a1-w1-hw-possessifs-mon-ma-mes');
  assert.equal(possDoc.documentElement.getAttribute('homework-order'), '3');
  const list = [...possDoc.querySelectorAll('cosy-slide')];
  assert.ok(list.length >= 6, `${list.length} slides`);
  for (const slide of list) assert.equal(slide.getAttribute('homework'), 'true');
});

test('the possessive deck sorts nine nouns into mon, ma and mes', () => {
  const boxes = [...possDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['mon', 'ma', 'mes']);
  const items = [...possDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 9);
  const masculine = ['père', 'frère', 'fils', 'chien'];
  const plural = ['parents'];
  for (const item of items) {
    const word = item.textContent.trim();
    const expected = plural.includes(word) ? '2' : masculine.includes(word) ? '0' : '1';
    assert.equal(item.getAttribute('box'), expected, `${word} goes to box ${expected}`);
  }
});

test('the possessive deck transcribes seven phrases and warns about mon amie', () => {
  const rows = [...possDoc.querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 7);
  const gaps = rows.map((row) => row.querySelector('cosy-table-cell[gap]').getAttribute('gap'));
  assert.deepEqual(gaps, ['[mɔ̃ pɛʁ]', '[ma mɛʁ]', '[mɔ̃ fʁɛʁ]', '[ma sœʁ]', '[ma famij]',
                          '[mɛ paʁɑ̃]', '[mɔ̃n ami]']);
  assert.match(possSource, /mon amie/);
  assert.match(possSource, /ma amie/);
});

// Homework 3 follows lesson 3 and puts the ten numbers to work: the additions are written in words,
// so the learner has to read « trois + quatre » before answering « sept ».
const NUMBERS = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w1-hw-nombres-prix-age.xml');
const numbersDoc = parse(readFileSync(NUMBERS, 'utf8'));

test('the numbers deck is a homework deck that follows lesson 4', () => {
  assert.equal(numbersDoc.documentElement.getAttribute('homework-order'), '4');
  const list = [...numbersDoc.querySelectorAll('cosy-slide')];
  assert.ok(list.length >= 5, `${list.length} slides`);
  for (const slide of list) assert.equal(slide.getAttribute('homework'), 'true');
});

test('the numbers deck writes the sums in words and answers in words', () => {
  const tables = [...numbersDoc.querySelectorAll('cosy-table')];
  const sums = tables[0];
  const rows = [...sums.querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 8);
  const answers = rows.map((row) => {
    const cells = [...row.querySelectorAll('cosy-table-cell')];
    return [cells[0].textContent.trim(), cells[1].getAttribute('gap'), cells[2].textContent.trim()];
  });
  assert.deepEqual(answers[0], ['un + un', 'deux', '2']);
  assert.deepEqual(answers[7], ['quatre + cinq', 'neuf', '9']);
  for (const [sum, result, digit] of answers) {
    assert.ok(!/\d/.test(sum), `${sum} should be written in words`);
    assert.equal(result.length > 0, true);
    assert.ok(digit.length === 1);
  }
});

test('the numbers deck pronounces the four traps', () => {
  const pron = [...numbersDoc.querySelectorAll('cosy-table')][1];
  const gaps = [...pron.querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(gaps, ['[dø]', '[tʁwa]', '[sis]', '[ɥit]']);
});

// Week 2 homework follows the two week 2 lessons. The jobs deck carries the two French rules an
// English speaker does not expect: no article after « être », and four feminine endings rather than
// one. The workplace deck separates « à » (the place you go to) from « dans » (inside the building)
// and « en ligne », which takes no article and no preposition at all.
const METIERS = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w2-hw-metiers-feminin.xml');
const TRAVAIL = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w2-hw-travail-a-dans-en-ligne.xml');
const metiersDoc = parse(readFileSync(METIERS, 'utf8'));
const travailDoc = parse(readFileSync(TRAVAIL, 'utf8'));

test('the week 2 decks are homework, ordered after the week 1 decks', () => {
  assert.equal(metiersDoc.documentElement.getAttribute('homework-order'), '1');
  assert.equal(travailDoc.documentElement.getAttribute('homework-order'), '2');
  for (const doc of [metiersDoc, travailDoc]) {
    const list = [...doc.querySelectorAll('cosy-slide')];
    assert.ok(list.length >= 5);
    for (const slide of list) assert.equal(slide.getAttribute('homework'), 'true');
  }
});

test('the jobs deck sorts the feminines by ending, not by job', () => {
  const boxes = [...metiersDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['-euse', '-ière', '-rice']);
  const items = [...metiersDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 6);
  const expected = { chanteuse: '0', vendeuse: '0', serveuse: '0', 'cuisinière': '1', 'infirmière': '1', actrice: '2' };
  for (const item of items) {
    const word = item.textContent.trim();
    assert.equal(item.getAttribute('box'), expected[word], `${word} goes to box ${expected[word]}`);
  }
});

test('the jobs deck pairs all eight trades with their feminine', () => {
  const table = metiersDoc.querySelector('cosy-table');
  const rows = [...table.querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 8);
  const gaps = rows.map((row) => row.querySelector('cosy-table-cell[gap]').getAttribute('gap'));
  assert.deepEqual(gaps, ['chanteuse', 'vendeuse', 'serveuse', 'cuisinière', 'infirmière',
                          'actrice', 'professeure', 'médecin']);
});

test('the workplace deck sorts the three frames', () => {
  const boxes = [...travailDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['à …', 'dans un …', 'en ligne']);
  const items = [...travailDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 7);
  const expected = { 'l’université': '0', 'le café': '0', 'la caserne': '0',
                     'l’hôpital': '1', 'le bureau': '1', 'le magasin': '1', 'en ligne': '2' };
  for (const item of items) {
    const word = item.textContent.trim();
    assert.equal(item.getAttribute('box'), expected[word], `${word} goes to box ${expected[word]}`);
  }
});

test('the workplace deck asks for the frame of six sentences', () => {
  const tables = [...travailDoc.querySelectorAll('cosy-table')];
  const gaps = [...tables[0].querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(gaps, ['à', 'dans', 'en', 'dans', 'dans', 'à']);
});

// Week 3 homework: the reflexive pronoun and the clock, then the three verbs of leisure. Both decks
// sort a decision the learner has to make rather than a vocabulary list.
const ROUTINE = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w3-hw-routine-pronominaux-heure.xml');
const LOISIRS = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w3-hw-loisirs-aimer-jouer-faire.xml');
const routineDoc = parse(readFileSync(ROUTINE, 'utf8'));
const loisirsDoc = parse(readFileSync(LOISIRS, 'utf8'));

test('the routine deck separates reflexive verbs from the rest', () => {
  const boxes = [...routineDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['pronominal', 'pas de pronom']);
  const items = [...routineDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 6);
  for (const item of items) {
    const verb = item.textContent.trim();
    const expected = verb.startsWith('se ') ? '0' : '1';
    assert.equal(item.getAttribute('box'), expected, verb);
  }
});

test('the routine deck conjugates se lever and reads four clock times', () => {
  const tables = [...routineDoc.querySelectorAll('cosy-table')];
  const forms = [...tables[0].querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(forms, ['me lève', 'te lèves', 'se lève', 'nous levons', 'vous levez', 'se lèvent']);
  const times = [...tables[1].querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(times, ['sept heures', 'sept heures et demie', 'huit heures et quart',
                           'dix heures moins le quart']);
});

test('the leisure deck separates pleasure from ability', () => {
  const boxes = [...loisirsDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['j’aime', 'je sais']);
  const items = [...loisirsDoc.querySelectorAll('cosy-sort-item')];
  assert.equal(items.length, 6);
  for (const item of items) {
    const sentence = item.textContent.trim();
    const expected = sentence.startsWith('J’aime') ? '0' : '1';
    assert.equal(item.getAttribute('box'), expected, sentence);
  }
});

test('the leisure deck keeps the contractions au, aux and du', () => {
  const table = loisirsDoc.querySelector('cosy-table');
  const gaps = [...table.querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(gaps, ['nager', 'nager', 'au football', 'du sport', 'aux jeux vidéo', 'de la photo']);
  for (const gap of gaps) assert.ok(!/ à le | de le /.test(gap), `${gap} keeps a split article`);
});

// The last two week 3 decks: the article and the adjective agreement, then the prepositions that place
// a piece of furniture. Every quiz option set must be distinct — a repeated option is a question that
// answers itself.
const LOGEMENT = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w3-hw-logement-il-y-a-accord.xml');
const MEUBLES = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w3-hw-meubles-sur-sous-a-cote.xml');
const logementDoc = parse(readFileSync(LOGEMENT, 'utf8'));
const meublesDoc = parse(readFileSync(MEUBLES, 'utf8'));

test('the housing deck asks for un, une, des and pas de', () => {
  const table = logementDoc.querySelector('cosy-table');
  const gaps = [...table.querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(gaps, ['un', 'une', 'des', 'de', 'une … un']);
});

test('the furniture deck asks for the five prepositions', () => {
  const gaps = [...meublesDoc.querySelectorAll('cosy-table')][0];
  const answers = [...gaps.querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(answers, ['sur', 'sous', 'à côté de', 'dans', 'en face de']);
});

test('no quiz in any homework deck repeats an option', () => {
  const decks = ['fr-a1-w1-hw-phonetique-ou-u', 'fr-a1-w1-hw-elision-e-muet',
                 'fr-a1-w1-hw-nombres-prix-age', 'fr-a1-w1-hw-possessifs-mon-ma-mes',
                 'fr-a1-w2-hw-metiers-feminin', 'fr-a1-w2-hw-travail-a-dans-en-ligne',
                 'fr-a1-w3-hw-routine-pronominaux-heure', 'fr-a1-w3-hw-logement-il-y-a-accord',
                 'fr-a1-w3-hw-meubles-sur-sous-a-cote', 'fr-a1-w3-hw-loisirs-aimer-jouer-faire',
                 'fr-a1-w4-hw-heure-lire-et-dire', 'fr-a1-w4-hw-jours-le-lundi-ou-lundi',
                 'fr-a1-w4-hw-saisons-mois-et-date',
     'fr-a1-w4-hw-meteo-il-fait-ou-il-pleut',
     'fr-a1-w5-hw-vetements-couleurs-et-porter',
     'fr-a1-w5-hw-nourriture-partitifs-et-negation'];
  for (const name of decks) {
    const doc = parse(readFileSync(join(ROOT, 'lessons', 'general-french-a1', `${name}.xml`), 'utf8'));
    const tests = [...doc.querySelectorAll('cosy-test')];
    assert.ok(tests.length >= 2, `${name}: ${tests.length} tests`);
    for (const item of tests) {
      const prompt = item.textContent.trim().slice(0, 40);
      const options = [...item.querySelectorAll('cosy-test-option')].map((node) => node.textContent.trim());
      assert.equal(new Set(options).size, options.length,
                   `${name}: repeated option in « ${prompt} » — ${options.join(' / ')}`);
    }
  }
});

// Week 4 homework reads the clock. The two directions matter: before the half hour French adds
// (« sept heures et quart »), after it French subtracts from the next hour (« huit heures moins le
// quart »), and the sort makes the learner choose before they see the table.
const HEURE = join(ROOT, 'lessons', 'general-french-a1', 'fr-a1-w4-hw-heure-lire-et-dire.xml');
const heureDoc = parse(readFileSync(HEURE, 'utf8'));

test('the clock deck sorts the times before and after the half hour', () => {
  const boxes = [...heureDoc.querySelectorAll('cosy-sort-box')];
  assert.deepEqual(boxes.map((box) => box.getAttribute('label')), ['avant la demie', 'après la demie']);
  const items = [...heureDoc.querySelectorAll('cosy-sort-item')].map((node) => node.textContent.trim());
  assert.deepEqual(items, ['7 h 10', '7 h 20', '7 h 30', '7 h 40', '7 h 50', '8 h 55']);
  const boxesOf = [...heureDoc.querySelectorAll('cosy-sort-item')].map((node) => node.getAttribute('box'));
  assert.deepEqual(boxesOf, ['0', '0', '0', '1', '1', '1']);
});

test('the clock deck reads seven times in words', () => {
  const table = heureDoc.querySelector('cosy-table');
  const gaps = [...table.querySelectorAll('cosy-table-cell[gap]')].map((cell) => cell.getAttribute('gap'));
  assert.deepEqual(gaps, ['sept heures', 'sept heures et quart', 'sept heures et demie',
                          'huit heures moins le quart', 'huit heures', 'midi', 'minuit']);
  for (const gap of gaps) assert.ok(!/^\d/.test(gap), `${gap} is written in digits`);
});

test('the clock deck puts each hour next to a routine verb', () => {
  const tables = [...heureDoc.querySelectorAll('cosy-table')];
  const rows = [...tables[1].querySelectorAll('cosy-table-row')];
  assert.equal(rows.length, 6);
  const verbs = rows.map((row) => row.querySelector('cosy-table-cell').textContent.trim());
  assert.deepEqual(verbs, ['je me réveille', 'je prends le petit-déjeuner', 'je vais au travail',
                           'je déjeune', 'je rentre à la maison', 'je me couche']);
});
