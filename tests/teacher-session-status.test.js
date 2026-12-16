'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

global.window = {};
require('../shared/js/teacher-session-status.js');
const S = global.window.CosyTeacherSessionStatus;

const ROOT = path.join(__dirname, '..');
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const NOW = new Date('2026-12-07T21:30:00Z').getTime();
const iso = ms => new Date(ms).toISOString();

function row(over = {}) {
  return {
    teaching_session_id: 's1',
    student_name: 'Alex',
    course_title: 'Premium English',
    lesson_title: '',
    starts_at: iso(NOW - 90 * MIN),
    duration_minutes: 60,
    status: 'scheduled',
    ...over
  };
}

test('a lesson awaits a status only once it has ended and is still scheduled', () => {
  assert.equal(S.isAwaitingStatus(row(), NOW), true);
  assert.equal(S.isAwaitingStatus(row({ starts_at: iso(NOW - 30 * MIN) }), NOW), false, 'still in progress');
  assert.equal(S.isAwaitingStatus(row({ starts_at: iso(NOW - 60 * MIN) }), NOW), true, 'ends exactly now');
  for (const status of ['completed', 'no_show', 'cancelled']) {
    assert.equal(S.isAwaitingStatus(row({ status }), NOW), false, status);
  }
  assert.equal(S.isAwaitingStatus(row({ teaching_session_id: '' }), NOW), false, 'no id, cannot be updated');
  assert.equal(S.isAwaitingStatus(row({ starts_at: 'nonsense' }), NOW), false);
  assert.equal(S.isAwaitingStatus(null, NOW), false);
});

test('findAwaiting sorts oldest first and ignores lessons older than the look-back window', () => {
  const rows = [
    row({ teaching_session_id: 'recent', starts_at: iso(NOW - 3 * 60 * MIN) }),
    row({ teaching_session_id: 'oldest', starts_at: iso(NOW - 5 * DAY) }),
    row({ teaching_session_id: 'ancient', starts_at: iso(NOW - 40 * DAY) }),
    row({ teaching_session_id: 'done', starts_at: iso(NOW - 2 * DAY), status: 'completed' })
  ];
  assert.deepEqual(S.findAwaiting(rows, NOW).map(s => s.id), ['oldest', 'recent']);
  assert.deepEqual(S.findAwaiting('not a list', NOW), []);
});

test('week summary counts cancelled lessons out and describes progress in words', () => {
  const week = [
    row({ teaching_session_id: 'a', status: 'completed' }),
    row({ teaching_session_id: 'b', status: 'completed' }),
    row({ teaching_session_id: 'c', status: 'no_show' }),
    row({ teaching_session_id: 'd', status: 'cancelled' }),
    row({ teaching_session_id: 'e' }),
    row({ teaching_session_id: 'f', starts_at: iso(NOW + DAY) })
  ];
  assert.deepEqual(S.summariseWeek(week, NOW), { planned: 5, completed: 2, missed: 1, awaiting: 1 });
  assert.equal(S.describeWeek(week, NOW), '2 taught · 1 awaiting status · 1 missed');
  assert.equal(S.describeWeek([], NOW), '0 taught');
});

test('it also reads the camelCase sessions the schedule already builds', () => {
  const session = { id: 'x', student: 'Dana', course: 'General A2', startsAt: iso(NOW - 2 * 60 * MIN), durationMinutes: 50, status: 'scheduled' };
  assert.equal(S.isAwaitingStatus(session, NOW), true);
});

const VERSION = '2026-12-07T20:00:00.123456+00:00';

// Chainable and awaitable like the Supabase query builder. It knows two tables: teaching_sessions (the
// status) and teaching_session_notes (the private comment). A select() before any write reads.
function fakeClient({ rows = [], updateRows = [{ teaching_session_id: 's1' }], updateError = null, rpcError = null,
  noteRows = [], noteReadError = null, noteWriteRows, noteWriteError = null } = {}) {
  const calls = [];
  return {
    calls,
    rpc: async (name, args) => { calls.push(['rpc', name, args]); return { data: rows, error: rpcError }; },
    from(table) {
      let mode = null;
      const query = {
        update(values) { mode = 'update'; calls.push(['update', table, values]); return query; },
        insert(values) { mode = 'insert'; calls.push(['insert', table, values]); return query; },
        eq(column, value) { calls.push(['eq', column, value]); return query; },
        select(columns) { calls.push(['select', columns]); if (!mode) mode = 'read'; return query; },
        then(resolve, reject) {
          let result;
          if (table === 'teaching_session_notes') {
            result = mode === 'read'
              ? { data: noteRows, error: noteReadError }
              : { data: noteWriteRows !== undefined ? noteWriteRows : [{ teaching_session_id: 's1' }], error: noteWriteError };
          } else {
            result = { data: updateRows, error: updateError };
          }
          return Promise.resolve(result).then(resolve, reject);
        }
      };
      return query;
    }
  };
}

test('setStatus writes only the status, and only while the lesson is still scheduled', async () => {
  const client = fakeClient();
  await S.setStatus(client, 's1', 'completed');
  assert.deepEqual(client.calls, [
    ['update', 'teaching_sessions', { status: 'completed' }],
    ['eq', 'teaching_session_id', 's1'],
    ['eq', 'status', 'scheduled'],
    ['select', 'teaching_session_id']
  ]);
});

test('setStatus refuses unknown statuses and reports a lesson that could not be updated', async () => {
  const client = fakeClient();
  await assert.rejects(() => S.setStatus(client, 's1', 'scheduled'), /Choose what happened/);
  await assert.rejects(() => S.setStatus(client, 's1', 'deleted'), /Choose what happened/);
  await assert.rejects(() => S.setStatus(client, '', 'completed'), /could not be identified/);
  assert.equal(client.calls.length, 0, 'nothing is sent for invalid input');
  await assert.rejects(() => S.setStatus(fakeClient({ updateRows: [] }), 's1', 'completed'), /already have a status/);
  await assert.rejects(() => S.setStatus(fakeClient({ updateError: new Error('permission denied') }), 's1', 'completed'), /permission denied/);
});

test('a comment goes to the private notes table, after the status, and never to the lesson row', async () => {
  const client = fakeClient();
  const result = await S.setStatus(client, 's1', 'completed', '  Ready for B1 speaking.  ');
  assert.deepEqual(client.calls, [
    ['update', 'teaching_sessions', { status: 'completed' }],
    ['eq', 'teaching_session_id', 's1'],
    ['eq', 'status', 'scheduled'],
    ['select', 'teaching_session_id'],
    ['select', 'notes, updated_at'],
    ['eq', 'teaching_session_id', 's1'],
    ['insert', 'teaching_session_notes', { teaching_session_id: 's1', notes: 'Ready for B1 speaking.' }],
    ['select', 'teaching_session_id']
  ]);
  assert.equal(result.commentSaved, true);
  assert.equal(client.calls.some(c => c[0] === 'update' && c[1] === 'teaching_sessions' && 'notes' in c[2]), false, 'the lesson row never gets a notes value');
});

test('a comment is appended to an existing private note, tied to the version that was read', async () => {
  const client = fakeClient({ noteRows: [{ notes: 'Earlier note.  ', updated_at: VERSION }] });
  await S.setStatus(client, 's1', 'no_show', 'Did not answer messages.');
  const writes = client.calls.filter(c => c[0] === 'update' && c[1] === 'teaching_session_notes');
  assert.deepEqual(writes, [['update', 'teaching_session_notes', { notes: 'Earlier note.\n\nDid not answer messages.' }]]);
  assert.ok(client.calls.some(c => c[0] === 'eq' && c[1] === 'updated_at' && c[2] === VERSION), 'the write is tied to the version that was read');
  assert.equal(client.calls.some(c => c[0] === 'insert'), false, 'an existing note is added to, not replaced by a new row');
});

test('a comment is capped at 500 characters', async () => {
  const client = fakeClient();
  await S.setStatus(client, 's1', 'no_show', 'x'.repeat(900));
  assert.equal(client.calls.find(c => c[0] === 'insert')[2].notes.length, S.MAX_COMMENT);
});

test('a blank comment never touches the notes table', async () => {
  const client = fakeClient();
  await S.setStatus(client, 's1', 'completed', '   ');
  assert.equal(client.calls.some(c => c[1] === 'teaching_session_notes'), false);
  assert.equal(client.calls.length, 4, 'only the status update');
});

test('a lesson that already has a status gets no comment written either', async () => {
  const client = fakeClient({ updateRows: [] });
  await assert.rejects(() => S.setStatus(client, 's1', 'completed', 'hi'), /already have a status/);
  assert.equal(client.calls.some(c => c[1] === 'teaching_session_notes'), false, 'nothing is written to the notes table');
});

test('if the status saves but the comment cannot, the status stays saved and the result says so', async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    for (const options of [{ noteReadError: { message: 'boom' } }, { noteWriteError: { code: '42501', message: 'row-level security' } }, { noteWriteRows: [] }, { noteRows: [{ notes: 'x', updated_at: VERSION }], noteWriteRows: [] }]) {
      const result = await S.setStatus(fakeClient(options), 's1', 'completed', 'hi');
      assert.equal(result.commentSaved, false, JSON.stringify(options));
      assert.equal(result.session.teaching_session_id, 's1', 'the status was saved');
    }
  } finally { console.warn = warn; }
});

test('the status card never reads or writes a notes column on teaching_sessions', () => {
  const source = fs.readFileSync(path.join(ROOT, 'shared/js/teacher-session-status.js'), 'utf8');
  assert.doesNotMatch(source, /from\('teaching_sessions'\)[\s\S]{0,160}['"`]notes/, 'no notes on the lesson row');
  for (const match of source.matchAll(/select\('notes, updated_at'\)/g)) {
    assert.match(source.slice(Math.max(0, match.index - 90), match.index), /teaching_session_notes/, 'a notes read is always on the private table');
  }
  assert.match(source, /from\('teaching_session_notes'\)/, 'comments go to the private table');
});

function setupDom() {
  const dom = new JSDOM('<body><div id="c" hidden></div></body>');
  return { dom, container: dom.window.document.getElementById('c') };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

test('the card lists ended lessons and hides itself when there is nothing to confirm', async () => {
  const { container } = setupDom();
  const counts = [];
  S.mount({ container, client: fakeClient({ rows: [row(), row({ teaching_session_id: 's2', student_name: 'Dana' })] }), now: () => NOW, onCount: n => counts.push(n) });
  await tick();
  assert.equal(container.hidden, false);
  assert.equal(container.querySelectorAll('.tss-row').length, 2);
  assert.match(container.textContent, /Lessons without a status/);
  assert.deepEqual(counts, [2]);

  const empty = setupDom().container;
  const emptyCounts = [];
  S.mount({ container: empty, client: fakeClient({ rows: [] }), now: () => NOW, onCount: n => emptyCounts.push(n) });
  await tick();
  assert.equal(empty.hidden, true);
  assert.deepEqual(emptyCounts, [0]);
});

test('a failed read keeps the dashboard quiet instead of showing an error card', async () => {
  const { container } = setupDom();
  const counts = [];
  const warn = console.warn; console.warn = () => {};
  S.mount({ container, client: fakeClient({ rpcError: new Error('boom') }), now: () => NOW, onCount: n => counts.push(n) });
  await tick();
  console.warn = warn;
  assert.equal(container.hidden, true);
  assert.deepEqual(counts, [null]);
});

test('confirming a lesson saves the chosen status, removes the row and tells the page to refresh', async () => {
  const { container, dom } = setupDom();
  const client = fakeClient({ rows: [row(), row({ teaching_session_id: 's2', student_name: 'Dana' })], updateRows: [{ teaching_session_id: 's1' }] });
  const counts = []; let changed = 0;
  S.mount({ container, client, now: () => NOW, onCount: n => counts.push(n), onChanged: () => { changed += 1; } });
  await tick();
  const first = container.querySelector('[data-session-id="s1"]');
  first.querySelector('.tss-select').value = 'no_show';
  first.querySelector('[data-confirm]').click();
  await tick();
  assert.deepEqual(client.calls.find(c => c[0] === 'update'), ['update', 'teaching_sessions', { status: 'no_show' }]);
  assert.equal(container.querySelector('[data-session-id="s1"]'), null);
  assert.ok(container.querySelector('[data-session-id="s2"]'));
  assert.deepEqual(counts, [2, 1]);
  assert.equal(changed, 1);

  container.querySelector('[data-session-id="s2"] [data-confirm]').click();
  await tick();
  assert.match(container.textContent, /All lessons have a status/);
  assert.deepEqual(counts, [2, 1, 0]);
  void dom;
});

test('a failed save shows the message, leaves the lesson in place and does not refresh the page', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()], updateRows: [] });
  let changed = 0;
  S.mount({ container, client, now: () => NOW, onChanged: () => { changed += 1; } });
  await tick();
  container.querySelector('[data-confirm]').click();
  await tick();
  assert.match(container.querySelector('[role="alert"]').textContent, /already have a status/);
  assert.ok(container.querySelector('[data-session-id="s1"]'));
  assert.equal(changed, 0);
});

test('student and course names are escaped before they reach the page', async () => {
  const { container } = setupDom();
  S.mount({ container, client: fakeClient({ rows: [row({ student_name: '<img src=x onerror=alert(1)>', course_title: '"><script>x</script>' })] }), now: () => NOW });
  await tick();
  assert.equal(container.querySelector('img'), null);
  assert.equal(container.querySelector('script'), null);
  assert.match(container.textContent, /<img src=x/);
});

test('only five lessons show at once, with a note about the rest', async () => {
  const { container } = setupDom();
  const rows = Array.from({ length: 7 }, (_, i) => row({ teaching_session_id: `s${i}`, starts_at: iso(NOW - (i + 2) * 60 * MIN * 2) }));
  S.mount({ container, client: fakeClient({ rows }), now: () => NOW });
  await tick();
  assert.equal(container.querySelectorAll('.tss-row').length, 5);
  assert.match(container.textContent, /2 more lessons are waiting/);
});

test('teacher.html wires the card into Home, the weekly counter and the sidebar badge', () => {
  const html = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(html, /shared\/js\/teacher-session-status\.js/);
  assert.match(html, /shared\/css\/teacher-session-status\.css/);
  assert.match(html, /id="teacher-session-status" hidden/);
  assert.match(html, /id="teacher-week-progress"/);
  assert.match(html, /home: pick\('#teacher-overview', '#teacher-session-status'/);
  assert.match(html, /\{ id: 'home', label: 'Home', key: 'shell\.nav\.home', icon: 'home', badge: 0 \}/);
  assert.match(html, /CosyTeacherSessionStatus\.describeWeek\(weekSessions/);
});

test('the comment box opens on request, and a collapsed comment is not sent', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  const area = container.querySelector('.tss-comment');
  assert.equal(area.hidden, true);
  container.querySelector('.tss-toggle-input').click();
  assert.equal(area.hidden, false);
  area.value = 'Needs more speaking practice.';
  container.querySelector('.tss-toggle-input').click();
  assert.equal(area.hidden, true);
  container.querySelector('[data-confirm]').click();
  await tick();
  assert.equal(client.calls.some(c => c[1] === 'teaching_session_notes'), false, 'collapsed means not sent');

  const open = setupDom().container;
  const client2 = fakeClient({ rows: [row()] });
  S.mount({ container: open, client: client2, now: () => NOW });
  await tick();
  open.querySelector('.tss-toggle-input').click();
  open.querySelector('.tss-comment').value = 'Great lesson.';
  open.querySelector('[data-confirm]').click();
  await tick();
  assert.equal(client2.calls.find(c => c[0] === 'insert')[2].notes, 'Great lesson.');
});

test('confirming one lesson does not reset what the teacher chose or typed for another', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row(), row({ teaching_session_id: 's2', student_name: 'Dana' })] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  const second = () => container.querySelector('[data-session-id="s2"]');
  second().querySelector('.tss-select').value = 'no_show';
  second().querySelector('.tss-toggle-input').click();
  second().querySelector('.tss-comment').value = 'Did not answer messages.';
  container.querySelector('[data-session-id="s1"] [data-confirm]').click();
  await tick();
  assert.equal(second().querySelector('.tss-select').value, 'no_show');
  assert.equal(second().querySelector('.tss-comment').value, 'Did not answer messages.');
  assert.equal(second().querySelector('.tss-comment').hidden, false);
});

test('a failed save keeps the teacher\'s choice and comment on screen', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()], updateRows: [] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('.tss-select').value = 'cancelled';
  container.querySelector('.tss-toggle-input').click();
  container.querySelector('.tss-comment').value = 'Student asked to cancel.';
  container.querySelector('[data-confirm]').click();
  await tick();
  assert.ok(container.querySelector('[role="alert"]'));
  assert.equal(container.querySelector('.tss-select').value, 'cancelled');
  assert.equal(container.querySelector('.tss-comment').value, 'Student asked to cancel.');
});

test('the comment box says the note is private, because it now really is', async () => {
  const { container } = setupDom();
  S.mount({ container, client: fakeClient({ rows: [row()] }), now: () => NOW });
  await tick();
  const hint = container.querySelector('.tss-comment').getAttribute('placeholder');
  assert.match(hint, /private/i);
  assert.match(hint, /only you/i);
  assert.doesNotMatch(hint, /student.*can read/i);
});

test('if only the comment fails, the lesson leaves the list and a warning explains it', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()], noteWriteError: { code: '42501', message: 'denied' } });
  const warn = console.warn; console.warn = () => {};
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('.tss-toggle-input').click();
  container.querySelector('.tss-comment').value = 'Needs more speaking practice.';
  container.querySelector('[data-confirm]').click();
  await tick();
  console.warn = warn;
  assert.equal(container.querySelector('[data-session-id="s1"]'), null, 'the status was saved, so the lesson is done');
  assert.match(container.querySelector('[role="alert"]').textContent, /status was saved, but your comment could not be saved/);
});
