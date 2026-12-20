/**
 * COSYplatform - homework renderer.
 *
 * Pure rendering for the homework inbox and the five-section lesson page. It
 * reads the model built by CosyHomeworkModel and the page state; it never
 * touches Supabase, MediaRecorder or speechSynthesis.
 */
(function (global) {
  'use strict';

  const M = global.CosyHomeworkModel;

  const FALLBACK = {
    'homework.title': 'Homework',
    'homework.kicker': 'Practice after class',
    'homework.inboxTitle': 'Homework inbox',
    'homework.inboxLead': 'Every lesson has five short tasks: speaking, writing, listening, grammar and vocabulary.',
    'homework.openHomework': 'Open homework',
    'homework.backToCourse': 'Back to course',
    'homework.backToHomework': 'All homework',
    'homework.noCourses': 'No course yet',
    'homework.noCoursesHint': 'Ask your teacher or administrator to add a course.',
    'homework.noLessons': 'No lessons in this course yet.',
    'homework.lessonList': 'Lessons',
    'homework.progress': 'Progress',
    'homework.reading': 'Reading',
    'homework.sectionsDone': '{count} of 5 sections done',
    'homework.speaking': 'Speaking',
    'homework.writing': 'Writing',
    'homework.listening': 'Listening',
    'homework.grammar': 'Grammar practice',
    'homework.vocabulary': 'Vocabulary practice',
    'homework.speakingLead': 'Say it aloud, then record it.',
    'homework.writingLead': 'Write a short text using this lesson’s language.',
    'homework.listeningLead': 'Listen, then answer.',
    'homework.grammarLead': 'Practise the grammar of this lesson.',
    'homework.vocabularyLead': 'Practise the words of this lesson.',
    'homework.record': 'Record',
    'homework.stop': 'Stop',
    'homework.recordAgain': 'Record again',
    'homework.submitAudio': 'Submit to teacher',
    'homework.audioSaved': 'Audio submitted.',
    'homework.micUnavailable': 'Microphone is not available.',
    'homework.transcript': 'What I said',
    'homework.writeHere': 'Write here…',
    'homework.wordCount': '{count} words',
    'homework.minWords': 'At least {count} words',
    'homework.targetWords': 'Target words',
    'homework.grammarFocus': 'Grammar focus',
    'homework.successCriteria': 'Success criteria',
    'homework.homeworkNote': 'Teacher’s homework note',
    'homework.check': 'Check',
    'homework.correct': 'Correct',
    'homework.tryAgain': 'Try again',
    'homework.showAnswer': 'Show answer',
    'homework.answer': 'Answer',
    'homework.showTranscript': 'Show transcript',
    'homework.hideTranscript': 'Hide transcript',
    'homework.playListening': 'Play listening',
    'homework.stopListening': 'Stop',
    'homework.listeningUnavailable': 'Audio is not available in this browser.',
    'homework.saveDraft': 'Save draft',
    'homework.submitHomework': 'Submit homework',
    'homework.saved': 'Draft saved on this device.',
    'homework.submitted': 'Homework submitted.',
    'homework.reviewed': 'Reviewed',
    'homework.notStarted': 'Not started',
    'homework.draft': 'Draft',
    'homework.due': 'Due {date}',
    'homework.overdue': 'Overdue',
    'homework.done': 'Done',
    'homework.teacherFeedback': 'Teacher feedback',
    'homework.assignment': 'Assigned homework',
    'homework.previewMode': 'Preview mode — answers are not saved.',
    'homework.studentReadOnly': 'Student work — read-only. Answers cannot be changed here.',
    'homework.studentDataError': 'This student’s homework could not be loaded. Check the teaching link or enrollment.',
    'homework.backToTeacher': 'Teacher workspace',
    'homework.loading': 'Loading homework…',
    'homework.error': 'Homework could not be loaded.',
    'homework.noAccess': 'You do not have access to this course.',
    'homework.complete': 'Complete',
    'homework.correctAnswers': '{correct} of {total} correct',
    'homework.openManual': 'Open the grammar page',
    'homework.openLesson': 'Open lesson',
    'homework.selectAnswer': 'Choose an answer.',
    'homework.courseHomework': 'Homework for this course',
    'homework.lessonHomework': 'Homework for this lesson',
    'homework.viewAll': 'View all homework',
    'homework.noDueDate': 'No due date',
    'homework.attempt': 'Attempt',
    'homework.wordsUsed': '{count} target words used',
    'homework.readAloud': 'Read aloud',
    'homework.playModel': 'Play model',
    'homework.speakingPrompt': 'Record your answer.',
    'homework.writingPrompt': 'Write your answer.',
    'homework.listeningPrompt': 'Listen to the text.',
    'homework.grammarPrompt': 'Complete the practice.',
    'homework.vocabularyPrompt': 'Complete the words.',
    'homework.selfCheck': 'Compare with the lesson.',
    'homework.notAutoChecked': 'This question is checked by your teacher.',
    'homework.answerSaved': 'Answer saved.',
    'homework.status': 'Status',
    'homework.lesson': 'Lesson',
    'homework.unit': 'Unit',
    'homework.dueSoon': 'Due soon',
    'homework.open': 'Open',
    'homework.score': 'Score',
    'homework.studentWorkspace': 'Student workspace',
    'homework.talkPrompt': 'Talk for 60–90 seconds: {cando}',
    'homework.talkFallback': 'Talk for 60–90 seconds about “{title}”.',
    'homework.writePrompt': 'Write 8–10 sentences about “{title}”. Use at least five target words and the grammar of the lesson.',
    'homework.summaryPrompt': 'Summarise the reading in three sentences. Use your own words.',
    'homework.listenQuestions': 'Listen to the text, then answer the questions.',
    'homework.listenNotes': 'Listen to the text and write three words or phrases you hear.',
    'homework.grammarTask': 'Practise: {grammar}.',
    'homework.grammarFallback': 'Practise the grammar of this lesson.',
    'homework.grammarProduction': 'Write five sentences with the grammar focus.',
    'homework.vocabGaps': 'Complete the sentences with the target words.',
    'homework.vocabWriting': 'Write one sentence for each word.',
    'homework.checklistTarget': 'Use at least five of: {words}',
    'homework.checklistGrammar': 'Use the grammar focus: {grammar}',
    'homework.checklistCheck': 'Check spelling and punctuation before you submit.'
  };

  function t(key, params) {
    if (global.CosyI18n && typeof global.CosyI18n.t === 'function') {
      return global.CosyI18n.t(key, params || {});
    }
    let value = FALLBACK[key] || key;
    Object.keys(params || {}).forEach((name) => {
      value = value.replace(new RegExp(`\\{${name}\\}`, 'g'), String(params[name]));
    });
    return value;
  }

  function basePath() {
    return global.COSY_BASE_PATH || '';
  }

  const SECTION_BANNERS = { speaking: 'speaking', writing: 'writing', listening: 'listening' };

  // The artwork is lettered in the lesson's own language; the English file is the fallback for a
  // language that has not been lettered yet, and the image drops itself if the file is absent.
  function bannerFile(kind) {
    const lang = global.currentStudentLessonLanguage || '';
    return lang && lang !== 'en' ? `${lang}-${kind}.jpg` : `task-${kind}.jpg`;
  }

  // The banner is decoration: if the file is not deployed the image is dropped on error, so the
  // heading never renders as a broken-image icon.
  function bannerImg(file, className) {
    return `<img class="${className}" data-task-banner src="${basePath()}lessons/_media/banners/${file}" alt="" loading="lazy" decoding="async" />`;
  }

  function promptFor(task) {
    if (!task) return '';
    return task.promptKey ? t(task.promptKey, task.promptParams || {}) : (task.prompt || '');
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeJson(value, fallback) {
    try {
      return JSON.parse(value);
    } catch (e) {
      return fallback;
    }
  }

  function formatDate(value) {
    if (!value) return '';
    try {
      if (global.CosyI18n && typeof global.CosyI18n.formatDate === 'function') {
        return global.CosyI18n.formatDate(value, { day: 'numeric', month: 'short' });
      }
      return new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    } catch (e) {
      return String(value).slice(0, 10);
    }
  }

  function statusKey(status) {
    if (status === 'submitted') return 'homework.submitted';
    if (status === 'reviewed') return 'homework.reviewed';
    if (status === 'draft') return 'homework.draft';
    if (status === 'done') return 'homework.done';
    if (status === 'overdue') return 'homework.overdue';
    return 'homework.notStarted';
  }

  function statusClass(status) {
    return `hw-status hw-status--${status || 'not_started'}`;
  }

  function sectionDone(model, state, id) {
    const answers = state.answers || {};
    if (id === 'speaking') return M.wordCount(answers.speaking || '') >= 10 || Boolean(state.audio && (state.audio.url || state.audio.path));
    if (id === 'writing') {
      const main = answers.writing && answers.writing.main;
      const summary = answers.writing && answers.writing.summary;
      return M.wordCount(main || '') >= 20 || M.wordCount(summary || '') >= 15;
    }
    if (id === 'listening') return Object.keys(answers.listening || {}).length > 0;
    if (id === 'grammar') {
      return Object.keys(answers.grammar || {}).length > 0
        || Object.keys(answers.corrections || {}).length > 0
        || M.wordCount(answers.grammarProduction || '') >= 10;
    }
    if (id === 'vocabulary') {
      return Object.keys(answers.vocabulary || {}).length > 0
        || M.wordCount(answers.vocabularyWriting || '') >= 10;
    }
    return false;
  }

  function progress(model, state) {
    return model.sections.map((section) => ({
      id: section.id,
      done: sectionDone(model, state, section.id)
    }));
  }

  function doneCount(model, state) {
    return progress(model, state).filter((item) => item.done).length;
  }

  function renderChoiceQuestion(question, group, state, options = {}) {
    const answers = state.answers[group] || {};
    const checked = Boolean(state.checked && state.checked[group]);
    const selected = answers[question.id] || '';
    const correct = question.answer && selected === question.answer;
    const wrong = question.answer && selected && selected !== question.answer;
    const klass = checked && question.answer ? (correct ? ' is-correct' : wrong ? ' is-wrong' : '') : '';
    return `
      <div class="hw-question${klass}" data-hw-question-card="${escapeHtml(question.id)}">
        <p class="hw-question__text">${escapeHtml(question.question)}</p>
        <div class="hw-options">
          ${question.options.map((option) => {
            const id = `${group}-${question.id}-${Math.random().toString(36).slice(2, 8)}`;
            return `<label class="hw-option" for="${id}">
              <input id="${id}" type="radio" name="${group}-${question.id}" value="${escapeHtml(option)}"
                data-hw-choice="${group}" data-hw-question="${escapeHtml(question.id)}"
                ${selected === option ? 'checked' : ''} />
              <span>${escapeHtml(option)}</span>
            </label>`;
          }).join('')}
        </div>
        ${checked && question.answer && wrong ? `<p class="hw-feedback hw-feedback--wrong">${escapeHtml(t('homework.answer'))}: ${escapeHtml(question.answer)}</p>` : ''}
        ${checked && !question.answer && selected ? `<p class="hw-feedback">${escapeHtml(t('homework.notAutoChecked'))}</p>` : ''}
        ${options.note ? `<p class="hw-note">${escapeHtml(options.note)}</p>` : ''}
      </div>
    `;
  }

  function renderScore(questions, group, state) {
    if (!state.checked || !state.checked[group]) return '';
    const score = M.scoreAnswers(questions, state.answers[group] || {});
    return `<p class="hw-score">${escapeHtml(t('homework.correctAnswers', { correct: score.correct, total: score.total }))}</p>`;
  }

  function renderAudioWidget(state) {
    const audio = state.audio || { state: 'idle' };
    if (audio.state === 'recording') {
      return `<div class="hw-recorder is-recording">
        <span class="hw-recorder__dot" aria-hidden="true"></span>
        <button type="button" class="hw-btn hw-btn--danger" data-hw-action="record-stop">${escapeHtml(t('homework.stop'))}</button>
      </div>`;
    }
    if (audio.url || audio.path) {
      return `<div class="hw-recorder">
        ${audio.url ? `<audio controls src="${escapeHtml(audio.url)}" class="hw-audio"></audio>` : `<p class="hw-note">${escapeHtml(t('homework.audioSaved'))}</p>`}
        <button type="button" class="hw-btn hw-btn--quiet" data-hw-action="record-reset">${escapeHtml(t('homework.recordAgain'))}</button>
      </div>`;
    }
    return `<div class="hw-recorder">
      <button type="button" class="hw-btn hw-btn--primary" data-hw-action="record-start">▸ ${escapeHtml(t('homework.record'))}</button>
    </div>`;
  }

  function renderSpeakingSection(section, state) {
    const answers = state.answers || {};
    const record = section.tasks.find((task) => task.type === 'record');
    const read = section.tasks.find((task) => task.type === 'read-aloud');
    return `
      <section class="hw-section hw-section--speaking" id="hw-speaking">
        ${renderSectionHeader(section, state)}
        ${record ? `
          <article class="hw-task">
            <p class="hw-task__prompt">${escapeHtml(promptFor(record))}</p>
            ${record.criteria && record.criteria.length ? `<ul class="hw-list">${record.criteria.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
            ${record.targetWords && record.targetWords.length ? `<div class="hw-chips">${record.targetWords.map((word) => `<span class="hw-chip">${escapeHtml(word)}</span>`).join('')}</div>` : ''}
            ${renderAudioWidget(state)}
            <label class="hw-label" for="hw-speaking-transcript">${escapeHtml(t('homework.transcript'))}</label>
            <textarea id="hw-speaking-transcript" class="hw-textarea" rows="4" data-hw-field="speaking"
              placeholder="${escapeHtml(t('homework.writeHere'))}">${escapeHtml(answers.speaking || '')}</textarea>
          </article>
        ` : ''}
        ${read ? `
          <article class="hw-task hw-task--soft">
            <p class="hw-task__prompt">${escapeHtml(t(read.promptKey || 'homework.readAloud'))}</p>
            <blockquote class="hw-quote">${escapeHtml(read.text)}</blockquote>
            <button type="button" class="hw-btn hw-btn--quiet" data-hw-action="speak-model" data-hw-text="${escapeHtml(read.text)}">▸ ${escapeHtml(t('homework.playModel'))}</button>
          </article>
        ` : ''}
      </section>
    `;
  }

  function renderWritingSection(section, state) {
    const answers = state.answers || {};
    const writing = answers.writing || {};
    return `
      <section class="hw-section hw-section--writing" id="hw-writing">
        ${renderSectionHeader(section, state)}
        ${section.tasks.map((task) => {
          const value = task.id === 'writing-main' ? (writing.main || '') : (writing.summary || '');
          const field = task.id === 'writing-main' ? 'writing-main' : 'writing-summary';
          return `
            <article class="hw-task">
              <p class="hw-task__prompt">${escapeHtml(promptFor(task))}</p>
              ${task.checklist && task.checklist.length ? `<ul class="hw-list">${task.checklist.map((item) => `<li>${escapeHtml(typeof item === 'string' ? item : t(item.key, item.params || {}))}</li>`).join('')}</ul>` : ''}
              <textarea class="hw-textarea" rows="${task.id === 'writing-main' ? 8 : 4}" data-hw-field="${field}"
                aria-label="${escapeHtml(promptFor(task))}"
                placeholder="${escapeHtml(t('homework.writeHere'))}">${escapeHtml(value)}</textarea>
              <div class="hw-meta-line">
                <span data-hw-count-for="${field}">${escapeHtml(t('homework.wordCount', { count: M.wordCount(value) }))}</span>
                <span>${escapeHtml(t('homework.minWords', { count: task.minWords || 0 }))}</span>
                ${task.targetWords ? `<span data-hw-words-for="${field}">${escapeHtml(t('homework.wordsUsed', { count: M.usedTargetWords(value, task.targetWords).length }))}</span>` : ''}
              </div>
            </article>
          `;
        }).join('')}
      </section>
    `;
  }

  function renderListeningSection(section, state) {
    const answers = state.answers || {};
    const listening = state.listening || {};
    return `
      <section class="hw-section hw-section--listening" id="hw-listening">
        ${renderSectionHeader(section, state)}
        <article class="hw-task">
          <p class="hw-task__prompt">${escapeHtml(promptFor(section.tasks[0]) || t('homework.listeningPrompt'))}</p>
          <div class="hw-listen-actions">
            ${listening.playing
              ? `<button type="button" class="hw-btn hw-btn--danger" data-hw-action="listen-stop">Stop ${escapeHtml(t('homework.stopListening'))}</button>`
              : `<button type="button" class="hw-btn hw-btn--primary" data-hw-action="listen-play">▸ ${escapeHtml(t('homework.playListening'))}</button>`}
            <button type="button" class="hw-btn hw-btn--quiet" data-hw-action="toggle-transcript">${escapeHtml(listening.showTranscript ? t('homework.hideTranscript') : t('homework.showTranscript'))}</button>
          </div>
          <div class="hw-transcript" ${listening.showTranscript ? '' : 'hidden'}>${escapeHtml(section.script || '').replace(/\n/g, '<br>')}</div>
        </article>
        ${section.questions && section.questions.length ? section.questions.map((question) => renderChoiceQuestion(question, 'listening', state)).join('') : `<p class="hw-note">${escapeHtml(t('homework.selfCheck'))}</p>`}
        ${section.questions && section.questions.length ? `<button type="button" class="hw-btn hw-btn--check" data-hw-action="check" data-hw-section="listening">${escapeHtml(t('homework.check'))}</button>${renderScore(section.questions, 'listening', state)}` : ''}
      </section>
    `;
  }

  function renderGrammarSection(section, state) {
    const answers = state.answers || {};
    const revealed = state.revealed || {};
    return `
      <section class="hw-section hw-section--grammar" id="hw-grammar">
        ${renderSectionHeader(section, state)}
        <p class="hw-task__prompt">${escapeHtml(promptFor(section.tasks[0]))}</p>
        ${section.grammar && section.grammar.length ? `<div class="hw-chips">${section.grammar.map((item) => item.url
          ? `<a class="hw-chip hw-chip--link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(item.title)}</a>`
          : `<span class="hw-chip">${escapeHtml(item.title)}</span>`).join('')}</div>` : ''}
        ${section.questions && section.questions.length ? section.questions.map((question) => renderChoiceQuestion(question, 'grammar', state)).join('') : ''}
        ${section.questions && section.questions.length ? `<button type="button" class="hw-btn hw-btn--check" data-hw-action="check" data-hw-section="grammar">${escapeHtml(t('homework.check'))}</button>${renderScore(section.questions, 'grammar', state)}` : ''}
        ${section.corrections && section.corrections.length ? `
          <div class="hw-corrections">
            <h3 class="hw-subtitle">${escapeHtml(t('homework.correct'))}</h3>
            ${section.corrections.map((pair, index) => `
              <article class="hw-correction">
                <p class="hw-correction__wrong">Wrong: ${escapeHtml(pair.wrong)}</p>
                <label class="hw-label" for="hw-correction-${index}">${escapeHtml(t('homework.writeHere'))}</label>
                <input id="hw-correction-${index}" class="hw-input" type="text" data-hw-field="correction" data-hw-index="${index}"
                  value="${escapeHtml((answers.corrections || {})[index] || '')}" />
                <button type="button" class="hw-btn hw-btn--quiet" data-hw-action="show-answer" data-hw-index="${index}">${escapeHtml(t('homework.showAnswer'))}</button>
                <p class="hw-feedback hw-feedback--answer" ${revealed[index] ? '' : 'hidden'}>Answer: ${escapeHtml(pair.right)}</p>
              </article>
            `).join('')}
          </div>
        ` : ''}
        <article class="hw-task hw-task--soft">
          <p class="hw-task__prompt">${escapeHtml(t('homework.grammarProduction'))}</p>
          <textarea class="hw-textarea" rows="5" data-hw-field="grammar-production"
            aria-label="${escapeHtml(t('homework.grammarProduction'))}"
            placeholder="${escapeHtml(t('homework.writeHere'))}">${escapeHtml(answers.grammarProduction || '')}</textarea>
        </article>
      </section>
    `;
  }

  function renderVocabularySection(section, state) {
    const answers = state.answers || {};
    return `
      <section class="hw-section hw-section--vocabulary" id="hw-vocabulary">
        ${renderSectionHeader(section, state)}
        <p class="hw-task__prompt">${escapeHtml(promptFor(section.tasks[0]))}</p>
        ${section.gaps && section.gaps.length ? section.gaps.map((gap) => {
          const selected = (answers.vocabulary || {})[gap.id] || '';
          const checked = Boolean(state.checked && state.checked.vocabulary);
          const correct = checked && gap.answer && selected === gap.answer;
          const wrong = checked && gap.answer && selected && selected !== gap.answer;
          const klass = checked && gap.answer ? (correct ? ' is-correct' : wrong ? ' is-wrong' : '') : '';
          return `
            <div class="hw-question${klass}">
              <p class="hw-gap">${escapeHtml(gap.sentence).replace(/___/g, '<span class="hw-blank">___</span>')}</p>
              <div class="hw-options">
                ${gap.options.map((option) => {
                  const id = `vocab-${gap.id}-${Math.random().toString(36).slice(2, 8)}`;
                  return `<label class="hw-option" for="${id}">
                    <input id="${id}" type="radio" name="vocab-${gap.id}" value="${escapeHtml(option)}"
                      data-hw-choice="vocabulary" data-hw-question="${escapeHtml(gap.id)}"
                      ${selected === option ? 'checked' : ''} />
                    <span>${escapeHtml(option)}</span>
                  </label>`;
                }).join('')}
              </div>
              ${checked && gap.answer && wrong ? `<p class="hw-feedback hw-feedback--wrong">${escapeHtml(t('homework.answer'))}: ${escapeHtml(gap.answer)}</p>` : ''}
            </div>
          `;
        }).join('') : `<p class="hw-note">${escapeHtml(t('homework.selfCheck'))}</p>`}
        ${section.gaps && section.gaps.length ? `<button type="button" class="hw-btn hw-btn--check" data-hw-action="check" data-hw-section="vocabulary">${escapeHtml(t('homework.check'))}</button>${renderScore(section.gaps, 'vocabulary', state)}` : ''}
        ${section.writingWords && section.writingWords.length ? `
          <article class="hw-task hw-task--soft">
            <p class="hw-task__prompt">${escapeHtml(t('homework.vocabWriting'))}</p>
            <div class="hw-chips">${section.writingWords.map((word) => `<span class="hw-chip">${escapeHtml(word)}</span>`).join('')}</div>
            <textarea class="hw-textarea" rows="5" data-hw-field="vocabulary-writing"
              aria-label="${escapeHtml(t('homework.vocabWriting'))}"
              placeholder="${escapeHtml(t('homework.writeHere'))}">${escapeHtml(answers.vocabularyWriting || '')}</textarea>
            <div class="hw-meta-line">
              <span data-hw-count-for="vocabulary-writing">${escapeHtml(t('homework.wordCount', { count: M.wordCount(answers.vocabularyWriting || '') }))}</span>
              <span data-hw-words-for="vocabulary-writing">${escapeHtml(t('homework.wordsUsed', { count: M.usedTargetWords(answers.vocabularyWriting || '', section.writingWords).length }))}</span>
            </div>
          </article>
        ` : ''}
      </section>
    `;
  }

  function renderSectionHeader(section, state) {
    const done = sectionDone({ sections: [section] }, state, section.id);
    const banner = SECTION_BANNERS[section.id];
    return `
      <div class="hw-section__head">
        <div>
          <p class="hw-eyebrow">${escapeHtml(t(section.titleKey))}</p>
          <p class="hw-section__lead">${escapeHtml(t(section.leadKey))}</p>
        </div>
        <span class="hw-section__state ${done ? 'is-done' : ''}">${done ? 'Done' : 'To do'}</span>
      </div>
      ${banner ? bannerImg(bannerFile(banner), 'hw-task-banner') : ''}
    `;
  }

  function renderHomework(model, state) {
    const lesson = model.lesson;
    const done = doneCount(model, state);
    const assignment = state.assignment || null;
    const overdue = assignment && assignment.due_at && assignment.status !== 'done' && new Date(assignment.due_at).getTime() < Date.now();
    const studentPart = state.previewStudentId ? `&student=${encodeURIComponent(state.previewStudentId)}` : '';
    const enrollmentPart = state.enrollmentId ? `&enrollment=${encodeURIComponent(state.enrollmentId)}` : '';
    const backCourse = lesson.courseId
      ? `${basePath()}homework.html?course=${encodeURIComponent(lesson.courseId)}${enrollmentPart}${studentPart}`
      : `${basePath()}homework.html`;
    const workspaceHref = `${basePath()}${state.preview ? 'teacher.html' : 'student.html'}`;
    const workspaceLabel = state.preview ? t('homework.backToTeacher') : t('homework.studentWorkspace');
    return `
      <div class="hw-shell">
        <header class="hw-topbar">
          <a class="hw-brand" href="${escapeHtml(workspaceHref)}">
            <img src="${basePath()}shared/img/logo.svg" alt="" width="30" height="30" />
            <span>COSY <strong>Homework</strong></span>
          </a>
          <div class="hw-topbar__actions">
            <a class="hw-topbar__link" href="${escapeHtml(backCourse)}">← ${escapeHtml(t('homework.backToHomework'))}</a>
            <a class="hw-topbar__link" href="${escapeHtml(workspaceHref)}">${escapeHtml(workspaceLabel)}</a>
            <div id="hw-lang"></div>
          </div>
        </header>

        <main class="hw-main">
          <section class="hw-hero">
            ${bannerImg(bannerFile('homework'), 'hw-hero__banner')}
            <div class="hw-hero__copy">
              <p class="hw-eyebrow">${escapeHtml(t('homework.kicker'))} · ${escapeHtml(lesson.level || '')}</p>
              <h1>${escapeHtml(lesson.title)}</h1>
              ${lesson.canDo ? `<p class="hw-hero__cando">${escapeHtml(lesson.canDo)}</p>` : ''}
              <div class="hw-hero__meta">
                ${lesson.unit ? `<span>${escapeHtml(lesson.unit)}</span>` : ''}
                ${lesson.lessonNumber ? `<span>${escapeHtml(t('homework.lesson'))} ${lesson.lessonNumber}</span>` : ''}
                ${assignment && assignment.due_at ? `<span class="hw-due ${overdue ? 'is-overdue' : ''}">${escapeHtml(overdue ? t('homework.overdue') : t('homework.due', { date: formatDate(assignment.due_at) }))}</span>` : ''}
                <span class="${statusClass(state.status)}">${escapeHtml(t(statusKey(state.status)))}</span>
              </div>
            </div>
            <div class="hw-hero__progress">
              <div class="hw-ring" style="--hw-progress:${Math.round((done / 5) * 100)}%">
                <span>${done}/5</span>
              </div>
              <p>${escapeHtml(t('homework.sectionsDone', { count: done }))}</p>
            </div>
          </section>

          ${state.previewStudentId
            ? `<div class="hw-banner">${escapeHtml(t('homework.studentReadOnly'))}</div>`
            : (state.preview ? `<div class="hw-banner">${escapeHtml(t('homework.previewMode'))}</div>` : '')}
          ${assignment ? `<section class="hw-banner hw-banner--feedback hw-assignment" aria-label="${escapeHtml(t('homework.assignment'))}">
            <p class="hw-assignment__title">${escapeHtml(assignment.title || t('homework.assignment'))}</p>
            ${assignment.instructions ? `<p>${escapeHtml(assignment.instructions)}</p>` : ''}
          </section>` : ''}
          ${state.error ? `<div class="hw-banner hw-banner--error" role="alert">${escapeHtml(state.error)}</div>` : ''}
          ${assignment && assignment.feedback ? `<div class="hw-banner hw-banner--feedback"><strong>${escapeHtml(t('homework.teacherFeedback'))}</strong><p>${escapeHtml(assignment.feedback)}</p></div>` : ''}

          <nav class="hw-skill-strip" aria-label="${escapeHtml(t('homework.progress'))}">
            ${model.sections.map((section) => {
              const isDone = sectionDone(model, state, section.id);
              return `<a class="hw-skill ${isDone ? 'is-done' : ''}" href="#hw-${section.id}">
                <span class="hw-skill__icon">${section.icon}</span>
                <span>${escapeHtml(t(section.titleKey))}</span>
                <span class="hw-skill__tick">${isDone ? 'Done' : 'To do'}</span>
              </a>`;
            }).join('')}
          </nav>

          <div class="hw-sections">
            ${renderSpeakingSection(model.sections.find((s) => s.id === 'speaking'), state)}
            ${renderWritingSection(model.sections.find((s) => s.id === 'writing'), state)}
            ${renderListeningSection(model.sections.find((s) => s.id === 'listening'), state)}
            ${renderGrammarSection(model.sections.find((s) => s.id === 'grammar'), state)}
            ${renderVocabularySection(model.sections.find((s) => s.id === 'vocabulary'), state)}
          </div>
        </main>

        <footer class="hw-submitbar">
          <div class="hw-submitbar__status">
            <span class="${statusClass(state.status)}">${escapeHtml(t(statusKey(state.status)))}</span>
            <span>${escapeHtml(t('homework.sectionsDone', { count: done }))}</span>
          </div>
          <div class="hw-submitbar__actions">
            ${state.preview ? '' : `<button type="button" class="hw-btn hw-btn--quiet" data-hw-action="save-draft">${escapeHtml(t('homework.saveDraft'))}</button>`}
            ${state.preview || state.status === 'reviewed' || state.status === 'done' ? '' : `<button type="button" class="hw-btn hw-btn--primary" data-hw-action="submit">${escapeHtml(t('homework.submitHomework'))}</button>`}
          </div>
        </footer>
      </div>
    `;
  }

  function renderCourseCard(course) {
    return `<a class="hw-course" href="${basePath()}homework.html?course=${encodeURIComponent(course.id)}${course.enrollmentId ? `&enrollment=${encodeURIComponent(course.enrollmentId)}` : ''}">
      <span class="hw-course__level">${escapeHtml(String(course.level || '').toUpperCase())}</span>
      <span class="hw-course__title">${escapeHtml(course.title || course.id)}</span>
      <span class="hw-course__meta">${escapeHtml(course.track || '')}${course.language ? ` · ${escapeHtml(course.language.toUpperCase())}` : ''}</span>
      <span class="hw-course__open">${escapeHtml(t('homework.openHomework'))} →</span>
    </a>`;
  }

  function lessonStatus(lesson, state) {
    const status = (state.lessonStatus || {})[lesson.id];
    if (status) return status;
    return 'not_started';
  }

  function renderLessonRow(lesson, state) {
    const status = lessonStatus(lesson, state);
    const enrollmentPart = state.enrollmentId ? `&enrollment=${encodeURIComponent(state.enrollmentId)}` : '';
    const studentPart = state.previewStudentId ? `&student=${encodeURIComponent(state.previewStudentId)}` : '';
    const href = `${basePath()}homework.html?course=${encodeURIComponent(state.courseId)}&lesson=${encodeURIComponent(lesson.id || lesson.lessonNumber)}${enrollmentPart}${studentPart}`;
    return `<a class="hw-lesson" href="${escapeHtml(href)}">
      <span class="hw-lesson__number">${lesson.lessonNumber || '•'}</span>
      <span class="hw-lesson__body">
        <span class="hw-lesson__title">${escapeHtml(lesson.title || lesson.id)}</span>
        <span class="hw-lesson__chips">
          <span></span><span>Write</span><span></span><span></span><span></span>
        </span>
      </span>
      <span class="${statusClass(status)}">${escapeHtml(t(statusKey(status)))}</span>
      <span class="hw-lesson__arrow">→</span>
    </a>`;
  }

  function renderInbox(state) {
    const isCourse = state.view === 'course';
    const workspaceHref = `${basePath()}${state.preview ? 'teacher.html' : 'student.html'}`;
    const workspaceLabel = state.preview ? t('homework.backToTeacher') : t('homework.studentWorkspace');
    const lessons = Array.isArray(state.roadmap && state.roadmap.sequence) ? state.roadmap.sequence.filter((item) => item && (item.lessonFile || item.id)) : [];
    const units = [];
    lessons.forEach((lesson) => {
      const unit = lesson.unit || '';
      let group = units.find((item) => item.title === unit);
      if (!group) {
        group = { title: unit, lessons: [] };
        units.push(group);
      }
      group.lessons.push(lesson);
    });
    return `
      <div class="hw-shell">
        <header class="hw-topbar">
          <a class="hw-brand" href="${escapeHtml(workspaceHref)}">
            <img src="${basePath()}shared/img/logo.svg" alt="" width="30" height="30" />
            <span>COSY <strong>Homework</strong></span>
          </a>
          <div class="hw-topbar__actions">
            <a class="hw-topbar__link" href="${escapeHtml(workspaceHref)}">${escapeHtml(workspaceLabel)}</a>
            <div id="hw-lang"></div>
          </div>
        </header>

        <main class="hw-main">
          <section class="hw-hero hw-hero--inbox">
            <div class="hw-hero__copy">
              <p class="hw-eyebrow">${escapeHtml(t('homework.kicker'))}</p>
              <h1>${escapeHtml(isCourse ? (state.course && state.course.title) || state.courseId : t('homework.inboxTitle'))}</h1>
              <p class="hw-hero__cando">${escapeHtml(isCourse ? t('homework.courseHomework') : t('homework.inboxLead'))}</p>
              ${isCourse ? `<div class="hw-hero__meta"><a class="hw-topbar__link" href="${basePath()}homework.html">← ${escapeHtml(t('homework.backToHomework'))}</a></div>` : ''}
            </div>
          </section>

          ${state.previewStudentId ? `<div class="hw-banner">${escapeHtml(t('homework.studentReadOnly'))}</div>` : ''}
          ${state.error ? `<div class="hw-banner hw-banner--error">${escapeHtml(state.error)}</div>` : ''}

          ${isCourse ? `
            ${!lessons.length ? `<p class="hw-empty">${escapeHtml(t('homework.noLessons'))}</p>` : units.map((unit) => `
              <section class="hw-unit">
                <h2>${escapeHtml(unit.title || t('homework.lessonList'))}</h2>
                <div class="hw-lesson-list">${unit.lessons.map((lesson) => renderLessonRow(lesson, state)).join('')}</div>
              </section>
            `).join('')}
          ` : `
            ${!state.courses || !state.courses.length ? `<div class="hw-empty"><h2>${escapeHtml(t('homework.noCourses'))}</h2><p>${escapeHtml(t('homework.noCoursesHint'))}</p></div>` : `<div class="hw-course-grid">${state.courses.map(renderCourseCard).join('')}</div>`}
          `}
        </main>
      </div>
    `;
  }

  global.CosyHomeworkRender = {
    t,
    basePath,
    promptFor,
    escapeHtml,
    safeJson,
    formatDate,
    statusKey,
    statusClass,
    sectionDone,
    progress,
    doneCount,
    renderChoiceQuestion,
    renderHomework,
    renderInbox
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.CosyHomeworkRender;
  }
})(typeof window !== 'undefined' ? window : global);
