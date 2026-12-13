'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'homework.html'), 'utf8');
const MODEL = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'homework-model.js'), 'utf8');
const RENDER = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'homework-render.js'), 'utf8');
const PAGE = fs.readFileSync(path.join(ROOT, 'shared', 'js', 'homework-page.js'), 'utf8');

const deck = {
  id: 'en-b2-budget',
  title: 'A Budget You Can Defend',
  level: 'B2',
  language: 'en',
  unit: 'Unit 15. Money and markets',
  canDo: 'I can defend a budget to someone who shares it.',
  homework: 'Write ten lines using dependent prepositions.',
  links: {
    vocabulary: ['budget', 'rent', 'afford'],
    grammar: [{ topic_id: 'dependent-prepositions', manual_url: 'https://example.test/grammar' }],
    phonetics: 'The preposition is unstressed.'
  },
  slides: [
    { title: 'Vocabulary', stage: 'input', elements: [{ type: 'blockquote', content: 'budget\nrent\nafford' }, { type: 'instruction', content: 'Every household budget is an argument.' }] },
    { title: 'Grammar', stage: 'grammar', elements: [{ type: 'test', content: "Complete: 'There is no evidence ___ the claim.'", options: ['for', 'of', 'to'] }] },
    { title: 'Reading', stage: 'reading-listening', elements: [{ type: 'blockquote', content: 'Every household budget is an argument. There is no evidence for the claim that a budget is only arithmetic.' }, { type: 'test', content: 'What is a budget?', options: ['An argument', 'A list'] }] },
    { title: 'Errors', stage: 'adaptation', elements: [{ type: 'blockquote', content: '❌ an increase of demand → ✅ an increase in demand' }] },
    { title: 'Practice', stage: 'freer-practice', elements: [{ type: 'blockquote', content: 'Success criteria:\n- I can defend a budget.' }] }
  ]
};

function chain(result, table, writes, queries) {
  const filters = [];
  const query = {
    select() { return query; },
    eq(field, value) { filters.push([field, value]); return query; },
    like() { return query; },
    neq() { return query; },
    order() { return query; },
    limit() { return query; },
    maybeSingle() {
      queries.push({ table, filters: filters.slice() });
      return Promise.resolve(result);
    },
    upsert(payload) { writes.push({ table, payload }); return Promise.resolve({ error: null }); },
    update(payload) { writes.push({ table, payload }); return query; },
    then(resolve, reject) {
      queries.push({ table, filters: filters.slice() });
      return Promise.resolve(result).then(resolve, reject);
    }
  };
  return query;
}

function makeClient(writes, options, queries) {
  return {
    from(table) {
      if (table === 'homework_assignments') {
        return chain({
          data: options.assignments || (options.assignment ? [options.assignment] : []),
          error: options.assignmentError || null
        }, table, writes, queries);
      }
      return chain({
        data: options.submissions || [],
        error: options.submissionError || null
      }, table, writes, queries);
    },
    storage: {
      from() {
        return { createSignedUrl: async () => ({ data: { signedUrl: 'https://example.test/audio.webm' }, error: null }) };
      }
    }
  };
}

function makeDom(url, options = {}) {
  const writes = [];
  const queries = [];
  const dom = new JSDOM(HTML, { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  window.eval(MODEL);
  window.eval(RENDER);
  window.eval(PAGE);
  window.CosyI18n = {
    ready: Promise.resolve(),
    t: (key) => key,
    recompute: async () => {},
    formatDate: () => '3 Dec'
  };
  window.CosyLangSwitcher = { mount: () => null };
  window.CosyUI = { toast: () => {} };
  window.CosyLessons = { loadLessonContent: async () => JSON.stringify(deck) };
  window.fetch = async () => ({
    ok: true,
    json: async () => ({
      sequence: [
        { id: 'en-b2-budget', lessonNumber: 108, title: 'A Budget You Can Defend', unit: 'Unit 15. Money and markets', lessonFile: 'lessons/general-english-b2/en-b2-budget.json' }
      ]
    })
  });
  window.CosyAuth = {
    client: makeClient(writes, options, queries),
    FULL_MANIFEST: [{ id: 'general-en-b2', title: 'General English B2', level: 'b2', lang: 'en', track: 'General' }],
    activeEnrollments: [{ enrollment_id: 'e1', course_id: 'general-en-b2', title: 'General English B2', cefr: 'B2', language: 'en', course_type: 'General' }],
    requireRole: async () => ({
      user: { id: options.userId || 'u1' },
      profile: { id: options.userId || 'u1', role: options.role || 'student' }
    }),
    canAccessCourseId: () => true,
    isCourseAccessible: () => true
  };
  return { dom, window, document: window.document, writes, queries };
}

test('the page init renders one lesson with the five sections', async () => {
  const { window, document } = makeDom('https://example.test/homework.html?course=general-en-b2&lesson=en-b2-budget');
  await window.CosyHomeworkPage.init();
  const root = document.getElementById('hw-root');
  assert.match(root.textContent, /A Budget You Can Defend/);
  assert.ok(root.querySelector('#hw-speaking'));
  assert.ok(root.querySelector('#hw-writing'));
  assert.ok(root.querySelector('#hw-listening'));
  assert.ok(root.querySelector('#hw-grammar'));
  assert.ok(root.querySelector('#hw-vocabulary'));
  assert.ok(root.querySelector('[data-hw-action="submit"]'));
  assert.ok(root.querySelector('[data-hw-action="record-start"]'));
});

test('the course route renders the lesson list and status', async () => {
  const { window, document } = makeDom('https://example.test/homework.html?course=general-en-b2');
  await window.CosyHomeworkPage.init();
  const root = document.getElementById('hw-root');
  assert.match(root.textContent, /Unit 15. Money and markets/);
  assert.match(root.textContent, /A Budget You Can Defend/);
  assert.ok(root.querySelector('a[href*="lesson=en-b2-budget"]'));
});

test('the inbox route renders the active enrollment as a course card', async () => {
  const { window, document } = makeDom('https://example.test/homework.html');
  await window.CosyHomeworkPage.init();
  const root = document.getElementById('hw-root');
  assert.match(root.textContent, /General English B2/);
  assert.ok(root.querySelector('a[href*="course=general-en-b2"]'));
});

test('a homework route opens the selected assignment rather than another assignment for that lesson', async () => {
  const { window, document, queries } = makeDom(
    'https://example.test/homework.html?course=general-en-b2&lesson=en-b2-budget&homework=hw-2',
    {
      assignments: [
        { homework_id: 'hw-1', course_id: 'general-en-b2', lesson_id: 'en-b2-budget', title: 'Older assignment', status: 'assigned' },
        { homework_id: 'hw-2', course_id: 'general-en-b2', lesson_id: 'en-b2-budget', title: 'Selected assignment', status: 'assigned' }
      ]
    }
  );
  await window.CosyHomeworkPage.init();

  assert.equal(window.__cosyHomeworkState.homeworkId, 'hw-2');
  assert.equal(window.__cosyHomeworkState.assignment.homework_id, 'hw-2');
  assert.match(document.getElementById('hw-root').textContent, /Selected assignment/);
  assert.doesNotMatch(document.getElementById('hw-root').textContent, /Older assignment/);
  assert.ok(queries.flatMap(query => query.filters).some(([field, value]) => field === 'homework_id' && value === 'hw-2'));
});

test('a teacher sees linked student homework as a read-only, scoped view', async () => {
  const targetStudentId = 'student-1';
  const { window, document, queries } = makeDom(
    `https://example.test/homework.html?course=general-en-b2&lesson=en-b2-budget&enrollment=e1&student=${targetStudentId}`,
    {
      role: 'teacher',
      userId: 'teacher-1',
      assignments: [
        {
          homework_id: 'other-course',
          course_id: 'general-fr-b2',
          enrollment_id: 'e1',
          title: 'Different course assignment',
          instructions: 'Do not show this.',
          status: 'submitted'
        },
        {
          homework_id: 'other-enrollment',
          course_id: 'general-en-b2',
          enrollment_id: 'e2',
          title: 'Different enrollment assignment',
          instructions: 'Do not show this either.',
          status: 'submitted'
        },
        {
          homework_id: 'hw-1',
          course_id: 'general-en-b2',
          enrollment_id: 'e1',
          title: 'Review the budget argument',
          instructions: 'Read the text and answer the questions.',
          status: 'submitted'
        }
      ],
      submissions: [
        { course_id: 'general-en-b2', enrollment_id: 'e1', field_key: 'homework:writing', text_content: JSON.stringify({ main: 'A saved student response.' }) },
        { course_id: 'general-en-b2', enrollment_id: 'e1', field_key: 'homework:progress', text_content: JSON.stringify({ status: 'submitted' }) },
        { course_id: 'general-fr-b2', enrollment_id: 'e1', field_key: 'homework:writing', text_content: JSON.stringify({ main: 'A response from another course.' }) },
        { course_id: 'general-en-b2', enrollment_id: 'e2', field_key: 'homework:writing', text_content: JSON.stringify({ main: 'A response from another enrollment.' }) }
      ]
    }
  );
  await window.CosyHomeworkPage.init();

  const state = window.__cosyHomeworkState;
  assert.equal(state.preview, true);
  assert.equal(state.previewStudentId, targetStudentId);
  assert.equal(state.studentId, targetStudentId);
  assert.equal(state.assignment.homework_id, 'hw-1');
  assert.match(document.getElementById('hw-root').textContent, /Review the budget argument/);
  assert.match(document.getElementById('hw-root').textContent, /Read the text and answer the questions/);
  assert.match(document.getElementById('hw-root').textContent, /A saved student response/);
  assert.doesNotMatch(document.getElementById('hw-root').textContent, /Different course assignment|Different enrollment assignment|another course|another enrollment/);
  assert.match(document.getElementById('hw-root').textContent, /homework\.studentReadOnly/);
  assert.equal(document.querySelector('[data-hw-action="submit"]'), null);
  assert.equal(document.querySelector('[data-hw-action="save-draft"]'), null);
  const studentFilters = queries.flatMap((query) => query.filters)
    .filter(([field]) => field === 'student_id');
  assert.ok(studentFilters.length > 0);
  assert.ok(studentFilters.every(([, value]) => value === targetStudentId));
});

test('the teacher course view ignores homework from a different enrollment', async () => {
  const { window, document } = makeDom(
    'https://example.test/homework.html?course=general-en-b2&enrollment=e1&student=student-1',
    {
      role: 'teacher',
      userId: 'teacher-1',
      submissions: [
        {
          course_id: 'general-en-b2',
          enrollment_id: 'e2',
          lesson_id: 'en-b2-budget',
          field_key: 'homework:progress',
          text_content: JSON.stringify({ status: 'submitted' })
        }
      ],
      assignments: [
        {
          course_id: 'general-en-b2',
          enrollment_id: 'e2',
          lesson_id: 'en-b2-budget',
          status: 'submitted'
        }
      ]
    }
  );
  await window.CosyHomeworkPage.init();

  assert.ok(document.querySelector('.hw-status--not_started'));
  assert.doesNotMatch(document.getElementById('hw-root').textContent, /homework\.submitted/);
});

test('student-specific teacher view shows a load error instead of a blank preview', async () => {
  const { window, document } = makeDom(
    'https://example.test/homework.html?course=general-en-b2&lesson=en-b2-budget&student=student-1',
    {
      role: 'teacher',
      userId: 'teacher-1',
      submissionError: { message: 'permission denied' }
    }
  );
  await window.CosyHomeworkPage.init();

  assert.match(document.getElementById('hw-root').textContent, /homework\.studentDataError/);
  assert.match(document.getElementById('hw-root').innerHTML, /role="alert"/);
});


test('submitting stores one row per homework section and marks the page submitted', async () => {
  const { window, document, writes } = makeDom('https://example.test/homework.html?course=general-en-b2&lesson=en-b2-budget');
  await window.CosyHomeworkPage.init();
  window.__cosyHomeworkState.answers.writing.main = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty';
  window.__cosyHomeworkState.answers.grammar['grammar-1'] = 'for';
  document.querySelector('[data-hw-action="submit"]').click();
  await new Promise((resolve) => setTimeout(resolve, 30));
  const fields = writes.filter((write) => write.table === 'lesson_submissions').map((write) => write.payload.field_key);
  assert.deepEqual(fields.sort(), [
    'homework:grammar',
    'homework:listening',
    'homework:progress',
    'homework:speaking',
    'homework:vocabulary',
    'homework:writing'
  ]);
  assert.equal(window.__cosyHomeworkState.status, 'submitted');
});
