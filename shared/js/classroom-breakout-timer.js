/**
 * Student-facing breakout countdown. The teacher panel broadcasts a snapshot;
 * this card keeps its own deadline so the time stays correct between packets.
 */
(function () {
  'use strict';

  const DEFAULT_LABELS = {
    title: 'Breakout time',
    paused: 'Paused',
    ended: 'Time is up',
    oneMinute: '1 minute left',
    fiveMinutes: '5 minutes left',
    aria: 'Breakout countdown'
  };

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function create(options) {
    const opts = options || {};
    const labels = Object.assign({}, DEFAULT_LABELS, opts.labels || {});
    const root = document.createElement('section');
    root.className = 'cosy-breakout-timer';
    if (opts.mount) root.classList.add('cosy-breakout-timer--inline');
    root.setAttribute('role', 'status');
    root.setAttribute('aria-label', labels.aria);
    root.hidden = true;
    root.innerHTML = `
      <div class="cosy-breakout-timer__head">
        <span data-timer-phase>${labels.title}</span>
        <strong data-timer-time>00:00</strong>
      </div>
      <div class="cosy-breakout-timer__bar"><span data-timer-bar></span></div>
      <p class="cosy-breakout-timer__warning" data-timer-warning></p>
    `;
    (opts.mount || document.body).appendChild(root);

    let state = null;
    let deadline = 0;
    let hideTimer = null;

    function remainingNow() {
      if (!state) return 0;
      if (state.phase === 'running' && deadline) {
        return Math.max(0, Math.round((deadline - Date.now()) / 1000));
      }
      return Math.max(0, Math.round(Number(state.remainingSeconds) || 0));
    }

    function warningText(remaining) {
      if (remaining <= 60) return labels.oneMinute;
      if (remaining <= 300) return labels.fiveMinutes;
      return '';
    }

    function phaseText() {
      if (!state) return labels.title;
      if (state.phase === 'paused') return labels.paused;
      if (state.phase === 'ended') return labels.ended;
      return labels.title;
    }

    function render() {
      if (!state) return;
      const remaining = remainingNow();
      const total = Math.max(1, Number(state.durationSeconds) || remaining || 1);
      root.hidden = false;
      root.dataset.timerPhase = state.phase;
      const phase = root.querySelector('[data-timer-phase]');
      const time = root.querySelector('[data-timer-time]');
      const warning = root.querySelector('[data-timer-warning]');
      const bar = root.querySelector('[data-timer-bar]');
      if (phase) phase.textContent = phaseText();
      if (time) time.textContent = formatClock(remaining);
      if (warning) warning.textContent = state.phase === 'ended' ? '' : warningText(remaining);
      if (bar) bar.style.width = `${Math.max(0, Math.min(100, (remaining / total) * 100))}%`;
    }

    function clearHideTimer() {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = null;
    }

    function hide() {
      clearHideTimer();
      state = null;
      deadline = 0;
      root.hidden = true;
    }

    function applyRemote(payload) {
      if (!payload) return;
      if (payload.phase === 'stopped') {
        hide();
        return;
      }
      clearHideTimer();
      state = {
        durationSeconds: Math.max(1, Number(payload.durationSeconds) || 0),
        remainingSeconds: Math.max(0, Number(payload.remainingSeconds) || 0),
        phase: payload.phase || 'running'
      };
      if (state.phase === 'running') {
        if (state.remainingSeconds === 0) state.phase = 'ended';
        else deadline = Date.now() + state.remainingSeconds * 1000;
      } else {
        deadline = 0;
      }
      render();
      if (state.phase === 'ended') {
        hideTimer = setTimeout(hide, 8000);
        if (hideTimer && typeof hideTimer.unref === 'function') hideTimer.unref();
      }
    }

    function tick() {
      if (!state || state.phase !== 'running') return;
      const remaining = remainingNow();
      if (remaining <= 0) {
        state.phase = 'ended';
        state.remainingSeconds = 0;
        deadline = 0;
        render();
        hideTimer = setTimeout(hide, 8000);
        if (hideTimer && typeof hideTimer.unref === 'function') hideTimer.unref();
        return;
      }
      render();
    }

    const ticker = setInterval(tick, 1000);
    if (ticker && typeof ticker.unref === 'function') ticker.unref();

    return {
      element: root,
      applyRemote,
      hide,
      render,
      state: () => state,
      remainingSeconds: remainingNow,
      destroy: () => {
        clearInterval(ticker);
        hide();
        root.remove();
      }
    };
  }

  window.CosyBreakoutTimer = {
    create,
    formatClock
  };
})();
