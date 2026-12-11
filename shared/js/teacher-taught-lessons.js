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
    'teacher.taught.error': 'Could not save. Please try again.'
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
  function placeholderHtml(lessonPath) {
    return lessonPath ? `<div class="taught-marker" data-lesson="${escapeHtml(lessonPath)}"></div>` : '';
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
    try {
      [students, marks] = await Promise.all([loadStudents(client, profile), loadMarks(client, courseId)]);
    } catch (error) {
      // Before the database change is applied, or if the read fails, the roadmap simply has no such button.
      console.warn('[TeacherTaughtLessons] Marking is unavailable:', error && error.message ? error.message : error);
      markers.forEach(marker => { marker.remove(); });
      return;
    }

    const paint = (marker, message) => {
      const lesson = marker.getAttribute('data-lesson');
      marker.innerHTML = markerInnerHtml({ students, marks: marks.get(lesson) || [], message, say });
    };
    markers.forEach(marker => paint(marker));

    const busy = new Set();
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
    hintHtml,
    placeholderHtml,
    loadStudents,
    loadMarks,
    markerInnerHtml,
    mount
  };
})();
