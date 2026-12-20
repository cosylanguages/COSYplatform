/**
 * Students open only the lessons they have already been taught.
 *
 * The server says which lessons those are (public.list_my_taught_lessons()). This module
 * turns that into three small decisions the student page asks:
 *   - isOpen(state, lessonPath)      may this lesson be opened? A homework deck always is.
 *   - scopeCourses(state, courses)   which courses are listed?
 *   - the HTML for a locked lesson and a locked roadmap card.
 *
 * `state` is null when the rule is not in force. That is the case for teachers and
 * founders (the page never loads it for them), and also when the function cannot be read
 * (for example, the migration has not been applied yet, or a network error): the page then
 * behaves exactly as it did before, so a student is never locked out by a technical fault.
 *
 * This is page-level gating. The lesson files are static, so a person who knows a direct URL
 * could still fetch one. Content stored in the database (Studio lessons, "studio:" paths) is
 * protected by its own row-level security and is left to that.
 */
(function () {
  'use strict';

  const STUDIO_PREFIX = 'studio:';

  const ENGLISH = {
    'student.lessons.locked.title': 'This lesson is not open yet',
    'student.lessons.locked.body': 'It opens after your teacher has taught it in class.',
    'student.lessons.locked.tag': 'Opens after class',
    'student.lessons.locked.back': 'Back to my courses',
    'student.lessons.roadmapNote': 'Your teacher opens each lesson after teaching it.'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function say(translate, key) {
    let text = typeof translate === 'function' ? translate(key) : key;
    if (!text || text === key) text = ENGLISH[key] || key;
    return text;
  }

  // Only students are held to the rule.
  function appliesTo(profile) {
    return !!profile && profile.role === 'student';
  }

  async function load(client) {
    if (!client || typeof client.rpc !== 'function') return null;
    try {
      const { data, error } = await client.rpc('list_my_taught_lessons');
      if (error) {
        console.warn('[TaughtLessons] The rule is not in force:', error.message || error);
        return null;
      }
      if (!Array.isArray(data)) return null;
      const paths = new Set();
      const courseIds = new Set();
      data.forEach(row => {
        const lesson = String((row && row.lesson_id) || '').trim();
        if (lesson) paths.add(lesson);
        if (row && row.course_id) courseIds.add(row.course_id);
      });
      return { paths, courseIds };
    } catch (error) {
      console.warn('[TaughtLessons] The rule is not in force:', error);
      return null;
    }
  }

  // A homework deck is self-study: the learner does it alone, so it is open from the day the
  // course is. `sync_week_roadmaps.py` names them `xx-a1-wN-hw-<slug>.xml`.
  const HOMEWORK = /(^|[/-])hw([-/]|$)/;

  function isOpen(state, lessonPath) {
    if (!state) return true;
    const path = String(lessonPath || '').trim();
    if (!path) return false;
    if (path.startsWith(STUDIO_PREFIX)) return true;
    if (HOMEWORK.test(path.split('/').pop() || '')) return true;
    return state.paths.has(path);
  }

  // A course is listed when the student is enrolled in it, was granted it, or has been taught a lesson in it.
  function scopeCourses(state, courses, sets) {
    if (!state) return courses;
    const enrolled = (sets && sets.enrollmentIds) || new Set();
    const granted = (sets && sets.grantedIds) || new Set();
    return (courses || []).filter(course =>
      enrolled.has(course.id) || granted.has(course.id) || state.courseIds.has(course.id));
  }

  function lockedCardHtml(lessonNumber, translate) {
    return `
      <div class="unit-card" data-lesson-locked style="opacity: 0.6; background: var(--subtle-surface, #f8fafc);">
        <div>
          <span style="font-size: 0.75rem; color: var(--cosy-color-ink-muted, #64748b); font-weight: 600;">LESSON #${escapeHtml(lessonNumber)}</span>
          <p style="margin: 8px 0 0; color: var(--cosy-color-ink-muted, #64748b);">${escapeHtml(say(translate, 'student.lessons.locked.tag'))}</p>
        </div>
      </div>`;
  }

  function roadmapNoteHtml(translate) {
    return `<p class="roadmap-taught-note" style="color: var(--cosy-color-ink-muted, #64748b); margin: 0 0 16px;">${escapeHtml(say(translate, 'student.lessons.roadmapNote'))}</p>`;
  }

  function lockedLessonHtml(courseId, translate) {
    const back = courseId ? `student.html?course=${encodeURIComponent(courseId)}` : 'student.html';
    return `
      <div class="access-denied" data-lesson-locked-page>
        <h2>${escapeHtml(say(translate, 'student.lessons.locked.title'))}</h2>
        <p>${escapeHtml(say(translate, 'student.lessons.locked.body'))}</p>
        <p><a class="btn" href="${escapeHtml(back)}">${escapeHtml(say(translate, 'student.lessons.locked.back'))}</a></p>
      </div>`;
  }

  window.CosyTaughtLessons = {
    appliesTo,
    load,
    isOpen,
    scopeCourses,
    lockedCardHtml,
    roadmapNoteHtml,
    lockedLessonHtml
  };
})();
