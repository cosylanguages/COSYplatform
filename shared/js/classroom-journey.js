/**
 * Classroom lesson path: a compact, read-only view of where the lesson is and
 * what comes next. It reads the slides the classroom already has and never
 * changes them.
 */
(function () {
  'use strict';

  const STAGE_LABELS = {
    'warm-up': 'Warm-up',
    'recycling': 'Recycling',
    'input': 'Input',
    'pronunciation': 'Pronunciation',
    'grammar': 'Grammar',
    'reading-listening': 'Reading & listening',
    'freer-practice': 'Freer practice',
    'adaptation': 'Adaptation',
    'cool-down': 'Cool-down',
    'presentation': 'Presentation',
    'practice': 'Practice',
    'production': 'Production',
    'review': 'Review',
    'homework': 'Homework',
    'interactive-canvas': 'Interactive canvas'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stageLabel(stage, index) {
    const key = String(stage || '').trim().toLowerCase();
    if (STAGE_LABELS[key]) return STAGE_LABELS[key];
    if (!key) return `Step ${index + 1}`;
    return key.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
  }

  function normalizeSlides(slides) {
    return (Array.isArray(slides) ? slides : [])
      .filter(slide => slide && (slide.title || slide.stage))
      .map((slide, index) => ({
        title: String(slide.title || `Slide ${index + 1}`).trim(),
        stage: String(slide.stage || '').trim(),
        duration: Math.max(0, Math.floor(Number(slide.duration) || 0))
      }));
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function normalizeRecapEntries(entries) {
    return (Array.isArray(entries) ? entries : [])
      .filter(entry => entry && entry.slide != null && Number.isFinite(Number(entry.slide)))
      .map(entry => ({
        slide: Math.max(1, Math.floor(Number(entry.slide))),
        stage: String(entry.stage || '').trim(),
        title: String(entry.title || '').trim().replace(/^\d+\.\s*/, ''),
        seconds: Math.max(0, Math.floor(Number(entry.seconds) || 0))
      }));
  }

  function renderRecap({ entries, totalStages, currentSlide, labels } = {}) {
    const list = normalizeRecapEntries(entries);
    const L = Object.assign({
      empty: 'Move through a few stages and the timeline will appear here.',
      total: 'Total',
      visited: 'Stages visited',
      longest: 'Longest',
      now: 'now'
    }, labels || {});

    if (!list.length) {
      return `<p class="classroom-recap__empty">${escapeHtml(L.empty)}</p>`;
    }

    const total = list.reduce((sum, entry) => sum + entry.seconds, 0);
    const longest = list.reduce((best, entry) => entry.seconds > best.seconds ? entry : best, list[0]);
    const stages = Math.max(list.length, Math.floor(Number(totalStages) || 0));
    const current = Math.floor(Number(currentSlide) || 0);
    const longestLabel = longest.seconds > 0
      ? `${formatDuration(longest.seconds)} · ${stageLabel(longest.stage, longest.slide - 1)}`
      : '—';

    const rows = list.map(entry => {
      const share = total > 0 ? Math.max(1, Math.round((entry.seconds / total) * 100)) : 0;
      const isCurrent = entry.slide === current;
      const time = isCurrent && entry.seconds <= 0 ? L.now : formatDuration(entry.seconds);
      return `<li class="classroom-recap__row${isCurrent ? ' is-current' : ''}">
        <span class="classroom-recap__num">${entry.slide}</span>
        <span class="classroom-recap__label">
          <strong>${escapeHtml(stageLabel(entry.stage, entry.slide - 1))}</strong>
          ${entry.title ? `<small>${escapeHtml(entry.title)}</small>` : ''}
        </span>
        <span class="classroom-recap__time">${escapeHtml(time)}</span>
        <span class="classroom-recap__bar" aria-hidden="true"><span style="width:${share}%"></span></span>
      </li>`;
    }).join('');

    return `<div class="classroom-recap__chips">
        <span class="classroom-recap__chip"><strong>${formatDuration(total)}</strong>${escapeHtml(L.total)}</span>
        <span class="classroom-recap__chip"><strong>${list.length} / ${stages}</strong>${escapeHtml(L.visited)}</span>
        <span class="classroom-recap__chip"><strong>${escapeHtml(longestLabel)}</strong>${escapeHtml(L.longest)}</span>
      </div>
      <ol class="classroom-recap__timeline">${rows}</ol>`;
  }

  function renderRecapNote({ lessonTitle, note, total, visited, totalStages, stages, labels } = {}) {
    const L = Object.assign({
      kicker: 'Lesson wrap-up',
      title: 'A note from your teacher',
      summary: 'We visited {visited} of {stages} stages in {total}.',
      stages: 'Stages',
      close: 'Close'
    }, labels || {});
    const list = normalizeRecapEntries(stages);
    const totalSeconds = Math.max(0, Math.floor(Number(total) || 0));
    const visitedCount = Math.max(0, Math.floor(Number(visited) || list.length));
    const stageCount = Math.max(visitedCount, Math.floor(Number(totalStages) || visitedCount));
    const title = String(lessonTitle || '').trim() || L.title;
    const written = String(note || '').trim();
    const summary = written || String(L.summary)
      .replace(/\{visited\}/g, visitedCount)
      .replace(/\{stages\}/g, stageCount)
      .replace(/\{total\}/g, formatDuration(totalSeconds));
    const stageNames = list.map(entry => stageLabel(entry.stage, entry.slide - 1)).join(' · ');
    return `<div class="classroom-recap-note__card" role="status">
        <div class="classroom-recap-note__head">
          <div>
            <p class="classroom-recap-note__kicker">${escapeHtml(L.kicker)}</p>
            <p class="classroom-recap-note__title">${escapeHtml(title)}</p>
          </div>
          <button type="button" class="classroom-recap-note__close" data-recap-note-close aria-label="${escapeHtml(L.close)}" title="${escapeHtml(L.close)}">&times;</button>
        </div>
        <p class="classroom-recap-note__text">${escapeHtml(summary)}</p>
        <p class="classroom-recap-note__meta">${visitedCount} / ${stageCount} · ${formatDuration(totalSeconds)}</p>
        ${stageNames ? `<p class="classroom-recap-note__stages"><span>${escapeHtml(L.stages)}</span> ${escapeHtml(stageNames)}</p>` : ''}
      </div>`;
  }

  function render({ slides, currentSlide, lessonTitle, interactive, help, alert, timerLabel, recap, recapLabel } = {}) {
    const list = normalizeSlides(slides);
    if (!list.length) return '';

    const total = list.length;
    const current = Math.min(Math.max(Number(currentSlide) || 1, 1), total);
    const currentStage = stageLabel(list[current - 1].stage, current - 1);
    const next = list[current] ? stageLabel(list[current].stage, current) : '';
    const title = String(lessonTitle || '').trim() || 'Live lesson';
    const helpLabel = String(help || '').trim();
    const alertLabel = String(alert || '').trim();
    const duration = list[current - 1].duration;
    const timerTitle = String(timerLabel || 'Stage timer').trim() || 'Stage timer';
    const timerHtml = (interactive && duration > 0)
      ? `<span class="classroom-journey__timer" data-journey-timer data-duration="${duration}" title="${escapeHtml(timerTitle)}"><span aria-hidden="true">Timer</span><span class="classroom-journey__timer-time" data-journey-time>${formatDuration(duration)}</span><button type="button" class="classroom-journey__timer-toggle" data-journey-timer-toggle aria-label="${escapeHtml(timerTitle)}" title="${escapeHtml(timerTitle)}">▶</button></span>`
      : '';
    const recapTitle = String(recapLabel || 'Wrap up').trim() || 'Wrap up';
    const recapHtml = (interactive && recap)
      ? `<button type="button" class="classroom-journey__recap" data-journey-recap title="${escapeHtml(recapTitle)}" aria-label="${escapeHtml(recapTitle)}"><span aria-hidden="true">Recap</span><span class="classroom-journey__recap-label">${escapeHtml(recapTitle)}</span></button>`
      : '';

    const steps = list.map((slide, index) => {
      const number = index + 1;
      const classes = [
        'classroom-journey__step',
        number < current ? 'is-done' : '',
        number === current ? 'is-current' : ''
      ].filter(Boolean).join(' ');
      const label = stageLabel(slide.stage, index);
      const tooltip = escapeHtml(`${number}. ${slide.title} · ${label}`);
      if (interactive) {
        return `<button type="button" class="${classes}" data-journey-slide="${number}" title="${tooltip}" aria-label="Jump to slide ${number}: ${escapeHtml(slide.title)}"${number === current ? ' aria-current="step"' : ''}></button>`;
      }
      return `<span class="${classes}" title="${tooltip}"></span>`;
    }).join('');

    return `
      <div class="classroom-journey">
        <span class="classroom-journey__title" title="${escapeHtml(title)}">${escapeHtml(title)}</span>
        <span class="classroom-journey__rail"${interactive ? ' role="navigation" aria-label="Lesson path"' : ' aria-hidden="true"'}>${steps}</span>
        <span class="classroom-journey__status">
          <strong>${current} / ${total}</strong>
          <span class="classroom-journey__stage">${escapeHtml(currentStage)}</span>
          ${next ? `<span class="classroom-journey__next">Next: ${escapeHtml(next)}</span>` : ''}
        </span>
        ${timerHtml}
        ${recapHtml}
        ${alertLabel ? `<button type="button" class="classroom-journey__alert" data-journey-alert title="${escapeHtml(alertLabel)}" aria-label="${escapeHtml(alertLabel)}"><span aria-hidden="true">Help</span><span class="classroom-journey__alert-label">${escapeHtml(alertLabel)}</span></button>` : (helpLabel ? `<button type="button" class="classroom-journey__help" data-journey-help title="${escapeHtml(helpLabel)}" aria-label="${escapeHtml(helpLabel)}"><span aria-hidden="true">Help</span><span class="classroom-journey__help-label">${escapeHtml(helpLabel)}</span></button>` : '')}
      </div>`;
  }

  function mount({ container, slides, currentSlide, lessonTitle, interactive, onSelect, help, onHelp, alert, onAlert, timerLabel, onTimerToggle, recap, recapLabel, onRecap } = {}) {
    if (!container) return;
    const html = render({ slides, currentSlide, lessonTitle, interactive, help, alert, timerLabel, recap, recapLabel });
    if (!html) {
      container.hidden = true;
      container.innerHTML = '';
      return;
    }
    container.innerHTML = html;
    container.hidden = false;

    if (interactive && typeof onSelect === 'function' && typeof container.querySelectorAll === 'function') {
      container.querySelectorAll('[data-journey-slide]').forEach(button => {
        button.addEventListener('click', () => {
          const index = Number(button.dataset.journeySlide) - 1;
          if (Number.isInteger(index) && index >= 0) onSelect(index);
        });
      });
    }

    if (typeof container.querySelector === 'function') {
      const helpButton = container.querySelector('[data-journey-help]');
      if (helpButton && typeof onHelp === 'function') helpButton.addEventListener('click', onHelp);
      const alertButton = container.querySelector('[data-journey-alert]');
      if (alertButton && typeof onAlert === 'function') alertButton.addEventListener('click', onAlert);
      const timerButton = container.querySelector('[data-journey-timer-toggle]');
      if (timerButton && typeof onTimerToggle === 'function') timerButton.addEventListener('click', onTimerToggle);
      const recapButton = container.querySelector('[data-journey-recap]');
      if (recapButton && typeof onRecap === 'function') recapButton.addEventListener('click', onRecap);
    }
  }

  window.CosyClassroomJourney = { render, mount, stageLabel, formatDuration, renderRecap, renderRecapNote };
})();
