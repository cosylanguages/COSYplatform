'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');

function loadPanel() {
  const dom = new JSDOM('<!doctype html><html><body><div id="mount"></div></body></html>', {
    url: 'https://cosylanguages.test/prototypes/breakout-panel-preview.html'
  });
  global.window = dom.window;
  global.document = dom.window.document;
  delete require.cache[require.resolve('../shared/js/classroom-breakout-panel.js')];
  require('../shared/js/classroom-breakout-panel.js');
  return { dom, panel: dom.window.CosyBreakoutPanel };
}

test('the panel is capped at five rooms and ten people', () => {
  const { dom, panel } = loadPanel();
  const model = panel.createModel({ maxRooms: 9, maxPeople: 20 });
  assert.equal(model.maxRooms, 5);
  assert.equal(model.maxPeople, 10);
  for (let i = 0; i < 5; i += 1) assert.ok(panel.addRoom(model));
  assert.equal(panel.addRoom(model), null);
  dom.window.close();
});

test('a participant is in one room at a time', () => {
  const { dom, panel } = loadPanel();
  const model = panel.createModel();
  const roomA = panel.addRoom(model, 'A');
  const roomB = panel.addRoom(model, 'B');
  model.participants.push({ id: 'p1', displayName: 'Mina' });

  assert.equal(panel.assignParticipant(model, 'p1', roomA.id), true);
  assert.equal(roomA.participants.length, 1);
  assert.equal(panel.moveParticipant(model, 'p1', roomB.id), true);
  assert.equal(roomA.participants.length, 0);
  assert.equal(roomB.participants.length, 1);
  dom.window.close();
});

test('a learner who leaves keeps a held seat and returns to it', () => {
  const { dom, panel } = loadPanel();
  const model = panel.createModel();
  const room = panel.addRoom(model, 'Room 1');
  model.participants.push({ id: 'p1', displayName: 'Mina' });
  panel.assignParticipant(model, 'p1', room.id);

  const seat = panel.holdSeat(model, { id: 'p1', displayName: 'Mina' });
  assert.ok(seat);
  assert.equal(model.heldSeats.length, 1);
  assert.equal(room.participants.length, 0);

  const joined = panel.handleParticipantJoined(model, { id: 'p1', displayName: 'Mina' });
  assert.equal(joined.present, true);
  assert.equal(model.heldSeats.length, 1);
  assert.equal(room.participants.length, 0);

  const result = panel.returnHeldSeat(model, seat.id);
  assert.equal(result.roomId, room.id);
  assert.equal(model.heldSeats.length, 0);
  assert.equal(room.participants.length, 1);
  dom.window.close();
});

test('Jitsi room ids and participants are applied to the model', () => {
  const { dom, panel } = loadPanel();
  const model = panel.createModel();
  panel.applyBreakoutRooms(model, {
    j1: { id: 'jitsi-1', jid: 'room-1@breakout.test', name: 'Room 1' }
  });
  assert.equal(model.rooms.length, 1);
  assert.equal(model.rooms[0].jitsiId, 'jitsi-1');
  assert.equal(model.rooms[0].jid, 'room-1@breakout.test');

  panel.applyRoomsInfo(model, [
    { id: 'main', isMainRoom: true, participants: [{ id: 'teacher', displayName: 'Teacher' }] },
    { id: 'jitsi-1', jid: 'room-1@breakout.test', participants: [{ id: 'p1', displayName: 'Mina' }] }
  ]);
  assert.equal(model.rooms[0].participants.length, 1);
  assert.equal(model.rooms[0].participants[0].displayName, 'Mina');
  assert.equal(model.participants.length, 2);
  dom.window.close();
});

test('the panel moves a learner and sends the Jitsi command', () => {
  const { dom, panel } = loadPanel();
  const commands = [];
  const adapter = {
    executeCommand: (command, ...args) => commands.push([command, ...args]),
    listBreakoutRooms: async () => ({}),
    getRoomsInfo: async () => [
      { id: 'main', isMainRoom: true, participants: [{ id: 'p1', displayName: 'Mina' }] }
    ]
  };
  const instance = panel.create({
    mount: document.getElementById('mount'),
    adapter
  });
  instance.applyBreakoutRooms({ j1: { id: 'jitsi-1', jid: 'room-1@breakout.test', name: 'Room 1' } });
  instance.applyRoomsInfo([
    { id: 'main', isMainRoom: true, participants: [{ id: 'p1', displayName: 'Mina' }] }
  ]);

  const select = instance.element.querySelector('[data-move-select="p1"]');
  select.value = 'room-1';
  instance.element.querySelector('[data-move="p1"]').click();

  assert.deepEqual(commands.at(-1), ['sendParticipantToRoom', 'p1', 'jitsi-1']);
  assert.equal(instance.model.rooms[0].participants.length, 1);

  const seat = instance.handleParticipantLeft({ id: 'p1', displayName: 'Mina' });
  assert.ok(seat);
  assert.equal(instance.model.heldSeats.length, 1);
  assert.equal(instance.model.rooms[0].participants.length, 0);

  instance.handleParticipantJoined({ id: 'p1', displayName: 'Mina' });
  assert.equal(instance.model.heldSeats.length, 1);
  assert.equal(instance.model.heldSeats[0].present, true);
  assert.ok(instance.element.querySelector('[data-return-seat]'), 'rejoin renders the return action');

  instance.returnHeldSeat(instance.model.heldSeats[0].id);
  assert.deepEqual(commands.at(-1), ['sendParticipantToRoom', 'p1', 'jitsi-1']);
  assert.equal(instance.model.heldSeats.length, 0);

  instance.destroy();
  dom.window.close();
});

test('the breakout timer counts down, pauses, resumes, adds a minute and stops', () => {
  const { dom, panel } = loadPanel();
  const events = [];
  const adapter = {
    executeCommand: () => {},
    listBreakoutRooms: async () => ({}),
    getRoomsInfo: async () => []
  };
  const instance = panel.create({
    mount: document.getElementById('mount'),
    adapter,
    onTimerBroadcast: (payload) => events.push(payload)
  });
  instance.addRoom('Room 1');

  instance.element.querySelector('[data-timer-toggle]').click();
  assert.equal(instance.model.timer.phase, 'running');
  assert.equal(instance.model.timer.remainingSeconds, 300);
  assert.equal(events.at(-1).phase, 'running');
  assert.equal(events.at(-1).remainingSeconds, 300);

  instance.tickTimer(60);
  assert.equal(instance.model.timer.remainingSeconds, 240);
  assert.match(instance.element.querySelector('[data-timer-time]').textContent, /04:00/);

  instance.element.querySelector('[data-timer-toggle]').click();
  assert.equal(instance.model.timer.phase, 'paused');
  instance.tickTimer(60);
  assert.equal(instance.model.timer.remainingSeconds, 240);

  instance.element.querySelector('[data-timer-toggle]').click();
  assert.equal(instance.model.timer.phase, 'running');
  instance.element.querySelector('[data-timer-add]').click();
  assert.equal(instance.model.timer.remainingSeconds, 300);

  instance.element.querySelector('[data-timer-stop]').click();
  assert.equal(instance.model.timer.phase, 'stopped');
  assert.equal(events.at(-1).phase, 'stopped');

  instance.destroy();
  dom.window.close();
});

test('bring everyone back closes the rooms and stops the timer', () => {
  const { dom, panel } = loadPanel();
  const commands = [];
  const events = [];
  const adapter = {
    executeCommand: (command, ...args) => commands.push([command, ...args]),
    listBreakoutRooms: async () => ({}),
    getRoomsInfo: async () => []
  };
  const instance = panel.create({
    mount: document.getElementById('mount'),
    adapter,
    onTimerBroadcast: (payload) => events.push(payload)
  });
  instance.addRoom('Room 1');
  instance.startTimer(5);

  instance.element.querySelector('[data-close-all]').click();
  assert.equal(instance.model.timer.phase, 'stopped');
  assert.equal(events.at(-1).phase, 'stopped');
  assert.ok(commands.some(([command]) => command === 'closeBreakoutRoom'));
  assert.equal(instance.model.rooms[0].closed, true);

  instance.destroy();
  dom.window.close();
});

test('the teacher can visit a room and return to the main room', () => {
  const { dom, panel } = loadPanel();
  const commands = [];
  const adapter = {
    executeCommand: (command, ...args) => commands.push([command, ...args]),
    listBreakoutRooms: async () => ({}),
    getRoomsInfo: async () => []
  };
  const instance = panel.create({
    mount: document.getElementById('mount'),
    adapter
  });
  instance.addRoom('Room 1');
  instance.applyBreakoutRooms({ j1: { id: 'jitsi-1', jid: 'room-1@breakout.test', name: 'Room 1' } });

  assert.equal(instance.element.querySelector('[data-main-room]').disabled, true);
  instance.element.querySelector('[data-visit]').click();
  assert.deepEqual(commands.at(-1), ['joinBreakoutRoom', 'jitsi-1']);
  assert.equal(instance.model.teacherRoomId, instance.model.rooms[0].id);
  assert.ok(instance.element.querySelector('[data-room="room-1"]').classList.contains('is-visiting'));

  const main = instance.element.querySelector('[data-main-room]');
  assert.equal(main.disabled, false);
  main.click();
  assert.deepEqual(commands.at(-1), ['joinBreakoutRoom']);
  assert.equal(instance.model.teacherRoomId, '');
  assert.equal(instance.element.querySelector('[data-main-room]').disabled, true);

  instance.destroy();
  dom.window.close();
});

test('closing the room the teacher is visiting returns to the main room first', () => {
  const { dom, panel } = loadPanel();
  const commands = [];
  const adapter = {
    executeCommand: (command, ...args) => commands.push([command, ...args]),
    listBreakoutRooms: async () => ({}),
    getRoomsInfo: async () => []
  };
  const instance = panel.create({
    mount: document.getElementById('mount'),
    adapter
  });
  instance.addRoom('Room 1');
  instance.applyBreakoutRooms({ j1: { id: 'jitsi-1', jid: 'room-1@breakout.test', name: 'Room 1' } });
  instance.element.querySelector('[data-visit]').click();
  instance.element.querySelector('[data-close]').click();

  assert.deepEqual(commands.slice(-2), [['joinBreakoutRoom'], ['closeBreakoutRoom', 'jitsi-1']]);
  assert.equal(instance.model.teacherRoomId, '');

  instance.destroy();
  dom.window.close();
});

test('the classroom wires the panel by default, off on the demo provider unless forced', () => {
  const html = fs.readFileSync(path.join(ROOT, 'classroom.html'), 'utf8');
  assert.match(html, /get\('breakoutPanel'\) !== '0'/);
  assert.match(html, /const BREAKOUT_PANEL_FORCE = new URLSearchParams\(window\.location\.search\)\.get\('breakoutPanel'\) === '1'/);
  assert.match(html, /function breakoutPanelActive\(\)/);
  assert.match(html, /if \(!breakoutPanelActive\(\) \|\| !window\.CosyBreakoutPanel \|\| !api\) return;/);
  assert.match(html, /\.\.\.\(breakoutPanelActive\(\) \? \{/);
  assert.match(html, /function initBreakoutPanel/);
  assert.match(html, /CosyBreakoutPanel\.create/);
  assert.match(html, /addListener\('breakoutRoomsUpdated'/);
  assert.match(html, /addListener\('participantLeft'/);
  assert.match(html, /addListener\('participantJoined'/);
  assert.match(html, /classroom-breakout-panel\.css/);
  assert.match(html, /hideAddRoomButton: true/);
  assert.match(html, /hideAutoAssignButton: true/);
  assert.match(html, /hideJoinRoomButton: true/);
  assert.match(html, /classroom-breakout-panel\.js/);
  assert.match(html, /classroom-breakout-timer\.js/);
  assert.match(html, /classroom-breakout-timer\.css/);
  assert.match(html, /type: 'breakout-timer'/);
  assert.match(html, /case 'breakout-timer'/);
  assert.match(html, /showBreakoutTimer\(data\)/);
});

test('the preview and translations exist', () => {
  const preview = fs.readFileSync(path.join(ROOT, 'prototypes/breakout-panel-preview.html'), 'utf8');
  assert.match(preview, /CosyBreakoutPanel\.create/);
  assert.match(preview, /classroom-breakout-panel\.css/);
  assert.match(preview, /classroom-breakout-panel\.js/);

  for (const lang of ['en', 'fr', 'it', 'el', 'ru']) {
    const dictionary = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/i18n', `${lang}.json`), 'utf8'));
    for (const key of [
      'classroom.breakoutPanelTitle',
      'classroom.breakoutPanelAddRoom',
      'classroom.breakoutPanelAutoAssign',
      'classroom.breakoutPanelHeld',
      'classroom.breakoutPanelMain',
      'classroom.breakoutPanelReturnToRoom',
      'classroom.breakoutPanelBackInMain',
      'classroom.breakoutPanelBringBack',
      'classroom.breakoutPanelMainRoom',
      'classroom.breakoutPanelYouAreHere',
      'classroom.breakoutPanelTimerTitle',
      'classroom.breakoutPanelTimerStart',
      'classroom.breakoutPanelTimerStop',
      'classroom.breakoutTimerTitle',
      'classroom.breakoutTimerEnded'
    ]) {
      assert.equal(typeof dictionary[key], 'string', `${lang} has ${key}`);
      assert.ok(dictionary[key].length > 0, `${lang}.${key} is not empty`);
    }
  }
});
