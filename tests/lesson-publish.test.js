'use strict';

// A deck published from the catalog is a row, not a file: publish_lesson_draft writes the staff copy
// and the learner body, and get_published_lesson is how a learner's page finds it before the
// repository file. These tests drive the real resolver with a client double, so the order of the
// lookups is what is under test, not the wording of the source.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const resolver = require('../shared/js/lesson-resolver.js');

const PUBLISHED = '<cosy-lesson id="en-a1-w1-l1"><cosy-slide id="s1" title="Published"><cosy-text>Hi</cosy-text></cosy-slide></cosy-lesson>';
const DRAFT = '<cosy-lesson id="en-a1-w1-l1"><cosy-slide id="s1" title="Draft"></cosy-slide></cosy-lesson>';

function fakeClient(behaviour) {
  const calls = { rpc: [], from: [] };
  return {
    calls,
    rpc(name, args) {
      calls.rpc.push({ name, args });
      if (name === 'get_published_lesson') return behaviour.published;
      if (name === 'publish_lesson_draft') return behaviour.publish || { data: { lesson_id: args.p_lesson_id }, error: null };
      return { data: null, error: { message: 'unknown function' } };
    },
    from(table) {
      calls.from.push(table);
      const row = behaviour.tables && behaviour.tables[table];
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle() { return Promise.resolve(row ? { data: row, error: null } : { data: null, error: null }); }
      };
    }
  };
}

test('a learner gets the published deck, not the repository file', async () => {
  const client = fakeClient({ published: { data: PUBLISHED, error: null } });
  const body = await resolver.loadLessonContent(client, 'lessons/general-english-a1/en-a1-w1-l1-hello.xml', 'student');
  assert.equal(body, PUBLISHED);
  assert.equal(client.calls.rpc[0].name, 'get_published_lesson');
  assert.deepEqual(client.calls.rpc[0].args, { p_lesson_id: 'lessons/general-english-a1/en-a1-w1-l1-hello.xml' });
  assert.deepEqual(client.calls.from, [], 'the tables are not read once a published body answers');
});

test('nothing published falls through to the stored student body, then to the file', async () => {
  const stored = fakeClient({
    published: { data: null, error: null },
    tables: { lesson_student_content: { body: DRAFT } }
  });
  assert.equal(
    await resolver.loadLessonContent(stored, 'lessons/x/lesson.xml', 'student'),
    DRAFT
  );

  const nothing = fakeClient({ published: { data: null, error: null } });
  const fetched = [];
  global.fetch = async (url) => {
    fetched.push(url);
    return { ok: true, text: async () => '<cosy-lesson id="file"/>' };
  };
  try {
    assert.equal(
      await resolver.loadLessonContent(nothing, 'lessons/x/lesson.xml', 'student'),
      '<cosy-lesson id="file"/>'
    );
    assert.deepEqual(fetched, ['lessons/x/lesson.xml']);
  } finally {
    delete global.fetch;
  }
});

test('an error from the published lookup is not fatal', async () => {
  const client = fakeClient({
    published: { data: null, error: { message: 'function does not exist' } },
    tables: { lesson_student_content: { body: DRAFT } }
  });
  assert.equal(await resolver.loadLessonContent(client, 'lessons/x/lesson.xml', 'student'), DRAFT);
});

test('staff read the authoring copy and never the learner one', async () => {
  const client = fakeClient({ published: { data: PUBLISHED, error: null }, tables: { lesson_content: { xml_content: DRAFT } } });
  const body = await resolver.loadLessonContent(client, 'lessons/x/lesson.xml', 'teacher');
  assert.equal(body, DRAFT);
  assert.deepEqual(client.calls.rpc, [], 'the published-body lookup is a student path');
});

test('publishing sends the body and its two labels, and refuses an empty one', async () => {
  const client = fakeClient({ published: { data: null, error: null } });
  global.window = global.window || {};
  const before = global.CosyAuth;
  global.CosyAuth = { client };
  try {
    await global.CosyLessons.publishLesson({
      lesson_id: 'lessons/general-english-a1/en-a1-w1-l1-hello.xml',
      body: PUBLISHED,
      language: 'en',
      level: 'A1'
    });
    assert.equal(client.calls.rpc[0].name, 'publish_lesson_draft');
    assert.deepEqual(client.calls.rpc[0].args, {
      p_lesson_id: 'lessons/general-english-a1/en-a1-w1-l1-hello.xml',
      p_body: PUBLISHED,
      p_language: 'en',
      p_level: 'A1'
    });

    await assert.rejects(
      () => global.CosyLessons.publishLesson({ lesson_id: 'lessons/x/lesson.xml', body: '' }),
      /Missing required lesson data/
    );
    assert.equal(client.calls.rpc.length, 1, 'an empty body never reaches the server');
  } finally {
    global.CosyAuth = before;
  }
});

test('the migration gates publishing on the author check and writes both copies', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261222000000_publish_catalog_lesson.sql'), 'utf8');
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.publish_lesson_draft/);
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /can_author_lessons_for_user/);
  assert.match(sql, /INSERT INTO public\.lesson_content/);
  assert.match(sql, /INSERT INTO public\.student_lesson_content/);
  assert.match(sql, /<cosy-teacher-notes/, 'a body carrying teacher notes is refused');
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.publish_lesson_draft\(TEXT, TEXT, TEXT, TEXT\) TO authenticated/);
  assert.doesNotMatch(sql, /GRANT (INSERT|UPDATE|DELETE).*student_lesson_content/, 'the table itself stays read-only');

  const guard = fs.readFileSync(path.join(ROOT, 'scripts/check-workspace-schema.js'), 'utf8');
  assert.match(guard, /'publish_lesson_draft'/);
  assert.match(guard, /'get_published_lesson'/);
});
