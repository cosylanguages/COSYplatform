(function () {
  'use strict';

  const SKILLS = ['speaking', 'listening', 'reading', 'writing', 'vocabulary', 'grammar'];

  function translate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildAssignmentPayload(details, fields) {
    const target = details || {};
    const values = fields || {};
    const studentId = String(target.studentId || '').trim();
    const courseId = String(target.courseId || '').trim();
    const lessonId = String(target.lessonId || '').trim();
    const title = String(values.title || '').trim();

    if (!studentId || !courseId || !lessonId || !title) {
      throw new TypeError('Student, course, lesson, and assignment title are required.');
    }

    const skill = String(values.skill || '').trim();
    if (skill && !SKILLS.includes(skill)) {
      throw new TypeError('Assignment skill is not supported.');
    }

    const dueValue = String(values.dueAt || '').trim();
    const dueDate = dueValue ? new Date(dueValue) : null;
    if (dueDate && Number.isNaN(dueDate.getTime())) {
      throw new TypeError('Assignment due date is invalid.');
    }

    return {
      student_id: studentId,
      enrollment_id: String(target.enrollmentId || '').trim() || null,
      course_id: courseId,
      lesson_id: lessonId,
      title,
      instructions: String(values.instructions || '').trim() || null,
      skill: skill || null,
      due_at: dueDate ? dueDate.toISOString() : null
    };
  }

  async function createAssignment(client, details, fields) {
    if (!client || typeof client.from !== 'function') {
      throw new TypeError('An authenticated database client is required.');
    }
    const payload = buildAssignmentPayload(details, fields);

    const { data, error } = await client
      .from('homework_assignments')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    if (!data) throw new Error('The assignment was not returned after saving.');
    return data;
  }

  function openDialog(details, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const dialog = document.createElement('dialog');
    const studentName = details.studentName || t('teacher.next.unknownStudent');
    const lessonTitle = details.lessonTitle || details.courseTitle || '';
    const skillOptions = SKILLS.map(skill =>
      `<option value="${skill}">${escapeHtml(t(`homework.${skill}`))}</option>`
    ).join('');

    dialog.className = 'teacher-homework-dialog';
    dialog.setAttribute('aria-labelledby', 'teacher-homework-title');
    dialog.innerHTML = `
      <form class="teacher-homework-dialog__form">
        <div class="teacher-homework-dialog__heading">
          <h2 id="teacher-homework-title">${escapeHtml(t('teacher.homework.assign'))}</h2>
          <p>${escapeHtml(t('teacher.homework.forStudent', { student: studentName, course: details.courseTitle || details.courseId }))}</p>
        </div>
        <label>
          <span>${escapeHtml(t('teacher.homework.titleLabel'))}</span>
          <input name="title" type="text" required value="${escapeHtml(lessonTitle)}">
        </label>
        <label>
          <span>${escapeHtml(t('teacher.homework.instructionsLabel'))}</span>
          <textarea name="instructions" rows="4"></textarea>
        </label>
        <label>
          <span>${escapeHtml(t('teacher.homework.skillLabel'))}</span>
          <select name="skill">
            <option value="">${escapeHtml(t('teacher.homework.anySkill'))}</option>
            ${skillOptions}
          </select>
        </label>
        <label>
          <span>${escapeHtml(t('teacher.homework.dueDateLabel'))}</span>
          <input name="dueAt" type="datetime-local">
        </label>
        <p class="teacher-homework-dialog__error" role="alert" hidden></p>
        <div class="teacher-homework-dialog__actions">
          <button type="button" class="teacher-next__btn teacher-next__btn--quiet" data-homework-cancel>${escapeHtml(t('teacher.homework.cancel'))}</button>
          <button type="submit" class="teacher-next__btn teacher-next__btn--primary">${escapeHtml(t('teacher.homework.save'))}</button>
        </div>
      </form>`;

    const form = dialog.querySelector('form');
    const error = dialog.querySelector('[role="alert"]');
    const submit = dialog.querySelector('[type="submit"]');
    const cancel = dialog.querySelector('[data-homework-cancel]');

    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.addEventListener('cancel', event => {
      if (submit.disabled) event.preventDefault();
    });
    cancel.addEventListener('click', () => dialog.close());
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      error.hidden = true;
      error.textContent = '';
      submit.disabled = true;
      cancel.disabled = true;

      const fields = {
        title: form.elements.title.value,
        instructions: form.elements.instructions.value,
        skill: form.elements.skill.value,
        dueAt: form.elements.dueAt.value
      };
      let assignment;
      try {
        const client = typeof opts.getClient === 'function'
          ? opts.getClient()
          : window.CosyAuth && window.CosyAuth.client;
        assignment = await createAssignment(client, details, fields);
      } catch (reason) {
        const message = reason && reason.message ? reason.message : String(reason);
        error.textContent = t('teacher.homework.saveError', { error: message });
        error.hidden = false;
        submit.disabled = false;
        cancel.disabled = false;
        return;
      }

      dialog.close();
      if (typeof opts.onAssigned === 'function') {
        opts.onAssigned(assignment);
      } else if (window.CosyUI && typeof window.CosyUI.toast === 'function') {
        window.CosyUI.toast(t('teacher.homework.saved'), 'success');
      }
    });

    document.body.appendChild(dialog);
    dialog.showModal();
    form.elements.title.focus();
    return dialog;
  }

  function bind(container, options) {
    if (!container || typeof container.addEventListener !== 'function') return;
    container.addEventListener('click', event => {
      const target = event.target && event.target.closest
        ? event.target.closest('[data-teacher-homework-assign]')
        : null;
      if (!target || !container.contains(target)) return;
      event.preventDefault();
      openDialog({
        studentId: target.dataset.studentId,
        studentName: target.dataset.studentName,
        enrollmentId: target.dataset.enrollmentId,
        courseId: target.dataset.courseId,
        courseTitle: target.dataset.courseTitle,
        lessonId: target.dataset.lessonId,
        lessonTitle: target.dataset.lessonTitle
      }, options);
    });
  }

  window.CosyTeacherHomework = { buildAssignmentPayload, createAssignment, openDialog, bind };
  if (typeof document !== 'undefined') bind(document);
})();
