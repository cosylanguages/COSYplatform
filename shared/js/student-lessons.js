/**
 * Student "My lessons": a history of lessons that already started.
 *
 * Reads public.teaching_sessions directly under the existing student read policy, so it
 * adds no table, function or permission. Upcoming lessons stay in "Upcoming lessons".
 *
 * Privacy: it asks for an explicit list of columns and never requests `notes`. Lesson notes
 * belong to the teacher; this card must not show them or fetch them.
 *
 * Wording: a lesson the teacher marked 'no_show' is shown as "Missed" (neutral, no blame),
 * and a lesson that ended but has no status yet is "Awaiting confirmation".
 */
(function () {
  'use strict';

  const WINDOW_DAYS = 30;     // the summary line
  const LOOKBACK_DAYS = 90;   // how far back the list reaches
  const FETCH_LIMIT = 60;
  const PAGE_SIZE = 10;
  const MINUTE = 60 * 1000;
  const DAY = 24 * 60 * MINUTE;
  // Never add `notes` here.
  const COLUMNS = 'teaching_session_id, teacher_id, course_id, lesson_title, starts_at, duration_minutes, status';

  const ENGLISH = {
    'student.lessons.kicker': 'Your history',
    'student.lessons.title': 'My lessons',
    'student.lessons.loading': 'Loading your lessons…',
    'student.lessons.empty': 'No lessons yet. After your first lesson, it will appear here.',
    'student.lessons.error': 'Your lessons are unavailable right now. Please try again later.',
    'student.lessons.window': 'Last 30 days',
    'student.lessons.status.completed': 'Took place',
    'student.lessons.status.no_show': 'Missed',
    'student.lessons.status.teacher_absent': 'Teacher absent',
    'student.lessons.status.rescheduled': 'Rescheduled',
    'student.lessons.status.cancelled': 'Cancelled',
    'student.lessons.status.pending': 'Awaiting confirmation',
    'student.lessons.showMore': 'Show more',
    'student.schedule.withTeacher': 'With {teacher}',
    'student.schedule.course': 'Course not specified'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Uses the page's translator when it knows the key, and English otherwise.
  function makeTranslator(translate) {
    return function t(key, params) {
      let text = typeof translate === 'function' ? translate(key, params) : key;
      if (!text || text === key) text = ENGLISH[key] || key;
      return String(text).replace(/\{(\w+)\}/g, (match, name) =>
        params && params[name] != null ? params[name] : match);
    };
  }

  function normaliseSession(row) {
    if (!row || typeof row !== 'object') return null;
    const startsAt = new Date(row.starts_at || '').getTime();
    if (!Number.isFinite(startsAt)) return null;
    const duration = Number(row.duration_minutes);
    return {
      id: String(row.teaching_session_id || ''),
      teacherId: row.teacher_id || '',
      courseId: row.course_id || '',
      lesson: String(row.lesson_title || '').trim(),
      startsAt,
      durationMinutes: Number.isFinite(duration) && duration > 0 ? duration : 60,
      status: String(row.status || 'scheduled').toLowerCase()
    };
  }

  // completed / no_show / teacher_absent / rescheduled / cancelled / pending, or null when the
  // lesson is not history yet. A lesson we failed to teach is history too: the student is owed it.
  const SETTLED = ['completed', 'no_show', 'teacher_absent', 'rescheduled', 'cancelled'];

  function statusKey(session, now) {
    if (SETTLED.indexOf(session.status) !== -1) {
      return session.status;
    }
    if (session.status === 'scheduled') {
      return session.startsAt + session.durationMinutes * MINUTE <= now ? 'pending' : null;
    }
    return null;
  }

  // Newest first. Lessons that have not started, or are still running, are left out.
  function selectHistory(rows, now) {
    return (Array.isArray(rows) ? rows : [])
      .map(normaliseSession)
      .filter(session => session && session.startsAt <= now && statusKey(session, now))
      .map(session => Object.assign({}, session, { key: statusKey(session, now) }))
      .sort((a, b) => b.startsAt - a.startsAt);
  }

  function summarise(history, now) {
    const since = now - WINDOW_DAYS * DAY;
    const recent = history.filter(session => session.startsAt >= since);
    return {
      completed: recent.filter(session => session.key === 'completed').length,
      no_show: recent.filter(session => session.key === 'no_show').length,
      teacher_absent: recent.filter(session => session.key === 'teacher_absent').length,
      cancelled: recent.filter(session => session.key === 'cancelled').length
    };
  }

  async function lookup(client, table, columns, ids) {
    // A name that cannot be read costs a label, never the list.
    if (!ids.length) return new Map();
    try {
      const { data, error } = await client.from(table).select(columns).in('id', ids);
      if (error || !Array.isArray(data)) return new Map();
      return new Map(data.map(row => [row.id, row]));
    } catch (error) {
      return new Map();
    }
  }

  // A database that does not track lessons yet (no teaching_sessions table) has no history to show.
  // That is the normal "no lessons yet" state, not an error the student should see.
  function isMissingTable(error) {
    const code = String((error && error.code) || '');
    const message = String((error && error.message) || '');
    return code === 'PGRST205' || code === '42P01' || /could not find the table|schema cache|does not exist/i.test(message);
  }

  async function loadHistory(client, now, studentId) {
    if (!client || typeof client.from !== 'function') throw new Error('The lessons client is unavailable.');
    let query = client.from('teaching_sessions').select(COLUMNS);
    // Only the signed-in student's own lessons, even for an account that can read more.
    if (studentId) query = query.eq('student_id', studentId);
    const { data, error } = await query
      .gte('starts_at', new Date(now - LOOKBACK_DAYS * DAY).toISOString())
      .lte('starts_at', new Date(now).toISOString())
      .order('starts_at', { ascending: false })
      .limit(FETCH_LIMIT);
    if (error) {
      if (isMissingTable(error)) return [];
      throw error;
    }
    if (!Array.isArray(data)) throw new Error('The lessons response was not a list.');

    const history = selectHistory(data, now);
    const teachers = await lookup(client, 'profiles', 'id, display_name', [...new Set(history.map(s => s.teacherId).filter(Boolean))]);
    const courses = await lookup(client, 'courses', 'id, title', [...new Set(history.map(s => s.courseId).filter(Boolean))]);
    return history.map(session => Object.assign({}, session, {
      teacher: ((teachers.get(session.teacherId) || {}).display_name || '').trim(),
      course: ((courses.get(session.courseId) || {}).title || '').trim()
    }));
  }

  function formatDate(value, options) {
    if (window.CosyI18n && typeof window.CosyI18n.formatDate === 'function') {
      return window.CosyI18n.formatDate(value, options);
    }
    return new Date(value).toLocaleString(undefined, options);
  }

  function header(t) {
    return `<div class="student-lessons__head"><div>
      <div class="student-lessons__kicker">${escapeHtml(t('student.lessons.kicker'))}</div>
      <h2 class="student-lessons__title" id="student-lessons-title">${escapeHtml(t('student.lessons.title'))}</h2>
    </div></div>`;
  }

  function render(state, options) {
    const t = (options && options.t) || makeTranslator();
    const wrap = body => `<div class="student-lessons">${header(t)}${body}</div>`;
    if (state.loading) return wrap(`<p class="student-lessons__message">${escapeHtml(t('student.lessons.loading'))}</p>`);
    if (state.error) return `<div class="student-lessons" role="alert">${header(t)}<p class="student-lessons__message">${escapeHtml(t('student.lessons.error'))}</p></div>`;
    if (!state.history.length) return wrap(`<p class="student-lessons__message">${escapeHtml(t('student.lessons.empty'))}</p>`);

    const counts = summarise(state.history, state.now);
    const summary = `<p class="student-lessons__summary"><span>${escapeHtml(t('student.lessons.window'))}</span>
      <span>${escapeHtml(t('student.lessons.status.completed'))}: <strong>${counts.completed}</strong></span>
      <span>${escapeHtml(t('student.lessons.status.no_show'))}: <strong>${counts.no_show}</strong></span>
      ${counts.teacher_absent ? `<span>${escapeHtml(t('student.lessons.status.teacher_absent'))}: <strong>${counts.teacher_absent}</strong></span>` : ''}
      <span>${escapeHtml(t('student.lessons.status.cancelled'))}: <strong>${counts.cancelled}</strong></span></p>`;

    const shown = state.history.slice(0, state.visible);
    const items = shown.map(session => {
      const date = formatDate(session.startsAt, { weekday: 'short', day: 'numeric', month: 'short' });
      const time = formatDate(session.startsAt, { hour: 'numeric', minute: '2-digit' });
      const title = session.lesson || session.course || t('student.schedule.course');
      const teacher = session.teacher ? t('student.schedule.withTeacher', { teacher: session.teacher }) : '';
      return `<li class="student-lessons__item">
        <div class="student-lessons__when"><strong>${escapeHtml(date)}</strong><small>${escapeHtml(time)}</small></div>
        <div class="student-lessons__what"><strong>${escapeHtml(title)}</strong>${teacher ? `<small>${escapeHtml(teacher)}</small>` : ''}</div>
        <span class="student-lessons__status student-lessons__status--${escapeHtml(session.key)}">${escapeHtml(t('student.lessons.status.' + session.key))}</span>
      </li>`;
    }).join('');
    const more = state.history.length > shown.length
      ? `<button type="button" class="student-lessons__more" data-lessons-more>${escapeHtml(t('student.lessons.showMore'))}</button>`
      : '';
    return wrap(`${summary}<ul class="student-lessons__list">${items}</ul>${more}`);
  }

  async function mount(options) {
    const container = options && options.container;
    if (!container) return;
    const t = makeTranslator(options.translate);
    const clock = options.now || Date.now;
    const state = { loading: true, error: false, history: [], visible: PAGE_SIZE, now: clock() };
    const paint = () => { container.innerHTML = render(state, { t }); };

    container.addEventListener('click', event => {
      if (!event.target.closest('[data-lessons-more]')) return;
      state.visible += PAGE_SIZE;
      paint();
    });

    paint();
    try {
      state.now = clock();
      state.history = await loadHistory(options.client, state.now, options.studentId);
      state.loading = false;
    } catch (error) {
      console.error('[StudentLessons] Could not load lessons:', error);
      state.loading = false;
      state.error = true;
    }
    paint();
    if (typeof options.onData === 'function') options.onData(state.history);
  }

  window.CosyStudentLessons = {
    COLUMNS,
    PAGE_SIZE,
    normaliseSession,
    statusKey,
    selectHistory,
    summarise,
    isMissingTable,
    loadHistory,
    render,
    mount
  };
})();
