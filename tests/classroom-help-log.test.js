'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const plain = value => JSON.parse(JSON.stringify(value));
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

function load() {
  const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/classroom.html', runScripts: 'outside-only' });
  dom.window.eval(read('shared/js/classroom-help-log.js'));
  return dom.window;
}

function clientDouble(handler) {
  const calls = [];
  return {
    calls,
    rpc: async (name, args) => {
      calls.push({ name, args });
      return handler(name, args);
    }
  };
}

test('a request is recorded against the live session and its id comes back', async () => {
  const client = clientDouble(() => ({ data: 'help-1', error: null }));
  const id = await load().CosyClassroomHelpLog.record({
    client,
    sessionId: 'session-1',
    context: { roomName: 'Breakout 2' }
  });
  assert.equal(id, 'help-1');
  assert.equal(client.calls.length, 1);
  assert.equal(client.calls[0].name, 'request_classroom_help');
  assert.equal(client.calls[0].args.p_session_id, 'session-1');
  assert.deepEqual(client.calls[0].args.p_context, { roomName: 'Breakout 2' });
});

test('no session, no client or an error means no record and no throw', async () => {
  const window = load();
  assert.equal(await window.CosyClassroomHelpLog.record({ sessionId: '', client: clientDouble(() => ({ data: 'x', error: null })) }), null);

  const failing = clientDouble(() => ({ data: null, error: new Error('not live') }));
  const quiet = { warn() {} };
  const original = window.console.warn;
  window.console.warn = quiet.warn;
  assert.equal(await window.CosyClassroomHelpLog.record({ client: failing, sessionId: 's' }), null);
  window.console.warn = original;
  assert.equal(failing.calls.length, 1);

  const empty = clientDouble(() => ({ data: '', error: null }));
  assert.equal(await window.CosyClassroomHelpLog.record({ client: empty, sessionId: 's' }), null);
});

test('acknowledging sends one call per id and survives a failure', async () => {
  let seen = 0;
  const client = clientDouble((name, args) => {
    seen += 1;
    if (args.p_help_id === 'help-2') return { data: null, error: new Error('gone') };
    return { data: null, error: null };
  });
  const window = load();
  const original = window.console.warn;
  window.console.warn = () => {};
  const done = await window.CosyClassroomHelpLog.acknowledge({ client, ids: ['help-1', 'help-2', 'help-3', ''] });
  window.console.warn = original;

  assert.equal(done, 2);
  assert.equal(seen, 3);
  assert.deepEqual(client.calls.map(call => call.name), [
    'acknowledge_classroom_help',
    'acknowledge_classroom_help',
    'acknowledge_classroom_help'
  ]);
});

test('nothing to acknowledge is not a call', async () => {
  const client = clientDouble(() => ({ data: null, error: null }));
  assert.equal(await load().CosyClassroomHelpLog.acknowledge({ client, ids: [] }), 0);
  assert.equal(client.calls.length, 0);
});

test('a reloading teacher gets the requests that are still pending', async () => {
  const client = clientDouble(() => ({
    data: [
      { help_id: 'h1', status: 'pending', context: { roomName: 'Breakout 2' }, requested_at: '2026-12-14T10:00:00Z' },
      { help_id: 'h2', status: 'acknowledged', context: { roomName: 'Main Room' }, requested_at: '2026-12-14T09:00:00Z' },
      { help_id: 'h3', status: 'pending', context: null, message: 'stuck on slide 3', requested_at: '2026-12-14T10:05:00Z' }
    ],
    error: null
  }));
  const waiting = await load().CosyClassroomHelpLog.listPending({ client, sessionId: 'session-1' });

  assert.equal(client.calls[0].name, 'list_session_help_requests');
  assert.deepEqual(plain(waiting.map(row => [row.helpId, row.roomName])), [
    ['h1', 'Breakout 2'],
    ['h3', 'Main Room']
  ]);
  assert.equal(waiting[1].message, 'stuck on slide 3');
  assert.equal(waiting[0].requestedAt, '2026-12-14T10:00:00Z');
});

test('a failed or impossible read leaves the badge empty instead of throwing', async () => {
  const window = load();
  const original = window.console.warn;
  window.console.warn = () => {};
  const failing = clientDouble(() => ({ data: null, error: new Error('denied') }));
  assert.deepEqual(plain(await window.CosyClassroomHelpLog.listPending({ client: failing, sessionId: 's' })), []);
  assert.deepEqual(plain(await window.CosyClassroomHelpLog.listPending({ client: failing, sessionId: '' })), []);
  window.console.warn = original;
});

test('the classroom records a help request and acknowledges the same id', () => {
  const html = read('classroom.html');
  assert.match(html, /shared\/js\/classroom-help-log\.js/);
  assert.match(html, /recordHelpRequest\(helpRequestedRoom\)/);
  assert.match(html, /classroomPresence\.currentSessionId\(\)/);
  assert.match(html, /helpId/);
  assert.match(html, /CosyClassroomHelpLog\.acknowledge\(\{ ids: helpIds \}\)/);
  assert.match(html, /then\(\(\) => loadPendingHelpRequests\(\)\)/);
  assert.match(html, /CosyClassroomHelpLog\.listPending\(\{ sessionId \}\)/);
});

test('presence hands out the session id it is tracking', () => {
  const dom = new JSDOM('<body></body>', { url: 'https://cosy.test/classroom.html', runScripts: 'outside-only' });
  dom.window.eval(read('shared/js/classroom-presence.js'));
  const presence = dom.window.CosyClassroomPresence.create({
    client: { rpc: async name => ({ data: name === 'join_classroom_session' ? 'session-9' : null, error: null }) },
    setInterval: () => 1,
    clearInterval: () => {}
  });
  assert.equal(presence.currentSessionId(), '');
  return presence.join('room-1', 'student').then(id => {
    assert.equal(id, 'session-9');
    assert.equal(presence.currentSessionId(), 'session-9');
  });
});
