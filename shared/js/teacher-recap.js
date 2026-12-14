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

  function splitLines(value) {
    return String(value == null ? '' : value)
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
  }

  function splitWords(value) {
    return String(value == null ? '' : value)
      .split(/[\n,;]+/)
      .map(word => word.trim())
      .filter(Boolean);
  }

  function slugify(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  }

  // A recap written outside the classroom still needs a stable lesson key. The
  // date keeps two different lessons that share a title from colliding, and the
  // unique index then stops the same lesson being recapped twice.
  function lessonKey(lessonTitle, now) {
    const day = new Date(Number.isFinite(now) ? now : Date.now()).toISOString().slice(0, 10);
    const slug = slugify(lessonTitle) || 'lesson';
    return `manual-${day}-${slug}`;
  }

  function buildRecapRow(input) {
    const form = input || {};
    const studentId = String(form.studentId || '').trim();
    const lessonTitle = String(form.lessonTitle || '').trim();
    if (!studentId) throw new Error('Choose a student first.');
    if (!lessonTitle) throw new Error('Give the lesson a title.');

    const row = {
      student_id: studentId,
      lesson_id: lessonKey(lessonTitle, form.now),
      lesson_title: lessonTitle,
      covered: splitLines(form.covered),
      new_words: splitWords(form.newWords),
      corrections: splitLines(form.corrections),
      homework_note: String(form.homeworkNote || '').trim() || null,
      next_lesson_title: String(form.nextLessonTitle || '').trim() || null,
      teacher_note: String(form.teacherNote || '').trim() || null,
      shared_at: new Date(Number.isFinite(form.now) ? form.now : Date.now()).toISOString()
    };
    if (form.teacherId) row.teacher_id = String(form.teacherId);
    if (form.enrollmentId) row.enrollment_id = String(form.enrollmentId);

    const hasContent = row.covered.length || row.new_words.length || row.corrections.length ||
      row.homework_note || row.teacher_note || row.next_lesson_title;
    if (!hasContent) throw new Error('Add what you covered, a word, a correction or a note.');
    return row;
  }

  async function saveRecap(client, row) {
    if (!client || typeof client.from !== 'function') {
      throw new Error('The teacher recap client is unavailable.');
    }
    const { data, error } = await client
      .from('lesson_recaps')
      .insert(row)
      .select('recap_id')
      .maybeSingle();
    if (error) throw error;
    return (data && data.recap_id) || '';
  }

  function field(id, label, control) {
    return `<label class="teacher-recap__field" for="${id}"><span>${escapeHtml(label)}</span>${control}</label>`;
  }

  function render(options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const students = Array.isArray(opts.students) ? opts.students : [];

    if (!students.length) {
      return `<section class="teacher-recap">
        <p class="teacher-recap__kicker">${escapeHtml(t('teacher.recap.kicker'))}</p>
        <p class="teacher-recap__empty">${escapeHtml(t('teacher.recap.noStudents'))}</p>
      </section>`;
    }

    const optionsHtml = students
      .filter(student => student && student.id)
      .map(student => `<option value="${escapeHtml(student.id)}">${escapeHtml(student.display_name || student.name || student.email || student.id)}</option>`)
      .join('');

    return `<section class="teacher-recap">
      <div class="teacher-recap__head">
        <p class="teacher-recap__kicker">${escapeHtml(t('teacher.recap.kicker'))}</p>
        <p class="teacher-recap__hint">${escapeHtml(t('teacher.recap.hint'))}</p>
      </div>
      <form class="teacher-recap__form" id="teacher-recap-form" novalidate>
        <div class="teacher-recap__row">
          ${field('teacher-recap-student', t('teacher.recap.student'), `<select id="teacher-recap-student" required>${optionsHtml}</select>`)}
          ${field('teacher-recap-lesson', t('teacher.recap.lesson'), `<input id="teacher-recap-lesson" type="text" maxlength="120" required placeholder="${escapeHtml(t('teacher.recap.lessonPlaceholder'))}">`)}
        </div>
        ${field('teacher-recap-covered', t('teacher.recap.covered'), `<textarea id="teacher-recap-covered" rows="3" placeholder="${escapeHtml(t('teacher.recap.coveredPlaceholder'))}"></textarea>`)}
        ${field('teacher-recap-words', t('teacher.recap.words'), `<input id="teacher-recap-words" type="text" maxlength="400" placeholder="${escapeHtml(t('teacher.recap.wordsPlaceholder'))}">`)}
        ${field('teacher-recap-corrections', t('teacher.recap.corrections'), `<textarea id="teacher-recap-corrections" rows="2" placeholder="${escapeHtml(t('teacher.recap.correctionsPlaceholder'))}"></textarea>`)}
        <div class="teacher-recap__row">
          ${field('teacher-recap-homework', t('teacher.recap.homework'), `<input id="teacher-recap-homework" type="text" maxlength="200">`)}
          ${field('teacher-recap-next', t('teacher.recap.next'), `<input id="teacher-recap-next" type="text" maxlength="120">`)}
        </div>
        ${field('teacher-recap-note', t('teacher.recap.note'), `<textarea id="teacher-recap-note" rows="2" maxlength="400"></textarea>`)}
        <div class="teacher-recap__actions">
          <button type="submit" class="teacher-recap__submit">${escapeHtml(t('teacher.recap.share'))}</button>
          <span class="teacher-recap__status" id="teacher-recap-status" role="status"></span>
        </div>
      </form>
    </section>`;
  }

  function readForm(form) {
    const value = id => {
      const el = form.querySelector(`#${id}`);
      return el ? el.value : '';
    };
    return {
      studentId: value('teacher-recap-student'),
      lessonTitle: value('teacher-recap-lesson'),
      covered: value('teacher-recap-covered'),
      newWords: value('teacher-recap-words'),
      corrections: value('teacher-recap-corrections'),
      homeworkNote: value('teacher-recap-homework'),
      nextLessonTitle: value('teacher-recap-next'),
      teacherNote: value('teacher-recap-note')
    };
  }

  async function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container) return;
    const t = opts.translate || translate;
    container.innerHTML = render({ students: opts.students, translate: t });

    const form = container.querySelector('#teacher-recap-form');
    if (!form) return;
    const status = container.querySelector('#teacher-recap-status');
    const button = form.querySelector('.teacher-recap__submit');

    form.addEventListener('submit', async event => {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      if (form.dataset.busy === 'true') return;

      let row;
      try {
        row = buildRecapRow(Object.assign(readForm(form), {
          teacherId: opts.teacherId,
          enrollmentId: opts.enrollmentId,
          now: opts.now
        }));
      } catch (error) {
        if (status) status.textContent = error.message;
        return;
      }

      form.dataset.busy = 'true';
      if (button) button.disabled = true;
      if (status) status.textContent = t('teacher.recap.saving');
      try {
        await saveRecap(opts.client, row);
        if (status) status.textContent = t('teacher.recap.saved');
        form.reset();
        if (typeof opts.onSaved === 'function') opts.onSaved(row);
      } catch (error) {
        console.warn('[TeacherRecap] Could not save the recap:', error);
        if (status) status.textContent = t('teacher.recap.failed');
      } finally {
        form.dataset.busy = 'false';
        if (button) button.disabled = false;
      }
    });
  }

  window.CosyTeacherRecap = {
    splitLines,
    splitWords,
    lessonKey,
    buildRecapRow,
    saveRecap,
    render,
    mount
  };
})();
