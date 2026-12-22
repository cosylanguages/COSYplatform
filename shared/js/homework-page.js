/**
 * COSYplatform - homework page.
 *
 * The page is a thin controller around CosyHomeworkModel. It renders the five
 * practice sections, records speaking answers, reads the listening text with
 * the browser voice, checks the auto-checkable questions and stores the result
 * in lesson_submissions (one row per section) plus homework_assignments when a
 * teacher assigned the lesson.
 */
(function (global) {
  'use strict';

  const M = global.CosyHomeworkModel;
  const R = global.CosyHomeworkRender || (typeof require === 'function' ? require('./homework-render.js') : null);
  if (!R) throw new Error('CosyHomeworkRender must load before CosyHomeworkPage');
  const t = R.t;
  const basePath = R.basePath;
  const promptFor = R.promptFor;
  const escapeHtml = R.escapeHtml;
  const safeJson = R.safeJson;
  const formatDate = R.formatDate;
  const statusKey = R.statusKey;
  const statusClass = R.statusClass;
  const sectionDone = R.sectionDone;
  const progress = R.progress;
  const renderChoiceQuestion = R.renderChoiceQuestion;
  const renderHomework = R.renderHomework;
  const renderInbox = R.renderInbox;
  function paint(html) {
    const root = document.getElementById('hw-root');
    if (root) root.innerHTML = html;
    if (global.CosyLangSwitcher) global.CosyLangSwitcher.mount('#hw-lang');
  }

  function updateWordMeta(field) {
    const model = global.__cosyHomeworkModel;
    const state = global.__cosyHomeworkState;
    if (!model || !state) return;
    const value = readField(field);
    const count = document.querySelector(`[data-hw-count-for="${field}"]`);
    if (count) count.textContent = t('homework.wordCount', { count: M.wordCount(value) });
    const words = document.querySelector(`[data-hw-words-for="${field}"]`);
    if (!words) return;
    const target = field === 'vocabulary-writing'
      ? (model.sections.find((s) => s.id === 'vocabulary').writingWords || [])
      : (model.sections.find((s) => s.id === 'writing').tasks[0].targetWords || []);
    words.textContent = t('homework.wordsUsed', { count: M.usedTargetWords(value, target).length });
  }

  function readField(field) {
    if (field === 'speaking') return global.__cosyHomeworkState.answers.speaking || '';
    if (field === 'writing-main') return (global.__cosyHomeworkState.answers.writing || {}).main || '';
    if (field === 'writing-summary') return (global.__cosyHomeworkState.answers.writing || {}).summary || '';
    if (field === 'grammar-production') return global.__cosyHomeworkState.answers.grammarProduction || '';
    if (field === 'vocabulary-writing') return global.__cosyHomeworkState.answers.vocabularyWriting || '';
    return '';
  }

  function writeField(field, value) {
    const state = global.__cosyHomeworkState;
    if (field === 'speaking') state.answers.speaking = value;
    else if (field === 'writing-main') state.answers.writing.main = value;
    else if (field === 'writing-summary') state.answers.writing.summary = value;
    else if (field === 'grammar-production') state.answers.grammarProduction = value;
    else if (field === 'vocabulary-writing') state.answers.vocabularyWriting = value;
  }

  function draftKey(state) {
    return `cosy_homework_draft_${state.studentId || 'anon'}_${state.lessonId}`;
  }

  function saveDraft(state) {
    try {
      localStorage.setItem(draftKey(state), JSON.stringify({
        answers: state.answers,
        savedAt: new Date().toISOString()
      }));
    } catch (e) {}
  }

  function loadDraft(state) {
    try {
      const raw = localStorage.getItem(draftKey(state));
      return raw ? safeJson(raw, null) : null;
    } catch (e) {
      return null;
    }
  }

  function mergeDraft(state, draft) {
    if (!draft || !draft.answers) return;
    const answers = draft.answers;
    if (!state.answers.speaking && answers.speaking) state.answers.speaking = answers.speaking;
    if (!state.answers.grammarProduction && answers.grammarProduction) state.answers.grammarProduction = answers.grammarProduction;
    if (!state.answers.vocabularyWriting && answers.vocabularyWriting) state.answers.vocabularyWriting = answers.vocabularyWriting;
    state.answers.writing = state.answers.writing || {};
    if (!state.answers.writing.main && answers.writing && answers.writing.main) state.answers.writing.main = answers.writing.main;
    if (!state.answers.writing.summary && answers.writing && answers.writing.summary) state.answers.writing.summary = answers.writing.summary;
    ['listening', 'grammar', 'vocabulary', 'corrections'].forEach((key) => {
      if (!state.answers[key] || !Object.keys(state.answers[key]).length) {
        if (answers[key] && Object.keys(answers[key]).length) state.answers[key] = answers[key];
      }
    });
  }

  function applySubmission(state, row) {
    if (!row || !row.field_key) return;
    if (row.field_key === 'homework:speaking') {
      state.answers.speaking = row.text_content || '';
      if (row.audio_path) state.audio.path = row.audio_path;
    } else if (row.field_key === 'homework:writing') {
      const data = safeJson(row.text_content, {});
      if (data && typeof data === 'object') state.answers.writing = { main: data.main || '', summary: data.summary || '' };
      else state.answers.writing = { main: row.text_content || '', summary: '' };
    } else if (row.field_key === 'homework:listening') {
      state.answers.listening = safeJson(row.text_content, {}) || {};
    } else if (row.field_key === 'homework:grammar') {
      const data = safeJson(row.text_content, {}) || {};
      state.answers.grammar = data.answers || {};
      state.answers.corrections = data.corrections || {};
      state.answers.grammarProduction = data.production || '';
    } else if (row.field_key === 'homework:vocabulary') {
      const data = safeJson(row.text_content, {}) || {};
      state.answers.vocabulary = data.answers || {};
      state.answers.vocabularyWriting = data.writing || '';
    } else if (row.field_key === 'homework:progress') {
      const data = safeJson(row.text_content, {}) || {};
      state.status = data.status || row.status || 'submitted';
    }
  }

  async function loadStudentWork(client, state) {
    const { data: rows, error: submissionError } = await client
      .from('lesson_submissions')
      .select('*')
      .eq('student_id', state.studentId)
      .eq('lesson_id', state.lessonId);
    if (submissionError) throw submissionError;
    (rows || []).filter((row) => belongsToLearningContext(row, state))
      .forEach((row) => applySubmission(state, row));
    if (state.audio.path) {
      state.audio.url = await signedAudioUrl(client, state.audio.path);
    }

    let assignmentQuery = client
      .from('homework_assignments')
      .select('*')
      .eq('student_id', state.studentId)
      .eq('lesson_id', state.lessonId)
      .neq('status', 'cancelled');
    if (state.homeworkId) assignmentQuery = assignmentQuery.eq('homework_id', state.homeworkId);
    const { data: assignments, error: assignmentError } = await assignmentQuery
      .order('created_at', { ascending: false });
    if (assignmentError) throw assignmentError;
    state.assignment = (assignments || []).find((row) =>
      belongsToLearningContext(row, state) &&
      (!state.homeworkId || String(row.homework_id) === state.homeworkId)
    ) || null;
    if (state.assignment && state.assignment.status === 'reviewed') state.status = 'reviewed';
    if (state.assignment && state.assignment.status === 'done') state.status = 'done';
    if (state.assignment && state.assignment.status === 'submitted') state.status = 'submitted';
  }

  function belongsToLearningContext(row, state) {
    if (state.courseId && row.course_id && row.course_id !== state.courseId) return false;
    if (state.enrollmentId && row.enrollment_id && row.enrollment_id !== state.enrollmentId) return false;
    return true;
  }

  async function signedAudioUrl(client, path) {
    if (!client || !path) return '';
    try {
      const { data, error } = await client.storage.from('submissions').createSignedUrl(path, 3600);
      if (error) return '';
      return data && data.signedUrl ? data.signedUrl : '';
    } catch (e) {
      return '';
    }
  }

  async function loadHomework(authData, state) {
    const client = global.CosyAuth.client;
    const item = (state.roadmap.sequence || []).find((lesson) => String(lesson.id) === String(state.lessonParam) || String(lesson.lessonNumber) === String(state.lessonParam) || String(lesson.lessonFile) === String(state.lessonParam));
    const lesson = item || { id: state.lessonParam, title: state.lessonParam, lessonFile: state.lessonParam };
    let deck = null;
    // Every homework deck is `<cosy-lesson>` XML; the page used to load `.json` only and so fell back
    // to a stub deck with no slides. The body decides the format, not the path: a lesson keeps its id
    // while its stored body moves between the two.
    if (lesson.lessonFile && /\.(json|xml)($|\?)/.test(lesson.lessonFile)) {
      try {
        const raw = await global.CosyLessons.loadLessonContent(lesson.lessonFile, 'student');
        const body = typeof raw === 'string' ? raw : JSON.stringify(raw);
        const xml = global.CosyXmlDeck && global.CosyXmlDeck.isXml(body);
        deck = xml ? global.CosyXmlDeck.fromXml(body) : JSON.parse(body);
      } catch (e) {
        console.warn('[Homework] lesson body could not be read', lesson.lessonFile, e);
        deck = null;
      }
    }
    if (!deck) {
      deck = {
        id: lesson.id || state.lessonParam,
        title: lesson.title || state.lessonParam,
        level: state.course && state.course.level,
        language: state.course && state.course.language,
        unit: lesson.unit,
        canDo: '',
        homework: '',
        links: {},
        slides: []
      };
    }
    state.lessonId = String(lesson.id || deck.id || state.lessonParam);
    state.lessonPath = lesson.lessonFile || '';
    state.model = M.buildHomework(deck, {
      courseId: state.courseId,
      courseTitle: state.course && state.course.title,
      lessonId: state.lessonId,
      lessonNumber: lesson.lessonNumber,
      lessonPath: state.lessonPath
    });
    global.__cosyHomeworkModel = state.model;
    global.__cosyHomeworkState = state;
    if (client && (authData.profile.role === 'student' || state.previewStudentId)) {
      try {
        await loadStudentWork(client, state);
      } catch (error) {
        console.warn('[Homework] student work could not be loaded', error);
        state.error = state.previewStudentId ? t('homework.studentDataError') : t('homework.error');
      }
    }
    if (!state.preview) mergeDraft(state, loadDraft(state));
    if (!state.status) state.status = 'not_started';
  }

  function collectRows(state, audioPath) {
    const answers = state.answers;
    const rows = [];
    const row = (fieldKey, kind, textContent, path) => ({
      student_id: state.studentId,
      lesson_id: state.lessonId,
      field_key: fieldKey,
      kind,
      text_content: textContent,
      audio_path: path || null,
      status: 'submitted',
      enrollment_id: state.enrollmentId || null
    });
    rows.push(row('homework:speaking', audioPath ? 'audio' : 'text', answers.speaking || '', audioPath));
    rows.push(row('homework:writing', 'text', JSON.stringify({ main: (answers.writing || {}).main || '', summary: (answers.writing || {}).summary || '' })));
    rows.push(row('homework:listening', 'text', JSON.stringify(answers.listening || {})));
    rows.push(row('homework:grammar', 'text', JSON.stringify({
      answers: answers.grammar || {},
      corrections: answers.corrections || {},
      production: answers.grammarProduction || ''
    })));
    rows.push(row('homework:vocabulary', 'text', JSON.stringify({
      answers: answers.vocabulary || {},
      writing: answers.vocabularyWriting || ''
    })));
    rows.push(row('homework:progress', 'text', JSON.stringify({
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      sections: progress(state.model, state)
    })));
    return rows;
  }

  async function uploadAudio(state, client, userId) {
    if (!state.audio || !state.audio.blob) return state.audio && state.audio.path ? state.audio.path : null;
    const meta = global.CosyAudioUpload
      ? global.CosyAudioUpload.audioUploadMeta(state.audio.blob.type)
      : { contentType: state.audio.blob.type || 'audio/webm', extension: 'webm' };
    const path = `${userId}/${Date.now()}-homework-speaking.${meta.extension}`;
    const { error } = await client.storage.from('submissions').upload(path, state.audio.blob, {
      contentType: meta.contentType,
      upsert: true
    });
    if (error) throw error;
    state.audio.path = path;
    return path;
  }

  async function submitHomework(authData, state) {
    if (state.preview) return;
    const client = global.CosyAuth.client;
    if (!client) {
      if (global.CosyUI) global.CosyUI.toast(t('homework.error'));
      return;
    }
    try {
      let audioPath = null;
      try {
        audioPath = await uploadAudio(state, client, authData.user.id);
      } catch (audioError) {
        console.warn('[Homework] audio upload failed; saving the transcript only', audioError);
      }
      const rows = collectRows(state, audioPath);
      for (const row of rows) {
        const { error } = await client.from('lesson_submissions').upsert(row, { onConflict: 'student_id,lesson_id,field_key' });
        if (error) throw error;
      }
      if (state.assignment && state.assignment.homework_id) {
        await client.from('homework_assignments')
          .update({ status: 'submitted' })
          .eq('homework_id', state.assignment.homework_id)
          .eq('student_id', authData.user.id);
      }
      state.status = 'submitted';
      if (global.CosyUI) global.CosyUI.toast(t('homework.submitted'));
      paint(renderHomework(state.model, state));
    } catch (err) {
      console.error('[Homework] submit failed', err);
      if (global.CosyUI) global.CosyUI.toast(t('homework.error'));
    }
  }

  function speak(textValue, lang) {
    if (!global.speechSynthesis || typeof global.SpeechSynthesisUtterance === 'undefined') {
      if (global.CosyUI) global.CosyUI.toast(t('homework.listeningUnavailable'));
      return null;
    }
    const utterance = new global.SpeechSynthesisUtterance(String(textValue || ''));
    utterance.lang = ({ en: 'en-GB', fr: 'fr-FR', it: 'it-IT', ru: 'ru-RU', el: 'el-GR' })[String(lang || '').toLowerCase()] || 'en-GB';
    utterance.rate = 0.95;
    global.speechSynthesis.cancel();
    global.speechSynthesis.speak(utterance);
    return utterance;
  }

  async function startRecording(state) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      if (global.CosyUI) global.CosyUI.toast(t('homework.micUnavailable'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        state.audio = { state: 'recorded', blob, url: URL.createObjectURL(blob) };
        paint(renderHomework(state.model, state));
      };
      state.audio = { state: 'recording', recorder, stream };
      paint(renderHomework(state.model, state));
      recorder.start();
      setTimeout(() => {
        if (state.audio && state.audio.state === 'recording' && state.audio.recorder && state.audio.recorder.state === 'recording') {
          state.audio.recorder.stop();
        }
      }, 90000);
    } catch (err) {
      if (global.CosyUI) global.CosyUI.toast(t('homework.micUnavailable'));
    }
  }

  function stopRecording(state) {
    if (state.audio && state.audio.recorder && state.audio.recorder.state === 'recording') state.audio.recorder.stop();
  }

  function resetRecording(state) {
    if (state.audio && state.audio.url) URL.revokeObjectURL(state.audio.url);
    state.audio = { state: 'idle' };
    paint(renderHomework(state.model, state));
  }

  function bindEvents(authData, state) {
    // Task banners are decoration; a missing file must not leave a broken-image icon behind.
    document.addEventListener('error', (event) => {
      const img = event.target;
      if (img && img.tagName === 'IMG' && img.hasAttribute('data-task-banner')) img.remove();
    }, true);

    document.addEventListener('input', (event) => {
      const field = event.target.getAttribute('data-hw-field');
      if (field && field !== 'correction') {
        writeField(field, event.target.value);
        updateWordMeta(field);
        clearTimeout(state.draftTimer);
        state.draftTimer = setTimeout(() => saveDraft(state), 600);
      }
      if (field === 'correction') {
        state.answers.corrections[event.target.getAttribute('data-hw-index')] = event.target.value;
        clearTimeout(state.draftTimer);
        state.draftTimer = setTimeout(() => saveDraft(state), 600);
      }
    });

    document.addEventListener('change', (event) => {
      const group = event.target.getAttribute('data-hw-choice');
      if (!group) return;
      const question = event.target.getAttribute('data-hw-question');
      state.answers[group] = state.answers[group] || {};
      state.answers[group][question] = event.target.value;
      saveDraft(state);
    });

    document.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-hw-action]');
      if (!button) return;
      const action = button.getAttribute('data-hw-action');
      if (action === 'record-start') return startRecording(state);
      if (action === 'record-stop') return stopRecording(state);
      if (action === 'record-reset') return resetRecording(state);
      if (action === 'listen-play') {
        state.listening.playing = true;
        state.listening.utterance = speak(state.model.sections.find((s) => s.id === 'listening').script, state.model.lesson.language);
        if (state.listening.utterance) {
          state.listening.utterance.onend = () => {
            state.listening.playing = false;
            paint(renderHomework(state.model, state));
          };
        }
        paint(renderHomework(state.model, state));
        return;
      }
      if (action === 'listen-stop') {
        if (global.speechSynthesis) global.speechSynthesis.cancel();
        state.listening.playing = false;
        paint(renderHomework(state.model, state));
        return;
      }
      if (action === 'toggle-transcript') {
        state.listening.showTranscript = !state.listening.showTranscript;
        paint(renderHomework(state.model, state));
        return;
      }
      if (action === 'speak-model') {
        speak(button.getAttribute('data-hw-text'), state.model.lesson.language);
        return;
      }
      if (action === 'show-answer') {
        state.revealed[button.getAttribute('data-hw-index')] = true;
        paint(renderHomework(state.model, state));
        return;
      }
      if (action === 'check') {
        const section = button.getAttribute('data-hw-section');
        state.checked[section] = true;
        paint(renderHomework(state.model, state));
        return;
      }
      if (action === 'save-draft') {
        saveDraft(state);
        state.status = 'draft';
        paint(renderHomework(state.model, state));
        if (global.CosyUI) global.CosyUI.toast(t('homework.saved'));
        return;
      }
      if (action === 'submit') {
        await submitHomework(authData, state);
      }
    });
  }

  async function loadCourses(authData) {
    const manifest = (global.CosyAuth && global.CosyAuth.FULL_MANIFEST) || [];
    if (authData.profile.role === 'student') {
      const rows = (global.CosyAuth && global.CosyAuth.activeEnrollments) || [];
      if (rows.length) {
        const seen = new Set();
        return rows.filter((row) => {
          if (!row.course_id || seen.has(row.course_id)) return false;
          seen.add(row.course_id);
          return true;
        }).map((row) => ({
          id: row.course_id,
          title: row.title || row.course_id,
          level: row.cefr,
          language: row.language,
          track: row.course_type,
          enrollmentId: row.enrollment_id
        }));
      }
      return manifest
        .filter((course) => course.status !== 'not_yet_available' && global.CosyAuth.isCourseAccessible(course, authData.profile))
        .map((course) => ({
          id: course.id,
          title: course.title,
          level: course.level,
          language: course.lang,
          track: course.track
        }));
    }
    return manifest
      .filter((course) => course.status !== 'not_yet_available')
      .map((course) => ({
        id: course.id,
        title: course.title,
        level: course.level,
        language: course.lang,
        track: course.track
      }));
  }

  async function loadRoadmap(courseId) {
    const response = await fetch(`${basePath()}roadmaps/${encodeURIComponent(courseId)}.json`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Roadmap not found');
    return response.json();
  }

  async function loadLessonStatuses(authData, state) {
    const client = global.CosyAuth.client;
    const studentId = state.previewStudentId ||
      (authData.profile.role === 'student' ? authData.user.id : '');
    if (!client || !studentId) return;
    try {
      const { data: rows, error } = await client
        .from('lesson_submissions')
        .select('lesson_id,field_key,status,course_id,enrollment_id')
        .eq('student_id', studentId)
        .like('field_key', 'homework:%');
      if (error) throw error;
      (rows || []).filter((row) => belongsToLearningContext(row, state)).forEach((row) => {
        if (row.field_key === 'homework:progress') state.lessonStatus[row.lesson_id] = 'submitted';
        else if (!state.lessonStatus[row.lesson_id]) state.lessonStatus[row.lesson_id] = 'draft';
      });
    } catch (error) {
      console.warn('[Homework] student progress could not be loaded', error);
      state.error = state.previewStudentId ? t('homework.studentDataError') : t('homework.error');
    }
    try {
      const { data: assignments, error } = await client
        .from('homework_assignments')
        .select('lesson_id,status,due_at,course_id,enrollment_id')
        .eq('student_id', studentId)
        .neq('status', 'cancelled');
      if (error) throw error;
      (assignments || []).filter((row) => belongsToLearningContext(row, state)).forEach((row) => {
        if (!row.lesson_id) return;
        if (row.status === 'reviewed' || row.status === 'done') state.lessonStatus[row.lesson_id] = row.status;
        else if (row.status === 'submitted') state.lessonStatus[row.lesson_id] = 'submitted';
        else if (row.due_at && new Date(row.due_at).getTime() < Date.now()) state.lessonStatus[row.lesson_id] = 'overdue';
        else if (!state.lessonStatus[row.lesson_id]) state.lessonStatus[row.lesson_id] = 'assigned';
      });
    } catch (error) {
      console.warn('[Homework] student assignments could not be loaded', error);
      state.error = state.previewStudentId ? t('homework.studentDataError') : t('homework.error');
    }
  }

  async function init() {
    if (!M) return;
    if (global.CosyI18n && global.CosyI18n.ready) await global.CosyI18n.ready;
    const authData = await global.CosyAuth.requireRole(['student', 'teacher', 'founder']);
    if (!authData) return;
    if (global.CosyI18n && global.CosyI18n.recompute) await global.CosyI18n.recompute(authData.profile);
    const params = new URLSearchParams(global.location.search);
    const previewStudentId = authData.profile.role === 'student' ? '' : (params.get('student') || '');
    const state = {
      role: authData.profile.role,
      preview: authData.profile.role !== 'student',
      studentId: previewStudentId || authData.user.id,
      previewStudentId,
      courseId: params.get('course') || '',
      lessonParam: params.get('lesson') || '',
      homeworkId: params.get('homework') || '',
      enrollmentId: params.get('enrollment') || '',
      answers: { speaking: '', writing: {}, listening: {}, grammar: {}, corrections: {}, vocabulary: {}, grammarProduction: '', vocabularyWriting: '' },
      checked: {},
      revealed: {},
      listening: { playing: false, showTranscript: false },
      audio: { state: 'idle' },
      status: 'not_started',
      assignment: null,
      lessonStatus: {},
      view: 'courses',
      courses: [],
      roadmap: null,
      course: null,
      error: ''
    };
    paint(`<div class="hw-loading">${escapeHtml(t('homework.loading'))}</div>`);
    if (!state.courseId) {
      state.courses = await loadCourses(authData);
      paint(renderInbox(state));
      return;
    }
    if (authData.profile.role === 'student' && global.CosyAuth.canAccessCourseId && !global.CosyAuth.canAccessCourseId(state.courseId, authData.profile)) {
      state.error = t('homework.noAccess');
      paint(renderInbox(state));
      return;
    }
    const manifestCourse = ((global.CosyAuth && global.CosyAuth.FULL_MANIFEST) || []).find((course) => course.id === state.courseId);
    state.course = manifestCourse || { id: state.courseId, title: state.courseId };
    if (!state.enrollmentId && Array.isArray(global.CosyAuth.activeEnrollments)) {
      const row = global.CosyAuth.activeEnrollments.find((item) => item.course_id === state.courseId);
      if (row) state.enrollmentId = row.enrollment_id;
    }
    try {
      state.roadmap = await loadRoadmap(state.courseId);
    } catch (e) {
      state.error = t('homework.error');
      paint(renderInbox(state));
      return;
    }
    state.view = state.lessonParam ? 'lesson' : 'course';
    if (!state.lessonParam) {
      await loadLessonStatuses(authData, state);
      paint(renderInbox(state));
      return;
    }
    await loadHomework(authData, state);
    paint(renderHomework(state.model, state));
    bindEvents(authData, state);
  }

  global.CosyHomeworkPage = {
    init,
    renderHomework,
    renderInbox,
    renderChoiceQuestion,
    sectionDone,
    progress
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.CosyHomeworkPage;
  }
})(typeof window !== 'undefined' ? window : global);
