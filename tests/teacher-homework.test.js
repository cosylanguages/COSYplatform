'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><body></body>');
global.window = dom.window;
global.document = dom.window.document;

dom.window.HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};
dom.window.HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open');
  this.dispatchEvent(new dom.window.Event('close'));
};
dom.window.CosyI18n = {
  t(key, params = {}) {
    if (key === 'teacher.homework.saveError') return `Could not assign: ${params.error}`;
    return key;
  }
};

require('../shared/js/teacher-homework.js');
const { buildAssignmentPayload, createAssignment } = dom.window.CosyTeacherHomework;

test('assignment payload preserves enrollment scope and optional fields', () => {
  const payload = buildAssignmentPayload({
    studentId: 'student-1',
    enrollmentId: 'enrollment-1',
    courseId: 'general-it-b1',
    lessonId: 'it-b1-lesson-1'
  }, {
    title: '  Review past tenses  ',
    instructions: '  Complete the practice.  ',
    skill: 'reading',
    dueAt: ''
  });

  assert.deepEqual(payload, {
    student_id: 'student-1',
    enrollment_id: 'enrollment-1',
    course_id: 'general-it-b1',
    lesson_id: 'it-b1-lesson-1',
    title: 'Review past tenses',
    instructions: 'Complete the practice.',
    skill: 'reading',
    due_at: null
  });
});

test('assignment payload requires the student, course, lesson, and non-empty title', () => {
  const valid = { studentId: 'student-1', courseId: 'general-it-b1', lessonId: 'lesson-1' };
  for (const details of [
    { ...valid, studentId: '' },
    { ...valid, courseId: '' },
    { ...valid, lessonId: '' },
    valid
  ]) {
    const fields = details === valid ? { title: '  ' } : { title: 'Review' };
    assert.throws(
      () => buildAssignmentPayload(details, fields),
      /Student, course, lesson, and assignment title are required/
    );
  }
});

test('assignment payload rejects unsupported skills and invalid due dates', () => {
  const details = { studentId: 'student-1', courseId: 'general-it-b1', lessonId: 'lesson-1' };
  assert.throws(
    () => buildAssignmentPayload(details, { title: 'Review', skill: 'conversation' }),
    /Assignment skill is not supported/
  );
  assert.throws(
    () => buildAssignmentPayload(details, { title: 'Review', dueAt: 'not-a-date' }),
    /Assignment due date is invalid/
  );
});

test('teacher assignment and skill labels exist in every shipped locale', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const keys = [
    'homework.reading',
    'teacher.homework.assign',
    'teacher.homework.forStudent',
    'teacher.homework.titleLabel',
    'teacher.homework.instructionsLabel',
    'teacher.homework.skillLabel',
    'teacher.homework.anySkill',
    'teacher.homework.dueDateLabel',
    'teacher.homework.cancel',
    'teacher.homework.save',
    'teacher.homework.saved',
    'teacher.homework.saveError'
  ];
  for (const locale of ['en', 'fr', 'it', 'el', 'ru']) {
    const messages = JSON.parse(fs.readFileSync(
      path.join(__dirname, '..', 'shared', 'i18n', `${locale}.json`),
      'utf8'
    ));
    for (const key of keys) assert.ok(messages[key], `${locale} is missing ${key}`);
  }
});

test('assignment creation writes through the authenticated client and returns the saved row', async () => {
  let inserted;
  const row = { homework_id: 'homework-1', title: 'Review' };
  const client = {
    from(table) {
      assert.equal(table, 'homework_assignments');
      return {
        insert(payload) {
          inserted = payload;
          return this;
        },
        select() {
          return this;
        },
        single() {
          return Promise.resolve({ data: row, error: null });
        }
      };
    }
  };

  const result = await createAssignment(client, {
    studentId: 'student-1',
    courseId: 'general-it-b1',
    lessonId: 'it-b1-lesson-1'
  }, { title: 'Review' });

  assert.equal(result, row);
  assert.equal(inserted.student_id, 'student-1');
  assert.equal(inserted.course_id, 'general-it-b1');
  assert.equal(Object.hasOwn(inserted, 'teacher_id'), false);
});

test('database insert errors remain visible in the assignment dialog', async () => {
  dom.window.CosyAuth = {
    client: {
      from() {
        return {
          insert() {
            return this;
          },
          select() {
            return this;
          },
          single() {
            return Promise.resolve({ data: null, error: { message: 'permission denied' } });
          }
        };
      }
    }
  };
  document.body.innerHTML = `
    <button type="button" data-teacher-homework-assign
      data-student-id="student-1" data-student-name="Mina"
      data-course-id="general-it-b1" data-course-title="Italian B1"
      data-lesson-id="it-b1-lesson-1" data-lesson-title="Past tenses"></button>`;

  document.body.querySelector('button').click();
  const dialog = document.querySelector('dialog');
  assert.ok(dialog);
  dialog.querySelector('[name="title"]').value = 'Review';
  dialog.querySelector('form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setImmediate(resolve));

  const error = dialog.querySelector('[role="alert"]');
  assert.equal(error.hidden, false);
  assert.match(error.textContent, /permission denied/);
});
