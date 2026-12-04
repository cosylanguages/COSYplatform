(function () {
  'use strict';

  const DAY_COUNT = 7;
  const state = {
    container: null,
    client: null,
    studentId: '',
    status: 'idle',
    completions: new Set(),
    pendingEvents: [],
    now: new Date(),
    requestId: 0
  };

  const FALLBACKS = {
    'student.week.kicker': 'Last seven days',
    'student.week.title': 'Your practice week',
    'student.week.loading': 'Loading your practice activity…',
    'student.week.empty': 'No daily challenges completed this week yet.',
    'student.week.error': 'Your practice activity is unavailable right now. Please try again later.',
    'student.week.completions.one': '{count} challenge completed',
    'student.week.completions.other': '{count} challenges completed',
    'student.week.activeDays.one': '{count} active day',
    'student.week.activeDays.other': '{count} active days',
    'student.week.dayLabel': '{day}: {count} challenge completions'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function translate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params || {});
    }
    return interpolate(FALLBACKS[key] || key, params || {});
  }

  function translateCount(key, count) {
    if (count === 0) return translate(`${key}.other`, { count });
    if (window.CosyI18n && typeof window.CosyI18n.tp === 'function') {
      return window.CosyI18n.tp(key, count);
    }
    const category = count === 1 ? 'one' : 'other';
    return interpolate(FALLBACKS[`${key}.${category}`] || key, { count });
  }

  function interpolate(value, params) {
    return String(value).replace(/\{(\w+)\}/g, (match, key) => (
      Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match
    ));
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function parseDateKey(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
    const [year, month, day] = key.split('-').map(Number);
    const date = new Date(year, month - 1, day, 12);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  }

  function buildDateKeys(now) {
    const current = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    return Array.from({ length: DAY_COUNT }, (_, index) => {
      const date = new Date(current);
      date.setDate(current.getDate() - (DAY_COUNT - index - 1));
      return dateKey(date);
    });
  }

  function normaliseCompletion(row) {
    if (!row || typeof row !== 'object') return null;
    if (!parseDateKey(row.challenge_date)
      || typeof row.selection_key !== 'string'
      || !row.selection_key
      || !Number.isInteger(row.slot)
      || row.slot < 0
      || row.slot >= 10) {
      return null;
    }
    return {
      challenge_date: row.challenge_date,
      selection_key: row.selection_key,
      slot: row.slot
    };
  }

  function completionKey(row) {
    return JSON.stringify([row.challenge_date, row.selection_key, row.slot]);
  }

  function computeWeek(rows, now) {
    const dates = buildDateKeys(now || new Date());
    const validDates = new Set(dates);
    const unique = new Set();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
      const completion = normaliseCompletion(row);
      if (completion && validDates.has(completion.challenge_date)) {
        unique.add(completionKey(completion));
      }
    });

    const counts = new Map(dates.map((date) => [date, 0]));
    unique.forEach((key) => {
      const [date] = JSON.parse(key);
      counts.set(date, (counts.get(date) || 0) + 1);
    });
    const days = dates.map((date) => ({
      date,
      count: counts.get(date) || 0,
      isToday: date === dates[dates.length - 1]
    }));
    return {
      days,
      total: unique.size,
      activeDays: days.filter((day) => day.count > 0).length
    };
  }

  function formatDay(dateKeyValue, options) {
    const date = parseDateKey(dateKeyValue);
    if (!date) return '';
    const locale = (window.CosyI18n && window.CosyI18n.lang)
      || document.documentElement.lang
      || 'en';
    try {
      return new Intl.DateTimeFormat(locale, options).format(date);
    } catch (error) {
      return new Intl.DateTimeFormat('en', options).format(date);
    }
  }

  function render(week, options) {
    const opts = options || {};
    const t = opts.translate || translate;
    const tp = opts.translateCount || translateCount;
    const header = `
      <div class="student-weekly__head">
        <div>
          <div class="student-weekly__kicker">${escapeHtml(t('student.week.kicker'))}</div>
          <h2 class="student-weekly__title" id="student-weekly-title">${escapeHtml(t('student.week.title'))}</h2>
        </div>
      </div>`;

    if (opts.loading) {
      return `<div class="student-weekly">${header}<p class="student-weekly__message">${escapeHtml(t('student.week.loading'))}</p></div>`;
    }
    if (opts.error) {
      return `<div class="student-weekly" role="alert">${header}<p class="student-weekly__message">${escapeHtml(t('student.week.error'))}</p></div>`;
    }
    if (!week || !Array.isArray(week.days) || week.days.length !== DAY_COUNT) return '';

    const maxCount = Math.max(1, ...week.days.map((day) => day.count));
    const bars = week.days.map((day) => {
      const height = day.count ? Math.max(8, Math.round((day.count / maxCount) * 100)) : 3;
      const weekday = formatDay(day.date, { weekday: 'short' });
      const fullDay = formatDay(day.date, { weekday: 'long' });
      return `
        <div class="student-weekly__day ${day.isToday ? 'is-today' : ''}" role="img" aria-label="${escapeHtml(t('student.week.dayLabel', { day: fullDay, count: day.count }))}">
          <span class="student-weekly__count" aria-hidden="true">${day.count}</span>
          <span class="student-weekly__track" aria-hidden="true"><span class="student-weekly__bar" style="--activity-height:${height}%"></span></span>
          <span class="student-weekly__weekday" aria-hidden="true">${escapeHtml(weekday)}</span>
        </div>`;
    }).join('');

    const emptyMessage = week.total === 0
      ? `<p class="student-weekly__message">${escapeHtml(t('student.week.empty'))}</p>`
      : '';
    return `
      <div class="student-weekly">
        ${header}
        <div class="student-weekly__chart" role="group" aria-label="${escapeHtml(t('student.week.title'))}">${bars}</div>
        <div class="student-weekly__summary">
          <span>${escapeHtml(tp('student.week.completions', week.total))}</span>
          <span>${escapeHtml(tp('student.week.activeDays', week.activeDays))}</span>
        </div>
        ${emptyMessage}
      </div>`;
  }

  function completionRows() {
    return Array.from(state.completions, (key) => {
      const [challenge_date, selection_key, slot] = JSON.parse(key);
      return { challenge_date, selection_key, slot };
    });
  }

  function renderState() {
    if (!state.container) return;
    if (state.status === 'loading') {
      state.container.innerHTML = render(null, { loading: true });
    } else if (state.status === 'error') {
      state.container.innerHTML = render(null, { error: true });
    } else if (state.status === 'ready') {
      state.container.innerHTML = render(computeWeek(completionRows(), state.now));
    }
  }

  function applyDailyEvent(detail) {
    if (!detail || typeof detail.date !== 'string' || typeof detail.key !== 'string') return;
    const slot = Number(detail.slot);
    const completion = normaliseCompletion({
      challenge_date: detail.date,
      selection_key: detail.key,
      slot
    });
    if (!completion || !buildDateKeys(state.now).includes(completion.challenge_date)) return;
    const key = completionKey(completion);
    if (detail.done) state.completions.add(key);
    else state.completions.delete(key);
  }

  function onDailyCompletion(event) {
    if (state.status === 'loading') {
      state.pendingEvents.push(event && event.detail);
      return;
    }
    if (state.status !== 'ready') return;
    applyDailyEvent(event && event.detail);
    renderState();
  }

  async function load() {
    const requestId = state.requestId;
    if (!state.client || !state.studentId || typeof state.client.from !== 'function') {
      state.status = 'error';
      renderState();
      return;
    }

    try {
      const dates = buildDateKeys(state.now);
      const { data, error } = await state.client
        .from('daily_challenge_completions')
        .select('challenge_date, selection_key, slot')
        .eq('student_id', state.studentId)
        .gte('challenge_date', dates[0])
        .lte('challenge_date', dates[dates.length - 1])
        .order('challenge_date', { ascending: true });
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error('The weekly activity response was not a list.');
      if (requestId !== state.requestId) return;

      const rows = data.map(normaliseCompletion);
      if (rows.some((row) => !row)) throw new Error('The weekly activity response contained invalid rows.');
      state.completions = new Set(rows.map(completionKey));
      state.pendingEvents.forEach(applyDailyEvent);
      state.pendingEvents = [];
      state.status = 'ready';
      renderState();
    } catch (error) {
      if (requestId !== state.requestId) return;
      console.warn('Student weekly activity could not be loaded:', error);
      state.status = 'error';
      renderState();
    }
  }

  function mount(options) {
    const opts = options || {};
    state.container = opts.container || null;
    state.client = opts.client || null;
    state.studentId = opts.profile && opts.profile.id ? String(opts.profile.id) : '';
    state.now = opts.now instanceof Date ? opts.now : new Date();
    state.status = 'loading';
    state.completions = new Set();
    state.pendingEvents = [];
    state.requestId += 1;
    if (!state.listenerAdded) {
      document.addEventListener('cosyCourseDailyDone', onDailyCompletion);
      state.listenerAdded = true;
    }
    renderState();
    return load();
  }

  window.CosyStudentWeekly = { buildDateKeys, computeWeek, render, mount };
})();
