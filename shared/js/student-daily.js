/**
 * Student "Today" strip: two course-aware daily challenges, product switcher,
 * challenge runner and local completion state.
 */
(function () {
  'use strict';

  const core = window.CosyCourseDailyCore;
  const PRACTICE_BASE = 'https://cosylanguages.github.io/COSYpractice/data/daily/';
  const PLATFORM_BASE = (() => {
    try {
      return new URL('data/daily/', document.baseURI).href;
    } catch (e) {
      return 'https://cosylanguages.github.io/COSYplatform/data/daily/';
    }
  })();

  const LANGUAGE_NAMES = {
    en: 'English', fr: 'French', ru: 'Russian', it: 'Italian', el: 'Greek',
    de: 'German', es: 'Spanish', pt: 'Portuguese', hy: 'Armenian',
    ka: 'Georgian', tt: 'Tatar', ba: 'Bashkir', cv: 'Chuvash', br: 'Breton'
  };
  const langName = (code) => (typeof CosyLanguageNames !== 'undefined' ? CosyLanguageNames.native(code) : (LANGUAGE_NAMES[code] || String(code || '').toUpperCase()));

  const state = {
    container: null,
    products: [],
    profile: null,
    activeProductId: '',
    dataCache: new Map(),
    hydratedSelections: new Set(),
    renderToken: 0,
    selection: null,
    modal: null
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayKey() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function shiftDate(key, days) {
    const date = new Date(`${key}T12:00:00`);
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Storage can be blocked in private mode; the strip still works without persistence.
    }
  }

  function productId(product) {
    return [product.courseId, product.language, product.level, product.track].join('|');
  }

  function productLabel(product) {
    const language = langName(product.language);
    const level = String(product.level || '').toUpperCase();
    const track = core.courseLabel(product.track);
    return `${language} · ${level} · ${track}`;
  }

  function getActiveProduct() {
    return state.products.find((product) => productId(product) === state.activeProductId) || state.products[0] || null;
  }

  function rememberActiveProduct(id) {
    try {
      localStorage.setItem('cosy.courseDaily.activeProduct', id);
    } catch (e) {
      // Ignore storage errors.
    }
  }

  function preferredProductId(products) {
    let stored = '';
    try {
      stored = localStorage.getItem('cosy.courseDaily.activeProduct') || '';
    } catch (e) {
      stored = '';
    }
    return products.some((product) => productId(product) === stored)
      ? stored
      : (products.length ? productId(products[0]) : '');
  }

  function getVertical(product) {
    if (!product || core.normalizeCourseType(product.track) !== 'professional') return '';
    const key = `cosy.courseDaily.vertical.${productId(product)}`;
    try {
      return localStorage.getItem(key) || 'academic';
    } catch (e) {
      return 'academic';
    }
  }

  function setVertical(product, vertical) {
    if (!product) return;
    try {
      localStorage.setItem(`cosy.courseDaily.vertical.${productId(product)}`, vertical);
    } catch (e) {
      // Ignore storage errors.
    }
  }

  function selectionKey(product, vertical) {
    return core.selectionKey(product.language, product.level, product.track, vertical);
  }

  function doneKey(date, key) {
    return `cosy.courseDaily.done.${date}.${key}`;
  }

  function getDone(date, key) {
    const rows = readJson(doneKey(date, key), []);
    return Array.isArray(rows) ? rows : [];
  }

  function isDone(date, key, slot, cardId) {
    return getDone(date, key).some((row) => row && row.slot === slot && row.id === cardId);
  }

  function setDone(date, key, slot, cardId, done, meta) {
    const rows = getDone(date, key).filter((row) => !(row && row.slot === slot));
    if (done) rows.push({ slot, id: cardId });
    writeJson(doneKey(date, key), rows);
    syncDone(date, key, slot, cardId, done, meta);
    document.dispatchEvent(new CustomEvent('cosyCourseDailyDone', {
      detail: { date, key, slot, id: cardId, done }
    }));
  }

  function supabaseClient() {
    return window.CosyAuth && window.CosyAuth.client ? window.CosyAuth.client : null;
  }

  function currentStudentId() {
    return state.profile && state.profile.id ? state.profile.id : '';
  }

  async function syncDone(date, key, slot, cardId, done, meta) {
    const client = supabaseClient();
    const studentId = currentStudentId();
    if (!client || !studentId) return;
    const row = {
      student_id: studentId,
      challenge_date: date,
      selection_key: key,
      slot
    };
    try {
      if (done) {
        const { error } = await client
          .from('daily_challenge_completions')
          .upsert({
            ...row,
            card_id: cardId,
            language: meta && meta.language ? meta.language : '',
            course: meta && meta.course ? meta.course : '',
            level: meta && meta.level ? meta.level : '',
            title: meta && meta.title ? meta.title : '',
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }, { onConflict: 'student_id,challenge_date,selection_key,slot' });
        if (error) console.warn('Daily challenge sync failed:', error);
      } else {
        const { error } = await client
          .from('daily_challenge_completions')
          .delete()
          .match(row);
        if (error) console.warn('Daily challenge unsync failed:', error);
      }
    } catch (error) {
      console.warn('Daily challenge sync failed:', error);
    }
  }

  async function hydrateDone(selection) {
    const client = supabaseClient();
    const studentId = currentStudentId();
    if (!client || !studentId) return;
    const hydrationKey = `${selection.date}|${selection.key}`;
    if (state.hydratedSelections.has(hydrationKey)) return;
    state.hydratedSelections.add(hydrationKey);
    try {
      const { data, error } = await client
        .from('daily_challenge_completions')
        .select('slot, card_id')
        .eq('student_id', studentId)
        .eq('challenge_date', selection.date)
        .eq('selection_key', selection.key);
      if (error || !Array.isArray(data) || !data.length) return;
      const bySlot = new Map(getDone(selection.date, selection.key).map((row) => [row.slot, row]));
      data.forEach((row) => {
        if (row && row.slot != null && row.card_id) bySlot.set(row.slot, { slot: row.slot, id: row.card_id });
      });
      writeJson(doneKey(selection.date, selection.key), Array.from(bySlot.values()));
    } catch (error) {
      console.warn('Daily challenge history could not be loaded:', error);
    }
  }

  function getStreak(key) {
    let date = todayKey();
    let streak = 0;
    if (!getDone(date, key).length) date = shiftDate(date, -1);
    for (let i = 0; i < 365; i += 1) {
      if (!getDone(date, key).length) break;
      streak += 1;
      date = shiftDate(date, -1);
    }
    return streak;
  }

  function historyKey(key) {
    return `cosy.courseDaily.history.${key}`;
  }

  function getHistory(key) {
    const rows = readJson(historyKey(key), []);
    return Array.isArray(rows) ? rows : [];
  }

  function rememberSelection(key, date, cards) {
    const rows = getHistory(key).filter((row) => row && row.date !== date);
    cards.forEach((card) => rows.push({ date, id: card.id }));
    writeJson(historyKey(key), rows.filter((row) => row && row.date >= shiftDate(date, -30)));
  }

  function selectionStorageKey(date, key) {
    return `cosy.courseDaily.selected.${date}.${key}`;
  }

  async function fetchJson(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  async function loadLanguageData(language) {
    if (state.dataCache.has(language)) return state.dataCache.get(language);
    const speakingPromise = fetchJson(`${PRACTICE_BASE}${language}/speaking.json`).catch(() => []);
    const writingPromise = fetchJson(`${PRACTICE_BASE}${language}/writing.json`).catch(() => []);
    const bankPromise = fetchJson(`${PLATFORM_BASE}${language}/course-challenges.json`).catch(() => null);
    const [speaking, writing, courseBank] = await Promise.all([speakingPromise, writingPromise, bankPromise]);
    const data = { speaking, writing, courseBank };
    state.dataCache.set(language, data);
    return data;
  }

  function resolveSelection(product, vertical, data) {
    const key = selectionKey(product, vertical);
    const date = todayKey();
    const stored = readJson(selectionStorageKey(date, key), null);
    const allCards = core.normalizeExistingBank(data.speaking, data.writing)
      .concat(core.normalizeBank(data.courseBank));
    const recipe = core.getRecipe(product.track);
    if (stored && Array.isArray(stored.ids) && stored.ids.length) {
      const cards = stored.ids
        .map((id) => allCards.find((card) => card.id === id))
        .filter(Boolean);
      if (cards.length) {
        return { key, date, vertical, recipe, cards };
      }
    }

    const result = core.selectDailyChallenges({
      lang: product.language,
      level: product.level,
      course: product.track,
      vertical,
      date,
      speaking: data.speaking,
      writing: data.writing,
      courseBank: data.courseBank,
      history: getHistory(key)
    });
    const cards = result.challenges || [];
    writeJson(selectionStorageKey(date, key), { ids: cards.map((card) => card.id) });
    rememberSelection(key, date, cards);
    return { key, date, vertical, recipe, cards };
  }

  function cardMeta(card) {
    if (card.wordMin || card.wordMax) {
      const range = card.wordMin && card.wordMax ? `${card.wordMin}–${card.wordMax} words` : `${card.wordMax || card.wordMin} words`;
      return card.minutes ? `${range} · ${card.minutes} min` : range;
    }
    if (card.minutes) return `${card.minutes} min`;
    if (card.seconds) return `${card.seconds} sec`;
    return 'Open challenge';
  }

  function cardIcon(card, slot) {
    if (slot && slot.icon) return slot.icon;
    if (card.skill === 'writing') return 'Write';
    if (card.skill === 'issue') return '';
    return '';
  }

  function cardLabel(card, slot) {
    if (slot && slot.label) return slot.label;
    if (card.skill === 'writing') return 'Write';
    if (card.skill === 'issue') return 'Fix it';
    return 'Speak';
  }

  function renderEmpty() {
    state.container.innerHTML = `
      <div class="student-today student-today--empty">
        <div>
          <p class="student-today__eyebrow">Today</p>
          <h2 id="student-today-title">Your daily two</h2>
          <p class="student-today__sub">Choose a course and your two daily challenges will appear here.</p>
        </div>
        <a class="student-today__empty-link" href="#catalog">Explore courses</a>
      </div>`;
  }

  function renderShell(product, vertical, selection) {
    const done = getDone(selection.date, selection.key);
    const doneCount = selection.cards.filter((card, index) => isDone(selection.date, selection.key, index, card.id)).length;
    const total = selection.cards.length || 2;
    const streak = getStreak(selection.key);
    const options = state.products.map((item) => {
      const id = productId(item);
      return `<option value="${escapeHtml(id)}" ${id === state.activeProductId ? 'selected' : ''}>${escapeHtml(productLabel(item))}</option>`;
    }).join('');

    const verticals = core.normalizeCourseType(product.track) === 'professional'
      ? `<div class="student-today__verticals" role="group" aria-label="Professional track">
          ${core.VERTICALS.map((item) => `
            <button type="button" class="student-today__vertical ${item.id === vertical ? 'is-active' : ''}" data-vertical="${escapeHtml(item.id)}" aria-pressed="${item.id === vertical ? 'true' : 'false'}">
              <span aria-hidden="true">${item.icon}</span> ${escapeHtml(item.label)}
            </button>`).join('')}
        </div>`
      : '';

    const cards = selection.cards.map((card, index) => {
      const slot = selection.recipe[index] || {};
      const complete = done.some((row) => row && row.slot === index && row.id === card.id);
      return `
        <article class="daily-challenge-card ${complete ? 'is-done' : ''}">
          <div class="daily-challenge-card__top">
            <span class="daily-challenge-card__icon" aria-hidden="true">${cardIcon(card, slot)}</span>
            <span class="daily-challenge-card__skill">${escapeHtml(cardLabel(card, slot))}</span>
            ${complete ? '<span class="daily-challenge-card__done">✓ Done</span>' : ''}
          </div>
          <h3>${escapeHtml(card.title)}</h3>
          <p>${escapeHtml(card.prompt)}</p>
          <div class="daily-challenge-card__meta">${escapeHtml(cardMeta(card))}</div>
          <button type="button" class="daily-challenge-card__cta" data-slot="${index}">
            ${complete ? 'Review challenge' : 'Start challenge'}
          </button>
        </article>`;
    }).join('');

    state.container.innerHTML = `
      <div class="student-today">
        <div class="student-today__head">
          <div class="student-today__intro">
            <p class="student-today__eyebrow">Today</p>
            <h2 id="student-today-title">Your daily two</h2>
            <p class="student-today__sub">Two short challenges chosen for ${escapeHtml(productLabel(product))}.</p>
          </div>
          <div class="student-today__controls">
            <label class="student-today__select-label" for="student-today-product">Learning product</label>
            <select id="student-today-product" class="student-today__select">${options}</select>
            <span class="student-today__streak" title="Consecutive days with at least one challenge completed">${streak}-day streak</span>
          </div>
        </div>
        ${verticals}
        <div class="student-today__progress" role="status" aria-live="polite">
          <span class="student-today__progress-text">${doneCount}/${total} done today</span>
          <span class="student-today__progress-track" aria-hidden="true"><span style="width:${total ? Math.round((doneCount / total) * 100) : 0}%"></span></span>
        </div>
        <div class="student-today__grid">${cards || '<p class="student-today__sub">No challenges are available for this course yet. Try another product.</p>'}</div>
      </div>`;

    const select = state.container.querySelector('#student-today-product');
    if (select) {
      select.addEventListener('change', () => {
        state.activeProductId = select.value;
        rememberActiveProduct(select.value);
        render();
      });
    }

    state.container.querySelectorAll('[data-vertical]').forEach((button) => {
      button.addEventListener('click', () => {
        setVertical(product, button.getAttribute('data-vertical'));
        render();
      });
    });

    state.container.querySelectorAll('.daily-challenge-card__cta').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.getAttribute('data-slot'));
        openChallenge(product, selection, index);
      });
    });
  }

  async function render() {
    if (!state.container) return;
    if (!state.products.length) {
      renderEmpty();
      return;
    }
    const product = getActiveProduct();
    if (!product) {
      renderEmpty();
      return;
    }
    state.activeProductId = productId(product);
    const vertical = getVertical(product);
    const token = ++state.renderToken;
    state.container.innerHTML = '<div class="student-today student-today--loading" aria-busy="true"><p class="student-today__sub">Loading today’s challenges…</p></div>';
    try {
      const data = await loadLanguageData(product.language);
      if (token !== state.renderToken) return;
      const selection = resolveSelection(product, vertical, data);
      await hydrateDone(selection);
      if (token !== state.renderToken) return;
      state.selection = selection;
      renderShell(product, vertical, selection);
    } catch (error) {
      if (token !== state.renderToken) return;
      state.container.innerHTML = `<div class="student-today student-today--empty"><p class="student-today__sub">Today’s challenges could not load. ${escapeHtml(error.message || '')}</p></div>`;
    }
  }

  function openChallenge(product, selection, index) {
    const card = selection.cards[index];
    if (!card) return;
    const slot = selection.recipe[index] || {};
    const complete = isDone(selection.date, selection.key, index, card.id);
    const seconds = card.seconds || (card.minutes ? card.minutes * 60 : 60);
    const isWriting = card.skill === 'writing';
    const draftKey = `cosy.courseDaily.draft.${selection.date}.${selection.key}.${index}`;
    const draft = readJson(draftKey, '');
    const success = Array.isArray(card.success) && card.success.length
      ? `<ul class="daily-challenge-modal__success">${card.success.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '';

    closeModal();
    const overlay = document.createElement('div');
    overlay.className = 'daily-challenge-modal';
    overlay.innerHTML = `
      <div class="daily-challenge-modal__backdrop" data-close="true"></div>
      <div class="daily-challenge-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="daily-challenge-title">
        <button type="button" class="daily-challenge-modal__close" aria-label="Close challenge" data-close="true">×</button>
        <p class="student-today__eyebrow">${escapeHtml(cardLabel(card, slot))}</p>
        <h2 id="daily-challenge-title">${escapeHtml(card.title)}</h2>
        <p class="daily-challenge-modal__prompt">${escapeHtml(card.prompt)}</p>
        ${card.task ? `<p class="daily-challenge-modal__task"><strong>Task:</strong> ${escapeHtml(card.task)}</p>` : ''}
        ${success}
        <div class="daily-challenge-modal__timer" data-timer>
          <span class="daily-challenge-modal__clock" data-clock>${formatTime(seconds)}</span>
          <button type="button" class="daily-challenge-modal__small" data-timer-start>Start timer</button>
          <button type="button" class="daily-challenge-modal__small" data-timer-reset>Reset</button>
        </div>
        ${isWriting
          ? `<label class="daily-challenge-modal__label" for="daily-challenge-answer">Your answer</label>
             <textarea id="daily-challenge-answer" class="daily-challenge-modal__textarea" rows="8" placeholder="Write your answer here…">${escapeHtml(draft)}</textarea>
             <div class="daily-challenge-modal__count" data-word-count>0 words</div>`
          : `<label class="daily-challenge-modal__label" for="daily-challenge-notes">Notes while you speak</label>
             <textarea id="daily-challenge-notes" class="daily-challenge-modal__textarea" rows="4" placeholder="Optional: key words, not a script…">${escapeHtml(draft)}</textarea>
             <div class="daily-challenge-modal__record">
               <button type="button" class="daily-challenge-modal__record-btn" data-record>Start recording</button>
               <span class="daily-challenge-modal__record-status" data-record-status>Optional: record yourself and listen back.</span>
               <div data-playback></div>
             </div>`}
        <div class="daily-challenge-modal__actions">
          <button type="button" class="daily-challenge-modal__secondary" data-close="true">Close</button>
          <button type="button" class="daily-challenge-modal__primary" data-complete="${complete ? 'undo' : 'done'}">${complete ? 'Mark not done' : 'Mark complete'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    state.modal = overlay;
    document.body.classList.add('daily-challenge-modal-open');

    const clock = overlay.querySelector('[data-clock]');
    const startButton = overlay.querySelector('[data-timer-start]');
    const resetButton = overlay.querySelector('[data-timer-reset]');
    const answer = overlay.querySelector('#daily-challenge-answer, #daily-challenge-notes');
    const count = overlay.querySelector('[data-word-count]');
    let remaining = seconds;
    let timer = null;

    function paintClock() {
      if (clock) clock.textContent = formatTime(remaining);
    }

    function stopTimer() {
      if (timer) clearInterval(timer);
      timer = null;
      if (startButton) startButton.textContent = 'Start timer';
    }

    function startTimer() {
      if (timer) {
        stopTimer();
        return;
      }
      if (remaining <= 0) remaining = seconds;
      startButton.textContent = 'Pause timer';
      timer = setInterval(() => {
        remaining -= 1;
        paintClock();
        if (remaining <= 0) {
          stopTimer();
          remaining = 0;
          paintClock();
        }
      }, 1000);
    }

    if (startButton) startButton.addEventListener('click', startTimer);
    if (resetButton) resetButton.addEventListener('click', () => {
      stopTimer();
      remaining = seconds;
      paintClock();
    });

    function updateWords() {
      if (!answer || !count) return;
      const words = answer.value.trim() ? answer.value.trim().split(/\s+/).length : 0;
      count.textContent = `${words} word${words === 1 ? '' : 's'}`;
      writeJson(draftKey, answer.value);
    }
    if (answer) {
      answer.addEventListener('input', updateWords);
      updateWords();
    }

    let recorder = null;
    let chunks = [];
    let stream = null;
    const recordButton = overlay.querySelector('[data-record]');
    const recordStatus = overlay.querySelector('[data-record-status]');
    const playback = overlay.querySelector('[data-playback]');

    async function toggleRecording() {
      if (recorder && recorder.state === 'recording') {
        recorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        if (recordStatus) recordStatus.textContent = 'Recording is not available in this browser. Use the notes box instead.';
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        recorder = new MediaRecorder(stream);
        recorder.addEventListener('dataavailable', (event) => {
          if (event.data && event.data.size) chunks.push(event.data);
        });
        recorder.addEventListener('stop', () => {
          if (stream) stream.getTracks().forEach((track) => track.stop());
          stream = null;
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          if (playback) playback.innerHTML = `<audio controls src="${url}"></audio>`;
          if (recordButton) recordButton.textContent = 'Record again';
          if (recordStatus) recordStatus.textContent = 'Recording ready. Listen back before you mark the challenge done.';
        });
        recorder.start();
        if (recordButton) recordButton.textContent = 'Stop recording';
        if (recordStatus) recordStatus.textContent = 'Recording… speak naturally.';
      } catch (error) {
        if (recordStatus) recordStatus.textContent = 'Microphone permission was not granted. You can still do the challenge with the notes box.';
      }
    }
    if (recordButton) recordButton.addEventListener('click', toggleRecording);

    overlay.querySelectorAll('[data-close]').forEach((element) => {
      element.addEventListener('click', closeModal);
    });

    const completeButton = overlay.querySelector('[data-complete]');
    if (completeButton) {
      completeButton.addEventListener('click', () => {
        const undo = completeButton.getAttribute('data-complete') === 'undo';
        setDone(selection.date, selection.key, index, card.id, !undo, {
          language: product.language,
          course: product.track,
          level: product.level,
          title: card.title
        });
        closeModal();
        render();
      });
    }

    overlay._cleanup = () => {
      stopTimer();
      if (recorder && recorder.state === 'recording') recorder.stop();
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };

    const onKey = (event) => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);
    overlay._onKey = onKey;
    const closeButton = overlay.querySelector('.daily-challenge-modal__close');
    if (closeButton) closeButton.focus();
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  function closeModal() {
    const overlay = state.modal;
    if (!overlay) return;
    if (overlay._onKey) document.removeEventListener('keydown', overlay._onKey);
    if (overlay._cleanup) overlay._cleanup();
    overlay.remove();
    state.modal = null;
    document.body.classList.remove('daily-challenge-modal-open');
  }

  function selectProduct(id) {
    if (!id || !state.products.some((product) => productId(product) === id)) return;
    state.activeProductId = id;
    rememberActiveProduct(id);
    render();
  }

  function mount(container, products, profile) {
    if (!container || !core) return;
    const seen = new Set();
    state.container = container;
    state.products = (Array.isArray(products) ? products : []).filter((product) => {
      if (!product || !product.courseId) return false;
      const id = productId(product);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    state.profile = profile || null;
    state.hydratedSelections = new Set();
    state.activeProductId = preferredProductId(state.products);
    render();
  }

  window.CosyStudentDaily = { mount, render, closeModal, selectProduct };
})();
