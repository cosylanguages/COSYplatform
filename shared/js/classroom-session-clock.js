/**
 * Session clock: one countdown for the lesson, with the break plan from the
 * session profile. The state functions are pure; `create()` adds the DOM card.
 */
(function () {
  'use strict';

  const DEFAULT_LABELS = {
    title: 'Session clock',
    ready: 'Ready',
    running: 'In progress',
    paused: 'Paused',
    break: 'Break',
    ended: 'Time is up',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    takeBreak: 'Take break',
    endBreak: 'Back to lesson',
    addFive: '+5 min',
    nextBreak: 'Next break after {minutes} min',
    breakNow: 'Break now',
    noBreak: 'No break planned',
    breakLeft: 'Break: {minutes} min',
    warningTen: '10 minutes left',
    warningFive: '5 minutes left',
    warningOne: '1 minute left',
    breakWarningOne: 'Break ends in 1 minute',
    breakWarningHalf: 'Break is half over'
  };

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function profileFor(options) {
    const input = options || {};
    if (window.CosyClassroomSessionProfile && typeof window.CosyClassroomSessionProfile.resolve === 'function') {
      return window.CosyClassroomSessionProfile.resolve({
        type: input.type,
        durationMinutes: input.durationMinutes,
        grouping: input.grouping,
        groupSize: input.groupSize
      });
    }
    const durationMinutes = Math.max(5, Math.min(480, Math.round(Number(input.durationMinutes) || 60)));
    return {
      type: input.type || 'general',
      durationMinutes,
      breaks: [],
      clock: { warnAtMinutes: [10, 5, 1], pauseOnBreak: true, shared: true }
    };
  }

  function createState(options) {
    const profile = profileFor(options);
    return {
      profile,
      totalSeconds: profile.durationMinutes * 60,
      remainingSeconds: profile.durationMinutes * 60,
      phase: 'ready',
      beforeBreakPhase: 'running',
      breaks: profile.breaks.slice(),
      breakIndex: 0,
      breakRemainingSeconds: 0,
      breakLabel: '',
      warning: '',
      startedAt: null
    };
  }

  function nextBreak(state) {
    return state && state.breaks ? state.breaks[state.breakIndex] || null : null;
  }

  function start(state) {
    if (!state) return state;
    if (state.phase === 'ended') state.remainingSeconds = state.totalSeconds;
    if (state.phase === 'ready' || state.phase === 'paused' || state.phase === 'ended') {
      state.phase = 'running';
      if (!state.startedAt) state.startedAt = Date.now();
    }
    return state;
  }

  function pause(state) {
    if (state && state.phase === 'running') state.phase = 'paused';
    return state;
  }

  function takeBreak(state) {
    if (!state) return state;
    const next = nextBreak(state);
    if (!next) return state;
    state.beforeBreakPhase = state.phase === 'running' ? 'running' : 'paused';
    state.phase = 'break';
    state.breakRemainingSeconds = Math.max(1, Math.round(Number(next.minutes) || 0) * 60);
    state.breakLabel = next.label || 'Break';
    state.breakIndex += 1;
    return state;
  }

  function endBreak(state) {
    if (!state || state.phase !== 'break') return state;
    state.phase = state.beforeBreakPhase === 'running' ? 'running' : 'paused';
    state.breakRemainingSeconds = 0;
    state.breakLabel = '';
    return state;
  }

  function addMinutes(state, minutes) {
    if (!state) return state;
    const add = Math.round(Number(minutes) || 0) * 60;
    if (!add) return state;
    state.totalSeconds = Math.max(0, state.totalSeconds + add);
    state.remainingSeconds = Math.max(0, state.remainingSeconds + add);
    if (state.phase === 'ended' && add > 0) state.phase = 'paused';
    return state;
  }

  function warningFor(state) {
    if (!state) return '';
    if (state.phase === 'break') {
      if (state.breakRemainingSeconds > 0 && state.breakRemainingSeconds <= 60) return 'breakWarningOne';
      const previous = state.breaks[state.breakIndex - 1];
      const total = previous ? Math.max(1, Number(previous.minutes) || 0) * 60 : state.breakRemainingSeconds;
      if (state.breakRemainingSeconds > 60 && state.breakRemainingSeconds <= total / 2) return 'breakWarningHalf';
      return '';
    }
    if (state.phase !== 'running') return '';
    if (state.remainingSeconds <= 60) return 'warningOne';
    if (state.remainingSeconds <= 300) return 'warningFive';
    if (state.remainingSeconds <= 600) return 'warningTen';
    return '';
  }

  function tick(state, seconds) {
    if (!state) return state;
    const step = Math.max(0, Number(seconds) || 1);
    if (state.phase === 'running') {
      state.remainingSeconds = Math.max(0, state.remainingSeconds - step);
      if (state.remainingSeconds === 0) state.phase = 'ended';
    } else if (state.phase === 'break') {
      state.breakRemainingSeconds = Math.max(0, state.breakRemainingSeconds - step);
      if (state.breakRemainingSeconds === 0) endBreak(state);
    }
    state.warning = warningFor(state);
    return state;
  }

  function snapshot(state) {
    return {
      totalSeconds: state.totalSeconds,
      remainingSeconds: state.remainingSeconds,
      phase: state.phase,
      breakIndex: state.breakIndex,
      breakRemainingSeconds: state.breakRemainingSeconds,
      breakLabel: state.breakLabel,
      beforeBreakPhase: state.beforeBreakPhase,
      warning: state.warning,
      sentAt: Date.now()
    };
  }

  function applySnapshot(state, payload) {
    if (!state || !payload) return state;
    const elapsed = Math.max(0, (Date.now() - Number(payload.sentAt || Date.now())) / 1000);
    state.totalSeconds = Math.max(0, Number(payload.totalSeconds) || state.totalSeconds);
    state.remainingSeconds = Math.max(0, Number(payload.remainingSeconds) || 0);
    state.phase = payload.phase || state.phase;
    state.breakIndex = Math.max(0, Number(payload.breakIndex) || 0);
    state.breakRemainingSeconds = Math.max(0, Number(payload.breakRemainingSeconds) || 0);
    state.breakLabel = payload.breakLabel || '';
    state.beforeBreakPhase = payload.beforeBreakPhase || 'running';
    if (state.phase === 'running') {
      state.remainingSeconds = Math.max(0, state.remainingSeconds - elapsed);
      if (state.remainingSeconds === 0) state.phase = 'ended';
    } else if (state.phase === 'break') {
      state.breakRemainingSeconds = Math.max(0, state.breakRemainingSeconds - elapsed);
      if (state.breakRemainingSeconds === 0) endBreak(state);
    }
    state.warning = warningFor(state);
    return state;
  }

  function create(options) {
    const opts = options || {};
    const labels = Object.assign({}, DEFAULT_LABELS, opts.labels || {});
    const canControl = opts.host !== false;
    const state = createState(opts);
    const root = document.createElement('section');
    root.className = 'cosy-session-clock';
    root.setAttribute('aria-label', labels.title);
    if (opts.mount) root.classList.add('cosy-session-clock--inline');
    if (opts.compact) root.classList.add('cosy-session-clock--compact');
    root.innerHTML = `
      <div class="cosy-session-clock__head">
        <span class="cosy-session-clock__title"></span>
        <span class="cosy-session-clock__phase" data-phase="ready"></span>
      </div>
      <div class="cosy-session-clock__time" aria-live="polite">00:00</div>
      <div class="cosy-session-clock__bar"><span></span></div>
      <p class="cosy-session-clock__meta"></p>
      <p class="cosy-session-clock__warning" role="status"></p>
      <div class="cosy-session-clock__actions" ${canControl ? '' : 'hidden'}>
        <button type="button" data-clock="toggle"></button>
        <button type="button" data-clock="break"></button>
        <button type="button" data-clock="add"></button>
      </div>
    `;
    (opts.mount || document.body).appendChild(root);

    const title = root.querySelector('.cosy-session-clock__title');
    const phaseChip = root.querySelector('.cosy-session-clock__phase');
    const time = root.querySelector('.cosy-session-clock__time');
    const bar = root.querySelector('.cosy-session-clock__bar span');
    const meta = root.querySelector('.cosy-session-clock__meta');
    const warning = root.querySelector('.cosy-session-clock__warning');
    const toggleButton = root.querySelector('[data-clock="toggle"]');
    const breakButton = root.querySelector('[data-clock="break"]');
    const addButton = root.querySelector('[data-clock="add"]');
    title.textContent = labels.title;

    let lastBroadcastAt = 0;
    let interval = null;
    let destroyed = false;

    function labelForPhase() {
      return labels[state.phase] || labels.ready;
    }

    function render() {
      const phaseLabel = labelForPhase();
      const displaySeconds = state.phase === 'break' ? state.breakRemainingSeconds : state.remainingSeconds;
      time.textContent = formatClock(displaySeconds);
      phaseChip.textContent = phaseLabel;
      phaseChip.dataset.phase = state.phase;
      root.dataset.phase = state.phase;
      const ratio = state.totalSeconds > 0 ? Math.max(0, Math.min(1, state.remainingSeconds / state.totalSeconds)) : 0;
      bar.style.width = `${Math.round(ratio * 100)}%`;

      const next = nextBreak(state);
      if (state.phase === 'break') {
        meta.textContent = `${labels.break}: ${state.breakLabel} · ${formatClock(state.breakRemainingSeconds)}`;
      } else if (next) {
        meta.textContent = labels.nextBreak.replace('{minutes}', String(next.afterMinutes));
      } else {
        meta.textContent = labels.noBreak;
      }

      const warningKey = state.warning;
      warning.textContent = warningKey ? (labels[warningKey] || '') : '';
      warning.hidden = !warningKey;
      if (opts.compact) {
        // The bar has no room for the sentence; keep it reachable and colour the time instead.
        root.classList.toggle('is-warning', Boolean(warningKey));
        root.title = warningKey ? (labels[warningKey] || '') : labelForPhase();
      }

      if (canControl) {
        let toggleLabel;
        if (state.phase === 'ready') toggleLabel = labels.start;
        else if (state.phase === 'paused') toggleLabel = labels.resume;
        else if (state.phase === 'ended') toggleLabel = labels.start;
        else toggleLabel = labels.pause;
        const breakLabel = state.phase === 'break' ? labels.endBreak : labels.takeBreak;
        // The top-bar pill has ~150px: symbols on the buttons, words in the tooltip.
        toggleButton.textContent = opts.compact ? (state.phase === 'running' ? '⏸' : '▶') : toggleLabel;
        breakButton.textContent = opts.compact ? (state.phase === 'break' ? '↩' : '☕') : breakLabel;
        addButton.textContent = opts.compact ? '+5' : labels.addFive;
        if (opts.compact) {
          toggleButton.setAttribute('aria-label', toggleLabel);
          toggleButton.title = toggleLabel;
          breakButton.setAttribute('aria-label', breakLabel);
          breakButton.title = breakLabel;
          addButton.setAttribute('aria-label', labels.addFive);
          addButton.title = labels.addFive;
        }
        toggleButton.disabled = state.phase === 'break';
        breakButton.disabled = state.phase === 'break'
          ? false
          : (!next || state.phase === 'ready' || state.phase === 'ended');
        addButton.disabled = false;
      }
    }

    function broadcast() {
      lastBroadcastAt = Date.now();
      if (typeof opts.onBroadcast === 'function') {
        opts.onBroadcast(snapshot(state));
      }
    }

    function act(action) {
      if (!canControl) return;
      if (action === 'toggle') {
        if (state.phase === 'running') pause(state);
        else if (state.phase === 'break') endBreak(state);
        else start(state);
      } else if (action === 'break') {
        if (state.phase === 'break') endBreak(state);
        else takeBreak(state);
      } else if (action === 'add') {
        addMinutes(state, 5);
      }
      render();
      broadcast();
    }

    if (canControl) {
      toggleButton.addEventListener('click', () => act('toggle'));
      breakButton.addEventListener('click', () => act('break'));
      addButton.addEventListener('click', () => act('add'));
    }

    interval = setInterval(() => {
      if (destroyed) return;
      const phaseBefore = state.phase;
      tick(state, 1);
      render();
      const active = state.phase === 'running' || state.phase === 'break';
      if (phaseBefore !== state.phase || (active && Date.now() - lastBroadcastAt >= 15000)) broadcast();
    }, 1000);
    if (interval && typeof interval.unref === 'function') interval.unref();

    render();

    return {
      element: root,
      state,
      getState: () => snapshot(state),
      start: () => act('toggle'),
      pause: () => { if (canControl) { pause(state); render(); broadcast(); } },
      takeBreak: () => act('break'),
      endBreak: () => act('break'),
      addMinutes: (minutes) => { if (canControl) { addMinutes(state, minutes); render(); broadcast(); } },
      applyRemote: (payload) => { applySnapshot(state, payload); render(); },
      broadcast: () => { if (canControl) broadcast(); },
      destroy: () => {
        destroyed = true;
        if (interval) clearInterval(interval);
        interval = null;
        root.remove();
      }
    };
  }

  window.CosySessionClock = {
    create,
    createState,
    formatClock,
    nextBreak,
    start,
    pause,
    takeBreak,
    endBreak,
    addMinutes,
    tick,
    warningFor,
    snapshot,
    applySnapshot
  };
})();
