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
  for (const status of ['completed', 'no_show', 'teacher_absent', 'rescheduled', 'cancelled']) {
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
  assert.deepEqual(S.summariseWeek(week, NOW), {
    planned: 5, completed: 2, missed: 1, teacherAbsent: 0, rescheduled: 0, awaiting: 1
  });
  assert.equal(S.describeWeek(week, NOW), '2 taught · 1 awaiting status · 1 missed');
  assert.equal(S.describeWeek([], NOW), '0 taught');
});

test('a lesson we failed to teach, and one that moved, are counted too', () => {
  const week = [
    row({ teaching_session_id: 'a', status: 'completed' }),
    row({ teaching_session_id: 'b', status: 'teacher_absent' }),
    row({ teaching_session_id: 'c', status: 'rescheduled' })
  ];
  const summary = S.summariseWeek(week, NOW);
  assert.equal(summary.teacherAbsent, 1);
  assert.equal(summary.rescheduled, 1);
  assert.equal(S.describeWeek(week, NOW), '1 taught · 1 I could not teach · 1 rescheduled');
});

test('it also reads the camelCase sessions the schedule already builds', () => {
  const session = { id: 'x', student: 'Dana', course: 'General A2', startsAt: iso(NOW - 2 * 60 * MIN), durationMinutes: 50, status: 'scheduled' };
  assert.equal(S.isAwaitingStatus(session, NOW), true);
});

const VERSION = '2026-12-07T20:00:00.123456+00:00';

// Chainable and awaitable like the Supabase query builder. A select() before any update() reads the row.
function fakeClient({ rows = [], updateRows = [{ teaching_session_id: 's1' }], updateError = null, rpcError = null, readRows } = {}) {
  const calls = [];
  return {
    calls,
    rpc: async (name, args) => { calls.push(['rpc', name, args]); return { data: rows, error: rpcError }; },
    from(table) {
      let mode = null;
      const query = {
        update(values) { mode = 'update'; calls.push(['update', table, values]); return query; },
        eq(column, value) { calls.push(['eq', column, value]); return query; },
        select(columns) { calls.push(['select', columns]); if (!mode) mode = 'read'; return query; },
        then(resolve, reject) {
          const result = mode === 'read'
            ? { data: readRows !== undefined ? readRows : [{ notes: null, updated_at: VERSION }], error: null }
            : { data: updateRows, error: updateError };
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

test('a comment is appended to existing notes and the write is tied to the version that was read', async () => {
  const client = fakeClient({ readRows: [{ notes: 'Plan: unit 4 review.  ', updated_at: VERSION }] });
  await S.setStatus(client, 's1', 'completed', '  Ready for B1 speaking.  ');
  assert.deepEqual(client.calls, [
    ['select', 'notes, updated_at'],
    ['eq', 'teaching_session_id', 's1'],
    ['eq', 'status', 'scheduled'],
    ['update', 'teaching_sessions', { status: 'completed', notes: 'Plan: unit 4 review.\n\nReady for B1 speaking.' }],
    ['eq', 'teaching_session_id', 's1'],
    ['eq', 'status', 'scheduled'],
    ['eq', 'updated_at', VERSION],
    ['select', 'teaching_session_id']
  ]);
});

test('a comment on a lesson with no notes becomes the notes, and is capped at 500 characters', async () => {
  const client = fakeClient();
  await S.setStatus(client, 's1', 'no_show', 'x'.repeat(900));
  const update = client.calls.find(c => c[0] === 'update');
  assert.equal(update[2].notes.length, S.MAX_COMMENT);
  assert.equal(update[2].status, 'no_show');
});

test('a blank comment never reads or touches notes', async () => {
  const client = fakeClient();
  await S.setStatus(client, 's1', 'completed', '   ');
  assert.equal(client.calls[0][0], 'update');
  assert.equal(client.calls.some(c => c[0] === 'update' && 'notes' in c[2]), false);
});

test('a comment is refused when the lesson changed after it was read or already left scheduled', async () => {
  const gone = fakeClient({ readRows: [] });
  await assert.rejects(() => S.setStatus(gone, 's1', 'completed', 'hi'), /edited in the meantime/);
  assert.equal(gone.calls.some(c => c[0] === 'update'), false, 'nothing is written when the row is gone');
  const moved = fakeClient({ updateRows: [] });
  await assert.rejects(() => S.setStatus(moved, 's1', 'completed', 'hi'), /edited in the meantime/);
});

function setupDom() {
  const dom = new JSDOM('<body><div id="c" hidden></div></body>');
  return { dom, container: dom.window.document.getElementById('c') };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

// Review asks the question, Approve answers it. Every save goes through both.
async function approve(container, sessionId) {
  const row = () => (sessionId
    ? container.querySelector(`[data-session-id="${sessionId}"]`)
    : container.querySelector('[data-session-id]'));
  row().querySelector('[data-review]').click();
  await tick();
  row().querySelector('[data-approve]').click();
  await tick();
}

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
  container.querySelector('[data-session-id="s1"] .tss-select').value = 'no_show';
  await approve(container, 's1');
  assert.deepEqual(client.calls.find(c => c[0] === 'update'), ['update', 'teaching_sessions', { status: 'no_show' }]);
  assert.equal(container.querySelector('[data-session-id="s1"]'), null);
  assert.ok(container.querySelector('[data-session-id="s2"]'));
  assert.deepEqual(counts, [2, 1]);
  assert.equal(changed, 1);

  container.querySelector('[data-session-id="s2"] .tss-select').value = 'completed';
  await approve(container, 's2');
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
  container.querySelector('.tss-select').value = 'completed';
  await approve(container);
  assert.match(container.querySelector('[role="alert"]').textContent, /already have a status/);
  assert.ok(container.querySelector('[data-session-id="s1"]'));
  assert.equal(changed, 0);
});

test('nothing is saved until the teacher says what happened', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  let changed = 0;
  S.mount({ container, client, now: () => NOW, onChanged: () => { changed += 1; } });
  await tick();
  // The menu opens on a disabled placeholder, so a stray Review cannot charge a lesson.
  assert.equal(container.querySelector('.tss-select').value, '');
  assert.match(container.querySelector('.tss-select').textContent, /Choose what happened/);
  container.querySelector('[data-review]').click();
  await tick();
  assert.equal(client.calls.some(c => c[0] === 'update'), false);
  assert.match(container.querySelector('[role="alert"]').textContent, /Choose what happened/);
  assert.equal(changed, 0);
  assert.ok(container.querySelector('[data-session-id="s1"]'));
});

test('the four outcomes are offered, and each says what it does to the student\'s lessons', () => {
  const values = S.CHOICES.map(choice => choice.value);
  assert.deepEqual(values, ['completed', 'no_show', 'teacher_absent', 'rescheduled', 'cancelled']);
  assert.equal(S.consequenceFor('completed', 'Dana'), 'Uses one of Dana’s lessons.');
  assert.match(S.consequenceFor('no_show', 'Dana'), /Uses one of Dana’s lessons/);
  assert.match(S.consequenceFor('teacher_absent', 'Dana'), /We owe Dana a new time/);
  assert.match(S.consequenceFor('rescheduled', 'Dana'), /used when the new date is taught/);
  assert.match(S.consequenceFor('cancelled', 'Dana'), /No lesson is used/);
  assert.equal(S.consequenceFor('', 'Dana'), '');
  assert.equal(S.consequenceFor('nonsense', 'Dana'), '');
});

test('choosing an outcome shows its consequence before the button is pressed', async () => {
  const { dom, container } = setupDom();
  S.mount({ container, client: fakeClient({ rows: [row({ student_name: 'Dana' })] }), now: () => NOW });
  await tick();
  const select = container.querySelector('.tss-select');
  const line = container.querySelector('[data-consequence]');
  assert.equal(line.textContent, '', 'nothing is promised before a choice is made');
  select.value = 'teacher_absent';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.match(line.textContent, /We owe Dana a new time/);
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
  container.querySelector('.tss-select').value = 'completed';
  await approve(container);
  assert.equal(client.calls.some(c => c[0] === 'update' && 'notes' in c[2]), false, 'collapsed means not sent');

  const open = setupDom().container;
  const client2 = fakeClient({ rows: [row()] });
  S.mount({ container: open, client: client2, now: () => NOW });
  await tick();
  open.querySelector('.tss-toggle-input').click();
  open.querySelector('.tss-comment').value = 'Great lesson.';
  open.querySelector('.tss-select').value = 'completed';
  await approve(open);
  assert.equal(client2.calls.find(c => c[0] === 'update')[2].notes, 'Great lesson.');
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
  container.querySelector('[data-session-id="s1"] .tss-select').value = 'completed';
  await approve(container, 's1');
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
  await approve(container);
  assert.ok(container.querySelector('[role="alert"]'));
  assert.equal(container.querySelector('.tss-select').value, 'cancelled');
  assert.equal(container.querySelector('.tss-comment').value, 'Student asked to cancel.');
});

test('the comment box never promises privacy: the student account can read lesson notes', async () => {
  const { container } = setupDom();
  S.mount({ container, client: fakeClient({ rows: [row()] }), now: () => NOW });
  await tick();
  const hint = container.querySelector('.tss-comment').getAttribute('placeholder');
  assert.doesNotMatch(hint, /only to you|private|only you/i);
  assert.match(hint, /student.*can read/i);
});

// --- Rebooking a lesson the teacher had to move ---------------------------------------------

test('only rescheduled lessons wait for a new time, oldest first', () => {
  const rows = [
    row({ teaching_session_id: 'newer', status: 'rescheduled', starts_at: iso(NOW - 2 * DAY) }),
    row({ teaching_session_id: 'older', status: 'rescheduled', starts_at: iso(NOW - 9 * DAY) }),
    row({ teaching_session_id: 'done', status: 'completed' }),
    row({ teaching_session_id: 'awaiting', status: 'scheduled', starts_at: iso(NOW - 3 * 60 * MIN) })
  ];
  assert.deepEqual(S.findRescheduled(rows, NOW).map(s => s.id), ['older', 'newer']);
  assert.deepEqual(S.findRescheduled('nope', NOW), []);
});

test('the rebook card offers a date and a button, and nothing else', () => {
  const list = S.findRescheduled([row({ status: 'rescheduled', starts_at: iso(NOW - 4 * DAY) })], NOW);
  const html = S.renderReschedule(list, {}, NOW);
  assert.match(html, /Lessons to rebook/);
  assert.match(html, /data-new-time/);
  assert.match(html, /data-book>Book</);
  assert.match(html, /type="datetime-local"/);
  // The lesson is not spent by moving it, and the card says so.
  assert.match(html, /No lesson is used until the new time is taught/);
  assert.equal(S.renderReschedule([], {}, NOW), '');
});

test('the date input starts no earlier than now', () => {
  const list = S.findRescheduled([row({ status: 'rescheduled' })], NOW);
  const html = S.renderReschedule(list, {}, NOW);
  assert.match(html, new RegExp(`min="${S.toLocalInput(NOW).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
  assert.equal(S.toLocalInput(new Date(2026, 0, 5, 9, 7).getTime()), '2026-01-05T09:07');
});

test('booking moves the same lesson and leaves the credit alone', async () => {
  const client = fakeClient();
  // The input has minute precision, so the stored time is what the field said.
  const when = S.toLocalInput(Date.now() + 3 * DAY);
  await S.bookNewTime(client, 's1', when);
  const update = client.calls.find(call => call[0] === 'update');
  assert.equal(update[2].status, 'scheduled');
  assert.equal(new Date(update[2].starts_at).getTime(), new Date(when).getTime());
  assert.ok(new Date(update[2].starts_at).getTime() > Date.now());
  // Guarded, so a stale tab cannot rebook a lesson that is no longer waiting.
  assert.deepEqual(client.calls.filter(call => call[0] === 'eq'), [['eq', 'teaching_session_id', 's1'], ['eq', 'status', 'rescheduled']]);
});

test('booking refuses a missing or past time before touching the database', async () => {
  for (const bad of ['', 'not a date', S.toLocalInput(Date.now() - DAY)]) {
    const client = fakeClient();
    await assert.rejects(() => S.bookNewTime(client, 's1', bad));
    assert.deepEqual(client.calls, []);
  }
  await assert.rejects(() => S.bookNewTime(fakeClient(), '', S.toLocalInput(Date.now() + DAY)), /could not be identified/);
});

test('a lesson that was already rebooked is not booked twice', async () => {
  const client = fakeClient({ updateRows: [] });
  await assert.rejects(() => S.bookNewTime(client, 's1', S.toLocalInput(Date.now() + DAY)), /could not be moved/);
});

// --- Review asks, Approve answers -------------------------------------------------------------

test('choosing an outcome and pressing Review saves nothing until Approve', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  let changed = 0;
  S.mount({ container, client, now: () => NOW, onChanged: () => { changed += 1; } });
  await tick();
  container.querySelector('.tss-select').value = 'no_show';
  container.querySelector('[data-review]').click();
  await tick();

  assert.equal(client.calls.some(c => c[0] === 'update'), false, 'Review must not write');
  assert.equal(changed, 0);
  const panel = container.querySelector('.tss-approve');
  assert.ok(panel, 'the question is on screen');
  // It names the answer and what that answer costs, so the teacher reads the consequence twice.
  assert.match(panel.textContent, /Record “Student did not come” for Alex\?/);
  assert.match(panel.textContent, /Uses one of Alex’s lessons/);
  assert.ok(container.querySelector('[data-session-id="s1"]'), 'the lesson is still there');

  container.querySelector('[data-approve]').click();
  await tick();
  assert.deepEqual(client.calls.find(c => c[0] === 'update'), ['update', 'teaching_sessions', { status: 'no_show' }]);
  assert.equal(changed, 1);
});

test('Go back closes the question, keeps the choice and writes nothing', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('.tss-select').value = 'no_show';
  container.querySelector('[data-review]').click();
  await tick();
  container.querySelector('[data-back]').click();
  await tick();

  assert.equal(container.querySelector('.tss-approve'), null);
  assert.equal(container.querySelector('.tss-select').value, 'no_show', 'the choice is kept, so a mis-click costs nothing');
  assert.equal(client.calls.some(c => c[0] === 'update'), false);
});

test('Escape closes the question without saving', async () => {
  const { dom, container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('.tss-select').value = 'completed';
  container.querySelector('[data-review]').click();
  await tick();
  const panel = container.querySelector('.tss-approve');
  panel.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await tick();

  assert.equal(container.querySelector('.tss-approve'), null);
  assert.equal(client.calls.some(c => c[0] === 'update'), false);
});

test('the question belongs to the answer it named: changing the answer withdraws it', async () => {
  const { dom, container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('.tss-select').value = 'no_show';
  container.querySelector('[data-review]').click();
  await tick();
  assert.ok(container.querySelector('.tss-approve'));

  // The repaint replaced the row, so the live select is the one to change.
  const select = container.querySelector('.tss-select');
  select.value = 'completed';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await tick();
  assert.equal(container.querySelector('.tss-approve'), null, 'a stale question cannot be approved');
  assert.equal(client.calls.some(c => c[0] === 'update'), false);
});

test('Review with nothing chosen asks for a choice instead of opening the question', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row()] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('[data-review]').click();
  await tick();

  assert.equal(container.querySelector('.tss-approve'), null);
  assert.match(container.querySelector('[role="alert"]').textContent, /Choose what happened/);
  assert.equal(client.calls.some(c => c[0] === 'update'), false);
});

test('the question survives a repaint and still saves the same answer', async () => {
  const { container } = setupDom();
  const client = fakeClient({ rows: [row(), row({ teaching_session_id: 's2', student_name: 'Dana' })] });
  S.mount({ container, client, now: () => NOW });
  await tick();
  container.querySelector('[data-session-id="s1"] .tss-select').value = 'teacher_absent';
  container.querySelector('[data-session-id="s1"] [data-review]').click();
  await tick();
  // Repainting for another row must not silently drop the open question.
  container.querySelector('[data-session-id="s2"] .tss-select').value = 'completed';
  container.querySelector('[data-session-id="s2"] [data-review]').click();
  await tick();

  const panels = container.querySelectorAll('.tss-approve');
  assert.equal(panels.length, 2);
  assert.match(panels[0].textContent, /I could not teach/);
  container.querySelector('[data-session-id="s1"] [data-approve]').click();
  await tick();
  assert.deepEqual(client.calls.find(c => c[0] === 'update'), ['update', 'teaching_sessions', { status: 'teacher_absent' }]);
});
