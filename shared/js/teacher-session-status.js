/**
 * Teacher "Lessons without a status" card.
 *
 * A lesson is awaiting a status when its row in public.teaching_sessions is still
 * 'scheduled' but its end time has passed. The teacher says what happened
 * (took place / student did not come / cancelled) and the row is updated, which is
 * what makes "Missed sessions" in Class health and the weekly count meaningful.
 *
 * It uses what already exists: the list_my_teaching_sessions function to read, and the
 * "Teachers update own teaching sessions" policy to write. It adds no table, column
 * or permission. The write only applies while the row is still 'scheduled', so a stale
 * tab can never overwrite a status that was set somewhere else.
 *
 * An optional comment is a private note. It is saved in public.teaching_session_notes, which only the
 * teacher of the session and the founder can read; a student has no access to it. It is never written
 * to public.teaching_sessions, because a student can read every column of their own session rows.
 * The status is saved first (and only while the lesson is still 'scheduled'), then the comment is
 * appended to any earlier note, tied to the note's updated_at so a stale tab cannot overwrite it.
 * If the status saves but the comment cannot, the teacher is told, and the status stays saved.
 */
(function () {
  'use strict';

  const LOOKBACK_DAYS = 14;
  const MAX_ROWS_SHOWN = 5;
  const MAX_COMMENT = 500;
  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * MINUTE;

  const CHOICES = [
    { value: 'completed', label: 'Lesson took place' },
    { value: 'no_show', label: 'Student did not come' },
    { value: 'cancelled', label: 'Lesson cancelled' }
  ];
  const VALID = new Set(CHOICES.map(choice => choice.value));

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Accepts a database row (snake_case) or a schedule session (camelCase).
  function normaliseSession(row) {
    if (!row || typeof row !== 'object') return null;
    const startsAt = new Date(row.starts_at || row.startsAt || '').getTime();
    if (!Number.isFinite(startsAt)) return null;
    const duration = Number(row.duration_minutes != null ? row.duration_minutes : row.durationMinutes);
    return {
      id: row.teaching_session_id || row.id || '',
      student: row.student_name || row.student || 'Student',
      course: row.course_title || row.course || '',
      lesson: row.lesson_title || row.lessonTitle || '',
      startsAt,
      durationMinutes: Number.isFinite(duration) && duration > 0 ? duration : 60,
      status: String(row.status || 'scheduled').toLowerCase()
    };
  }

  function isAwaitingStatus(session, now) {
    const s = normaliseSession(session);
    if (!s || !s.id) return false;
    return s.status === 'scheduled' && s.startsAt + s.durationMinutes * MINUTE <= now;
  }

  // Oldest first: those are the lessons the teacher has owed a status the longest.
  function findAwaiting(rows, now, lookbackDays) {
    const since = now - (lookbackDays || LOOKBACK_DAYS) * DAY;
    return (Array.isArray(rows) ? rows : [])
      .map(normaliseSession)
      .filter(s => s && s.startsAt >= since && isAwaitingStatus(s, now))
      .sort((a, b) => a.startsAt - b.startsAt);
  }

  function summariseWeek(sessions, now) {
    const list = (Array.isArray(sessions) ? sessions : []).map(normaliseSession).filter(Boolean);
    return {
      planned: list.filter(s => s.status !== 'cancelled').length,
      completed: list.filter(s => s.status === 'completed').length,
      missed: list.filter(s => s.status === 'no_show').length,
      awaiting: list.filter(s => isAwaitingStatus(s, now)).length
    };
  }

  function describeWeek(sessions, now) {
    const week = summariseWeek(sessions, now);
    const parts = [`${week.completed} taught`];
    if (week.awaiting) parts.push(`${week.awaiting} awaiting status`);
    if (week.missed) parts.push(`${week.missed} missed`);
    return parts.join(' · ');
  }

  function formatWhen(startsAt) {
    const date = new Date(startsAt);
    const day = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    return { day, time };
  }

  async function loadAwaiting(client, now) {
    if (!client || typeof client.rpc !== 'function') return null;
    const { data, error } = await client.rpc('list_my_teaching_sessions', {
      p_from: new Date(now - LOOKBACK_DAYS * DAY).toISOString(),
      p_to: new Date(now).toISOString()
    });
    if (error) throw error;
    return findAwaiting(data, now);
  }

  function cleanComment(comment) {
    return String(comment == null ? '' : comment).trim().slice(0, MAX_COMMENT);
  }

  // Appends to the teacher's private note on this session, or creates it. The write is tied to the version
  // that was read, so a note edited in another tab is never overwritten.
  async function saveNote(client, sessionId, note) {
    const read = await client
      .from('teaching_session_notes')
      .select('notes, updated_at')
      .eq('teaching_session_id', sessionId);
    if (read.error) throw read.error;
    const existing = Array.isArray(read.data) && read.data.length ? read.data[0] : null;
    if (existing) {
      const text = existing.notes && String(existing.notes).trim()
        ? `${String(existing.notes).trimEnd()}\n\n${note}`
        : note;
      let query = client.from('teaching_session_notes').update({ notes: text }).eq('teaching_session_id', sessionId);
      if (existing.updated_at) query = query.eq('updated_at', existing.updated_at);
      const { data, error } = await query.select('teaching_session_id');
      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) throw new Error('The note was edited in the meantime.');
      return;
    }
    const { data, error } = await client
      .from('teaching_session_notes')
      .insert({ teaching_session_id: sessionId, notes: note })
      .select('teaching_session_id');
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) throw new Error('The note was not saved.');
  }

  // Only changes a row that is still 'scheduled'. Row-level security hides rows the
  // teacher does not own by returning nothing, so "no row updated" covers both cases.
  // Resolves to { session, commentSaved }.
  async function setStatus(client, sessionId, status, comment) {
    if (!VALID.has(status)) throw new Error('Choose what happened first.');
    if (!sessionId) throw new Error('This lesson could not be identified.');
    const note = cleanComment(comment);
    const { data, error } = await client
      .from('teaching_sessions')
      .update({ status })
      .eq('teaching_session_id', sessionId)
      .eq('status', 'scheduled')
      .select('teaching_session_id');
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('This lesson could not be updated. It may already have a status.');
    }
    let commentSaved = true;
    if (note) {
      try {
        await saveNote(client, sessionId, note);
      } catch (noteError) {
        console.warn('[teacher-session-status] The status was saved but the comment was not:', noteError);
        commentSaved = false;
      }
    }
    return { session: data[0], commentSaved };
  }

  function render(rows, state) {
    const shown = rows.slice(0, MAX_ROWS_SHOWN);
    const more = rows.length - shown.length;
    const items = shown.map(s => {
      const when = formatWhen(s.startsAt);
      const detail = [s.lesson || s.course, when.day].filter(Boolean).join(' · ');
      const draft = (state && state.drafts && state.drafts[s.id]) || {};
      const options = CHOICES.map(c =>
        `<option value="${c.value}"${draft.status === c.value ? ' selected' : ''}>${escapeHtml(c.label)}</option>`).join('');
      const open = !!draft.open;
      return `
        <div class="tss-row" data-session-id="${escapeHtml(s.id)}">
          <div class="tss-when"><strong>${escapeHtml(when.time)}</strong></div>
          <div class="tss-who"><strong>${escapeHtml(s.student)}</strong><small>${escapeHtml(detail)}</small></div>
          <div class="tss-actions">
            <select class="tss-select" aria-label="What happened in the lesson with ${escapeHtml(s.student)}">${options}</select>
            <button type="button" class="tss-confirm" data-confirm>Confirm</button>
          </div>
          <div class="tss-extra">
            <label class="tss-toggle"><input type="checkbox" class="tss-toggle-input"${open ? ' checked' : ''}> Add a comment</label>
            <textarea class="tss-comment" rows="2" maxlength="${MAX_COMMENT}"${open ? '' : ' hidden'} aria-label="Comment about the lesson with ${escapeHtml(s.student)}" placeholder="Private note: only you and the founder can see this.">${escapeHtml(draft.comment || '')}</textarea>
          </div>
        </div>`;
    }).join('');
    const done = !rows.length
      ? '<p class="tss-done">All lessons have a status. Nice and tidy.</p>'
      : '';
    const moreNote = more > 0
      ? `<p class="tss-more">${more} more ${more === 1 ? 'lesson is' : 'lessons are'} waiting. They appear once you confirm these.</p>`
      : '';
    const message = state && state.error
      ? `<p class="tss-error" role="alert">${escapeHtml(state.error)}</p>`
      : state && state.warning
        ? `<p class="tss-error" role="alert">${escapeHtml(state.warning)}</p>`
        : '';
    return `
      <section class="teacher-card teacher-session-status" aria-labelledby="tss-title">
        <div class="teacher-card__head"><div>
          <p class="teacher-card__eyebrow">Needs your confirmation</p>
          <h2 id="tss-title">Lessons without a status</h2>
          <p class="teacher-card__hint">Tell us what happened so your week and Class health stay accurate.</p>
        </div></div>
        ${message}${items}${moreNote}${done}
      </section>`;
  }

  function mount(options) {
    const container = options && options.container;
    const client = options && options.client;
    const onCount = (options && options.onCount) || function () {};
    const onChanged = (options && options.onChanged) || function () {};
    const clock = (options && options.now) || Date.now;
    if (!container) return { refresh: async function () {} };

    let rows = [];
    let busy = false;
    let drafts = {};

    // Re-rendering rebuilds every row, so what the teacher already chose or typed is kept.
    function capture() {
      container.querySelectorAll('[data-session-id]').forEach(row => {
        const select = row.querySelector('.tss-select');
        const area = row.querySelector('.tss-comment');
        drafts[row.getAttribute('data-session-id')] = {
          status: select ? select.value : '',
          comment: area ? area.value : '',
          open: !!(area && !area.hidden)
        };
      });
    }

    function paint(state) {
      capture();
      container.innerHTML = render(rows, Object.assign({ drafts }, state));
      container.hidden = false;
    }

    container.addEventListener('change', event => {
      const toggle = event.target.closest('.tss-toggle-input');
      if (!toggle) return;
      const area = toggle.closest('[data-session-id]').querySelector('.tss-comment');
      area.hidden = !toggle.checked;
      if (toggle.checked) area.focus();
    });

    async function refresh() {
      try {
        const found = await loadAwaiting(client, clock());
        if (found === null) { container.hidden = true; onCount(null); return; }
        rows = found;
        onCount(rows.length);
        if (rows.length) paint(); else container.hidden = true;
      } catch (error) {
        // The dashboard works without this card, so a failed read stays quiet.
        console.warn('[teacher-session-status] Could not load lessons without a status:', error);
        container.hidden = true;
        onCount(null);
      }
    }

    container.addEventListener('click', async event => {
      const button = event.target.closest('[data-confirm]');
      if (!button || busy) return;
      const row = button.closest('[data-session-id]');
      const select = row && row.querySelector('.tss-select');
      if (!row || !select) return;
      const area = row.querySelector('.tss-comment');
      const comment = area && !area.hidden ? area.value : '';
      busy = true;
      button.disabled = true;
      try {
        const result = await setStatus(client, row.getAttribute('data-session-id'), select.value, comment);
        delete drafts[row.getAttribute('data-session-id')];
        rows = rows.filter(s => s.id !== row.getAttribute('data-session-id'));
        onCount(rows.length);
        paint(result.commentSaved === false
          ? { warning: 'The status was saved, but your comment could not be saved. You can add it again later.' }
          : undefined);
        onChanged();
      } catch (error) {
        const state = { error: error && error.message ? error.message : 'Could not save. Please try again.' };
        paint(state);
        // Re-sync in case the lesson was already updated elsewhere, keeping the message on screen.
        try {
          const fresh = await loadAwaiting(client, clock());
          if (fresh) {
            rows = fresh;
            onCount(rows.length);
            if (rows.length) paint(state); else container.hidden = true;
          }
        } catch (syncError) {
          console.warn('[teacher-session-status] Could not re-sync after a failed save:', syncError);
        }
      } finally {
        busy = false;
      }
    });

    refresh();
    return { refresh };
  }

  window.CosyTeacherSessionStatus = {
    CHOICES,
    MAX_COMMENT,
    LOOKBACK_DAYS,
    normaliseSession,
    isAwaitingStatus,
    findAwaiting,
    summariseWeek,
    describeWeek,
    setStatus,
    render,
    mount
  };
})();
