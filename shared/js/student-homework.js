(function () {
  'use strict';

  const STATUSES = new Set(['assigned', 'submitted', 'reviewed', 'done', 'cancelled']);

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

  function normaliseHomework(row) {
    if (!row || typeof row !== 'object') return null;
    const dueAt = row.due_at ? new Date(row.due_at) : null;
    if (row.due_at && Number.isNaN(dueAt.getTime())) return null;
    if (!row.homework_id || !String(row.title || '').trim() || !STATUSES.has(row.status)) return null;

    return {
      id: String(row.homework_id),
      title: String(row.title).trim(),
      status: row.status,
      dueAt: dueAt ? dueAt.toISOString() : '',
      courseId: String(row.course_id || ''),
      courseTitle: String(row.course_title || row.course_id || ''),
      lessonId: String(row.lesson_id || ''),
      // What the teacher wrote, and when: the queue reads both to say "feedback is here".
      feedback: String(row.feedback || '').trim(),
      reviewedAt: row.reviewed_at ? String(row.reviewed_at) : '',
      recapId: row.recap_id ? String(row.recap_id) : ''
    };
  }

  async function loadHomework(client) {
    if (!client || typeof client.rpc !== 'function') {
      throw new Error('The student homework client is unavailable.');
    }
    const { data, error } = await client.rpc('list_my_homework');
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error('The student homework response was not a list.');

    const rows = data.map(normaliseHomework);
    if (rows.some(row => !row)) throw new Error('A homework assignment had invalid data.');
    return rows.filter(row => row.status !== 'cancelled');
  }

  function homeworkHref(homework) {
    const params = new URLSearchParams();
    if (homework.courseId) params.set('course', homework.courseId);
    if (homework.lessonId) params.set('lesson', homework.lessonId);
    if (homework.courseId && homework.lessonId) params.set('homework', homework.id);
    const query = params.toString();
    return `homework.html${query ? `?${query}` : ''}`;
  }

  function assignmentState(homework, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    if (homework.status === 'assigned') {
      const now = Number.isFinite(opts.now) ? opts.now : Date.now();
      if (homework.dueAt && new Date(homework.dueAt).getTime() < now) {
        return { label: t('homework.overdue'), className: 'is-overdue' };
      }
      if (homework.dueAt) {
        const formatDate = opts.formatDate || (value => new Date(value).toLocaleDateString());
        return {
          label: t('homework.due', { date: formatDate(homework.dueAt) }),
          className: 'is-assigned'
        };
      }
      return { label: t('homework.notStarted'), className: 'is-assigned' };
    }
    if (homework.status === 'submitted') {
      // A state, not a confirmation: the toast says "submitted", the row says who has it.
      return { label: t('homework.withTeacher'), className: 'is-submitted' };
    }
    if (homework.status === 'reviewed') {
      return { label: t('homework.reviewed'), className: 'is-done' };
    }
    return { label: t('homework.done'), className: 'is-done' };
  }

  function render(assignments, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const header = `
      <div class="student-homework__head">
        <div>
          <div class="student-homework__kicker">${escapeHtml(t('student.homework.kicker'))}</div>
          <h2 class="student-homework__title" id="student-homework-title">${escapeHtml(t('homework.inboxTitle'))}</h2>
        </div>
        <a class="student-homework__all" href="homework.html">${escapeHtml(t('homework.openHomework'))}</a>
      </div>`;

    if (opts.loading) {
      return `<section class="student-homework">${header}<p class="student-homework__message">${escapeHtml(t('student.homework.loading'))}</p></section>`;
    }
    if (opts.error) {
      return `<section class="student-homework" role="alert">${header}<p class="student-homework__message">${escapeHtml(t('student.homework.error'))}</p></section>`;
    }

    const rows = (Array.isArray(assignments) ? assignments : [])
      .filter(item => item && item.status !== 'cancelled')
      .slice(0, 3);
    if (rows.length === 0) {
      return `<section class="student-homework">${header}<p class="student-homework__message">${escapeHtml(t('student.homework.empty'))}</p></section>`;
    }

    const list = rows.map(homework => {
      const state = assignmentState(homework, opts);
      return `
        <li class="student-homework__row">
          <a class="student-homework__item" href="${escapeHtml(homeworkHref(homework))}">
            <span class="student-homework__copy">
              <strong>${escapeHtml(homework.title)}</strong>
              <span>${escapeHtml(homework.courseTitle || t('student.schedule.course'))}</span>
            </span>
            <span class="student-homework__status ${state.className}">${escapeHtml(state.label)}</span>
            <span class="student-homework__arrow" aria-hidden="true">→</span>
          </a>
        </li>`;
    }).join('');

    return `<section class="student-homework">${header}<ul class="student-homework__list">${list}</ul></section>`;
  }

  async function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;

    const t = opts.translate || translate;
    container.innerHTML = render([], { loading: true, translate: t });
    try {
      const assignments = await loadHomework(opts.client);
      container.innerHTML = render(assignments, {
        translate: t,
        formatDate: opts.formatDate,
        now: opts.now
      });
      if (typeof opts.onData === 'function') opts.onData(assignments);
    } catch (error) {
      console.error('[StudentHomework] Could not load assignments:', error);
      container.innerHTML = render([], { error: true, translate: t });
    }
  }

  window.CosyStudentHomework = {
    normaliseHomework,
    loadHomework,
    render,
    mount
  };
})();
