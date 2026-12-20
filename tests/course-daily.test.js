const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const core = require('../shared/js/course-daily-core.js');

const PRACTICE = path.join(__dirname, '../../COSYpractice/data/daily');
if (!fs.existsSync(PRACTICE)) {
  // The bank lives in the sibling practice repo. Absent, this file used to throw on load and read
  // as a broken test; an environment gap is a skip, and CI (which clones the repo) still runs it.
  test('course daily challenges need the COSYpractice checkout', { skip: 'COSYpractice is not on this machine' }, () => {});
  return;
}

const bank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/en/course-challenges.json'), 'utf8'));
const speaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/en/speaking.json'), 'utf8'));
const writing = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/en/writing.json'), 'utf8'));
const frBank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/fr/course-challenges.json'), 'utf8'));
const frSpeaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/fr/speaking.json'), 'utf8'));
const frWriting = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/fr/writing.json'), 'utf8'));
const ruBank = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/daily/ru/course-challenges.json'), 'utf8'));
const ruSpeaking = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/ru/speaking.json'), 'utf8'));
const ruWriting = JSON.parse(fs.readFileSync(path.join(__dirname, '../../COSYpractice/data/daily/ru/writing.json'), 'utf8'));

function select(overrides = {}) {
  return core.selectDailyChallenges({
    lang: 'en',
    level: 'b1',
    course: 'general',
    date: '2026-12-02',
    speaking,
    writing,
    courseBank: bank,
    history: [],
    ...overrides
  });
}

function selectFr(overrides = {}) {
  return core.selectDailyChallenges({
    lang: 'fr',
    level: 'b1',
    course: 'general',
    date: '2026-12-02',
    speaking: frSpeaking,
    writing: frWriting,
    courseBank: frBank,
    history: [],
    ...overrides
  });
}

function selectRu(overrides = {}) {
  return core.selectDailyChallenges({
    lang: 'ru',
    level: 'b1',
    course: 'general',
    date: '2026-12-02',
    speaking: ruSpeaking,
    writing: ruWriting,
    courseBank: ruBank,
    history: [],
    ...overrides
  });
}

test('course aliases normalize to the canonical course type', () => {
  assert.equal(core.normalizeCourseType('Exam Preparation'), 'exam');
  assert.equal(core.normalizeCourseType('exam_preparation'), 'exam');
  assert.equal(core.normalizeCourseType('Business English'), 'professional');
  assert.equal(core.normalizeCourseType('travelling'), 'travelling');
});

test('level bands map course levels to the four dashboard bands', () => {
  assert.equal(core.levelToBand('A1'), 'a1');
  assert.equal(core.levelToBand('A1'), 'a1');
  assert.equal(core.levelToBand('A2'), 'a2');
  assert.equal(core.levelToBand('B1'), 'b1-b2');
  assert.equal(core.levelToBand('B2-C1'), 'b1-b2');
  assert.equal(core.levelToBand('C2'), 'c1-c2');
});

test('general course gets one speaking and one writing challenge', () => {
  const result = select({ course: 'general', level: 'b1' });
  assert.equal(result.challenges.length, 2);
  assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'writing']);
  assert.equal(new Set(result.challenges.map((card) => card.id)).size, 2);
});

test('exam course keeps exam speaking and writing cards', () => {
  const result = select({ course: 'exam', level: 'b2' });
  assert.equal(result.challenges.length, 2);
  assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'writing']);
  assert.ok(result.challenges.every((card) => card.course === 'exam'));
});

test('spoken course gets two distinct speaking challenges', () => {
  const result = select({ course: 'spoken', level: 'a2' });
  assert.equal(result.challenges.length, 2);
  assert.ok(result.challenges.every((card) => card.skill === 'speaking'));
  assert.deepEqual(result.challenges.map((card) => card.focus), ['fluency', 'interaction']);
});

test('remaining course types get course-appropriate challenge pairs', () => {
  const expected = {
    cinema: ['speaking', 'writing'],
    discussion: ['speaking', 'speaking'],
    pronunciation: ['speaking', 'speaking'],
    grammar: ['writing', 'speaking'],
    vocabulary: ['speaking', 'writing'],
    'phrasal-verbs': ['speaking', 'writing']
  };
  for (const [course, skills] of Object.entries(expected)) {
    const result = select({ course, level: 'b1' });
    assert.equal(result.challenges.length, 2, `${course} should get two challenges`);
    assert.deepEqual(result.challenges.map((card) => card.skill), skills, course);
    assert.equal(new Set(result.challenges.map((card) => card.id)).size, 2, `${course} should not repeat a card`);
  }
});

test('travelling course gets a role-play and an issue-resolution challenge', () => {
  const result = select({ course: 'travelling', level: 'a2' });
  assert.equal(result.challenges.length, 2);
  assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'issue']);
});

test('relocation course gets a role-play and an issue-resolution challenge', () => {
  const result = select({ course: 'relocation', level: 'b1' });
  assert.equal(result.challenges.length, 2);
  assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'issue']);
});

test('professional course filters speaking and writing by vertical', () => {
  const result = select({ course: 'professional', level: 'c1', vertical: 'legal' });
  assert.equal(result.challenges.length, 2);
  assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'writing']);
  assert.ok(result.challenges.every((card) => card.vertical === 'legal'));
});

test('professional course supports the existing marketing and career verticals', () => {
  for (const vertical of ['marketing', 'career']) {
    const result = select({ course: 'professional', level: 'b1', vertical });
    assert.equal(result.challenges.length, 2);
    assert.ok(result.challenges.every((card) => card.vertical === vertical));
  }
});

test('selection is deterministic for the same product and date', () => {
  const first = select({ course: 'travelling', level: 'a2' });
  const second = select({ course: 'travelling', level: 'a2' });
  assert.deepEqual(first.challenges.map((card) => card.id), second.challenges.map((card) => card.id));
});

test('recent history is avoided when another card exists', () => {
  const first = select({ course: 'general', level: 'b1' });
  const history = first.challenges.map((card) => ({ date: '2026-12-01', id: card.id }));
  const second = select({ course: 'general', level: 'b1', history });
  assert.notDeepEqual(second.challenges.map((card) => card.id), first.challenges.map((card) => card.id));
});

test('selection key separates professional verticals', () => {
  assert.notEqual(
    core.selectionKey('en', 'b1', 'professional', 'it'),
    core.selectionKey('en', 'b1', 'professional', 'legal')
  );
});

test('course challenge bank is complete and internally consistent', () => {
  assert.ok(Array.isArray(bank.cards));
  const ids = new Set();
  for (const card of bank.cards) {
    assert.ok(card.id, 'card id');
    assert.ok(!ids.has(card.id), `duplicate id: ${card.id}`);
    ids.add(card.id);
    assert.ok(['speaking', 'writing', 'issue'].includes(card.skill), `bad skill: ${card.id}`);
    assert.ok(['a1', 'a2', 'b1-b2', 'c1-c2'].includes(card.level), `bad level: ${card.id}`);
    assert.ok(card.title && card.prompt, `missing copy: ${card.id}`);
    if (card.course === 'professional') {
      assert.ok(card.vertical, `professional card needs a vertical: ${card.id}`);
    }
    if (card.skill === 'writing') {
      assert.ok(card.minutes > 0, `writing card needs minutes: ${card.id}`);
      assert.ok(card.word_min > 0 && card.word_max >= card.word_min, `writing card needs a word range: ${card.id}`);
    } else {
      assert.ok(card.seconds > 0, `speaking card needs seconds: ${card.id}`);
    }
  }
});

test('every professional vertical has speaking and writing cards for both bands', () => {
  for (const vertical of core.VERTICALS.map((item) => item.id)) {
    for (const level of ['b1-b2', 'c1-c2']) {
      const cards = bank.cards.filter((card) => card.vertical === vertical && card.level === level);
      assert.ok(cards.some((card) => card.skill === 'speaking'), `${vertical}/${level} speaking`);
      assert.ok(cards.some((card) => card.skill === 'writing'), `${vertical}/${level} writing`);
    }
  }
});

test('spoken, travelling and relocation cover every band they are offered at', () => {
  for (const level of ['a1', 'a2', 'b1-b2', 'c1-c2']) {
    const spoken = bank.cards.filter((card) => card.course === 'spoken' && card.level === level);
    assert.equal(spoken.filter((card) => card.focus === 'fluency').length, 1, `spoken/${level} fluency`);
    assert.equal(spoken.filter((card) => card.focus === 'interaction').length, 1, `spoken/${level} interaction`);
  }
  for (const level of ['a1', 'a2', 'b1-b2']) {
    const travelling = bank.cards.filter((card) => card.course === 'travelling' && card.level === level);
    assert.ok(travelling.some((card) => card.skill === 'speaking'), `travelling/${level} speaking`);
    assert.ok(travelling.some((card) => card.skill === 'issue'), `travelling/${level} issue`);
  }
  for (const level of ['a2', 'b1-b2', 'c1-c2']) {
    const relocation = bank.cards.filter((card) => card.course === 'relocation' && card.level === level);
    assert.ok(relocation.some((card) => card.skill === 'speaking'), `relocation/${level} speaking`);
    assert.ok(relocation.some((card) => card.skill === 'issue'), `relocation/${level} issue`);
  }
});

test('French general and exam products still get two French challenges', () => {
  for (const course of ['general', 'exam']) {
    const result = selectFr({ course, level: 'b1' });
    assert.equal(result.challenges.length, 2, `${course} should get two challenges`);
    assert.ok(result.challenges.every((card) => card.id.startsWith('fr:')), `${course} should use French cards`);
  }
});

test('French specialized courses use French cards from the French bank', () => {
  for (const course of ['spoken', 'travelling', 'pronunciation', 'cinema']) {
    const result = selectFr({ course, level: 'b1' });
    assert.equal(result.challenges.length, 2, `${course} should get two challenges`);
    assert.ok(result.challenges.every((card) => card.id.startsWith('fr:')), `${course} should use French cards`);
  }
});

test('French professional verticals cover both bands in French', () => {
  for (const vertical of core.VERTICALS.map((item) => item.id)) {
    for (const level of ['b1', 'c1']) {
      const result = selectFr({ course: 'professional', level, vertical });
      assert.equal(result.challenges.length, 2, `${vertical}/${level}`);
      assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'writing']);
      assert.ok(result.challenges.every((card) => card.vertical === vertical));
      assert.ok(result.challenges.every((card) => card.id.startsWith('fr:')));
    }
  }
});

test('French bank is complete and internally consistent', () => {
  assert.equal(frBank.language, 'fr');
  assert.equal(frBank.cards.length, 48);
  const ids = new Set();
  for (const card of frBank.cards) {
    assert.ok(card.id.startsWith('fr:'), `French id prefix: ${card.id}`);
    assert.ok(!ids.has(card.id), `duplicate id: ${card.id}`);
    ids.add(card.id);
    assert.ok(['speaking', 'writing', 'issue'].includes(card.skill), `bad skill: ${card.id}`);
    assert.ok(['a1', 'a2', 'b1-b2', 'c1-c2'].includes(card.level), `bad level: ${card.id}`);
    assert.ok(card.title && card.prompt, `missing copy: ${card.id}`);
    if (card.course === 'professional') {
      assert.ok(card.vertical, `professional card needs a vertical: ${card.id}`);
    }
    if (card.skill === 'writing') {
      assert.ok(card.minutes > 0, `writing card needs minutes: ${card.id}`);
      assert.ok(card.word_min > 0 && card.word_max >= card.word_min, `writing card needs a word range: ${card.id}`);
    } else {
      assert.ok(card.seconds > 0, `speaking card needs seconds: ${card.id}`);
    }
  }
});

test('a bank for another language is ignored for a French product', () => {
  const result = selectFr({ course: 'cinema', level: 'b1', courseBank: bank });
  assert.ok(result.challenges.every((card) => !card.id.startsWith('en:')));
});

test('Russian general products still get two Russian challenges', () => {
  const result = selectRu({ course: 'general', level: 'b1' });
  assert.equal(result.challenges.length, 2);
  assert.ok(result.challenges.every((card) => card.id.startsWith('ru:')));
});

test('Russian specialized courses use Russian cards from the Russian bank', () => {
  for (const course of ['spoken', 'cinema']) {
    const result = selectRu({ course, level: 'b1' });
    assert.equal(result.challenges.length, 2, `${course} should get two challenges`);
    assert.ok(result.challenges.every((card) => card.id.startsWith('ru:')), `${course} should use Russian cards`);
  }
  const spoken = selectRu({ course: 'spoken', level: 'b1' });
  assert.deepEqual(spoken.challenges.map((card) => card.skill), ['speaking', 'speaking']);
  const cinema = selectRu({ course: 'cinema', level: 'b1' });
  assert.deepEqual(cinema.challenges.map((card) => card.skill), ['speaking', 'writing']);
});

test('Russian pronunciation covers every offered band', () => {
  for (const level of ['a1', 'a2', 'b1', 'c1']) {
    const result = selectRu({ course: 'pronunciation', level });
    assert.equal(result.challenges.length, 2, `pronunciation/${level}`);
    assert.deepEqual(result.challenges.map((card) => card.skill), ['speaking', 'speaking']);
    assert.deepEqual(result.challenges.map((card) => card.focus), ['sound', 'shadowing']);
    assert.ok(result.challenges.every((card) => card.id.startsWith('ru:')));
  }
});

test('Russian bank is complete and internally consistent', () => {
  assert.equal(ruBank.language, 'ru');
  assert.equal(ruBank.cards.length, 12);
  const ids = new Set();
  for (const card of ruBank.cards) {
    assert.ok(card.id.startsWith('ru:'), `Russian id prefix: ${card.id}`);
    assert.ok(!ids.has(card.id), `duplicate id: ${card.id}`);
    ids.add(card.id);
    assert.ok(['speaking', 'writing', 'issue'].includes(card.skill), `bad skill: ${card.id}`);
    assert.ok(['a1', 'a2', 'b1-b2', 'c1-c2'].includes(card.level), `bad level: ${card.id}`);
    assert.ok(card.title && card.prompt, `missing copy: ${card.id}`);
    if (card.skill === 'writing') {
      assert.ok(card.minutes > 0, `writing card needs minutes: ${card.id}`);
      assert.ok(card.word_min > 0 && card.word_max >= card.word_min, `writing card needs a word range: ${card.id}`);
    } else {
      assert.ok(card.seconds > 0, `speaking card needs seconds: ${card.id}`);
    }
  }
});

test('a bank for another language is ignored for a Russian product', () => {
  const result = selectRu({ course: 'cinema', level: 'b1', courseBank: bank });
  assert.ok(result.challenges.every((card) => !card.id.startsWith('en:')));
});
