'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {
  setInterval,
  clearInterval
};
require('../shared/js/classroom-presence.js');
const { create } = global.window.CosyClassroomPresence;
const ROOT = path.join(__dirname, '..');

test('host presence records room metadata, heartbeats, and leaves', async () => {
  const calls = [];
  let intervalCallback;
  const tracker = create({
    client: {
      async rpc(name, args) {
        calls.push({ name, args });
        return { data: name === 'start_classroom_session' ? 'session-1' : null, error: null };
      }
    },
    intervalMs: 12000,
    setInterval(callback, delay) {
      intervalCallback = callback;
      assert.equal(delay, 12000);
      return 1;
    },
    clearInterval() {}
  });

  assert.equal(await tracker.startHost('cosy-room-1', {
    courseId: 'general-it-b1',
    lessonId: 'lessons/general-italian-b1/lesson.json',
    lessonTitle: 'A story',
    provider: 'jitsi'
  }), 'session-1');
  await intervalCallback();
  await tracker.leave();

  assert.deepEqual(calls, [
    {
      name: 'start_classroom_session',
      args: {
        p_room_id: 'cosy-room-1',
        p_course_id: 'general-it-b1',
        p_lesson_id: 'lessons/general-italian-b1/lesson.json',
        p_lesson_title: 'A story',
        p_provider: 'jitsi',
        p_max_participants: 10
      }
    },
    { name: 'heartbeat_classroom_session', args: { p_session_id: 'session-1' } },
    { name: 'leave_classroom_session', args: { p_session_id: 'session-1' } }
  ]);
});

test('participant presence joins, refreshes and leaves the server session', async () => {
  const calls = [];
  const tracker = create({
    client: {
      async rpc(name, args) {
        calls.push({ name, args });
        return { data: 'session-2', error: null };
      }
    },
    setInterval: () => 1,
    clearInterval() {}
  });

  await tracker.join('cosy-room-2', 'student');
  await tracker.heartbeat();
  await tracker.leave();

  assert.deepEqual(calls.map(call => call.name), [
    'join_classroom_session',
    'heartbeat_classroom_session',
    'leave_classroom_session'
  ]);
  assert.deepEqual(calls[0].args, { p_room_id: 'cosy-room-2', p_role: 'student' });
});

test('RPC and invalid session responses are surfaced to callers', async () => {
  const tracker = create({
    client: {
      async rpc() {
        return { data: null, error: new Error('permission denied') };
      }
    }
  });
  await assert.rejects(tracker.startHost('cosy-room-3'), /permission denied/);

  const invalidResponseTracker = create({
    client: { async rpc() { return { data: null, error: null }; } }
  });
  await assert.rejects(invalidResponseTracker.join('cosy-room-3'), /did not return a classroom session id/);
});

test('heartbeat failures are reported without stopping future retries', async () => {
  const errors = [];
  let intervalCallback;
  let heartbeats = 0;
  const tracker = create({
    client: {
      async rpc(name) {
        if (name === 'start_classroom_session') return { data: 'session-4', error: null };
        if (name === 'heartbeat_classroom_session' && heartbeats++ === 0) {
          return { data: null, error: new Error('network unavailable') };
        }
        return { data: null, error: null };
      }
    },
    onError: (action, error) => errors.push({ action, message: error.message }),
    setInterval(callback) {
      intervalCallback = callback;
      return 1;
    },
    clearInterval() {}
  });

  await tracker.startHost('cosy-room-4');
  await intervalCallback();
  await intervalCallback();

  assert.deepEqual(errors, [{ action: 'heartbeat', message: 'network unavailable' }]);
  await tracker.leave();
});

test('a late start response is immediately left after page shutdown', async () => {
  let resolveStart;
  const calls = [];
  const tracker = create({
    client: {
      rpc(name, args) {
        calls.push({ name, args });
        if (name === 'start_classroom_session') {
          return new Promise(resolve => { resolveStart = resolve; });
        }
        return Promise.resolve({ data: null, error: null });
      }
    },
    setInterval() {
      assert.fail('a closed page must not start a heartbeat timer');
    }
  });

  const starting = tracker.startHost('cosy-room-5');
  await tracker.leave();
  resolveStart({ data: 'session-5', error: null });
  assert.equal(await starting, 'session-5');
  assert.deepEqual(calls.map(call => call.name), [
    'start_classroom_session',
    'leave_classroom_session'
  ]);
});

test('classroom lifecycle calls presence RPCs and warns on tracking failures', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  const module = fs.readFileSync(path.join(ROOT, 'shared/js/classroom-presence.js'), 'utf8');
  assert.match(html, /shared\/js\/classroom-presence\.js/);
  assert.match(module, /start_classroom_session/);
  assert.match(module, /join_classroom_session/);
  assert.match(html, /registerClassroomHostPresence\(\)\s*\.then\(\(\) => loadPendingHelpRequests\(\)\)\s*\.catch/);
  assert.match(html, /registerClassroomParticipantPresence\(\)\.catch/);
  assert.match(html, /pagehide/);
  assert.match(html, /classroom\.presenceWarning/);
  assert.match(html, /await initHost\(\)/);
  assert.match(html, /target-room-input'\)\.value = urlRoom;\s*joinRoomFromInput\(\)/);
});

test('all shipped classroom locales have a presence warning', () => {
  for (const language of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${language}.json`), 'utf8'));
    assert.ok(dictionary['classroom.presenceWarning'], `${language} warning exists`);
  }
});
