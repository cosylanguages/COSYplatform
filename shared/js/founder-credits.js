/**
 * Recording a credit movement — the founder's half of the lesson ledger.
 *
 * The ledger is append-only, so there are only two everyday movements: a pack a student paid
 * for, and a lesson that was delivered. Everything else (refund, expiry, correction) is an
 * adjustment and stays in SQL for now, because a mistake deserves a second pair of eyes.
 *
 * The rules are here, not in the page, so the same validation guards every button:
 * a pack is a whole number of lessons, a charge is always one lesson, and a note is short.
 */
(function () {
  'use strict';

  const MAX_PACK = 100;
  const MAX_NOTE = 500;

  const ENGLISH = {
    'credits.cell.balance': '{count} left',
    'credits.panel.student': 'Student',
    'credits.panel.noStudents': 'No student yet',
    'credits.cell.none': 'none left',
    'credits.cell.owed': '{count} to settle',
    'credits.cell.pack': 'Pack',
    'credits.cell.add': 'Add pack',
    'credits.cell.charge': 'Charge lesson',
    'credits.cell.onlyStudents': 'Credits belong to students',
    'credits.confirm.purchase': 'Add {count} lessons to {name}?',
    'credits.confirm.lesson': 'Charge one lesson to {name}?',
    'credits.done.purchase': '{count} lessons added',
    'credits.done.lesson': 'One lesson charged',
    'credits.error.pack': 'A pack must be a whole number from 1 to 100',
    'credits.error.note': 'A note can be at most 500 characters',
    'credits.error.write': 'Could not record the movement'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeTranslator(translate) {
    return function t(key, params) {
      let text = typeof translate === 'function' ? translate(key, params) : key;
      if (!text || text === key) text = ENGLISH[key] || key;
      return String(text).replace(/\{(\w+)\}/g, (match, name) =>
        params && params[name] != null ? params[name] : match);
    };
  }

  // A balance per student, from the rows the founder is allowed to read.
  function balances(rows) {
    const map = new Map();
    (Array.isArray(rows) ? rows : []).forEach(row => {
      if (!row || !row.student_id) return;
      const delta = Number(row.delta);
      if (!Number.isFinite(delta) || delta === 0) return;
      map.set(row.student_id, (map.get(row.student_id) || 0) + delta);
    });
    return map;
  }

  // Returns a payload, or a reason it was refused. Never throws: the page decides what to show.
  function movement(input) {
    const values = input || {};
    if (!values.studentId) return { error: 'credits.error.write' };
    // The database only accepts a row the founder attributes to themselves, so a page that has
    // lost track of who is signed in must not try: an unattributed payment is worse than none.
    if (!values.createdBy) return { error: 'credits.error.session' };
    if (values.kind === 'purchase') {
      const count = Number(values.count);
      if (!Number.isInteger(count) || count < 1 || count > MAX_PACK) return { error: 'credits.error.pack' };
      return {
        row: {
          student_id: values.studentId,
          teacher_id: values.teacherId || null,
          delta: count,
          reason: 'purchase',
          note: trimNote(values.note),
          created_by: values.createdBy || null
        },
        count
      };
    }
    if (values.kind === 'lesson') {
      return {
        row: {
          student_id: values.studentId,
          teacher_id: values.teacherId || null,
          delta: -1,
          reason: 'lesson',
          teaching_session_id: values.sessionId || null,
          note: trimNote(values.note),
          created_by: values.createdBy || null
        },
        count: 1
      };
    }
    return { error: 'credits.error.write' };
  }

  function trimNote(note) {
    if (note == null) return null;
    const text = String(note).trim();
    if (!text) return null;
    return text.slice(0, MAX_NOTE);
  }

  function noteTooLong(note) {
    return note != null && String(note).trim().length > MAX_NOTE;
  }

  // A negative balance is not a zero: it is a lesson the student already had and has not paid
  // for, so the founder needs to see the debt rather than a flat "none left".
  function balanceLabel(balance, translate) {
    const t = makeTranslator(translate);
    const value = Number(balance) || 0;
    if (value > 0) return t('credits.cell.balance', { count: value });
    if (value < 0) return t('credits.cell.owed', { count: Math.abs(value) });
    return t('credits.cell.none');
  }

  // A balance, in a table cell. Narrow on purpose: the writing happens in one panel,
  // not in every row, so a founder cannot charge the wrong student by a stray click.
  function badgeHtml(options) {
    const opts = options || {};
    const id = escapeHtml(opts.studentId);
    const balance = Number(opts.balance) || 0;
    return `<span class="credits-badge${balance > 0 ? '' : ' credits-badge--empty'}" data-credits-balance="${id}">${escapeHtml(balanceLabel(balance, opts.translate))}</span>`;
  }

  // One form for the whole page: choose the student, then record what happened.
  function panelHtml(options) {
    const opts = options || {};
    const t = makeTranslator(opts.translate);
    const students = Array.isArray(opts.students) ? opts.students : [];
    const options_ = students.map(student => {
      const id = escapeHtml(student.id);
      const name = escapeHtml(student.name || student.id);
      return `<option value="${id}">${name}</option>`;
    }).join('');
    return `
      <div class="credits-panel">
        <div class="credits-panel__row">
          <label class="credits-panel__field">
            <span>${escapeHtml(t('credits.panel.student'))}</span>
            <select data-credits-student>
              ${options_ || `<option value="">${escapeHtml(t('credits.panel.noStudents'))}</option>`}
            </select>
          </label>
          <label class="credits-panel__field credits-panel__field--pack">
            <span>${escapeHtml(t('credits.cell.pack'))}</span>
            <input type="number" min="1" max="${MAX_PACK}" step="1" value="10" data-credits-pack />
          </label>
          <button type="button" class="credits-panel__button" data-credits-add>${escapeHtml(t('credits.cell.add'))}</button>
          <button type="button" class="credits-panel__button credits-panel__button--ghost" data-credits-charge>${escapeHtml(t('credits.cell.charge'))}</button>
        </div>
        <p class="credits-panel__status" data-credits-status role="status"></p>
      </div>`;
  }

  async function loadBalances(client) {
    if (!client || typeof client.from !== 'function') throw new Error('The credit client is unavailable.');
    const { data, error } = await client.from('lesson_credits').select('student_id, delta');
    if (error) throw error;
    return balances(data);
  }

  async function record(client, payload) {
    if (!client || typeof client.from !== 'function') throw new Error('The credit client is unavailable.');
    const { error } = await client.from('lesson_credits').insert(payload.row);
    if (error) throw new Error(error.message || 'The credit movement was refused.');
    return payload;
  }

  window.CosyFounderCredits = {
    MAX_PACK,
    MAX_NOTE,
    ENGLISH,
    balances,
    movement,
    noteTooLong,
    balanceLabel,
    badgeHtml,
    panelHtml,
    loadBalances,
    record
  };
})();
