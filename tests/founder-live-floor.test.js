'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

global.window = {};
require('../shared/js/founder-live-floor.js');
const { elapsedLabel, normaliseRoom, renderSummary, render, mount } = global.window.CosyFounderLiveFloor;

const ROOT = path.join(__dirname, '..');
const NOW = new Date('2026-12-04T16:40:00Z').getTime();

test('live-room rows are normalised and elapsed time is bounded', () => {
  const room = normaliseRoom({
    session_id: 's1',
    room_id: 'room-a',
    host_name: 'Giulia',
    course_title: 'Italian B1',
    language: 'it',
    cefr: 'b1',
    lesson_title: 'Raccontare un episodio',
    started_at: new Date(NOW - 24 * 60 * 1000).toISOString(),
    participant_count: 4,
    teacher_count: 1,
    student_count: 3,
    observer_count: 0,
    max_participants: 10
  });

  assert.equal(room.roomId, 'room-a');
  assert.equal(room.participantCount, 4);
  assert.equal(elapsedLabel(room.startedAt, NOW), '24m');
  assert.equal(elapsedLabel(new Date(NOW - 90 * 60 * 1000).toISOString(), NOW), '1h 30m');
});

test('live-room summary totals rooms hosts and people', () => {
  const summary = renderSummary([
    normaliseRoom({ room_id: 'r1', host_name: 'Giulia', participant_count: 3 }),
    normaliseRoom({ room_id: 'r2', host_name: 'Marco', participant_count: 2 }),
    normaliseRoom({ room_id: 'r3', host_name: 'Giulia', participant_count: 1 })
  ]);
  assert.deepEqual(summary, { rooms: 3, hosts: 2, participants: 6 });
});

test('live-floor render names live rooms and participants without exposing a join link', () => {
  const html = render([{
    session_id: 's1',
    room_id: 'room-a',
    host_name: 'Giulia',
    course_title: 'Italian B1',
    language: 'it',
    cefr: 'b1',
    lesson_title: 'Raccontare un episodio',
    started_at: new Date(NOW - 12 * 60 * 1000).toISOString(),
    participant_count: 4,
    teacher_count: 1,
    student_count: 3,
    max_participants: 10
  }], { now: NOW });

  assert.match(html, /Live classrooms/);
  assert.match(html, /Raccontare un episodio/);
  assert.match(html, /Giulia/);
  assert.match(html, /4\/10/);
  assert.match(html, /3 students · 1 teachers/);
  assert.match(html, /founder-live-floor__room/);
  assert.doesNotMatch(html, /classroom\.html\?room=room-a/);
  assert.doesNotMatch(html, /Observe →/);
});

test('empty live floor is positive and mount unhides the container', () => {
  const html = render([], { now: NOW });
  assert.match(html, /No live rooms/);

  const container = { hidden: true, innerHTML: '' };
  mount({ container, rooms: [], now: NOW });
  assert.equal(container.hidden, false);
  assert.match(container.innerHTML, /No live rooms/);
});

test('founder.html wires the live RPC and prototype stylesheet', () => {
  const html = fs.readFileSync(path.join(ROOT, 'founder.html'), 'utf8');
  assert.match(html, /shared\/js\/founder-live-floor\.js/);
  assert.match(html, /shared\/css\/founder-live-floor\.css/);
  assert.match(html, /id="founder-live-floor"/);
  assert.match(html, /client\.rpc\('list_live_rooms'\)/);
  assert.match(html, /setInterval\(refreshFounderLiveFloor, 60000\)/);
  assert.match(html, /const FOUNDER_LIVE_FLOOR_ENABLED/);
});
