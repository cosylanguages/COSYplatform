'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const model = require('../shared/js/homework-model.js');
global.CosyHomeworkModel = model;
global.CosyHomeworkRender = require('../shared/js/homework-render.js');
const page = require('../shared/js/homework-page.js');

const deck = {
  id: 'en-b2-budget',
  title: 'A Budget You Can Defend',
  level: 'B2',
  language: 'en',
  unit: 'Unit 15. Money and markets',
  canDo: 'I can defend a budget to someone who shares it.',
  homework: 'Write ten lines using dependent prepositions.',
  links: {
    vocabulary: ['budget', 'rent', 'afford', 'priority', 'household', 'bill'],
    grammar: [{ topic_id: 'dependent-prepositions', manual_url: 'https://example.test/dependent-prepositions.html' }],
    phonetics: 'The preposition is unstressed: responsible for, dependent on.'
  },
  slides: [
    {
      title: 'Core vocabulary',
      stage: 'input',
      elements: [
        { type: 'blockquote', content: 'budget\nrent\nafford\npriority\nhousehold\nbill' },
        { type: 'instruction', content: 'Every household budget is an argument that has been settled quietly.' }
      ]
    },
    {
      title: 'Grammar focus and guided practice',
      stage: 'grammar',
      elements: [
        { type: 'instruction', content: 'Grammar focus: Dependent prepositions.' },
        { type: 'test', content: "Complete: 'There is no evidence ___ the claim.'", options: ['for', 'of', 'to'] },
        { type: 'test', content: "Complete: 'We need a solution ___ the backlog.'", options: ['for', 'of', 'to'] }
      ]
    },
    {
      title: 'Reading, listening and comprehension',
      stage: 'reading-listening',
      elements: [
        { type: 'blockquote', content: 'Every household budget is an argument that has been settled quietly. The rent is not negotiable and the money that is left goes to whatever the people in the house agree to want. There is no evidence for the claim that a budget is only arithmetic. A solution to the problem begins with evidence for the claim.' },
        { type: 'test', content: 'What does the text say a budget is?', options: ['An argument that has been settled quietly', 'A list of luxuries'] },
        { type: 'test', content: 'Which is correct?', options: ['a solution to the problem', 'a solution for the problem'] }
      ]
    },
    {
      title: 'Frequent errors and correction',
      stage: 'adaptation',
      elements: [
        { type: 'blockquote', content: '❌ an increase of demand → ✅ an increase in demand\n❌ dependent of one supplier → ✅ dependent on one supplier' }
      ]
    },
    {
      title: 'Freer practice',
      stage: 'freer-practice',
      elements: [
        { type: 'blockquote', content: 'Success criteria:\n- I can pair a noun with in, for, to or of.\n- I can keep the verb and its preposition together.' }
      ]
    }
  ]
};

test('a lesson deck produces all five homework sections', () => {
  const homework = model.buildHomework(deck, { courseId: 'general-en-b2', lessonId: deck.id });
  assert.equal(homework.sections.length, 5);
  assert.deepEqual(homework.sections.map((section) => section.id), ['speaking', 'writing', 'listening', 'grammar', 'vocabulary']);
  assert.equal(homework.lesson.canDo, deck.canDo);
  assert.ok(homework.vocabulary.includes('budget'));
  assert.equal(homework.grammar[0].title, 'Dependent prepositions');
});

test('vocabulary gaps come from sentences in the lesson', () => {
  const homework = model.buildHomework(deck, {});
  const vocabulary = homework.sections.find((section) => section.id === 'vocabulary');
  assert.ok(vocabulary.gaps.length >= 2);
  const budget = vocabulary.gaps.find((gap) => gap.word === 'budget');
  assert.ok(budget);
  assert.match(budget.sentence, /___/);
  assert.equal(budget.answer, 'budget');
  assert.ok(budget.options.includes('budget'));
});

test('grammar answers are inferred when the lesson text holds the phrase', () => {
  const homework = model.buildHomework(deck, {});
  const grammar = homework.sections.find((section) => section.id === 'grammar');
  const evidence = grammar.questions.find((question) => /evidence/.test(question.question));
  const solution = grammar.questions.find((question) => /solution/.test(question.question));
  assert.equal(evidence.answer, 'for');
  assert.equal(solution.answer, 'to');
  assert.equal(grammar.corrections.length, 2);
});

test('listening uses the reading text and the reading questions', () => {
  const homework = model.buildHomework(deck, {});
  const listening = homework.sections.find((section) => section.id === 'listening');
  assert.match(listening.script, /Every household budget/);
  assert.equal(listening.questions.length, 2);
  assert.equal(listening.questions[1].answer, 'a solution to the problem');
});

test('speaking and writing prompts use keys so the page can translate them', () => {
  const homework = model.buildHomework(deck, {});
  const speaking = homework.sections.find((section) => section.id === 'speaking');
  const writing = homework.sections.find((section) => section.id === 'writing');
  assert.equal(speaking.tasks[0].promptKey, 'homework.talkPrompt');
  assert.equal(writing.tasks[0].prompt, deck.homework);
  assert.equal(writing.tasks[0].promptKey, '');
  assert.ok(writing.tasks[0].checklist.some((item) => item.key === 'homework.checklistGrammar'));
});

test('a deck with no vocabulary or grammar still gets five sections', () => {
  const fallback = { id: 'legacy', title: 'Legacy lesson', level: 'A2', language: 'en', slides: [] };
  const homework = model.buildHomework(fallback, {});
  assert.equal(homework.sections.length, 5);
  assert.ok(homework.sections.every((section) => section.tasks.length >= 1));
  assert.equal(homework.sections.find((section) => section.id === 'grammar').questions.length, 0);
  assert.equal(homework.sections.find((section) => section.id === 'vocabulary').gaps.length, 0);
});

test('word count, target words and score are counted from the student answer', () => {
  assert.equal(model.wordCount('one two three'), 3);
  assert.deepEqual(model.usedTargetWords('The budget pays the rent.', ['budget', 'rent', 'bill']), ['budget', 'rent']);
  const questions = [{ id: 'q1', answer: 'a' }, { id: 'q2', answer: null }, { id: 'q3', answer: 'c' }];
  assert.deepEqual(model.scoreAnswers(questions, { q1: 'a', q2: 'x', q3: 'b' }), { correct: 1, answered: 3, total: 2 });
});

function baseState() {
  return {
    role: 'student',
    preview: false,
    courseId: 'general-en-b2',
    enrollmentId: 'e1',
    lessonId: 'en-b2-budget',
    status: 'not_started',
    answers: { speaking: '', writing: {}, listening: {}, grammar: {}, corrections: {}, vocabulary: {}, grammarProduction: '', vocabularyWriting: '' },
    checked: {},
    revealed: {},
    listening: { playing: false, showTranscript: false },
    audio: { state: 'idle' },
    assignment: null
  };
}

test('the page renders the five named sections and the lesson material', () => {
  const homework = model.buildHomework(deck, { courseId: 'general-en-b2', lessonId: deck.id, lessonNumber: 108 });
  const html = page.renderHomework(homework, baseState());
  assert.match(html, /hw-section--speaking/);
  assert.match(html, /hw-section--writing/);
  assert.match(html, /hw-section--listening/);
  assert.match(html, /hw-section--grammar/);
  assert.match(html, /hw-section--vocabulary/);
  assert.match(html, /A Budget You Can Defend/);
  assert.match(html, /Dependent prepositions/);
  assert.match(html, /hw-recorder/);
});

test('the page marks a completed section and escapes lesson text', () => {
  const homework = model.buildHomework({ ...deck, title: 'A <Budget> & "You"' }, {});
  const state = baseState();
  state.answers.writing = { main: 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty' };
  const html = page.renderHomework(homework, state);
  assert.match(html, /A &lt;Budget&gt; &amp; &quot;You&quot;/);
  assert.match(html, /is-done/);
});

test('the inbox renders courses and grouped lessons', () => {
  const courses = [{ id: 'general-en-b2', title: 'General English B2', level: 'B2', language: 'en', track: 'General' }];
  const courseHtml = page.renderInbox({ view: 'courses', courses });
  assert.match(courseHtml, /General English B2/);
  assert.match(courseHtml, /homework.html\?course=general-en-b2/);

  const lessonHtml = page.renderInbox({
    view: 'course',
    courseId: 'general-en-b2',
    course: { id: 'general-en-b2', title: 'General English B2' },
    lessonStatus: { 'en-b2-budget': 'submitted' },
    roadmap: {
      sequence: [
        { id: 'en-b2-budget', lessonNumber: 108, title: 'A Budget You Can Defend', unit: 'Unit 15', lessonFile: 'lessons/general-english-b2/en-b2-budget.json' }
      ]
    }
  });
  assert.match(lessonHtml, /Unit 15/);
  assert.match(lessonHtml, /A Budget You Can Defend/);
  // A label, not the confirmation toast: the row says who is holding the work.
  assert.match(lessonHtml, /With your teacher/);
});


test('homework.html wires the real page, and every role can reach it', () => {
  const root = path.join(__dirname, '..');
  const homework = fs.readFileSync(path.join(root, 'homework.html'), 'utf8');
  assert.match(homework, /shared\/js\/homework-model\.js/);
  assert.match(homework, /shared\/js\/homework-render\.js/);
  assert.match(homework, /shared\/js\/homework-page\.js/);
  assert.match(homework, /shared\/css\/homework\.css/);
  assert.match(homework, /id="hw-root"/);
  assert.match(fs.readFileSync(path.join(root, 'student.html'), 'utf8'), /homework\.html/);
  assert.match(fs.readFileSync(path.join(root, 'teacher.html'), 'utf8'), /homework\.html/);
  // The founder has no homework of their own, so they go through a person's profile.
  assert.match(fs.readFileSync(path.join(root, 'founder.html'), 'utf8'), /profile\.html\?mode=founder/);
  assert.match(fs.readFileSync(path.join(root, 'profile.html'), 'utf8'), /homework\.html/);
});

test('the visual preview loads the real stylesheet and modules', () => {
  const preview = fs.readFileSync(path.join(__dirname, '..', 'prototypes', 'homework-preview.html'), 'utf8');
  assert.match(preview, /shared\/css\/homework\.css/);
  assert.match(preview, /shared\/js\/homework-model\.js/);
  assert.match(preview, /shared\/js\/homework-render\.js/);
  assert.match(preview, /shared\/js\/homework-page\.js/);
  assert.match(preview, /renderHomework/);
});
