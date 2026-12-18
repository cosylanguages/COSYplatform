/**
 * Student "What's next": the same shape as the teacher queue. One row per thing
 * waiting on the student, and each row carries the verb it performs.
 *
 * Pure: it reads the lists the student page already loaded (homework, scheduled
 * sessions, recaps), so the page keeps one source of truth per list.
 */
(function () {
  'use strict';

  const RECAP_FRESH_MS = 3 * 24 * 60 * 60 * 1000;
  // Feedback stays news longer than a recap does: it answers work the student did,
  // and they may not open the app for a few days after the lesson.
  const FEEDBACK_FRESH_MS = 7 * 24 * 60 * 60 * 1000;
  // A lesson that started a moment ago still counts as booked.
  const GRACE_MS = 5 * 60 * 1000;

  const DEFAULTS = {
    'student.attention.kicker': 'What’s next',
    'student.attention.title': 'Waiting on you',
    'student.attention.hint': 'Homework, recaps, and anything your teacher sent back.',
    'student.attention.itemsOne': '1 thing to do',
    'student.attention.items': '{count} things to do',
    'student.attention.allClear': 'All clear',
    'student.attention.allClearHint': 'No homework and no new recaps. Your next lesson has its own card below.',
    'student.attention.openHomeworkOne': 'Open “{title}”',
    'student.attention.openHomework': 'Open homework',
    'student.attention.homeworkDetail': 'From your teacher',
    'student.attention.dueToday': 'Due today',
    'student.attention.dueTomorrow': 'Due tomorrow',
    'student.attention.dueIn': 'Due in {count} days',
    'student.attention.dueOverdueOne': 'Overdue since yesterday',
    'student.attention.dueOverdue': 'Overdue by {count} days',
    'student.attention.overdueDetail': '{count} are overdue',
    'student.attention.feedbackOne': 'Feedback on “{title}”',
    'student.attention.feedback': '{count} pieces of feedback',
    'student.attention.feedbackDetail': 'From your teacher',
    'student.attention.readFeedbackOne': 'Read the feedback',
    'student.attention.readFeedback': 'Read the feedback',
    'student.attention.waitingOne': '1 homework with your teacher',
    'student.attention.waiting': '{count} homework with your teacher',
    'student.attention.waitingDetail': 'Waiting for feedback',
    'student.attention.recapAnswers': 'Answers your homework “{title}”',
    'student.attention.readRecapOne': 'Read “{title}”',
    'student.attention.readRecaps': 'Read the recaps',
    'student.attention.noLessonTitle': 'No lesson booked yet',
    'student.attention.noLessonDetail': 'Pick a time that suits you.',
    'student.attention.book': 'Book a lesson',
    'student.bell.homeworkOne': '1 homework to do',
    'student.bell.homework': '{count} homework to do',
    'student.bell.feedbackOne': 'Feedback on “{title}”',
    'student.bell.feedback': '{count} pieces of feedback',
    'student.bell.feedbackMeta': 'From your teacher',
    'student.bell.waitingOne': '1 homework with your teacher',
    'student.bell.waiting': '{count} homework with your teacher',
    'student.bell.waitingMeta': 'Waiting for feedback',
    'student.bell.recaps.one': '1 new lesson recap',
    'student.bell.recaps.many': '{count} new lesson recaps',
    'student.bell.recapsMeta': 'Recaps'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fill(text, params) {
    if (!params) return text;
    return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  }

  function defaultTranslate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      const out = window.CosyI18n.t(key, params);
      if (out && out !== key) return out;
    }
    return fill(DEFAULTS[key] || '', params);
  }

  function startOf(session) {
    const ms = new Date(session && (session.startsAt || session.starts_at)).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  }

  function nextSession(sessions, now) {
    return (Array.isArray(sessions) ? sessions : [])
      .filter(session => startOf(session) >= now - GRACE_MS)
      .sort((a, b) => startOf(a) - startOf(b))[0] || null;
  }

  function freshRecaps(recaps, now) {
    return (Array.isArray(recaps) ? recaps : []).filter(recap => {
      const ms = new Date(recap && recap.createdAt).getTime();
      return !Number.isNaN(ms) && now - ms <= RECAP_FRESH_MS && ms <= now;
    });
  }

  // The wording lives in shared/js/due-words.js, so both roles say the same thing.
  function dueWords(dueAt, now) {
    return window.CosyDueWords ? window.CosyDueWords.words(dueAt, now, 'student.attention') : null;
  }

  function dueAt(row) {
    if (!row || !row.dueAt) return Infinity;
    const ms = new Date(row.dueAt).getTime();
    return Number.isNaN(ms) ? Infinity : ms;
  }

  function homeworkHref(homework) {
    const params = new URLSearchParams();
    if (homework.courseId) params.set('course', homework.courseId);
    if (homework.lessonId) params.set('lesson', homework.lessonId);
    if (homework.courseId && homework.lessonId) params.set('homework', homework.id);
    const query = params.toString();
    return `homework.html${query ? `?${query}` : ''}`;
  }

  // One item acts on that item; several act on the list they belong to.
  function oneOf(list) {
    return Array.isArray(list) && list.length === 1 ? list[0] : null;
  }

  // The teacher's own words, cut to the length a queue row can hold.
  function snippet(text, limit = 90) {
    const value = String(text || '').replace(/\s+/g, ' ').trim();
    if (value.length <= limit) return value;
    return `${value.slice(0, limit - 1).trimEnd()}…`;
  }

  // The recap records which homework it answers; that is the only link worth trusting.
  function answeredHomework(homework, recap) {
    const rows = Array.isArray(homework) ? homework : [];
    return rows.find(row => row && row.recapId && recap && row.recapId === recap.id) || null;
  }

  function freshFeedback(homework, now) {
    return (Array.isArray(homework) ? homework : [])
      .filter(row => {
        if (!row || row.status !== 'reviewed' || !row.reviewedAt) return false;
        const ms = new Date(row.reviewedAt).getTime();
        return !Number.isNaN(ms) && now - ms <= FEEDBACK_FRESH_MS && ms <= now;
      })
      .sort((a, b) => new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime());
  }

  function computeNextSteps({ homework, sessions, recaps, now = Date.now() }) {
    // Soonest deadline first: the order of the list is the order of the work.
    const due = (Array.isArray(homework) ? homework : [])
      .filter(row => row && row.status === 'assigned')
      .sort((a, b) => dueAt(a) - dueAt(b));
    const overdue = due.filter(row => row.dueAt && new Date(row.dueAt).getTime() < now);
    // Handed in and not yet marked: the student owes nothing, but silence reads as
    // "lost", so the row stays until the teacher answers it.
    const waiting = (Array.isArray(homework) ? homework : []).filter(row => row && row.status === 'submitted');
    const next = nextSession(sessions, now);
    const fresh = freshRecaps(recaps, now);
    const steps = [];

    if (due.length) {
      const only = oneOf(due);
      steps.push({
        id: 'homework',
        tone: overdue.length ? 'urgent' : '',
        icon: 'clipboard',
        titleKey: due.length === 1 ? 'student.bell.homeworkOne' : 'student.bell.homework',
        titleParams: due.length === 1 ? undefined : { count: due.length },
        detail: only ? [only.title, only.courseTitle].filter(Boolean).join(' · ') : '',
        detailKey: only ? '' : (overdue.length ? 'student.attention.overdueDetail' : 'student.attention.homeworkDetail'),
        detailParams: { count: overdue.length },
        // The deadline rides along, so the row answers "when" as well as "what".
        metaKey: dueWords(due[0] && due[0].dueAt, now),
        verbKey: only ? 'student.attention.openHomeworkOne' : 'student.attention.openHomework',
        verbParams: only ? { title: only.title } : undefined,
        href: only ? homeworkHref(only) : 'homework.html'
      });
    }

    // Work that came back: the answer the student was waiting for, while it is still news.
    const graded = freshFeedback(homework, now);
    if (graded.length) {
      const only = oneOf(graded);
      steps.push({
        id: 'feedback',
        icon: 'check',
        titleKey: graded.length === 1 ? 'student.attention.feedbackOne' : 'student.attention.feedback',
        titleParams: graded.length === 1 ? { title: only.title } : { count: graded.length },
        detail: only ? (snippet(only.feedback) || [only.courseTitle].filter(Boolean).join(' · ')) : '',
        detailKey: only ? '' : 'student.attention.feedbackDetail',
        verbKey: only ? 'student.attention.readFeedbackOne' : 'student.attention.readFeedback',
        // One piece of work opens its own page, where the comment is printed; several
        // are a list, and a list is a view swap.
        href: only ? homeworkHref(only) : 'homework.html',
        view: only ? '' : 'homework'
      });
    }

    if (waiting.length) {
      const only = oneOf(waiting);
      steps.push({
        id: 'waiting',
        icon: 'clock',
        titleKey: waiting.length === 1 ? 'student.attention.waitingOne' : 'student.attention.waiting',
        titleParams: waiting.length === 1 ? undefined : { count: waiting.length },
        detail: only ? [only.title, only.courseTitle].filter(Boolean).join(' · ') : '',
        detailKey: only ? '' : 'student.attention.waitingDetail',
        verbKey: only ? 'student.attention.openHomeworkOne' : 'student.attention.openHomework',
        verbParams: only ? { title: only.title } : undefined,
        href: only ? homeworkHref(only) : 'homework.html',
        view: only ? '' : 'homework'
      });
    }

    if (fresh.length) {
      const only = oneOf(fresh);
      const lessonTitle = only ? (only.lessonTitle || '') : '';
      // A recap that closes homework says so, so the student can tell which work it answers.
      const answered = only ? answeredHomework(homework, only) : null;
      steps.push({
        id: 'recaps',
        icon: 'send',
        titleKey: fresh.length === 1 ? 'student.bell.recaps.one' : 'student.bell.recaps.many',
        titleParams: fresh.length === 1 ? undefined : { count: fresh.length },
        detail: answered ? '' : lessonTitle,
        detailKey: answered ? 'student.attention.recapAnswers' : (lessonTitle ? '' : 'student.bell.recapsMeta'),
        detailParams: answered ? { title: answered.title } : undefined,
        verbKey: lessonTitle ? 'student.attention.readRecapOne' : 'student.attention.readRecaps',
        verbParams: lessonTitle ? { title: lessonTitle } : undefined,
        href: '#student-recaps',
        view: 'recaps'
      });
    }

    // Nothing waiting and nothing booked: the next useful thing is to book a lesson.
    if (!next && steps.length === 0) {
      steps.push({
        id: 'schedule',
        icon: 'clock',
        titleKey: 'student.attention.noLessonTitle',
        detailKey: 'student.attention.noLessonDetail',
        verbKey: 'student.attention.book',
        href: '#student-upcoming',
        view: 'schedule'
      });
    }

    return { steps, total: steps.length };
  }

  function glyph(name) {
    return window.CosyIcons && typeof window.CosyIcons.svg === 'function'
      ? window.CosyIcons.svg(name, 'cosy-icon student-attention__glyph')
      : '';
  }

  function render(state, translate) {
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const steps = state && Array.isArray(state.steps) ? state.steps : [];
    const total = steps.length;

    const head = `
      <div class="student-attention__head">
        <div>
          <p class="student-attention__kicker">${escapeHtml(t('student.attention.kicker'))}</p>
          <h2 id="student-attention-title">${escapeHtml(t('student.attention.title'))}</h2>
          <p class="student-attention__hint">${escapeHtml(t('student.attention.hint'))}</p>
        </div>
        ${total === 0
          ? `<span class="student-attention__pill is-clear">${escapeHtml(t('student.attention.allClear'))}</span>`
          : `<span class="student-attention__pill">${escapeHtml(total === 1 ? t('student.attention.itemsOne') : t('student.attention.items', { count: total }))}</span>`}
      </div>`;

    if (total === 0) {
      return `<section class="student-attention" aria-labelledby="student-attention-title">${head}
        <p class="student-attention__clear">${escapeHtml(t('student.attention.allClearHint'))}</p>
      </section>`;
    }

    const rows = steps.map(step => {
      const detail = step.detail || (step.detailKey ? t(step.detailKey, step.detailParams) : '');
      const meta = step.metaKey ? t(step.metaKey.key, step.metaKey.params) : '';
      const viewAttr = step.view ? ` data-student-nav="${escapeHtml(step.view)}"` : '';
      const toneClass = step.tone === 'urgent' ? ' student-attention__item--urgent' : '';
      return `
        <a class="student-attention__item${toneClass}" href="${escapeHtml(step.href)}"${viewAttr}>
          <span class="student-attention__icon" aria-hidden="true">${glyph(step.icon)}</span>
          <span class="student-attention__body">
            <strong>${escapeHtml(t(step.titleKey, step.titleParams))}</strong>
            ${detail ? `<small>${escapeHtml(detail)}</small>` : ''}
            ${meta ? `<small class="student-attention__due">${escapeHtml(meta)}</small>` : ''}
          </span>
          <span class="student-attention__action">${escapeHtml(t(step.verbKey, step.verbParams))}</span>
        </a>`;
    }).join('');

    return `<section class="student-attention" aria-labelledby="student-attention-title">${head}
      <div class="student-attention__list">${rows}</div>
    </section>`;
  }

  function mount(options) {
    const opts = options || {};
    if (!opts.container) return null;
    const state = computeNextSteps({
      homework: opts.homework,
      sessions: opts.sessions,
      recaps: opts.recaps,
      now: opts.now
    });
    opts.container.innerHTML = render(state, opts.translate || defaultTranslate);
    opts.container.hidden = false;
    if (typeof opts.onData === 'function') opts.onData(state);
    return state;
  }

  window.CosyStudentAttention = { computeNextSteps, render, mount };
})();
