(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function translate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function formatDate(value, options) {
    if (window.CosyI18n && typeof window.CosyI18n.formatDate === 'function') {
      return window.CosyI18n.formatDate(value, options);
    }
    return new Date(value).toLocaleDateString(undefined, options);
  }

  function formatTime(value) {
    if (window.CosyI18n && typeof window.CosyI18n.formatDate === 'function') {
      return window.CosyI18n.formatDate(value, { hour: 'numeric', minute: '2-digit' });
    }
    return new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  function normaliseSession(row) {
    if (!row || typeof row !== 'object' || !row.starts_at) return null;
    const startsAt = new Date(row.starts_at);
    if (Number.isNaN(startsAt.getTime())) return null;

    const duration = Number(row.duration_minutes);
    return {
      id: String(row.teaching_session_id || ''),
      startsAt: startsAt.toISOString(),
      teacher: String(row.teacher_name || '').trim(),
      course: String(row.course_title || row.course_id || '').trim(),
      lesson: String(row.lesson_title || '').trim(),
      courseId: String(row.course_id || ''),
      lessonId: String(row.lesson_id || ''),
      roomId: String(row.room_id || ''),
      durationMinutes: Number.isFinite(duration) && duration > 0 ? duration : null
    };
  }

  // A lesson can be entered from 15 minutes before its start.
  const JOIN_WINDOW_MS = 15 * 60 * 1000;

  function joinHref(session) {
    if (!session || !session.lessonId) return '';
    const params = new URLSearchParams();
    if (session.courseId) params.set('course', session.courseId);
    params.set('lesson', session.lessonId);
    if (session.durationMinutes) params.set('durationMinutes', String(session.durationMinutes));
    return `classroom.html?${params.toString()}`;
  }

  function joinIsOpen(session, now) {
    if (!session || !session.lessonId) return false;
    const startsAt = new Date(session.startsAt).getTime();
    if (!Number.isFinite(startsAt)) return false;
    return startsAt - (Number(now) || Date.now()) <= JOIN_WINDOW_MS;
  }

  async function loadSessions(client) {
    if (!client || typeof client.rpc !== 'function') {
      throw new Error('The student schedule client is unavailable.');
    }

    const { data, error } = await client.rpc('list_my_scheduled_sessions', { p_limit: 3 });
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error('The scheduled-session response was not a list.');

    const sessions = data.map(normaliseSession);
    if (sessions.some(session => !session)) {
      throw new Error('A scheduled session had an invalid start time.');
    }
    return sessions;
  }

  function render(sessions, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const header = `
      <div class="student-upcoming__head">
        <div>
          <div class="student-upcoming__kicker">${escapeHtml(t('student.schedule.kicker'))}</div>
          <h2 class="student-upcoming__title" id="student-upcoming-title">${escapeHtml(t('student.schedule.title'))}</h2>
        </div>
      </div>`;

    if (opts.loading) {
      return `<div class="student-upcoming">${header}<p class="student-upcoming__message">${escapeHtml(t('student.schedule.loading'))}</p></div>`;
    }
    if (opts.error) {
      return `<div class="student-upcoming" role="alert">${header}<p class="student-upcoming__message">${escapeHtml(t('student.schedule.error'))}</p></div>`;
    }
    if (!Array.isArray(sessions) || sessions.length === 0) {
      return `<div class="student-upcoming">${header}<p class="student-upcoming__message">${escapeHtml(t('student.schedule.empty'))}</p></div>`;
    }

    const dateFormatter = opts.formatDate || (value => formatDate(value, { weekday: 'short', day: 'numeric', month: 'short' }));
    const timeFormatter = opts.formatTime || formatTime;
    const rows = sessions.slice(0, 3).map(session => {
      const when = escapeHtml(session.startsAt);
      const date = escapeHtml(dateFormatter(session.startsAt));
      const time = escapeHtml(timeFormatter(session.startsAt));
      const course = escapeHtml(session.course || t('student.schedule.course'));
      const lesson = session.lesson
        ? `<span class="student-upcoming__lesson">${escapeHtml(session.lesson)}</span>`
        : '';
      const teacher = session.teacher
        ? `<span class="student-upcoming__teacher">${escapeHtml(t('student.schedule.withTeacher', { teacher: session.teacher }))}</span>`
        : '';
      const join = joinIsOpen(session, opts.now)
        ? `<a class="student-upcoming__join" href="${escapeHtml(joinHref(session))}">${escapeHtml(t('student.schedule.joinNow'))}</a>`
        : '';
      return `
        <li class="student-upcoming__item" data-session-id="${escapeHtml(session.id)}">
          <time class="student-upcoming__time" datetime="${when}">
            <span>${date}</span>
            <strong>${time}</strong>
          </time>
          <div class="student-upcoming__details">
            <strong>${course}</strong>
            ${lesson}
            ${teacher}
          </div>
          ${join}
        </li>`;
    }).join('');

    return `<div class="student-upcoming">${header}<ol class="student-upcoming__list">${rows}</ol></div>`;
  }

  async function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;

    const t = opts.translate || translate;
    container.innerHTML = render([], { loading: true, translate: t });
    try {
      const sessions = await loadSessions(opts.client);
      container.innerHTML = render(sessions, {
        translate: t,
        formatDate: opts.formatDate,
        formatTime: opts.formatTime,
        now: opts.now
      });
      if (typeof opts.onData === 'function') opts.onData(sessions);
    } catch (error) {
      console.error('[StudentSchedule] Could not load upcoming sessions:', error);
      container.innerHTML = render([], { error: true, translate: t });
    }
  }

  window.CosyStudentSchedule = {
    JOIN_WINDOW_MS,
    normaliseSession,
    joinHref,
    joinIsOpen,
    loadSessions,
    render,
    mount
  };
})();
