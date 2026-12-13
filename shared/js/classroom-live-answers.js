/**
 * Teacher-side live answer feed. Students send one `answer-result` packet per
 * checked exercise; this panel keeps the latest result per learner/exercise so
 * the teacher can see who is working without opening each learner's screen.
 */
(function () {
  'use strict';

  const DEFAULT_LABELS = {
    title: 'Live answers',
    empty: 'Student answers appear here as they work.',
    correct: 'Correct',
    wrong: 'Try again',
    seen: 'Answered',
    slide: 'Slide {n}',
    clear: 'Clear',
    aria: 'Live student answers'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function create(options) {
    const opts = options || {};
    const labels = Object.assign({}, DEFAULT_LABELS, opts.labels || {});
    const root = document.createElement('section');
    root.className = 'cosy-live-answers';
    if (opts.mount) root.classList.add('cosy-live-answers--inline');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', labels.aria);
    root.innerHTML = `
      <header class="cosy-live-answers__head">
        <div>
          <p class="cosy-live-answers__kicker">${escapeHtml(labels.title)}</p>
          <strong data-live-count>0</strong>
        </div>
        <div class="cosy-live-answers__head-actions">
          <button type="button" data-live-clear>${escapeHtml(labels.clear)}</button>
          <button type="button" class="cosy-live-answers__collapse" data-live-collapse aria-label="Toggle">^</button>
        </div>
      </header>
      <div class="cosy-live-answers__body" data-live-body></div>
    `;
    (opts.mount || document.body).appendChild(root);

    const entries = new Map();
    let collapsed = opts.collapsed !== false;
    root.classList.toggle('is-collapsed', collapsed);

    function keyOf(payload) {
      return `${payload.studentId || payload.studentName || 'student'}|${payload.id || ''}`;
    }

    function row(entry) {
      const state = entry.correct === true ? 'is-correct' : (entry.correct === false ? 'is-wrong' : '');
      const badge = entry.correct === true
        ? labels.correct
        : (entry.correct === false ? labels.wrong : labels.seen);
      const slide = labels.slide.replace('{n}', entry.slide || '?');
      return `
        <article class="cosy-live-answers__row ${state}">
          <div class="cosy-live-answers__who">
            <strong>${escapeHtml(entry.studentName || 'Student')}</strong>
            <span>${escapeHtml(slide)}</span>
          </div>
          <p class="cosy-live-answers__value">${escapeHtml(entry.value || '—')}</p>
          <div class="cosy-live-answers__meta">
            <span class="cosy-live-answers__badge">${escapeHtml(badge)}</span>
            <span>${escapeHtml(entry.id || '')}</span>
          </div>
        </article>
      `;
    }

    function render() {
      const list = Array.from(entries.values()).sort((a, b) => b.at - a.at).slice(0, 20);
      const count = root.querySelector('[data-live-count]');
      const body = root.querySelector('[data-live-body]');
      if (count) count.textContent = String(entries.size);
      if (body) body.innerHTML = list.length
        ? list.map(row).join('')
        : `<p class="cosy-live-answers__empty">${escapeHtml(labels.empty)}</p>`;
      root.dataset.count = String(entries.size);
    }

    function apply(payload) {
      if (!payload || !payload.id) return;
      const value = String(payload.value == null ? '' : payload.value).slice(0, 240);
      entries.set(keyOf(payload), {
        id: String(payload.id),
        value,
        correct: payload.correct === true ? true : (payload.correct === false ? false : null),
        slide: Number(payload.slide) || 0,
        studentId: String(payload.studentId || ''),
        studentName: String(payload.studentName || 'Student').slice(0, 80),
        at: Date.now()
      });
      if (entries.size === 1) collapsed = false;
      root.classList.toggle('is-collapsed', collapsed);
      render();
    }

    function clear() {
      entries.clear();
      render();
    }

    root.addEventListener('click', (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      if (target.dataset.liveClear !== undefined) {
        clear();
        return;
      }
      if (target.dataset.liveCollapse !== undefined) {
        collapsed = !collapsed;
        root.classList.toggle('is-collapsed', collapsed);
      }
    });

    render();

    return {
      element: root,
      apply,
      clear,
      render,
      collapsed: () => collapsed,
      destroy: () => root.remove()
    };
  }

  window.CosyLiveAnswers = { create, DEFAULT_LABELS };
})();
