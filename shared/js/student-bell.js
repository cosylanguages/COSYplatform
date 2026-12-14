/**
 * What the student's bell says: homework to do and the next lesson.
 *
 * Pure: it reads the lists the page already loaded and returns bell items,
 * so the page only has to call CosyShell.setNotifications(). The lesson turns
 * amber and links into the classroom once its join window opens, which is the
 * same 15 minutes the next-lesson hero uses.
 */
(function () {
  'use strict';

  const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

  function defaultTranslate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function say(t, key, params, fallback) {
    const out = t(key, params);
    const text = out && out !== key ? out : fallback;
    // The English fallback still has to fill its placeholders.
    return params
      ? String(text).replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match))
      : text;
  }

  function startOf(session) {
    const ms = new Date(session && (session.startsAt || session.starts_at)).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }

  // A lesson that started a moment ago is still "starting now", not gone.
  const GRACE_MS = 5 * 60 * 1000;

  function nextSession(sessions, now) {
    return (Array.isArray(sessions) ? sessions : [])
      .filter(session => startOf(session) >= now - GRACE_MS)
      .sort((a, b) => startOf(a) - startOf(b))[0] || null;
  }

  function minutesUntil(start, now) {
    return Math.max(0, Math.round((start - now) / 60000));
  }

  function computeBell(options) {
    const opts = options || {};
    const now = Number(opts.now) || Date.now();
    const windowMs = Number(opts.windowMs) || DEFAULT_WINDOW_MS;
    const t = typeof opts.translate === 'function' ? opts.translate : defaultTranslate;
    const items = [];

    const homework = Array.isArray(opts.homework) ? opts.homework : [];
    const due = homework.filter(row => row && row.status === 'assigned');
    if (due.length) {
      const overdue = due.some(row => row.dueAt && new Date(row.dueAt).getTime() < now);
      items.push({
        id: 'homework',
        view: 'homework',
        tone: overdue ? 'amber' : '',
        title: due.length === 1
          ? say(t, 'student.bell.homeworkOne', null, '1 homework to do')
          : say(t, 'student.bell.homework', { count: due.length }, '{count} homework to do'),
        meta: overdue
          ? say(t, 'student.bell.homeworkOverdue', null, 'Homework · one is overdue')
          : say(t, 'student.bell.homeworkMeta', null, 'Homework')
      });
    }

    const next = nextSession(opts.sessions, now);
    if (next) {
      const start = startOf(next);
      const course = next.course || next.courseTitle || '';
      const open = start - now <= windowMs;
      const minutes = minutesUntil(start, now);
      items.push(open
        ? {
          id: 'next-lesson',
          tone: 'amber',
          title: minutes <= 0
            ? say(t, 'student.next.starting', null, 'Starting now')
            : say(t, 'student.bell.startsIn', { count: minutes }, 'Starts in {count} min'),
          meta: course || say(t, 'student.bell.enter', null, 'Enter classroom'),
          href: typeof opts.joinHref === 'function' ? opts.joinHref(next) : (next.joinHref || 'classroom.html')
        }
        : {
          id: 'next-lesson',
          view: 'schedule',
          tone: '',
          title: say(t, 'student.bell.nextLesson', { when: formatWhen(opts, next) }, 'Next lesson {when}'),
          meta: course || say(t, 'shell.nav.schedule', null, 'Schedule')
        });
    }

    return items;
  }

  function formatWhen(opts, session) {
    if (typeof opts.formatWhen === 'function') {
      try {
        return opts.formatWhen(session.startsAt || session.starts_at);
      } catch (error) { /* fall through to the plain date */ }
    }
    return new Date(session.startsAt || session.starts_at).toLocaleString();
  }

  window.CosyStudentBell = { computeBell };
})();
