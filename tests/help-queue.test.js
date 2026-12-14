'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

global.window = {};
require('../shared/js/help-queue.js');
const { WAITING_MS, pendingRequests, summarise, load } = global.window.CosyHelpQueue;

const NOW = new Date('2026-12-14T12:00:00Z').getTime();
const MINUTE = 60 * 1000;

const request = (overrides = {}) => Object.assign({
  help_id: 'h1',
  student_id: 's1',
  student_name: 'Ada',
  status: 'pending',
  message: 'What does "dès que" mean?',
  requested_at: new Date(NOW - 30 * 1000).toISOString()
}, overrides);

test('only pending requests count', () => {
  const rows = [
    request({ help_id: 'h1' }),
    request({ help_id: 'h2', status: 'acknowledged', acknowledged_at: new Date(NOW).toISOString() }),
    request({ help_id: 'h3', status: 'resolved' })
  ];
  assert.deepEqual(pendingRequests(rows).map(row => row.help_id), ['h1']);
  assert.equal(summarise(rows, NOW).count, 1);
});

test('a request without a status counts until it is acknowledged', () => {
  const open = request({ status: undefined });
  const taken = request({ status: undefined, acknowledged_at: new Date(NOW).toISOString() });
  assert.equal(pendingRequests([open, taken]).length, 1);
});

test('nothing waiting is quiet, not urgent', () => {
  const summary = summarise([], NOW);
  assert.equal(summary.count, 0);
  assert.equal(summary.overdue, false);
  assert.equal(summary.waitingMs, 0);
});

test('a hand up for a moment is waiting but not urgent', () => {
  const summary = summarise([request({ requested_at: new Date(NOW - MINUTE).toISOString() })], NOW);
  assert.equal(summary.count, 1);
  assert.equal(summary.overdue, false);
  assert.equal(summary.waitingMs, MINUTE);
});

test('the oldest hand decides urgency, not the newest', () => {
  const summary = summarise([
    request({ help_id: 'h1', requested_at: new Date(NOW - 5 * MINUTE).toISOString() }),
    request({ help_id: 'h2', requested_at: new Date(NOW - 10 * 1000).toISOString() })
  ], NOW);
  assert.equal(summary.count, 2);
  assert.equal(summary.overdue, true);
  assert.equal(summary.waitingMs, 5 * MINUTE);
});

test('exactly at the threshold counts as urgent', () => {
  const summary = summarise([request({ requested_at: new Date(NOW - WAITING_MS).toISOString() })], NOW);
  assert.equal(summary.overdue, true);
});

test('load reads the rooms it may see, then each room once', async () => {
  const calls = [];
  const client = {
    async rpc(name, params) {
      calls.push([name, params]);
      if (name === 'list_live_rooms') {
        return {
          data: [
            { session_id: 'a', room_id: 'cosy-a', lesson_title: 'Greetings' },
            { session_id: 'b', room_id: 'cosy-b', lesson_title: 'Past tense' }
          ],
          error: null
        };
      }
      if (params.p_session_id === 'a') {
        return { data: [request({ student_name: 'Ada', requested_at: new Date(NOW - 4 * MINUTE).toISOString() })], error: null };
      }
      return { data: [request({ help_id: 'h9', student_id: 's9', student_name: 'Bo', status: 'resolved' })], error: null };
    }
  };

  const summary = await load(client, { now: NOW });
  assert.deepEqual(calls.map(call => call[0]), ['list_live_rooms', 'list_session_help_requests', 'list_session_help_requests']);
  assert.equal(summary.count, 1);
  assert.equal(summary.overdue, true);
  assert.equal(summary.rooms, 2);
  assert.deepEqual(summary.requests.map(row => [row.studentName, row.roomId, row.lesson]), [['Ada', 'cosy-a', 'Greetings']]);
});

test('a room that fails to answer does not hide the others', async () => {
  const client = {
    async rpc(name, params) {
      if (name === 'list_live_rooms') {
        return { data: [{ session_id: 'a' }, { session_id: 'b' }], error: null };
      }
      if (params.p_session_id === 'a') throw new Error('offline');
      return { data: [request()], error: null };
    }
  };
  const summary = await load(client, { now: NOW });
  assert.equal(summary.count, 1);
});

test('no rooms is an empty, quiet answer', async () => {
  const client = { async rpc() { return { data: [], error: null }; } };
  const summary = await load(client, { now: NOW });
  assert.equal(summary.count, 0);
  assert.equal(summary.rooms, 0);
});

test('a failing room list is reported, not swallowed', async () => {
  const client = { async rpc() { return { data: null, error: new Error('not signed in') }; } };
  await assert.rejects(() => load(client, { now: NOW }), /not signed in/);
});

test('no client is an error the caller can catch', async () => {
  await assert.rejects(() => load(null, { now: NOW }), /unavailable/);
});
