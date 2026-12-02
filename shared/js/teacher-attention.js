/**
 * Teacher "Needs you" queue: a named, actionable view of the data the teacher
 * dashboard already loads (lesson_progress and lesson_submissions). It adds no
 * queries and no new permissions.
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

  function computeAttention({ progressRows, submissions, profilesMap, now = Date.now() }) {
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

    return {
      review,
      reviewCount: unreviewed.length,
      quiet,
      lowAccuracy,
      total: unreviewed.length + quiet.length + lowAccuracy.length
    };
  }

  function namesFor(items, limit, labelFn, formatter) {
    return items.slice(0, limit).map(item => formatter(item, studentName(item.profile, item.student_id, labelFn))).join(' · ');
  }

  function render(state, translate, studentLabel) {
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const total = state && state.total ? state.total : 0;
    const countLabel = total === 1 ? t('teacher.attention.itemsOne') : t('teacher.attention.items', { count: total });

    if (!state || total === 0) {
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

    const rows = [];

    if (state.review.length > 0) {
      const title = state.reviewCount === 1
        ? t('teacher.attention.reviewTitleOne')
        : t('teacher.attention.reviewTitle', { count: state.reviewCount });
      const names = namesFor(state.review, 3, studentLabel, (item, name) => `${name} (${item.count})`);
      rows.push(`
        <a class="teacher-attention__item" href="#student-roster-section">
          <span class="teacher-attention__icon" aria-hidden="true">📝</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.review'))}</span>
        </a>`);
    }

    if (state.quiet.length > 0) {
      const title = state.quiet.length === 1
        ? t('teacher.attention.quietTitleOne')
        : t('teacher.attention.quietTitle', { count: state.quiet.length });
      const names = namesFor(state.quiet, 3, studentLabel, (item, name) => name);
      rows.push(`
        <a class="teacher-attention__item" href="#my-students-section">
          <span class="teacher-attention__icon" aria-hidden="true">⏰</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.openStudents'))}</span>
        </a>`);
    }

    if (state.lowAccuracy.length > 0) {
      const title = state.lowAccuracy.length === 1
        ? t('teacher.attention.accuracyTitleOne')
        : t('teacher.attention.accuracyTitle', { count: state.lowAccuracy.length });
      const names = namesFor(state.lowAccuracy, 3, studentLabel, (item, name) => `${name} ${item.pct}%`);
      rows.push(`
        <a class="teacher-attention__item" href="#my-students-section">
          <span class="teacher-attention__icon" aria-hidden="true">🎯</span>
          <span class="teacher-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="teacher-attention__action">${escapeHtml(t('teacher.attention.openStudents'))}</span>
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
          <span class="teacher-status-pill teacher-status-pill--amber">${escapeHtml(countLabel)}</span>
        </div>
        <div class="teacher-attention__list">${rows.join('')}</div>
      </section>`;
  }

  function mount({ container, progressRows, submissions, profilesMap, studentLabel, now, translate }) {
    if (!container) return;
    const state = computeAttention({ progressRows, submissions, profilesMap, now });
    container.innerHTML = render(state, translate || defaultTranslate, studentLabel);
    container.hidden = false;
  }

  window.CosyTeacherAttention = { computeAttention, render, mount };
})();
