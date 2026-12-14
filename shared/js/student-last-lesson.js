/**
 * Student "Your last lesson": what just happened, and whether the recap is ready.
 *
 * The teacher's home answers "what needs me now". This card answers the student's
 * other question, "what did I just do", using reads the page already performs: the
 * lesson history from CosyStudentLessons and the recap rows the Recaps view loads.
 * A lesson the teacher marked as missed or cancelled is not something the student
 * did, so it is skipped and the previous lesson is shown instead.
 */
(function () {
  'use strict';

  const DAY = 24 * 60 * 60 * 1000;
  const MAX_AGE_DAYS = 30;
  const HAPPENED = new Set(['completed', 'pending']);

  const ENGLISH = {
    'student.lastLesson.kicker': 'Last lesson',
    'student.lastLesson.title': 'Your last lesson',
    'student.lastLesson.withTeacher': 'with {teacher}',
    'student.lastLesson.recapReady': 'Your recap is ready',
    'student.lastLesson.recapWaiting': 'Your teacher is writing the recap',
    'student.lastLesson.readRecap': 'Read the recap',
    'student.lastLesson.pending': 'Your teacher has not confirmed this lesson yet'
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

  function whenLabel(taughtAt, now, locale) {
    const days = Math.round((new Date(taughtAt).getTime() - now) / DAY);
    try {
      return new Intl.RelativeTimeFormat(locale || undefined, { numeric: 'auto' }).format(days, 'day');
    } catch (error) {
      return new Date(taughtAt).toLocaleDateString();
    }
  }

  function findRecap(recaps, lesson) {
    if (!Array.isArray(recaps)) return null;
    const byId = recaps.find(row => row && row.lessonId && lesson.lessonId && row.lessonId === lesson.lessonId);
    if (byId) return byId;
    const title = String(lesson.lesson || '').trim().toLowerCase();
    if (!title) return null;
    return recaps.find(row => row && String(row.lessonTitle || '').trim().toLowerCase() === title) || null;
  }

  // history: newest first, from CosyStudentLessons.selectHistory().
  function pick(options) {
    const opts = options || {};
    const now = Number(opts.now) || Date.now();
    const history = Array.isArray(opts.history) ? opts.history : [];
    const lesson = history.find(row => row && HAPPENED.has(row.key));
    if (!lesson) return null;
    if (now - lesson.startsAt > MAX_AGE_DAYS * DAY) return null;

    const recap = findRecap(opts.recaps, lesson);
    return {
      lessonId: lesson.lessonId || lesson.id || '',
      lessonTitle: String(lesson.lesson || '').trim(),
      courseId: lesson.courseId || '',
      teacher: String(lesson.teacher || (recap && recap.teacherName) || '').trim(),
      taughtAt: new Date(lesson.startsAt).toISOString(),
      daysAgo: Math.max(0, Math.round((now - lesson.startsAt) / DAY)),
      pending: lesson.key === 'pending',
      recap: recap
        ? { id: recap.id, createdAt: recap.createdAt || '', teacher: recap.teacherName || '' }
        : null
    };
  }

  function render(model, options) {
    if (!model) return '';
    const opts = options || {};
    const t = makeTranslator(opts.translate);
    const when = escapeHtml(whenLabel(model.taughtAt, Number(opts.now) || Date.now(), opts.locale));
    const title = escapeHtml(model.lessonTitle || model.courseId || t('student.lastLesson.title'));
    const meta = [
      when,
      model.teacher ? escapeHtml(t('student.lastLesson.withTeacher', { teacher: model.teacher })) : ''
    ].filter(Boolean).join(' · ');

    const recap = model.recap
      ? `<div class="student-last-lesson__recap">
          <strong>${escapeHtml(t('student.lastLesson.recapReady'))}</strong>
          <a class="student-last-lesson__link" href="#student-recaps" data-student-nav="recaps">${escapeHtml(t('student.lastLesson.readRecap'))}</a>
        </div>`
      : `<p class="student-last-lesson__waiting">${escapeHtml(
          model.pending ? t('student.lastLesson.pending') : t('student.lastLesson.recapWaiting'))}</p>`;

    return `
      <div class="student-last-lesson" data-lesson-id="${escapeHtml(model.lessonId)}">
        <div class="student-last-lesson__body">
          <p class="student-last-lesson__kicker">${escapeHtml(t('student.lastLesson.kicker'))}</p>
          <h2 class="student-last-lesson__title" id="student-last-lesson-title">${title}</h2>
          <p class="student-last-lesson__meta">${meta}</p>
        </div>
        ${recap}
      </div>`;
  }

  // Paints the card, or hides the section when there is nothing recent to report.
  function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;
    const model = pick(opts);
    container.innerHTML = render(model, opts);
    container.hidden = !model;
    const link = container.querySelector('[data-student-nav]');
    if (link) {
      link.addEventListener('click', event => {
        if (!window.CosyShell || typeof window.CosyShell.go !== 'function') return;
        event.preventDefault();
        window.CosyShell.go(link.getAttribute('data-student-nav'));
      });
    }
  }

  window.CosyStudentLastLesson = { MAX_AGE_DAYS, pick, render, mount, whenLabel };
})();
