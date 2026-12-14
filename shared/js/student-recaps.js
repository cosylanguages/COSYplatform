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

  function translate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function textList(value) {
    if (Array.isArray(value)) {
      return value.map(item => String(item == null ? '' : item).trim()).filter(Boolean);
    }
    if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
    return [];
  }

  function normaliseRecap(row) {
    if (!row || typeof row !== 'object' || !row.recap_id) return null;
    const createdAt = row.created_at ? new Date(row.created_at) : null;
    if (createdAt && Number.isNaN(createdAt.getTime())) return null;

    return {
      id: String(row.recap_id),
      lessonId: String(row.lesson_id || ''),
      lessonTitle: String(row.lesson_title || row.lesson_id || ''),
      courseTitle: String(row.course_title || row.course_id || ''),
      teacherName: String(row.teacher_name || ''),
      covered: textList(row.covered),
      newWords: textList(row.new_words),
      corrections: textList(row.corrections),
      homeworkNote: String(row.homework_note || '').trim(),
      nextLessonTitle: String(row.next_lesson_title || row.next_lesson_id || '').trim(),
      teacherNote: String(row.teacher_note || '').trim(),
      createdAt: createdAt ? createdAt.toISOString() : ''
    };
  }

  async function loadRecaps(client, options) {
    const opts = options || {};
    if (!client || typeof client.rpc !== 'function') {
      throw new Error('The student recap client is unavailable.');
    }
    const params = Number.isFinite(opts.limit) ? { p_limit: opts.limit } : {};
    const { data, error } = await client.rpc('list_my_lesson_recaps', params);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error('The student recap response was not a list.');

    const rows = data.map(normaliseRecap);
    if (rows.some(row => !row)) throw new Error('A lesson recap had invalid data.');
    return rows;
  }

  function formatDay(value, opts) {
    if (!value) return '';
    const format = opts.formatDate || (iso => new Date(iso).toLocaleDateString());
    try {
      return format(value);
    } catch (error) {
      return '';
    }
  }

  function chipList(items, className) {
    if (!items.length) return '';
    const chips = items.map(item => `<li>${escapeHtml(item)}</li>`).join('');
    return `<ul class="student-recaps__chips ${className}">${chips}</ul>`;
  }

  function block(label, body, className) {
    if (!body) return '';
    return `<div class="student-recaps__block ${className}"><span class="student-recaps__label">${escapeHtml(label)}</span>${body}</div>`;
  }

  function renderCard(recap, opts) {
    const t = opts.translate;
    const day = formatDay(recap.createdAt, opts);
    const meta = [recap.courseTitle, recap.teacherName ? t('student.recaps.withTeacher', { name: recap.teacherName }) : '']
      .filter(Boolean)
      .join(' · ');

    const covered = recap.covered.length
      ? `<ol class="student-recaps__covered">${recap.covered.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol>`
      : '';
    const corrections = recap.corrections.length
      ? `<ul class="student-recaps__corrections">${recap.corrections.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '';
    const note = recap.teacherNote
      ? `<p class="student-recaps__note">${escapeHtml(recap.teacherNote)}</p>`
      : '';

    return `
      <li class="student-recaps__card">
        <div class="student-recaps__card-head">
          <div>
            <h3 class="student-recaps__lesson">${escapeHtml(recap.lessonTitle || t('student.recaps.untitled'))}</h3>
            ${meta ? `<p class="student-recaps__meta">${escapeHtml(meta)}</p>` : ''}
          </div>
          ${day ? `<time class="student-recaps__date" datetime="${escapeHtml(recap.createdAt)}">${escapeHtml(day)}</time>` : ''}
        </div>
        ${block(t('student.recaps.covered'), covered, 'student-recaps__block--covered')}
        ${block(t('student.recaps.newWords'), chipList(recap.newWords, 'student-recaps__chips--words'), 'student-recaps__block--words')}
        ${block(t('student.recaps.corrections'), corrections, 'student-recaps__block--corrections')}
        ${recap.homeworkNote ? block(t('student.recaps.homework'), `<p class="student-recaps__homework">${escapeHtml(recap.homeworkNote)}</p>`, 'student-recaps__block--homework') : ''}
        ${recap.nextLessonTitle ? block(t('student.recaps.next'), `<p>${escapeHtml(recap.nextLessonTitle)}</p>`, 'student-recaps__block--next') : ''}
        ${note}
      </li>`;
  }

  function render(recaps, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const head = `
      <div class="student-recaps__head">
        <p class="student-recaps__kicker">${escapeHtml(t('student.recaps.kicker'))}</p>
        <p class="student-recaps__hint">${escapeHtml(t('student.recaps.hint'))}</p>
      </div>`;

    if (opts.loading) {
      return `<div class="student-recaps">${head}<p class="student-recaps__message">${escapeHtml(t('student.recaps.loading'))}</p></div>`;
    }
    if (opts.error) {
      return `<div class="student-recaps" role="alert">${head}<p class="student-recaps__message">${escapeHtml(t('student.recaps.error'))}</p></div>`;
    }

    const rows = (Array.isArray(recaps) ? recaps : []).filter(Boolean);
    if (!rows.length) {
      return `<div class="student-recaps">${head}<p class="student-recaps__message">${escapeHtml(t('student.recaps.empty'))}</p></div>`;
    }

    const cards = rows.map(recap => renderCard(recap, { translate: t, formatDate: opts.formatDate })).join('');
    return `<div class="student-recaps">${head}<ul class="student-recaps__list">${cards}</ul></div>`;
  }

  async function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;

    const t = opts.translate || translate;
    container.innerHTML = render([], { loading: true, translate: t });
    try {
      const recaps = await loadRecaps(opts.client, { limit: opts.limit });
      container.innerHTML = render(recaps, { translate: t, formatDate: opts.formatDate });
      if (typeof opts.onData === 'function') opts.onData(recaps);
    } catch (error) {
      console.error('[StudentRecaps] Could not load recaps:', error);
      container.innerHTML = render([], { error: true, translate: t });
    }
  }

  window.CosyStudentRecaps = {
    normaliseRecap,
    loadRecaps,
    render,
    mount
  };
})();
