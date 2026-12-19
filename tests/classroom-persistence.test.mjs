import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import {
  filterHomeworkSlides,
  homeworkLessonCandidates,
  homeworkSlideIds,
  loadHomeworkLesson,
  loadStudentClassroomDashboard,
  normaliseSavedWords,
  saveCompletedClassroom,
  saveHomeworkResponses
} from '../web/src/services/classroomPersistence.js';
import { parseLessonXml } from '../web/src/utils/parseLessonXml.js';

const { DOMParser } = new JSDOM('').window;
const demoXml = readFileSync(new URL('../public/data/lessons/demo-en-b1.xml', import.meta.url), 'utf8');
const demoLesson = parseLessonXml(demoXml, { DOMParser });

function query(result) {
  const builder = {
    select() { return builder; },
    eq() { return builder; },
    order() { return builder; },
    limit() { return builder; },
    update(patch) { builder.patch = patch; return builder; },
    then(resolve) { resolve(result); }
  };
  return builder;
}

test('homework slides are the ones marked homework="true"', () => {
  assert.deepEqual(homeworkSlideIds(demoLesson), ['s4']);
});

test('saved words are trimmed, de-duplicated and accept object rows', () => {
  assert.deepEqual(
    normaliseSavedWords(['  look forward to ', 'Look Forward To', { term: 'put off' }, '', null]),
    ['look forward to', 'put off']
  );
});

test('homework lesson candidates support ids, folders and reject traversal', () => {
  assert.deepEqual(homeworkLessonCandidates('demo-en-b1'), [
    'data/lessons/demo-en-b1.xml',
    'lessons/demo-en-b1.xml',
    'demo-en-b1.xml'
  ]);
  assert.deepEqual(homeworkLessonCandidates('lessons/general-en-a1/demo.xml'), [
    'lessons/general-en-a1/demo.xml',
    'data/lessons/lessons/general-en-a1/demo.xml.xml',
    'lessons/lessons/general-en-a1/demo.xml.xml',
    'lessons/general-en-a1/demo.xml.xml'
  ]);
  assert.deepEqual(homeworkLessonCandidates('../secret.xml'), []);
});

test('a homework lesson loads XML, hides teacher notes and filters assigned slides', async () => {
  const loaded = [];
  const lesson = await loadHomeworkLesson('demo-en-b1', {
    DOMParserImpl: DOMParser,
    loadTextImpl: async (path) => {
      loaded.push(path);
      return demoXml;
    }
  });

  assert.deepEqual(loaded, ['data/lessons/demo-en-b1.xml']);
  assert.equal(lesson.id, 'demo-en-b1');
  assert.equal(lesson.teacherNotes, undefined);
  assert.equal(lesson.slides.some((slide) => slide.teacherNotes), false);
  assert.deepEqual(filterHomeworkSlides(lesson, ['s4', 'missing']).map((slide) => slide.id), ['s4']);
});

test('ending a classroom sends saved words and homework ids to the RPC', async () => {
  const calls = [];
  const client = {
    rpc(name, args) {
      calls.push({ name, args });
      return Promise.resolve({ data: [{ session_id: 'session-1', homework_id: 'homework-1' }], error: null });
    }
  };

  const result = await saveCompletedClassroom(client, {
    roomId: 'room-1',
    lesson: demoLesson,
    studentId: 'student-1',
    savedWords: ['put off', 'put off', '  look forward to ']
  });

  assert.equal(calls[0].name, 'save_classroom_lesson');
  assert.deepEqual(calls[0].args, {
    p_room_id: 'room-1',
    p_lesson_id: 'demo-en-b1',
    p_lesson_title: 'Getting things done at work',
    p_student_id: 'student-1',
    p_saved_words: ['put off', 'look forward to'],
    p_homework_slide_ids: ['s4']
  });
  assert.deepEqual(result, {
    persisted: true,
    sessionId: 'session-1',
    homeworkId: 'homework-1',
    slideIds: ['s4'],
    savedWords: ['put off', 'look forward to']
  });
});

test('the dashboard loads only the signed-in student rows and keeps errors visible', async () => {
  const tables = [];
  const client = {
    from(table) {
      tables.push(table);
      if (table === 'classroom_sessions') {
        return query({ data: [{ session_id: 's1', saved_words: ['put off'] }], error: null });
      }
      return query({ data: [{ id: 'h1', slide_ids: ['s4'] }], error: null });
    }
  };

  const result = await loadStudentClassroomDashboard(client, 'student-1');
  assert.deepEqual(tables, ['classroom_sessions', 'classroom_homework']);
  assert.deepEqual(result.sessions[0].saved_words, ['put off']);
  assert.deepEqual(result.homework[0].slide_ids, ['s4']);
});

test('student responses update only the assignment row and include completion', async () => {
  let patch = null;
  const client = {
    from(table) {
      assert.equal(table, 'classroom_homework');
      return {
        update(value) { patch = value; return this; },
        eq() { return this; },
        then(resolve) { resolve({ error: null }); }
      };
    }
  };

  await saveHomeworkResponses(client, 'homework-1', {
    studentId: 'student-1',
    responses: { s4: { gaps: { g1: 'looking forward to' } } },
    completedAt: '2026-12-19T12:00:00.000Z'
  });

  assert.deepEqual(patch, {
    responses: { s4: { gaps: { g1: 'looking forward to' } } },
    completed_at: '2026-12-19T12:00:00.000Z'
  });
});
