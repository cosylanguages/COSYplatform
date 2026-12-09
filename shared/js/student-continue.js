/**
 * Student "Continue" band: one honest resume/start action backed by
 * lesson_progress, the active enrollment and the course roadmap.
 *
 * It deliberately does not claim a slide position or completion: the platform
 * does not persist either. "Resume" means the last lesson with answered work.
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

  function defaultFormatDate(value) {
    if (!value) return '';
    try {
      if (window.CosyI18n && typeof window.CosyI18n.formatDate === 'function') {
        return window.CosyI18n.formatDate(value, { day: 'numeric', month: 'short' });
      }
      return new Date(value).toLocaleDateString();
    } catch (e) {
      return '';
    }
  }

  function lessonUrl(courseId, lessonPath, enrollmentId) {
    const params = new URLSearchParams();
    params.set('lesson', lessonPath);
    if (courseId) params.set('course', courseId);
    if (enrollmentId) params.set('enrollment', enrollmentId);
    return `student.html?${params.toString()}`;
  }

  function courseUrl(course, enrollmentId) {
    const params = new URLSearchParams();
    params.set('course', course.id);
    if (course.level) params.set('level', String(course.level).toLowerCase());
    if (enrollmentId) params.set('enrollment', enrollmentId);
    return `student.html?${params.toString()}`;
  }

  function courseMeta(course, current) {
    return [course.title, current && current.unit].filter(Boolean).join(' · ');
  }

  function renderFallback(course, translate) {
    if (!course || !course.id) return '';
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const level = course.level ? String(course.level).toUpperCase() : '';
    return `
      <div class="student-continue">
        <div class="student-continue__body">
          <div class="student-continue__kicker">${escapeHtml(t('student.continue.courseKicker'))}</div>
          <h2 class="student-continue__title" id="student-continue-title">${escapeHtml(t('student.continue.courseTitle', { course: course.title }))}</h2>
          <div class="student-continue__meta">${escapeHtml([course.title, level].filter(Boolean).join(' · '))}</div>
        </div>
        <div class="student-continue__actions">
          <a class="btn student-continue__primary" href="${escapeHtml(courseUrl(course, null))}">${escapeHtml(t('student.continue.openCourse'))}</a>
        </div>
      </div>`;
  }

  // canOpenLesson (optional) says whether a lesson path may be opened. When the current lesson may not,
  // the card offers the course only, and a next lesson that may not be opened is not offered.
  function render(state, translate, formatDate, canOpenLesson) {
    if (!state || !state.course || !state.current || !state.current.lessonFile) return '';
    const canOpen = typeof canOpenLesson === 'function' ? canOpenLesson : () => true;
    if (!canOpen(state.current.lessonFile)) return renderFallback(state.course, translate);
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const when = typeof formatDate === 'function'
      ? formatDate(state.progress && state.progress.last_activity)
      : defaultFormatDate(state.progress && state.progress.last_activity);

    const enrollmentId = state.enrollment && state.enrollment.enrollment_id;
    const isResume = state.mode === 'resume';
    const answered = Number(state.progress && state.progress.answered) || 0;
    const correct = Number(state.progress && state.progress.correct) || 0;
    const pct = answered > 0
      ? Math.max(0, Math.min(100, Math.round((correct / answered) * 100)))
      : 0;

    const titleKey = isResume ? 'student.continue.resumeTitle' : 'student.continue.startTitle';
    const kickerKey = isResume ? 'student.continue.kicker' : 'student.continue.startKicker';
    const primaryKey = isResume ? 'student.continue.resume' : 'student.continue.start';

    const progressParts = [];
    if (isResume && answered > 0) {
      progressParts.push(t('progress.answered', { count: answered }));
      progressParts.push(t('progress.correct', { pct }));
      if (when) progressParts.push(t('progress.lastActivity', { date: when }));
    }

    const next = state.next && state.next.lessonFile && canOpen(state.next.lessonFile)
      ? `<a class="student-continue__next" href="${escapeHtml(lessonUrl(state.course.id, state.next.lessonFile, enrollmentId))}">${escapeHtml(t('student.continue.next', { lesson: state.next.title }))}</a>`
      : '';

    return `
      <div class="student-continue">
        <div class="student-continue__body">
          <div class="student-continue__kicker">${escapeHtml(t(kickerKey))}</div>
          <h2 class="student-continue__title" id="student-continue-title">${escapeHtml(t(titleKey, { lesson: state.current.title }))}</h2>
          <div class="student-continue__meta">${escapeHtml(courseMeta(state.course, state.current))}</div>
          ${progressParts.length ? `<div class="student-continue__progress">${escapeHtml(progressParts.join(' · '))}</div>` : ''}
          ${isResume && answered > 0 ? `<div class="student-continue__bar" aria-hidden="true"><span style="width:${pct}%"></span></div>` : ''}
        </div>
        <div class="student-continue__actions">
          <a class="btn student-continue__primary" href="${escapeHtml(lessonUrl(state.course.id, state.current.lessonFile, enrollmentId))}">${escapeHtml(t(primaryKey))}</a>
          <a class="btn student-continue__secondary" href="${escapeHtml(courseUrl(state.course, enrollmentId))}">${escapeHtml(t('student.continue.openCourse'))}</a>
          ${next}
        </div>
      </div>`;
  }

  async function loadState({
    client,
    userId,
    manifest,
    enrollments,
    profile,
    loadRoadmap,
    getLessonState,
    isCourseAccessible
  }) {
    if (!client || !userId || typeof loadRoadmap !== 'function') return null;

    const courses = Array.isArray(manifest) ? manifest : [];
    const activeEnrollments = Array.isArray(enrollments) ? enrollments : [];
    const lessonState = typeof getLessonState === 'function'
      ? getLessonState
      : (window.CosyLessons && window.CosyLessons.getLessonState);
    const canAccess = typeof isCourseAccessible === 'function'
      ? isCourseAccessible
      : (window.CosyAuth && window.CosyAuth.isCourseAccessible);

    if (typeof lessonState !== 'function' || typeof canAccess !== 'function') return null;

    const { data: rows, error } = await client
      .from('lesson_progress')
      .select('lesson_id, answered, correct, incorrect, last_activity, enrollment_id')
      .eq('student_id', userId)
      .order('last_activity', { ascending: false })
      .limit(8);

    if (error) throw error;

    for (const row of rows || []) {
      if (!row.enrollment_id || !(Number(row.answered) > 0)) continue;

      const enrollment = activeEnrollments.find(item => item.enrollment_id === row.enrollment_id);
      if (!enrollment) continue;

      const course = courses.find(item => item.id === enrollment.course_id);
      if (!course || !canAccess(course, profile)) continue;

      let roadmap;
      try {
        roadmap = await loadRoadmap(course.id);
      } catch (e) {
        continue;
      }

      const sequence = Array.isArray(roadmap && roadmap.sequence) ? roadmap.sequence : [];
      const index = sequence.findIndex(item => item.lessonFile === row.lesson_id);
      if (index < 0) continue;

      const current = sequence[index];
      const next = sequence
        .slice(index + 1)
        .find(item => lessonState(item, 'student') === 'available');

      return { mode: 'resume', course, enrollment, roadmap, current, next: next || null, progress: row };
    }

    for (const enrollment of activeEnrollments) {
      const course = courses.find(item => item.id === enrollment.course_id);
      if (!course || !canAccess(course, profile)) continue;

      let roadmap;
      try {
        roadmap = await loadRoadmap(course.id);
      } catch (e) {
        continue;
      }

      const first = (Array.isArray(roadmap && roadmap.sequence) ? roadmap.sequence : [])
        .find(item => lessonState(item, 'student') === 'available');
      if (first) {
        return { mode: 'start', course, enrollment, roadmap, current: first, next: null, progress: null };
      }
    }

    return null;
  }

  function mount({
    container,
    client,
    profile,
    manifest,
    enrollments,
    loadRoadmap,
    getLessonState,
    isCourseAccessible,
    fallbackCourse,
    translate,
    formatDate,
    canOpenLesson
  }) {
    if (!container) return;
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const format = typeof formatDate === 'function' ? formatDate : defaultFormatDate;

    container.innerHTML = renderFallback(fallbackCourse, t);
    if (!client || !client.auth) return;

    client.auth.getSession()
      .then(({ data }) => {
        const userId = data && data.session && data.session.user ? data.session.user.id : null;
        if (!userId) return null;
        return loadState({
          client,
          userId,
          manifest,
          enrollments,
          profile,
          loadRoadmap,
          getLessonState,
          isCourseAccessible
        });
      })
      .then(state => {
        if (state) container.innerHTML = render(state, t, format, canOpenLesson);
      })
      .catch(error => {
        console.warn('[StudentContinue] Could not load the resume state:', error);
      });
  }

  window.CosyStudentContinue = { renderFallback, render, loadState, mount };
})();
