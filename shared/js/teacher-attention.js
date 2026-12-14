/**
 * Teacher "Needs you" queue: a named, actionable view of the data the teacher
 * dashboard loads from teacher-scoped progress, submission, assignment and schedule data.
 */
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

  function defaultTranslate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function studentName(profile, id, labelFn) {
    if (typeof labelFn === 'function') {
      const label = labelFn(profile, id);
      if (label) return label;
    }
    if (profile && typeof profile.display_name === 'string' && profile.display_name.trim()) {
      return profile.display_name.trim();
    }
    if (profile && profile.email) return profile.email;
    return `Student ${String(id || '').slice(0, 8)}`;
  }

  function aggregateProgress(rows) {
    const byStudent = new Map();
    (Array.isArray(rows) ? rows : []).forEach(row => {
      const id = row && row.student_id;
      if (!id) return;
      const current = byStudent.get(id) || {
        student_id: id,
        profile: row.student_profile || null,
        answered: 0,
        correct: 0,
        last: 0
      };
      current.answered += Number(row.answered || 0);
      current.correct += Number(row.correct || 0);
      if (row.student_profile && !current.profile) current.profile = row.student_profile;
      const at = row.last_activity ? new Date(row.last_activity).getTime() : 0;
      if (at > current.last) current.last = at;
      byStudent.set(id, current);
    });
    return byStudent;
  }

  function computeAttention({
    progressRows,
    submissions,
    assignments,
    sessions,
    helpRequests,
    recapsToWrite,
    assignmentState = 'ready',
    scheduleState = 'ready',
    profilesMap,
    studentLabel,
    now = Date.now()
  }) {
    const byStudent = aggregateProgress(progressRows);
    const profiles = profilesMap && typeof profilesMap === 'object' ? profilesMap : {};
    const staleBefore = now - 14 * 24 * 60 * 60 * 1000;

    const quiet = [];
    const lowAccuracy = [];

    byStudent.forEach(student => {
      if (!student.profile && profiles[student.student_id]) {
        student.profile = profiles[student.student_id];
      }
      if (!student.last || student.last < staleBefore) {
        quiet.push({
          ...student,
          days: student.last ? Math.floor((now - student.last) / (24 * 60 * 60 * 1000)) : null
        });
        return;
      }
      if (student.answered >= 10) {
        const pct = Math.round((student.correct / student.answered) * 100);
        if (pct < 60) lowAccuracy.push({ ...student, pct });
      }
    });

    quiet.sort((a, b) => (a.last || 0) - (b.last || 0));
    lowAccuracy.sort((a, b) => a.pct - b.pct);

    const unreviewed = (Array.isArray(submissions) ? submissions : [])
      .filter(item => item && item.status !== 'reviewed');
    const reviewByStudent = new Map();
    unreviewed.forEach(item => {
      const id = item.student_id || 'unknown';
      const current = reviewByStudent.get(id) || {
        student_id: id,
        profile: profiles[id] || null,
        count: 0
      };
      current.count += 1;
      reviewByStudent.set(id, current);
    });
    const review = [...reviewByStudent.values()].sort((a, b) => b.count - a.count);
    const overdueAssignments = (Array.isArray(assignments) ? assignments : [])
      .filter(item => {
        if (!item || item.status !== 'assigned' || !item.due_at) return false;
        const dueAt = new Date(item.due_at).getTime();
        return Number.isFinite(dueAt) && dueAt < now;
      })
      .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime());
    const missedSessions = (Array.isArray(sessions) ? sessions : [])
      .filter(item => item && item.status === 'no_show')
      .map(item => {
        const studentId = item.studentId || item.student_id || '';
        const label = String(item.student || item.student_name || '').trim();
        if (!studentId && (!label || label === 'Student')) return null;
        const profile = item.studentProfile || item.student_profile || profiles[studentId] ||
          (label && label !== 'Student' ? { display_name: label } : null);
        return {
          student_id: studentId,
          student_name: studentName(profile, studentId, studentLabel),
          dateLabel: item.dateLabel || item.date_label || '',
          time: item.time || '',
          lesson: item.lessonTitle || item.lesson_title || item.kind || '',
          startsAt: item.startsAt || item.starts_at || ''
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const aTime = new Date(a.startsAt).getTime();
        const bTime = new Date(b.startsAt).getTime();
        return (Number.isFinite(aTime) ? aTime : 0) - (Number.isFinite(bTime) ? bTime : 0);
      });

    // Rows come from CosyHelpQueue: a student with a hand up is waiting right now.
    const helpWaiting = (Array.isArray(helpRequests) ? helpRequests : []).map(item => ({
      student_id: item.studentId || item.student_id || '',
      student_name: item.studentName || item.student_name || '',
      lesson: item.lesson || item.lessonTitle || '',
      requestedAt: item.requestedAt || 0
    })).sort((a, b) => a.requestedAt - b.requestedAt);

    // Rows come from CosyTeacherRecap.lessonsToRecap: the same list the bell counts.
    const recapSessions = (Array.isArray(recapsToWrite) ? recapsToWrite : []).map(item => {
      const studentId = item.studentId || item.student_id || '';
      const profile = item.studentProfile || item.student_profile || profiles[studentId] || null;
      return {
        student_id: studentId,
        student_name: studentName(profile, studentId, studentLabel),
        lesson: item.lessonTitle || item.lesson_title || item.kind || '',
        dateLabel: item.dateLabel || item.date_label || ''
      };
    });

    return {
      review,
      reviewCount: unreviewed.length,
      helpWaiting,
      recapSessions,
      quiet,
      lowAccuracy,
      overdueAssignments,
      missedSessions,
      assignmentState,
      scheduleState,
      // render() needs the same clock the rows were computed with.
      now,
      total: unreviewed.length + quiet.length + lowAccuracy.length + overdueAssignments.length +
        missedSessions.length + recapSessions.length + helpWaiting.length
    };
  }

  function overdueAssignmentHref(item) {
    if (!item || !item.homework_id || !item.student_id || !item.course_id || !item.lesson_id) return '';
    const params = new URLSearchParams();
    params.set('course', item.course_id);
    params.set('lesson', item.lesson_id);
    params.set('homework', item.homework_id);
    if (item.enrollment_id) params.set('enrollment', item.enrollment_id);
    params.set('student', item.student_id);
    return `homework.html?${params.toString()}`;
  }

  function namesFor(items, limit, labelFn, formatter) {
    return items.slice(0, limit).map(item => formatter(item, studentName(item.profile, item.student_id, labelFn))).join(' · ');
  }

  // In-page anchors point at sections the teacher workspace regroups into views, so the
  // dashboard marks them for its click handler; real pages are left alone.
  function navAttr(href, personRow) {
    if (personRow) return '';
    return String(href || '').charAt(0) === '#' ? ' data-teacher-nav' : '';
  }

  // A row about exactly one student acts on that student; a row about several acts on the list.
  function oneOf(list) {
    return Array.isArray(list) && list.length === 1 ? list[0] : null;
  }

  // A verb may only name someone we can actually name: "See Student 4f2a's progress" is worse
  // than the plural, so an unknown name falls back to it.
  function knownName(item, labelFn) {
    if (!item) return '';
    if (typeof labelFn === 'function') {
      const label = labelFn(item.profile, item.student_id);
      if (label && !/^Student\b/.test(label)) return String(label).trim();
    }
    const profile = item.profile;
    if (profile && typeof profile.display_name === 'string' && profile.display_name.trim()) {
      return profile.display_name.trim();
    }
    if (profile && profile.email) return profile.email;
    return '';
  }

  function studentAttr(item, labelFn) {
    if (!item || !item.student_id) return '';
    const name = knownName(item, labelFn);
    const nameAttr = name ? ` data-teacher-student-name="${escapeHtml(name)}"` : '';
    return ` data-teacher-student="${escapeHtml(item.student_id)}"${nameAttr}`;
  }

  function glyph(name) {
    return window.CosyIcons && typeof window.CosyIcons.svg === 'function'
      ? window.CosyIcons.svg(name, 'cosy-icon teacher-attention__glyph')
      : '';
  }

  function render(state, translate, studentLabel) {
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const total = state && state.total ? state.total : 0;
    const assignmentError = state && state.assignmentState === 'error';
    const scheduleError = state && state.scheduleState === 'error';
    const scheduleLoading = state && state.scheduleState === 'loading';
    const countLabel = total === 1 ? t('teacher.attention.itemsOne') : t('teacher.attention.items', { count: total });

    if (!state || (total === 0 && !assignmentError && !scheduleError && !scheduleLoading)) {
      return `
        <section class="teacher-card teacher-attention" aria-labelledby="teacher-attention-title">
          <div class="teacher-card__head">
            <div>
              <p class="teacher-card__eyebrow">${escapeHtml(t('teacher.attention.kicker'))}</p>
              <h2 id="teacher-attention-title">${escapeHtml(t('teacher.attention.title'))}</h2>
              <p class="teacher-card__hint">${escapeHtml(t('teacher.attention.hint'))}</p>
            </div>
            <span class="teacher-status-pill teacher-status-pill--green">${escapeHtml(t('teacher.attention.allClear'))}</span>
          </div>
          <p class="teacher-attention__clear">${escapeHtml(t('teacher.attention.allClearHint'))}</p>
        </section>`;
    }

    const progressVerb = item => {
      const named = knownName(item, studentLabel);
      return named
        ? t('teacher.attention.actionProgressOne', { name: named })
        : t('teacher.attention.actionProgress');
    };

    const alerts = [];

    if (assignmentError) {
      alerts.push(`<p class="teacher-attention__error" role="alert">${escapeHtml(t('teacher.attention.assignmentError'))}</p>`);
    }

    if (scheduleError) {
      alerts.push(`<p class="teacher-attention__error" role="alert">${escapeHtml(t('teacher.attention.scheduleError'))}</p>`);
    } else if (scheduleLoading) {
      alerts.push(`<p class="teacher-attention__status">${escapeHtml(t('teacher.attention.scheduleChecking'))}</p>`);
    }

    const rows = [];
    const now = state && state.now ? state.now : Date.now();

    if (state.helpWaiting && state.helpWaiting.length > 0) {
      const title = state.helpWaiting.length === 1
        ? t('teacher.attention.helpTitleOne')
        : t('teacher.attention.helpTitle', { count: state.helpWaiting.length });
      const names = state.helpWaiting.slice(0, 3).map(item => item.student_name).join(' · ');
      rows.push(`
        <a class="teacher-attention__item teacher-attention__item--urgent" href="classroom.html">
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('live')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.openClassroom'))}</span>
        </a>`);
    }

    state.overdueAssignments.slice(0, 3).forEach(item => {
      const name = studentName(item.student_profile || null, item.student_id, studentLabel);
      const assignmentHref = overdueAssignmentHref(item);
      // Without the assignment's own page this row is about one student, so it opens them.
      const personRow = !assignmentHref;
      const href = assignmentHref || '#my-students-section';
      const action = assignmentHref
        ? t('teacher.attention.openHomework')
        : t('teacher.attention.actionStudent');
      // "Overdue by 3 days" beats "Due 11/30/2026": one is a fact, the other is homework.
      const due = window.CosyDueWords ? window.CosyDueWords.words(item.due_at, now, 'teacher.attention') : null;
      const dueText = due
        ? t(due.key, due.params)
        : t('teacher.attention.dueDate', {
            date: window.CosyI18n && typeof window.CosyI18n.formatDate === 'function'
              ? window.CosyI18n.formatDate(item.due_at)
              : new Date(item.due_at).toLocaleDateString()
          });
      const detail = `${name} · ${item.title || ''} · ${dueText}`;
      rows.push(`
        <a class="teacher-attention__item" href="${escapeHtml(href)}"${navAttr(href, personRow)}${personRow ? studentAttr({ student_id: item.student_id, profile: item.student_profile }, studentLabel) : ''}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('clock')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(t('teacher.attention.overdueLabel'))}</strong>
            <small>${escapeHtml(detail)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(action)}</span>
        </a>`);
    });

    if (state.overdueAssignments.length > 3) {
      rows.push(`
        <a class="teacher-attention__item" href="#my-students-section"${navAttr('#my-students-section')}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('ellipsis')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(t('teacher.attention.moreOverdue', { count: state.overdueAssignments.length - 3 }))}</strong>
          </span>
          <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.openStudents'))}</span>
        </a>`);
    }

    if (state.review.length > 0) {
      const title = state.reviewCount === 1
        ? t('teacher.attention.reviewTitleOne')
        : t('teacher.attention.reviewTitle', { count: state.reviewCount });
      const names = namesFor(state.review, 3, studentLabel, (item, name) => `${name} (${item.count})`);
      const only = oneOf(state.review);
      const named = only ? knownName(only, studentLabel) : '';
      const action = named
        ? t('teacher.attention.actionGradeOne', { name: named })
        : t('teacher.attention.actionGrade');
      rows.push(`
        <a class="teacher-attention__item" href="#student-roster-section"${navAttr('#student-roster-section', !!only)}${studentAttr(only, studentLabel)}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('clipboard')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(action)}</span>
        </a>`);
    }

    if (state.recapSessions && state.recapSessions.length > 0) {
      const title = state.recapSessions.length === 1
        ? t('teacher.attention.recapTitleOne')
        : t('teacher.attention.recapTitle', { count: state.recapSessions.length });
      const names = state.recapSessions.slice(0, 3).map(item => item.student_name).join(' · ');
      rows.push(`
        <a class="teacher-attention__item" href="#teacher-recaps-section"${navAttr('#teacher-recaps-section')}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('send')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(state.recapSessions.length === 1 ? t('teacher.attention.actionRecap') : t('teacher.attention.writeRecaps'))}</span>
        </a>`);
    }

    if (state.quiet.length > 0) {
      const title = state.quiet.length === 1
        ? t('teacher.attention.quietTitleOne')
        : t('teacher.attention.quietTitle', { count: state.quiet.length });
      const names = namesFor(state.quiet, 3, studentLabel, (item, name) => name);
      const only = oneOf(state.quiet);
      rows.push(`
        <a class="teacher-attention__item" href="#my-students-section"${navAttr('#my-students-section', !!only)}${studentAttr(only, studentLabel)}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('moon')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(progressVerb(only))}</span>
        </a>`);
    }

    state.missedSessions.slice(0, 3).forEach(item => {
        const sessionTime = [item.dateLabel, item.time].filter(Boolean).join(' · ');
        const detail = [item.student_name, sessionTime, item.lesson].filter(Boolean).join(' · ');
        rows.push(`
          <a class="teacher-attention__item" href="#teacher-schedule-section"${navAttr('#teacher-schedule-section')}>
            <span class="teacher-attention__icon" aria-hidden="true">${glyph('calendar-x')}</span>
            <span class="teacher-attention__body">
              <strong>${escapeHtml(t('teacher.attention.missedSession'))}</strong>
              <small>${escapeHtml(detail)}</small>
            </span>
            <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.actionSchedule'))}</span>
          </a>`);
    });

    if (state.missedSessions.length > 3) {
        rows.push(`
          <a class="teacher-attention__item" href="#teacher-schedule-section"${navAttr('#teacher-schedule-section')}>
            <span class="teacher-attention__icon" aria-hidden="true">${glyph('ellipsis')}</span>
            <span class="teacher-attention__body">
              <strong>${escapeHtml(t('teacher.attention.moreMissedSessions', { count: state.missedSessions.length - 3 }))}</strong>
            </span>
            <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.actionSchedule'))}</span>
          </a>`);
    }

    if (state.lowAccuracy.length > 0) {
      const title = state.lowAccuracy.length === 1
        ? t('teacher.attention.accuracyTitleOne')
        : t('teacher.attention.accuracyTitle', { count: state.lowAccuracy.length });
      const names = namesFor(state.lowAccuracy, 3, studentLabel, (item, name) => `${name} ${item.pct}%`);
      const only = oneOf(state.lowAccuracy);
      rows.push(`
        <a class="teacher-attention__item" href="#my-students-section"${navAttr('#my-students-section', !!only)}${studentAttr(only, studentLabel)}>
          <span class="teacher-attention__icon" aria-hidden="true">${glyph('chart')}</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(progressVerb(only))}</span>
        </a>`);
    }

    return `
      <section class="teacher-card teacher-attention" aria-labelledby="teacher-attention-title">
        <div class="teacher-card__head">
          <div>
            <p class="teacher-card__eyebrow">${escapeHtml(t('teacher.attention.kicker'))}</p>
            <h2 id="teacher-attention-title">${escapeHtml(t('teacher.attention.title'))}</h2>
            <p class="teacher-card__hint">${escapeHtml(t('teacher.attention.hint'))}</p>
          </div>
          <span class="teacher-status-pill teacher-status-pill--amber">${escapeHtml(total > 0 ? countLabel : scheduleLoading ? t('teacher.attention.scheduleChecking') : t('teacher.attention.unavailable'))}</span>
        </div>
        ${alerts.join('')}
        <div class="teacher-attention__list">${listHtml(rows, t)}</div>
      </section>`;
  }

  // Five rows answer "what needs me now"; the rest are one press away, not deleted.
  const VISIBLE_ROWS = 5;

  function listHtml(rows, t) {
    if (rows.length <= VISIBLE_ROWS) return rows.join('');
    const moreLabel = t('teacher.attention.showAll', { count: rows.length });
    const lessLabel = t('teacher.attention.showLess');
    return `${rows.slice(0, VISIBLE_ROWS).join('')}
      <div class="teacher-attention__more" data-attention-more-list hidden>${rows.slice(VISIBLE_ROWS).join('')}</div>
      <button type="button" class="teacher-attention__more-toggle" data-attention-more aria-expanded="false"
        data-more-label="${escapeHtml(moreLabel)}" data-less-label="${escapeHtml(lessLabel)}">${escapeHtml(moreLabel)}</button>`;
  }

  function bindMore(container) {
    if (!container || typeof container.querySelector !== 'function') return;
    const button = container.querySelector('[data-attention-more]');
    const rest = container.querySelector('[data-attention-more-list]');
    if (!button || !rest) return;
    button.addEventListener('click', () => {
      const open = rest.hidden;
      rest.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? button.getAttribute('data-less-label') : button.getAttribute('data-more-label');
    });
  }

  function mount({ container, progressRows, submissions, assignments, sessions, helpRequests, recapsToWrite, assignmentState, scheduleState, profilesMap, studentLabel, now, translate }) {
    if (!container) return;
    const state = computeAttention({
      progressRows,
      submissions,
      assignments,
      sessions,
      helpRequests,
      recapsToWrite,
      assignmentState,
      scheduleState,
      profilesMap,
      studentLabel,
      now
    });
    container.innerHTML = render(state, translate || defaultTranslate, studentLabel);
    container.hidden = false;
    bindMore(container);
  }

  window.CosyTeacherAttention = { computeAttention, render, mount };
})();
