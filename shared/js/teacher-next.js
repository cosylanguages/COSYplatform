/**
 * Teacher next-lesson hero: names the next scheduled session, the suggested
 * lesson, why it was suggested and whether the materials are ready.
 *
 * It reads only data the teacher dashboard already loads (the week schedule,
 * lesson progress and submissions) plus one roadmap for the next course. It
 * adds no query and no permission of its own.
 */
(function () {
  'use strict';

  const LANGUAGE_NAMES = {
    en: 'English',
    fr: 'French',
    it: 'Italian',
    el: 'Greek',
    ru: 'Russian',
    de: 'German',
    es: 'Spanish',
    pt: 'Portuguese'
  };
  const langName = (code) => (window.CosyLanguageNames ? window.CosyLanguageNames.native(code) : (LANGUAGE_NAMES[code] || String(code || '').toUpperCase()));

  const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

  const MONTHS = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  };
  const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

  function hasValue(value) {
    return value !== undefined && value !== null && String(value).trim() !== '';
  }

  function withQuery(base, parts) {
    const query = parts.filter(Boolean).join('&');
    if (!query) return base;
    return base + (base.indexOf('?') === -1 ? '?' : '&') + query;
  }

  function encodePath(value) {
    return encodeURIComponent(value).replace(/%2F/gi, '/');
  }

  function parseSessionStart(session, now) {
    if (!session) return 0;

    const direct = session.startsAt || session.start || session.startAt || session.iso;
    if (direct) {
      const directMs = new Date(direct).getTime();
      if (!Number.isNaN(directMs)) return directMs;
    }

    const timeMatch = String(session.time || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!timeMatch) return 0;

    const nowDate = new Date(now);
    let year = nowDate.getFullYear();
    let month = nowDate.getMonth();
    let day = nowDate.getDate();

    const dateLabel = String(session.dateLabel || session.date || '').trim();
    if (dateLabel) {
      const iso = dateLabel.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const dayMonth = dateLabel.match(/^(\d{1,2})\s+([A-Za-z]{3,})$/);
      const monthDay = dateLabel.match(/^([A-Za-z]{3,})\s+(\d{1,2})$/);
      if (iso) {
        year = Number(iso[1]);
        month = Number(iso[2]) - 1;
        day = Number(iso[3]);
      } else if (dayMonth) {
        day = Number(dayMonth[1]);
        month = MONTHS[dayMonth[2].slice(0, 3).toLowerCase()];
        if (month === undefined) month = nowDate.getMonth();
      } else if (monthDay) {
        month = MONTHS[monthDay[1].slice(0, 3).toLowerCase()];
        if (month === undefined) month = nowDate.getMonth();
        day = Number(monthDay[2]);
      }
    }

    const startMs = new Date(year, month, day, Number(timeMatch[1]), Number(timeMatch[2]), 0, 0).getTime();
    if (Number.isNaN(startMs)) return 0;

    // A bare "2 Dec" belongs to the week around now, so keep the closest year.
    if (!/\d{4}/.test(dateLabel)) {
      const halfYear = 183 * 24 * 60 * 60 * 1000;
      if (startMs < now - halfYear) return new Date(year + 1, month, day, Number(timeMatch[1]), Number(timeMatch[2]), 0, 0).getTime();
      if (startMs > now + halfYear) return new Date(year - 1, month, day, Number(timeMatch[1]), Number(timeMatch[2]), 0, 0).getTime();
    }

    return startMs;
  }

  function pickNextSession(sessions, now) {
    const nowMs = Number(now) || Date.now();
    const upcoming = (Array.isArray(sessions) ? sessions : [])
      .map(session => ({ session, start: parseSessionStart(session, nowMs) }))
      .filter(item => item.start > 0)
      .sort((a, b) => a.start - b.start)
      // A session that started less than a minute ago is still the next one.
      .find(item => item.start >= nowMs - 60 * 1000);

    if (!upcoming) return null;
    return {
      session: upcoming.session,
      start: upcoming.start,
      minutesUntil: Math.max(0, Math.round((upcoming.start - nowMs) / 60000))
    };
  }

  function buildProfiles(profilesMap, progressRows) {
    const profiles = Object.assign({}, profilesMap && typeof profilesMap === 'object' ? profilesMap : {});
    (Array.isArray(progressRows) ? progressRows : []).forEach(row => {
      if (row && row.student_id && row.student_profile && !profiles[row.student_id]) {
        profiles[row.student_id] = row.student_profile;
      }
    });
    return profiles;
  }

  function resolveStudent(session, profiles) {
    let id = session.studentId || session.student_id || null;
    if (!id && hasValue(session.student)) {
      const wanted = String(session.student).trim().toLowerCase();
      Object.keys(profiles).some(key => {
        const profile = profiles[key];
        const name = profile && profile.display_name ? String(profile.display_name).trim().toLowerCase() : '';
        if (name && name === wanted) {
          id = key;
          return true;
        }
        return false;
      });
    }
    const profile = (id && profiles[id]) || session.studentProfile || null;
    return { id, profile };
  }

  function deriveCourse(session, profile) {
    let lang = String(session.lang || '').toLowerCase();
    if (!lang && profile) {
      const access = Array.isArray(profile.language_access) ? profile.language_access : [profile.language_access];
      const known = access
        .map(code => String(code || '').toLowerCase())
        .find(code => LANGUAGE_NAMES[code]);
      lang = known || '';
    }

    const rawLevel = String(session.level || (profile && profile.course_level) || '').toLowerCase();
    const level = LEVELS.indexOf(rawLevel) === -1 ? '' : rawLevel;
    const courseId = session.courseId || (lang && level ? `general-${lang}-${level}` : '');
    const courseLabel = session.course ||
      (lang && level ? `${langName(lang)} ${level.toUpperCase()}` : '');

    return { courseId, courseLabel, lang, level };
  }

  function progressFor(progressRows, studentId) {
    if (!studentId) return [];
    return (Array.isArray(progressRows) ? progressRows : [])
      .filter(row => row && row.student_id === studentId);
  }

  function findLastProgress(rows, sequence) {
    const list = Array.isArray(sequence) ? sequence : [];
    let best = null;

    rows.forEach(row => {
      if (!row || !hasValue(row.lesson_id)) return;
      const lessonId = String(row.lesson_id);
      const index = list.findIndex(item => item && (
        String(item.lessonFile || '') === lessonId ||
        String(item.id || '') === lessonId ||
        (item.id && lessonId.indexOf(String(item.id)) !== -1)
      ));
      if (index === -1) return;
      const at = row.last_activity ? new Date(row.last_activity).getTime() : 0;
      if (!best || at > best.at) {
        best = { row, index, at };
      }
    });

    return best;
  }

  function usableLesson(item) {
    return Boolean(item && (item.lessonFile || item.status === 'published' || item.status === 'drafted'));
  }

  function resolveLesson(session, roadmap, progressRows, studentId) {
    const sequence = roadmap && Array.isArray(roadmap.sequence) ? roadmap.sequence : null;
    const scheduledLesson = sequence && sequence.find(item => item && (
      (hasValue(session.lessonId) &&
        (String(item.id || '') === String(session.lessonId) ||
          String(item.lessonFile || '') === String(session.lessonId))) ||
      (hasValue(session.lessonFile || session.deckHref) &&
        String(item.lessonFile || '') === String(session.lessonFile || session.deckHref)) ||
      (hasValue(session.lessonTitle) && String(item.title || '') === String(session.lessonTitle))
    ));

    if (hasValue(session.lessonTitle) || session.lessonNumber ||
        hasValue(session.lessonId) || hasValue(session.lessonFile || session.deckHref)) {
      return {
        number: session.lessonNumber || (scheduledLesson && scheduledLesson.lessonNumber) || null,
        title: session.lessonTitle || (scheduledLesson && scheduledLesson.title) || '',
        unit: session.unit || (scheduledLesson && scheduledLesson.unit) || '',
        lessonFile: session.lessonFile || session.deckHref || (scheduledLesson && scheduledLesson.lessonFile) || '',
        id: (scheduledLesson && scheduledLesson.id) || session.lessonId || '',
        status: session.status || ''
      };
    }

    if (!sequence || sequence.length === 0) return null;

    const last = findLastProgress(progressFor(progressRows, studentId), sequence);
    const startIndex = last ? Math.min(last.index + 1, sequence.length - 1) : 0;
    let chosen = sequence[startIndex];
    if (!usableLesson(chosen)) {
      chosen = sequence.slice(startIndex).find(usableLesson) || null;
    }
    if (!chosen) return null;

    return {
      number: chosen.lessonNumber || null,
      title: chosen.title || '',
      unit: chosen.unit || '',
      lessonFile: chosen.lessonFile || '',
      id: chosen.id || '',
      status: chosen.status || '',
      isReview: Boolean(last && last.index === sequence.length - 1)
    };
  }

  function computeWhy({ studentId, progressRows, submissions, lesson, now }) {
    const rows = progressFor(progressRows, studentId);
    const unreviewed = (Array.isArray(submissions) ? submissions : [])
      .filter(item => item && item.student_id === studentId && item.status !== 'reviewed').length;

    let lastRow = rows[0] || null;
    let lastAt = lastRow && lastRow.last_activity ? new Date(lastRow.last_activity).getTime() : 0;
    rows.forEach(row => {
      const at = row && row.last_activity ? new Date(row.last_activity).getTime() : 0;
      if (at > lastAt) {
        lastRow = row;
        lastAt = at;
      }
    });

    const answered = lastRow ? Number(lastRow.answered || 0) : 0;
    const correct = lastRow ? Number(lastRow.correct || 0) : 0;
    const pct = answered > 0 ? Math.round((correct / answered) * 100) : null;
    const days = lastAt ? Math.floor((now - lastAt) / (24 * 60 * 60 * 1000)) : null;

    if (pct !== null && answered >= 5 && pct < 60) {
      return { key: 'teacher.next.whyLowAccuracy', params: { pct } };
    }
    if (unreviewed > 0) {
      return { key: 'teacher.next.whyReview', params: { count: unreviewed } };
    }
    if (days !== null && days >= 14) {
      return { key: 'teacher.next.whyQuiet', params: { days } };
    }
    if (lesson && lesson.isReview && lesson.title) {
      return { key: 'teacher.next.whyReviewLast', params: { title: lesson.title } };
    }
    if (lesson && lesson.number) {
      return { key: 'teacher.next.whyContinue', params: { number: lesson.number } };
    }
    if (lesson && lesson.title) {
      return { key: 'teacher.next.whyContinueTitle', params: { title: lesson.title } };
    }
    return { key: 'teacher.next.whyStart', params: {} };
  }

  function buildMaterials(lesson) {
    const items = [];
    if (lesson) {
      items.push({ key: 'teacher.next.materialDeck', ready: Boolean(lesson.lessonFile) });
      items.push({ key: 'teacher.next.materialStudio', ready: Boolean(lesson.number) });
    }
    items.push({ key: 'teacher.next.materialClassroom', ready: true });
    return items;
  }

  function buildLinks(session, courseId, studentId, lesson) {
    const studentPart = studentId ? `student=${encodeURIComponent(studentId)}` : '';
    const coursePart = courseId ? `course=${encodeURIComponent(courseId)}` : '';
    const lessonPart = lesson && lesson.number ? `lesson=${encodeURIComponent(lesson.number)}` : '';
    const lessonFilePart = lesson && lesson.lessonFile ? `lesson=${encodePath(lesson.lessonFile)}` : '';
    const deckHref = session.deckHref || (lessonFilePart ? withQuery('classroom.html', [lessonFilePart]) : '');
    const studioHref = session.studioHref ||
      withQuery('lesson-studio.html', [coursePart, lessonPart]);
    const startHref = session.startHref ||
      withQuery('classroom.html', [studentPart, coursePart, lessonFilePart || lessonPart]);
    const homeworkLesson = lesson && (lesson.id || lesson.lessonFile || lesson.number);
    const homeworkHref = studentId && courseId && homeworkLesson
      ? withQuery('homework.html', [
        coursePart,
        `lesson=${encodeURIComponent(homeworkLesson)}`,
        session.enrollmentId ? `enrollment=${encodeURIComponent(session.enrollmentId)}` : '',
        studentPart
      ])
      : '';

    return {
      start: startHref,
      deck: deckHref,
      studio: studioHref,
      homework: homeworkHref,
      plan: session.planHref || deckHref || studioHref
    };
  }

  function studentName(profile, id, session, labelFn) {
    if (profile && hasValue(profile.display_name)) return String(profile.display_name).trim();
    if (session && hasValue(session.student)) return String(session.student).trim();
    if (typeof labelFn === 'function') {
      const label = labelFn(profile, id);
      if (label) return label;
    }
    if (profile && hasValue(profile.email)) return String(profile.email).trim();
    return id ? `Student ${String(id).slice(0, 8)}` : '';
  }

  function computeNext(options) {
    const opts = options || {};
    const now = Number(opts.now) || Date.now();
    const profiles = buildProfiles(opts.profilesMap, opts.progressRows);
    const picked = pickNextSession(opts.sessions, now);

    if (!picked) {
      return { hasSession: false, profiles };
    }

    const session = picked.session;
    const student = resolveStudent(session, profiles);
    const course = deriveCourse(session, student.profile);
    const lesson = resolveLesson(session, opts.roadmap, opts.progressRows, student.id);
    const why = computeWhy({
      studentId: student.id,
      progressRows: opts.progressRows,
      submissions: opts.submissions,
      lesson,
      now
    });

    return {
      hasSession: true,
      session,
      start: picked.start,
      minutesUntil: picked.minutesUntil,
      studentId: student.id,
      profile: student.profile,
      studentName: studentName(student.profile, student.id, session, opts.studentLabel),
      courseId: course.courseId,
      courseLabel: course.courseLabel,
      lang: course.lang,
      level: course.level,
      lesson,
      why,
      materials: buildMaterials(lesson),
      links: buildLinks(session, course.courseId, student.id, lesson)
    };
  }

  function renderClock(state, t) {
    const minutes = state.minutesUntil;
    if (minutes <= 0) {
      return {
        label: t('teacher.next.startingNow'),
        number: t('teacher.next.nowShort'),
        aria: t('teacher.next.ariaClockNow'),
        capKey: null
      };
    }
    return {
      label: t('teacher.next.inMinutes', { count: minutes }),
      number: String(minutes),
      aria: t('teacher.next.ariaClock', { count: minutes }),
      capKey: minutes === 1 ? 'teacher.next.minuteShort' : 'teacher.next.minutesShort'
    };
  }

  function renderLessonLine(lesson, t) {
    if (!lesson || (!lesson.title && !lesson.number)) return t('teacher.next.noLesson');
    if (lesson.number && lesson.title) {
      return t('teacher.next.lessonLine', { number: lesson.number, title: lesson.title });
    }
    return lesson.title || t('teacher.next.lessonLine', { number: lesson.number, title: '' });
  }

  function renderMaterials(materials, t) {
    return materials.map(item => `
      <li class="teacher-next__material${item.ready ? ' is-ready' : ' is-pending'}">
        <span class="teacher-next__tick" aria-hidden="true">${item.ready ? 'Ready' : 'Waiting'}</span>
        <span>${escapeHtml(t(item.key))}</span>
      </li>`).join('');
  }

  function renderEmpty(state, t) {
    return `
      <section class="teacher-next teacher-next--empty" aria-labelledby="teacher-next-title">
        <div class="teacher-next__main">
          <p class="teacher-next__eyebrow">${escapeHtml(t('teacher.next.kicker'))}</p>
          <h2 id="teacher-next-title">${escapeHtml(t('teacher.next.noSessionTitle'))}</h2>
          <p class="teacher-next__sub">${escapeHtml(t('teacher.next.noSessionHint'))}</p>
          <div class="teacher-next__actions">
            <a class="teacher-next__btn teacher-next__btn--ghost" href="#teacher-schedule-section">${escapeHtml(t('teacher.next.openSchedule'))}</a>
            <a class="teacher-next__btn teacher-next__btn--ghost" href="teacher.html">${escapeHtml(t('teacher.next.openCatalog'))}</a>
          </div>
        </div>
      </section>`;
  }

  function render(state, translate) {
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    if (!state || !state.hasSession) return renderEmpty(state, t);

    const clock = renderClock(state, t);
    const lessonLine = renderLessonLine(state.lesson, t);
    const courseLabel = state.courseLabel || t('teacher.next.courseFallback');
    const name = state.studentName || t('teacher.next.unknownStudent');
    const hasLesson = Boolean(state.lesson);
    const materials = Array.isArray(state.materials) ? state.materials : [];
    const ready = hasLesson && materials.length > 0 && materials.every(item => item.ready);
    const missing = materials.filter(item => !item.ready).length;
    const materialChip = !hasLesson
      ? t('teacher.next.noLesson')
      : (ready ? t('teacher.next.materialsReady') : t('teacher.next.materialsPending', { count: missing }));
    const kind = state.session && state.session.kind ? state.session.kind : '';
    const unit = state.lesson && state.lesson.unit ? state.lesson.unit : '';
    const why = state.why ? t(state.why.key, state.why.params || {}) : '';
    const links = state.links || {};

    const deckAction = links.deck
      ? `<a class="teacher-next__btn teacher-next__btn--ghost" href="${escapeHtml(links.deck)}">${escapeHtml(t('teacher.next.previewDeck'))}</a>`
      : '';
    const studioAction = links.studio
      ? `<a class="teacher-next__btn teacher-next__btn--quiet" href="${escapeHtml(links.studio)}">${escapeHtml(t('teacher.next.editStudio'))}</a>`
      : '';
    const homeworkViewAction = links.homework
      ? `<a class="teacher-next__btn teacher-next__btn--quiet" href="${escapeHtml(links.homework)}">${escapeHtml(t('teacher.homework.openStudent'))}</a>`
      : '';
    const assignmentLessonId = state.lesson && state.lesson.id || state.session.lessonId || '';
    const homeworkAction = state.studentId && state.courseId && assignmentLessonId
      ? `<button class="teacher-next__btn teacher-next__btn--ghost" type="button" data-teacher-homework-assign
          data-student-id="${escapeHtml(state.studentId)}"
          data-student-name="${escapeHtml(name)}"
          data-enrollment-id="${escapeHtml(state.session.enrollmentId || '')}"
          data-course-id="${escapeHtml(state.courseId)}"
          data-course-title="${escapeHtml(courseLabel)}"
          data-lesson-id="${escapeHtml(assignmentLessonId)}"
          data-lesson-title="${escapeHtml(state.lesson && state.lesson.title || '')}">${escapeHtml(t('teacher.homework.assign'))}</button>`
      : '';

    return `
      <section class="teacher-next" aria-labelledby="teacher-next-title">
        <div class="teacher-next__main">
          <p class="teacher-next__eyebrow">
            <span class="teacher-next__pulse" aria-hidden="true"></span>
            ${escapeHtml(t('teacher.next.kicker'))} · ${escapeHtml(clock.label)}
          </p>
          <h2 id="teacher-next-title">${escapeHtml(name)} · <em>${escapeHtml(courseLabel)}</em></h2>
          <p class="teacher-next__sub">${escapeHtml(lessonLine)}</p>
          <div class="teacher-next__chips">
            ${kind ? `<span class="teacher-next__chip">${escapeHtml(kind)}</span>` : ''}
            <span class="teacher-next__chip ${ready ? 'is-good' : 'is-warn'}">${escapeHtml(materialChip)}</span>
            ${unit ? `<span class="teacher-next__chip">${escapeHtml(unit)}</span>` : ''}
          </div>
          <div class="teacher-next__actions">
            <a class="teacher-next__btn teacher-next__btn--primary" href="${escapeHtml(links.start || 'classroom.html')}">${escapeHtml(t('teacher.next.startClassroom'))}</a>
            ${links.plan ? `<a class="teacher-next__btn teacher-next__btn--ghost" href="${escapeHtml(links.plan)}">${escapeHtml(t('teacher.next.openPlan'))}</a>` : ''}
          </div>
        </div>
        <div class="teacher-next__clock" role="img" aria-label="${escapeHtml(clock.aria)}">
          <div class="teacher-next__clock-num">${escapeHtml(clock.number)}</div>
          ${clock.capKey ? `<div class="teacher-next__clock-cap">${escapeHtml(t(clock.capKey))}</div>` : ''}
        </div>
      </section>
      <section class="teacher-next__prep" aria-labelledby="teacher-next-prep-title">
        <div class="teacher-next__prep-head">
          <p class="teacher-next__eyebrow">${escapeHtml(t('teacher.next.prepKicker'))}</p>
          <h3 id="teacher-next-prep-title">${escapeHtml(t('teacher.next.prepTitle'))}</h3>
        </div>
        <p class="teacher-next__lesson">${escapeHtml(lessonLine)}</p>
        <p class="teacher-next__why"><strong>${escapeHtml(t('teacher.next.why'))}</strong> ${escapeHtml(why)}</p>
        <ul class="teacher-next__materials">${renderMaterials(materials, t)}</ul>
        <div class="teacher-next__prep-actions">
          ${deckAction}
          ${studioAction}
          ${homeworkViewAction}
          ${homeworkAction}
        </div>
      </section>`;
  }

  function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;
    const state = computeNext(opts);
    container.innerHTML = render(state, opts.translate || defaultTranslate);
    container.hidden = false;
  }

  function normaliseScheduledSession(row) {
    if (!row || typeof row !== 'object') return null;
    const studentId = row.student_id || row.studentId || '';
    return {
      studentId,
      student: row.student_name || row.student || '',
      enrollmentId: row.enrollment_id || row.enrollmentId || '',
      courseId: row.course_id || row.courseId || '',
      course: row.course_title || row.course || '',
      lessonId: row.lesson_id || row.lessonId || '',
      lessonTitle: row.lesson_title || row.lessonTitle || '',
      deckHref: row.lesson_id || row.lessonId || '',
      roomId: row.room_id || row.roomId || '',
      startsAt: row.starts_at || row.startsAt || '',
      durationMinutes: row.duration_minutes || row.durationMinutes || 50,
      kind: 'Scheduled lesson'
    };
  }

  function normaliseScheduleSession(row, weekStart) {
    if (!row || typeof row !== 'object' || !row.starts_at) return null;
    const startsAt = new Date(row.starts_at);
    if (Number.isNaN(startsAt.getTime())) return null;

    const day = Date.UTC(startsAt.getFullYear(), startsAt.getMonth(), startsAt.getDate());
    const week = Date.UTC(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
    const dayIndex = Math.round((day - week) / (24 * 60 * 60 * 1000));
    if (dayIndex < 0 || dayIndex > 6) return null;

    const status = String(row.status || 'scheduled').toLowerCase();
    const duration = Number(row.duration_minutes);
    return {
      id: row.teaching_session_id || '',
      studentId: row.student_id || '',
      student: row.student_name || 'Student',
      enrollmentId: row.enrollment_id || row.enrollmentId || '',
      courseId: row.course_id || '',
      course: row.course_title || row.course_id || '',
      lessonId: row.lesson_id || '',
      lessonTitle: row.lesson_title || '',
      roomId: row.room_id || '',
      startsAt: startsAt.toISOString(),
      time: `${String(startsAt.getHours()).padStart(2, '0')}:${String(startsAt.getMinutes()).padStart(2, '0')}`,
      dateLabel: `${startsAt.getDate()} ${SHORT_MONTHS[startsAt.getMonth()]}`,
      dayIndex,
      durationMinutes: Number.isFinite(duration) && duration > 0 ? duration : 60,
      status,
      kind: row.lesson_title || row.course_title || 'Scheduled lesson',
      tone: status === 'scheduled' ? 'green' : 'amber'
    };
  }

  function summariseSessionAttendance(sessions) {
    const rows = Array.isArray(sessions) ? sessions : [];
    const completed = rows.filter(session => session && session.status === 'completed').length;
    const missed = rows.filter(session => session && session.status === 'no_show').length;
    const observed = completed + missed;
    return {
      missed,
      missedPercent: observed ? Math.round((missed / observed) * 100) : 0
    };
  }

  function countWeekSessions(sessions) {
    return (Array.isArray(sessions) ? sessions : [])
      .filter(session => session && session.status !== 'cancelled')
      .length;
  }

  function summariseClassHealth(readiness, metrics) {
    const sources = readiness || {};
    const states = [sources.progress, sources.submissions, sources.schedule];
    if (states.includes('error')) return 'unavailable';
    if (!states.every(state => state === 'ready')) return 'checking';

    const values = metrics || {};
    const rawMetrics = [values.unreviewedPercent, values.attentionPercent, values.missedSessions];
    if (rawMetrics.some(value => value === null || value === undefined || value === '')) return 'unavailable';
    const [unreviewed, attention, missed] = rawMetrics.map(Number);
    if (![unreviewed, attention, missed].every(Number.isFinite)) return 'unavailable';
    return unreviewed > 0 || attention > 0 || missed > 0
      ? 'needs_attention'
      : 'on_track';
  }

  window.CosyTeacherNext = {
    parseSessionStart,
    pickNextSession,
    computeNext,
    normaliseScheduledSession,
    normaliseScheduleSession,
    summariseSessionAttendance,
    countWeekSessions,
    summariseClassHealth,
    render,
    mount
  };
})();
