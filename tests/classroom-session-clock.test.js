'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

global.window = {};
require('../shared/js/classroom-session-profile.js');
require('../shared/js/classroom-session-clock.js');
const clock = global.window.CosySessionClock;

test('the clock formats and starts from the session profile', () => {
  assert.equal(clock.formatClock(3600), '60:00');
  assert.equal(clock.formatClock(0), '00:00');
  assert.equal(clock.formatClock(65), '01:05');

  const state = clock.createState({ type: 'general', durationMinutes: 60, groupSize: 4 });
  assert.equal(state.totalSeconds, 3600);
  assert.equal(state.remainingSeconds, 3600);
  assert.equal(state.phase, 'ready');
  assert.equal(state.breaks.length, 1);
  assert.equal(state.breaks[0].afterMinutes, 30);

  clock.start(state);
  clock.tick(state, 1);
  assert.equal(state.phase, 'running');
  assert.equal(state.remainingSeconds, 3599);
});

test('pause, break, end break and add minutes behave as a state machine', () => {
  const state = clock.createState({ type: 'general', durationMinutes: 60, groupSize: 4 });
  clock.start(state);
  clock.pause(state);
  clock.tick(state, 30);
  assert.equal(state.phase, 'paused');
  assert.equal(state.remainingSeconds, 3600);

  clock.start(state);
  clock.takeBreak(state);
  assert.equal(state.phase, 'break');
  assert.equal(state.breakRemainingSeconds, 300);
  assert.equal(state.breakIndex, 1);
  clock.tick(state, 300);
  assert.equal(state.phase, 'running');
  assert.equal(state.breakRemainingSeconds, 0);

  clock.addMinutes(state, 5);
  assert.equal(state.totalSeconds, 3900);
  assert.equal(state.remainingSeconds, 3900);
});

test('warnings fire at ten, five and one minute', () => {
  const state = clock.createState({ type: 'general', durationMinutes: 60, groupSize: 2 });
  clock.start(state);
  state.remainingSeconds = 601;
  assert.equal(clock.warningFor(state), '');
  state.remainingSeconds = 600;
  assert.equal(clock.warningFor(state), 'warningTen');
  state.remainingSeconds = 300;
  assert.equal(clock.warningFor(state), 'warningFive');
  state.remainingSeconds = 60;
  assert.equal(clock.warningFor(state), 'warningOne');
});

test('a remote snapshot catches up for time spent in transit', () => {
  const student = clock.createState({ type: 'general', durationMinutes: 60, groupSize: 4 });
  clock.applySnapshot(student, {
    totalSeconds: 3600,
    remainingSeconds: 100,
    phase: 'running',
    breakIndex: 0,
    breakRemainingSeconds: 0,
    breakLabel: '',
    beforeBreakPhase: 'running',
    sentAt: Date.now() - 10000
  });
  assert.equal(student.phase, 'running');
  assert.ok(student.remainingSeconds <= 90 && student.remainingSeconds >= 88);
});

test('the host card broadcasts and the student card mirrors it', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="host"></div><div id="student"></div></body></html>', {
    url: 'https://cosylanguages.test/prototypes/session-clock-preview.html'
  });
  const { window } = dom;
  global.window = window;
  global.document = window.document;
  delete require.cache[require.resolve('../shared/js/classroom-session-profile.js')];
  delete require.cache[require.resolve('../shared/js/classroom-session-clock.js')];
  require('../shared/js/classroom-session-profile.js');
  require('../shared/js/classroom-session-clock.js');

  let packet = null;
  const student = window.CosySessionClock.create({
    mount: document.getElementById('student'),
    host: false,
    type: 'general',
    durationMinutes: 60,
    groupSize: 4
  });
  const host = window.CosySessionClock.create({
    mount: document.getElementById('host'),
    host: true,
    type: 'general',
    durationMinutes: 60,
    groupSize: 4,
    onBroadcast: (payload) => {
      packet = payload;
      student.applyRemote(payload);
    }
  });

  host.element.querySelector('[data-clock="toggle"]').click();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(packet.phase, 'running');
  assert.equal(host.element.querySelector('.cosy-session-clock__phase').textContent, 'In progress');
  assert.equal(student.element.querySelector('.cosy-session-clock__phase').textContent, 'In progress');
  assert.equal(student.element.querySelector('.cosy-session-clock__actions').hidden, true);

  host.takeBreak();
  assert.equal(student.state.phase, 'break');
  assert.match(student.element.querySelector('.cosy-session-clock__time').textContent, /05:00/);

  host.destroy();
  student.destroy();
  dom.window.close();
});

test('the classroom wires the clock by default with ?sessionClock=0 as the off switch', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /get\('sessionClock'\) !== '0'/);
  assert.match(html, /if \(!canControl && !roomId\) return;/);
  assert.match(html, /initSessionClock\(\);/);
  assert.match(html, /function initSessionClock/);
  assert.match(html, /CosySessionClock\.create/);
  assert.match(html, /case 'session-clock'/);
  assert.match(html, /type: 'session-clock'/);
  assert.match(html, /classroom-session-clock\.css/);
  assert.match(html, /classroom-session-clock\.js/);
});

test('the preview page and translations exist', () => {
  const preview = fs.readFileSync(path.join(ROOT, 'prototypes/session-clock-preview.html'), 'utf8');
  assert.match(preview, /CosySessionClock\.create/);
  assert.match(preview, /studentClock\.applyRemote/);
  assert.match(preview, /classroom-session-clock\.css/);
  assert.match(preview, /classroom-session-clock\.js/);

  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    for (const key of [
      'classroom.sessionClockTitle',
      'classroom.sessionClockStart',
      'classroom.sessionClockTakeBreak',
      'classroom.sessionClockNextBreak',
      'classroom.sessionClockWarningOne'
    ]) {
      assert.equal(typeof dictionary[key], 'string', `${lang} has ${key}`);
      assert.ok(dictionary[key].length > 0, `${lang}.${key} is not empty`);
    }
  }
});
