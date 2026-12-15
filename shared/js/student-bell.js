/**
 * What the student's bell says: homework to do, a recap that landed, and the
 * next lesson.
 *
 * Pure: it reads the lists the page already loaded and returns bell items,
 * so the page only has to call CosyShell.setNotifications(). The lesson turns
 * amber and links into the classroom once its join window opens, which is the
 * same 15 minutes the next-lesson hero uses.
 */
(function () {
  'use strict';

  const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
  // A recap is "new" for a few days: long enough to survive a weekend, short
  // enough that the bell goes quiet once the student has seen it.
  const RECAP_FRESH_MS = 3 * 24 * 60 * 60 * 1000;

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

  function answeredHomework(homework, recap) {
    const rows = Array.isArray(homework) ? homework : [];
    return rows.find(row => row && row.recapId && recap && row.recapId === recap.id) || null;
  }

  function freshRecaps(recaps, now) {
    return (Array.isArray(recaps) ? recaps : []).filter(recap => {
      const ms = new Date(recap && recap.createdAt).getTime();
      return !Number.isNaN(ms) && now - ms <= RECAP_FRESH_MS && ms <= now;
    });
  }

  function recapTitle(t, count) {
    const key = count === 1 ? 'student.bell.recaps.one' : 'student.bell.recaps.many';
    const fallback = count === 1 ? '1 new lesson recap' : '{count} new lesson recaps';
    const out = say(t, key, { count }, fallback);
    return out;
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

    // Graded work is news the student has not read yet; the queue counts the same window.
    const FEEDBACK_FRESH_MS = 7 * 24 * 60 * 60 * 1000;
    const graded = homework.filter(row => {
      if (!row || row.status !== 'reviewed' || !row.reviewedAt) return false;
      const ms = new Date(row.reviewedAt).getTime();
      return !Number.isNaN(ms) && now - ms <= FEEDBACK_FRESH_MS && ms <= now;
    });
    if (graded.length) {
      items.push({
        id: 'feedback',
        view: 'homework',
        title: graded.length === 1
          ? say(t, 'student.bell.feedbackOne', { title: graded[0].title }, 'Feedback on “{title}”')
          : say(t, 'student.bell.feedback', { count: graded.length }, '{count} pieces of feedback'),
        meta: say(t, 'student.bell.feedbackMeta', null, 'From your teacher')
      });
    }

    // The queue shows work that is with the teacher; the bell must say the same.
    const waiting = homework.filter(row => row && row.status === 'submitted');
    if (waiting.length) {
      items.push({
        id: 'waiting',
        view: 'homework',
        title: waiting.length === 1
          ? say(t, 'student.bell.waitingOne', null, '1 homework with your teacher')
          : say(t, 'student.bell.waiting', { count: waiting.length }, '{count} homework with your teacher'),
        meta: say(t, 'student.bell.waitingMeta', null, 'Waiting for feedback')
      });
    }

    const recaps = freshRecaps(opts.recaps, now);
    if (recaps.length) {
      const answered = recaps.length === 1 ? answeredHomework(homework, recaps[0]) : null;
      items.push({
        id: 'recaps',
        view: 'recaps',
        title: recapTitle(t, recaps.length),
        meta: answered
          ? say(t, 'student.bell.recapsAnswers', { title: answered.title }, 'Answers “{title}”')
          : recaps.length === 1 && recaps[0].lessonTitle
            ? recaps[0].lessonTitle
            : say(t, 'student.bell.recapsMeta', null, 'Recaps')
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

  window.CosyStudentBell = { computeBell, freshRecaps };
})();
