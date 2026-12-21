/**
 * Teacher "Mark as taught": opens a lesson for a student.
 *
 * Students open only the lessons they have been taught (see student-taught-lessons.js). Teaching
 * in the live classroom records that automatically. This is for every other way a lesson gets
 * taught (a video call, a chat, a lesson given on paper): the teacher marks the lesson as taught
 * to one of their students from the course roadmap, and can undo it.
 *
 * It writes one row per student and lesson in public.taught_lessons. The database decides who may
 * do that: only a teacher of that student, and only as themselves. The page does not rely on this
 * code for security; it only offers the choice.
 */
(function () {
  'use strict';

  const MAX_STUDENTS = 300;
  const MAX_BULK = 300;
  const UNIQUE_VIOLATION = '23505';

  const ENGLISH = {
    'teacher.taught.hint': 'Marking a lesson as taught opens it for that student.',
    'teacher.taught.label': 'Taught to',
    'teacher.taught.choose': 'Choose a student',
    'teacher.taught.select': 'Mark as taught to…',
    'teacher.taught.mark': 'Mark as taught',
    'teacher.taught.remove': 'Remove {student}',
    'teacher.taught.noStudents': 'You have no students yet.',
    'teacher.taught.saved': 'Marked as taught. This lesson now opens for {student}.',
    'teacher.taught.removed': 'Removed for {student}.',
    'teacher.taught.error': 'Could not save. Please try again.',
    'teacher.taught.bulkTitle': 'Mark several lessons at once',
    'teacher.taught.bulkHint': 'Opens every lesson from the first up to the one you choose, for one student.',
    'teacher.taught.bulkStudent': 'Student',
    'teacher.taught.bulkUpTo': 'Up to lesson…',
    'teacher.taught.bulkButton': 'Mark lessons as taught',
    'teacher.taught.bulkConfirm': 'Lessons to open for {student}: {count}',
    'teacher.taught.confirm': 'Confirm',
    'teacher.taught.cancel': 'Cancel',
    'teacher.taught.bulkDone': 'Lessons marked as taught for {student}: {count}',
    'teacher.taught.bulkNone': 'Nothing to add: those lessons are already marked for {student}.',
    'teacher.taught.bulkUndo': 'Undo',
    'teacher.taught.bulkUndone': 'Undone for {student}.',
    'teacher.taught.lessonN': 'Lesson {number}'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeSay(translate) {
    return function say(key, params) {
      let text = typeof translate === 'function' ? translate(key, params) : key;
      if (!text || text === key) text = ENGLISH[key] || key;
      return String(text).replace(/\{(\w+)\}/g, (match, name) =>
        params && params[name] != null ? params[name] : match);
    };
  }

  function hintHtml(translate) {
    return `<p class="taught-marker__hint">${escapeHtml(makeSay(translate)('teacher.taught.hint'))}</p>`;
  }

  // The empty box each lesson card carries; mount() fills it.
  function placeholderHtml(lessonPath, lessonNumber) {
    if (!lessonPath) return '';
    const number = lessonNumber == null || lessonNumber === '' ? '' : ` data-number="${escapeHtml(lessonNumber)}"`;
    return `<div class="taught-marker" data-lesson="${escapeHtml(lessonPath)}"${number}></div>`;
  }

  // The empty box above the lessons; mount() fills it when there is more than one lesson.
  function bulkPlaceholderHtml() {
    return '<div class="taught-bulk"></div>';
  }

  async function loadStudents(client, profile) {
    const isFounder = profile && profile.role === 'founder';
    let rows;
    if (isFounder) {
      const { data, error } = await client.from('profiles').select('id, display_name').eq('role', 'student').limit(MAX_STUDENTS);
      if (error) throw error;
      rows = data || [];
    } else {
      const { data: links, error } = await client
        .from('teacher_students').select('student_id').eq('teacher_id', profile.id).eq('status', 'active');
      if (error) throw error;
      const ids = (links || []).map(link => link.student_id);
      if (!ids.length) return [];
      const { data, error: profileError } = await client.from('profiles').select('id, display_name').in('id', ids);
      if (profileError) throw profileError;
      rows = data || [];
    }
    return rows
      .map(row => ({ id: row.id, name: String(row.display_name || '').trim() || 'Student' }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // lesson path -> [{ id, studentId }]
  async function loadMarks(client, courseId) {
    const { data, error } = await client
      .from('taught_lessons').select('taught_lesson_id, student_id, lesson_id').eq('course_id', courseId).limit(5000);
    if (error) throw error;
    const byLesson = new Map();
    (data || []).forEach(row => {
      const list = byLesson.get(row.lesson_id) || [];
      list.push({ id: row.taught_lesson_id, studentId: row.student_id });
      byLesson.set(row.lesson_id, list);
    });
    return byLesson;
  }

  function markerInnerHtml({ students, marks, message, say }) {
    if (!students.length) return `<p class="taught-marker__empty">${escapeHtml(say('teacher.taught.noStudents'))}</p>`;
    const names = new Map(students.map(student => [student.id, student.name]));
    const marked = new Set(marks.map(mark => mark.studentId));
    const chips = marks.map(mark => {
      const name = names.get(mark.studentId) || 'Student';
      return `<li class="taught-marker__chip"><span>${escapeHtml(name)}</span>` +
        `<button type="button" data-taught-undo="${escapeHtml(mark.id)}" data-student-name="${escapeHtml(name)}" ` +
        `aria-label="${escapeHtml(say('teacher.taught.remove', { student: name }))}">×</button></li>`;
    }).join('');
    const options = students.filter(student => !marked.has(student.id))
      .map(student => `<option value="${escapeHtml(student.id)}">${escapeHtml(student.name)}</option>`).join('');
    const row = options
      ? `<div class="taught-marker__row">
           <select class="taught-marker__select" aria-label="${escapeHtml(say('teacher.taught.select'))}">
             <option value="">${escapeHtml(say('teacher.taught.choose'))}</option>${options}
           </select>
           <button type="button" class="taught-marker__btn" data-taught-mark>${escapeHtml(say('teacher.taught.mark'))}</button>
         </div>`
      : '';
    const label = marks.length
      ? `<div class="taught-marker__label">${escapeHtml(say('teacher.taught.label'))}</div><ul class="taught-marker__chips">${chips}</ul>`
      : '';
    const note = message
      ? `<p class="taught-marker__status${message.error ? ' taught-marker__status--error' : ''}" role="${message.error ? 'alert' : 'status'}">${escapeHtml(message.text)}</p>`
      : '';
    return `${label}${row}${note}`;
  }

  // `bulk`: { studentId, upTo (index or -1), step: 'idle'|'confirm'|'done', toMark, message, lastIds }
  function bulkInnerHtml({ students, lessons, bulk, say }) {
    const studentOptions = students.map(student =>
      `<option value="${escapeHtml(student.id)}"${student.id === bulk.studentId ? ' selected' : ''}>${escapeHtml(student.name)}</option>`).join('');
    const lessonOptions = lessons.map((lesson, index) =>
      `<option value="${index}"${index === bulk.upTo ? ' selected' : ''}>${escapeHtml(lesson.label)}</option>`).join('');
    const student = students.find(item => item.id === bulk.studentId);
    const name = student ? student.name : '';
    const locked = bulk.step === 'confirm' ? ' disabled' : '';
    const row = `<div class="taught-bulk__row">
        <select class="taught-bulk__student" aria-label="${escapeHtml(say('teacher.taught.bulkStudent'))}"${locked}>
          <option value="">${escapeHtml(say('teacher.taught.choose'))}</option>${studentOptions}
        </select>
        <select class="taught-bulk__upto" aria-label="${escapeHtml(say('teacher.taught.bulkUpTo'))}"${locked}>
          <option value="-1">${escapeHtml(say('teacher.taught.bulkUpTo'))}</option>${lessonOptions}
        </select>
        ${bulk.step === 'confirm' ? '' : `<button type="button" class="taught-bulk__btn" data-bulk-preview>${escapeHtml(say('teacher.taught.bulkButton'))}</button>`}
      </div>`;
    let tail = '';
    if (bulk.step === 'confirm') {
      tail = `<div class="taught-bulk__confirm" role="status">
          <p>${escapeHtml(say('teacher.taught.bulkConfirm', { student: name, count: bulk.toMark.length }))}</p>
          <button type="button" class="taught-bulk__btn" data-bulk-confirm>${escapeHtml(say('teacher.taught.confirm'))}</button>
          <button type="button" class="taught-bulk__btn taught-bulk__btn--quiet" data-bulk-cancel>${escapeHtml(say('teacher.taught.cancel'))}</button>
        </div>`;
    } else if (bulk.message) {
      const undo = bulk.lastIds && bulk.lastIds.length
        ? ` <button type="button" class="taught-bulk__btn taught-bulk__btn--quiet" data-bulk-undo>${escapeHtml(say('teacher.taught.bulkUndo'))}</button>`
        : '';
      tail = `<p class="taught-bulk__status${bulk.message.error ? ' taught-bulk__status--error' : ''}" role="${bulk.message.error ? 'alert' : 'status'}">${escapeHtml(bulk.message.text)}${undo}</p>`;
    }
    return `<div class="taught-bulk__title">${escapeHtml(say('teacher.taught.bulkTitle'))}</div>
      <p class="taught-bulk__hint">${escapeHtml(say('teacher.taught.bulkHint'))}</p>${row}${tail}`;
  }

  // The two reads the markers need, before the roadmap is written. A caller that has them can pass
  // them to mount() as `data`, so the markers are painted with the page instead of a moment later:
  // each marker adds ~63 px to a lesson row, and 177 rows of that is the jump the roadmap used to make.
  async function load({ client, profile, courseId }) {
    if (!client || !profile || !courseId) return null;
    try {
      const [students, marks] = await Promise.all([loadStudents(client, profile), loadMarks(client, courseId)]);
      return { students, marks };
    } catch (error) {
      console.warn('[TeacherTaughtLessons] Marking is unavailable:', error && error.message ? error.message : error);
      return null;
    }
  }

  async function mount(options) {
    const root = options && options.root;
    const client = options && options.client;
    const profile = options && options.profile;
    const courseId = options && options.courseId;
    if (!root || !client || !profile || !courseId) return;
    const say = makeSay(options.translate);
    const markers = [...root.querySelectorAll('.taught-marker[data-lesson]')];
    if (!markers.length) return;

    let students;
    let marks;
    const preloaded = options && options.data;
    if (preloaded) {
      students = preloaded.students;
      marks = preloaded.marks;
    } else {
      try {
        [students, marks] = await Promise.all([loadStudents(client, profile), loadMarks(client, courseId)]);
      } catch (error) {
        // Before the database change is applied, or if the read fails, the roadmap simply has no such button.
        console.warn('[TeacherTaughtLessons] Marking is unavailable:', error && error.message ? error.message : error);
        markers.forEach(marker => { marker.remove(); });
        return;
      }
    }

    const paint = (marker, message) => {
      const lesson = marker.getAttribute('data-lesson');
      marker.innerHTML = markerInnerHtml({ students, marks: marks.get(lesson) || [], message, say });
    };
    markers.forEach(marker => paint(marker));

    // The lessons of this roadmap, in the order they appear.
    const lessons = markers.map((marker, index) => ({
      path: marker.getAttribute('data-lesson'),
      label: say('teacher.taught.lessonN', { number: marker.getAttribute('data-number') || index + 1 })
    }));
    const bulkBox = root.querySelector('.taught-bulk');
    const bulk = { studentId: '', upTo: -1, step: 'idle', toMark: [], message: null, lastIds: [] };
    const paintBulk = () => {
      if (!bulkBox) return;
      bulkBox.innerHTML = bulkInnerHtml({ students, lessons, bulk, say });
    };
    const repaintAll = () => { markers.forEach(marker => paint(marker)); };
    if (bulkBox && students.length && lessons.length > 1) paintBulk(); else if (bulkBox) bulkBox.remove();

    const busy = new Set();
    const BULK = {};

    if (bulkBox) {
      bulkBox.addEventListener('change', event => {
        if (event.target.classList.contains('taught-bulk__student')) bulk.studentId = event.target.value;
        if (event.target.classList.contains('taught-bulk__upto')) bulk.upTo = Number(event.target.value);
        bulk.message = null;
      });

      bulkBox.addEventListener('click', async event => {
        if (busy.has(BULK)) return;
        const student = students.find(item => item.id === bulk.studentId);
        const name = student ? student.name : '';
        if (event.target.closest('[data-bulk-preview]')) {
          if (!student || bulk.upTo < 0) return;
          const already = new Set((() => {
            const set = [];
            marks.forEach((list, lesson) => { if (list.some(mark => mark.studentId === student.id)) set.push(lesson); });
            return set;
          })());
          bulk.toMark = lessons.slice(0, bulk.upTo + 1).map(lesson => lesson.path).filter(path => !already.has(path)).slice(0, MAX_BULK);
          bulk.lastIds = [];
          if (!bulk.toMark.length) {
            bulk.step = 'done';
            bulk.message = { text: say('teacher.taught.bulkNone', { student: name }) };
          } else {
            bulk.step = 'confirm';
            bulk.message = null;
          }
          paintBulk();
          return;
        }
        if (event.target.closest('[data-bulk-cancel]')) {
          bulk.step = 'idle'; bulk.toMark = []; bulk.message = null; paintBulk();
          return;
        }
        if (event.target.closest('[data-bulk-confirm]')) {
          if (!student || !bulk.toMark.length) return;
          busy.add(BULK);
          try {
            const rows = bulk.toMark.map(lesson => ({ student_id: student.id, teacher_id: profile.id, course_id: courseId, lesson_id: lesson }));
            const { data, error } = await client.from('taught_lessons')
              .upsert(rows, { onConflict: 'student_id,lesson_id', ignoreDuplicates: true })
              .select('taught_lesson_id, student_id, lesson_id');
            if (error) throw error;
            marks = await loadMarks(client, courseId);
            repaintAll();
            bulk.lastIds = (data || []).map(row => row.taught_lesson_id);
            bulk.step = 'done';
            bulk.message = { text: say('teacher.taught.bulkDone', { student: name, count: bulk.lastIds.length }) };
          } catch (error) {
            console.warn('[TeacherTaughtLessons] Could not mark the lessons:', error);
            bulk.step = 'done';
            bulk.lastIds = [];
            bulk.message = { error: true, text: say('teacher.taught.error') };
          } finally {
            busy.delete(BULK);
          }
          bulk.toMark = [];
          paintBulk();
          return;
        }
        if (event.target.closest('[data-bulk-undo]')) {
          if (!bulk.lastIds.length) return;
          busy.add(BULK);
          try {
            const { data, error } = await client.from('taught_lessons')
              .delete().in('taught_lesson_id', bulk.lastIds).select('taught_lesson_id');
            if (error) throw error;
            if (!Array.isArray(data) || !data.length) throw new Error('Nothing was removed.');
            marks = await loadMarks(client, courseId);
            repaintAll();
            bulk.lastIds = [];
            bulk.message = { text: say('teacher.taught.bulkUndone', { student: name }) };
          } catch (error) {
            console.warn('[TeacherTaughtLessons] Could not undo the batch:', error);
            bulk.message = { error: true, text: say('teacher.taught.error') };
          } finally {
            busy.delete(BULK);
          }
          paintBulk();
        }
      });
    }

    root.addEventListener('click', async event => {
      const markButton = event.target.closest('[data-taught-mark]');
      const undoButton = event.target.closest('[data-taught-undo]');
      const marker = (markButton || undoButton) && (markButton || undoButton).closest('.taught-marker[data-lesson]');
      if (!marker || busy.has(marker)) return;
      const lesson = marker.getAttribute('data-lesson');
      const failed = () => paint(marker, { error: true, text: say('teacher.taught.error') });

      if (markButton) {
        const studentId = marker.querySelector('.taught-marker__select').value;
        if (!studentId) return;
        const student = students.find(item => item.id === studentId);
        busy.add(marker);
        markButton.disabled = true;
        try {
          const { data, error } = await client.from('taught_lessons')
            .insert({ student_id: studentId, teacher_id: profile.id, course_id: courseId, lesson_id: lesson })
            .select('taught_lesson_id, student_id, lesson_id');
          if (error && error.code !== UNIQUE_VIOLATION) throw error;
          if (error) {
            // Someone already marked it (another tab). Show what the database says.
            marks = await loadMarks(client, courseId);
          } else {
            const list = marks.get(lesson) || [];
            list.push({ id: data[0].taught_lesson_id, studentId });
            marks.set(lesson, list);
          }
          paint(marker, { text: say('teacher.taught.saved', { student: student ? student.name : '' }) });
        } catch (error) {
          console.warn('[TeacherTaughtLessons] Could not mark the lesson:', error);
          failed();
        } finally {
          busy.delete(marker);
        }
        return;
      }

      const markId = undoButton.getAttribute('data-taught-undo');
      const name = undoButton.getAttribute('data-student-name') || '';
      busy.add(marker);
      undoButton.disabled = true;
      try {
        const { data, error } = await client.from('taught_lessons')
          .delete().eq('taught_lesson_id', markId).select('taught_lesson_id');
        if (error) throw error;
        if (!Array.isArray(data) || !data.length) throw new Error('Nothing was removed.');
        marks.set(lesson, (marks.get(lesson) || []).filter(mark => mark.id !== markId));
        paint(marker, { text: say('teacher.taught.removed', { student: name }) });
      } catch (error) {
        console.warn('[TeacherTaughtLessons] Could not undo the mark:', error);
        failed();
      } finally {
        busy.delete(marker);
      }
    });
  }

  window.CosyTeacherTaughtLessons = {
    MAX_STUDENTS,
    MAX_BULK,
    hintHtml,
    placeholderHtml,
    bulkPlaceholderHtml,
    bulkInnerHtml,
    load,
    loadStudents,
    loadMarks,
    markerInnerHtml,
    mount
  };
})();
