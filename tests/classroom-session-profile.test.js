'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

global.window = {};
require('../shared/js/classroom-session-profile.js');
const { resolve, types } = global.window.CosyClassroomSessionProfile;

test('the five session types are registered', () => {
  assert.deepEqual(types.sort(), ['exam', 'general', 'long-event', 'speaking-club', 'spoken']);
});

test('a 15-minute spoken course is a short lesson with no break', () => {
  const profile = resolve({ type: 'spoken', durationMinutes: 15, groupSize: 1 });
  assert.equal(profile.mode, 'lesson');
  assert.equal(profile.eventMode, false);
  assert.equal(profile.camera, 'optional');
  assert.equal(profile.layout, 'stage-focus');
  assert.deepEqual(profile.breaks, []);
  assert.ok(profile.tools.includes('speaking-turns'));
});

test('a 60-minute general course is camera-on with one break', () => {
  const profile = resolve({ type: 'general', durationMinutes: 60, groupSize: 1 });
  assert.equal(profile.camera, 'on');
  assert.equal(profile.layout, 'side-by-side');
  assert.deepEqual(profile.breaks, [{ afterMinutes: 30, minutes: 5, label: 'Break' }]);
  assert.ok(profile.tools.includes('lesson-stage'));
});

test('a 90-minute general course moves to stage focus and camera on for tasks', () => {
  const profile = resolve({ type: 'general', durationMinutes: 90, groupSize: 6 });
  assert.equal(profile.camera, 'on-for-tasks');
  assert.equal(profile.layout, 'stage-focus');
  assert.deepEqual(profile.breaks, [{ afterMinutes: 45, minutes: 5, label: 'Break' }]);
  assert.equal(profile.grouping, 'group');
});

test('a 60-minute speaking club is event mode, gallery and audio-first', () => {
  const profile = resolve({ type: 'speaking-club', durationMinutes: 60, groupSize: 12 });
  assert.equal(profile.mode, 'event');
  assert.equal(profile.eventMode, true);
  assert.equal(profile.camera, 'audio-first');
  assert.equal(profile.layout, 'gallery');
  assert.deepEqual(profile.breaks, []);
  assert.ok(profile.tools.includes('hand-raise'));
  assert.ok(profile.tools.includes('breakouts'));
});

test('a 120-minute exam course has two breaks and an exam timer', () => {
  const profile = resolve({ type: 'exam', durationMinutes: 120, groupSize: 6 });
  assert.equal(profile.camera, 'on-for-speaking');
  assert.equal(profile.layout, 'stage-focus');
  assert.deepEqual(profile.breaks, [
    { afterMinutes: 40, minutes: 5, label: 'Break' },
    { afterMinutes: 85, minutes: 10, label: 'Break' }
  ]);
  assert.ok(profile.tools.includes('exam-timer'));
});

test('a 180-minute long event breaks every 50 minutes and shares the screen', () => {
  const profile = resolve({ type: 'long-event', durationMinutes: 180, groupSize: 20 });
  assert.equal(profile.eventMode, true);
  assert.equal(profile.camera, 'audio-first');
  assert.equal(profile.layout, 'screen-share');
  assert.deepEqual(profile.breaks, [
    { afterMinutes: 50, minutes: 10, label: 'Break' },
    { afterMinutes: 100, minutes: 10, label: 'Break' },
    { afterMinutes: 150, minutes: 10, label: 'Break' }
  ]);
  assert.ok(profile.tools.includes('moderation'));
});

test('aliases and defaults resolve to a usable profile', () => {
  assert.equal(resolve({ type: 'speakingClub', durationMinutes: 60 }).type, 'speaking-club');
  assert.equal(resolve({ type: 'game-evening', durationMinutes: 120 }).type, 'long-event');
  const fallback = resolve({ type: 'something-else', durationMinutes: 45 });
  assert.equal(fallback.type, 'general');
  assert.equal(fallback.durationMinutes, 45);
  assert.equal(fallback.grouping, 'one-to-one');
  assert.equal(fallback.clock.pauseOnBreak, true);
});

test('group size infers grouping and explicit grouping wins', () => {
  assert.equal(resolve({ type: 'general', durationMinutes: 60, groupSize: 5 }).grouping, 'group');
  assert.equal(resolve({ type: 'general', durationMinutes: 60, grouping: 'one-to-one', groupSize: 5 }).grouping, 'one-to-one');
  assert.equal(resolve({ type: 'general', durationMinutes: 60, grouping: 'group', groupSize: 1 }).grouping, 'group');
});

test('a group lesson plans pairs and caps the room count at five', () => {
  const six = resolve({ type: 'general', durationMinutes: 90, groupSize: 6 });
  assert.deepEqual(six.breakouts, {
    enabled: true,
    rooms: 3,
    maxRooms: 5,
    minRooms: 2,
    allowedRooms: [2, 3, 4, 5],
    maxPerRoom: 2,
    timerMinutes: 10,
    assignment: 'auto',
    returnToMain: true,
    hostControl: true,
    moveBetweenRooms: true,
    reassignOnLeave: true,
    rejoinPolicy: 'main-room'
  });
  assert.ok(six.tools.includes('breakouts'));

  const ten = resolve({ type: 'speaking-club', durationMinutes: 60, groupSize: 10 });
  assert.equal(ten.breakouts.rooms, 5);
  assert.equal(ten.breakouts.maxPerRoom, 2);
  assert.equal(ten.breakouts.timerMinutes, 8);

  const event = resolve({ type: 'long-event', durationMinutes: 180, groupSize: 10 });
  assert.equal(event.breakouts.rooms, 5);
  assert.equal(event.breakouts.maxPerRoom, 2);
  assert.equal(event.breakouts.timerMinutes, 12);
});

test('the group is capped at ten and a 1:1 has no breakout', () => {
  const four = resolve({ type: 'spoken', durationMinutes: 30, groupSize: 4 });
  assert.equal(four.breakouts.enabled, true);
  assert.equal(four.breakouts.rooms, 2);
  assert.equal(four.breakouts.maxPerRoom, 2);
  assert.ok(four.tools.includes('breakouts'));

  const capped = resolve({ type: 'long-event', durationMinutes: 180, groupSize: 20 });
  assert.equal(capped.groupSize, 10);
  assert.equal(capped.breakouts.rooms, 5);

  const one = resolve({ type: 'general', durationMinutes: 60, groupSize: 1 });
  assert.equal(one.breakouts.enabled, false);
  assert.equal(one.breakouts.rooms, 0);
  assert.equal(one.tools.includes('breakouts'), false);
});
