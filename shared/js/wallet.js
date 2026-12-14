/**
 * Lesson credits, spoken in each role's language.
 *
 * One ledger answers three different questions, so the arithmetic lives here once and each
 * role only changes the sentence:
 *
 *   student — "how many lessons do I have left"
 *   teacher — "how many lessons did I teach this month"
 *   founder — "how many lessons have I sold but not yet taught"
 *
 * The student's number is read from their own ledger rows; the teacher's and the founder's
 * come from two functions that aggregate server-side, because neither should see a whole
 * school's ledger in the browser.
 */
(function () {
  'use strict';

  const WINDOW_DAYS = 30;
  const DAY = 24 * 60 * 60 * 1000;

  const ENGLISH = {
    'wallet.student.label': 'lessons left',
    'wallet.student.one': '1 lesson left',
    'wallet.student.none': 'No lessons left',
    'wallet.student.used': '{count} used in the last 30 days',
    'wallet.student.unused': 'Nothing used in the last 30 days',
    'wallet.student.buy': 'Ask us for a new pack',
    'wallet.teacher.label': 'lessons taught in 30 days',
    'wallet.teacher.total': '{count} since you started',
    'wallet.teacher.empty': 'No lesson taught yet',
    'wallet.founder.label': 'lessons sold, not yet taught',
    'wallet.founder.month': '{used} taught · {purchased} sold in 30 days',
    'wallet.founder.none': 'Nothing sold or taught in 30 days',
    'wallet.error': 'Credits are unavailable right now'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function makeTranslator(translate) {
    return function t(key, params) {
      let text = typeof translate === 'function' ? translate(key, params) : key;
      if (!text || text === key) text = ENGLISH[key] || key;
      return String(text).replace(/\{(\w+)\}/g, (match, name) =>
        params && params[name] != null ? params[name] : match);
    };
  }

  function count(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
  }

  function normalise(row) {
    if (!row || typeof row !== 'object') return null;
    const delta = Number(row.delta);
    if (!Number.isFinite(delta) || delta === 0) return null;
    const createdAt = row.created_at ? new Date(row.created_at).getTime() : NaN;
    if (!Number.isFinite(createdAt)) return null;
    return {
      id: String(row.credit_id || ''),
      delta,
      reason: String(row.reason || 'adjustment'),
      note: String(row.note || '').trim(),
      createdAt
    };
  }

  // Balance is the sum of the ledger. The window only colours the sentence.
  function summarise(rows, options) {
    const opts = options || {};
    const now = Number(opts.now) || Date.now();
    const since = now - (Number(opts.windowDays) || WINDOW_DAYS) * DAY;
    const movements = (Array.isArray(rows) ? rows : [])
      .map(normalise)
      .filter(Boolean)
      .sort((a, b) => b.createdAt - a.createdAt);

    const balance = movements.reduce((total, row) => total + row.delta, 0);
    const recent = movements.filter(row => row.createdAt >= since);
    return {
      balance,
      used: recent.filter(row => row.reason === 'lesson').reduce((total, row) => total - row.delta, 0),
      purchased: recent.filter(row => row.reason === 'purchase').reduce((total, row) => total + row.delta, 0),
      lastMovement: movements[0] || null,
      movements
    };
  }

  function studentVoice(summary, options) {
    const t = makeTranslator(options && options.translate);
    const balance = count(summary && summary.balance);
    const used = count(summary && summary.used);
    const label = balance === 1 ? t('wallet.student.one') : t('wallet.student.label');
    // With lessons in hand, say what was spent. With none, the only useful line is how to get more.
    const note = balance > 0
      ? (used > 0 ? t('wallet.student.used', { count: used }) : t('wallet.student.unused'))
      : t('wallet.student.buy');
    return { value: String(balance), label, note, tone: balance > 0 ? 'calm' : 'attention' };
  }

  function teacherVoice(row, options) {
    const t = makeTranslator(options && options.translate);
    const delivered = count(row && row.delivered_30d);
    const total = count(row && row.delivered_total);
    return {
      value: String(delivered),
      label: t('wallet.teacher.label'),
      note: total > 0 ? t('wallet.teacher.total', { count: total }) : t('wallet.teacher.empty'),
      tone: delivered > 0 ? 'calm' : 'quiet'
    };
  }

  function founderVoice(row, options) {
    const t = makeTranslator(options && options.translate);
    const outstanding = count(row && row.outstanding);
    const used = count(row && row.used_30d);
    const purchased = count(row && row.purchased_30d);
    return {
      value: String(outstanding),
      label: t('wallet.founder.label'),
      note: used || purchased
        ? t('wallet.founder.month', { used, purchased })
        : t('wallet.founder.none'),
      tone: outstanding > 0 ? 'calm' : 'quiet'
    };
  }

  const VOICES = { student: studentVoice, teacher: teacherVoice, founder: founderVoice };

  function voice(role, data, options) {
    const speak = VOICES[role];
    return speak ? speak(data, options) : null;
  }

  function renderStrip(spoken) {
    if (!spoken) return '';
    return `
      <div class="wallet-strip wallet-strip--${escapeHtml(spoken.tone || 'calm')}">
        <span class="wallet-strip__value">${escapeHtml(spoken.value)}</span>
        <span class="wallet-strip__body">
          <span class="wallet-strip__label">${escapeHtml(spoken.label)}</span>
          <span class="wallet-strip__note">${escapeHtml(spoken.note)}</span>
        </span>
      </div>`;
  }

  async function load(client, role) {
    if (!client || typeof client.rpc !== 'function') throw new Error('The wallet client is unavailable.');
    if (role === 'student') {
      const { data, error } = await client.rpc('list_my_lesson_credits', { p_limit: 100 });
      if (error) throw error;
      return Array.isArray(data) ? data : [];
    }
    if (role === 'teacher') {
      const { data, error } = await client.rpc('teacher_credit_summary');
      if (error) throw error;
      return Array.isArray(data) ? data[0] : data;
    }
    if (role === 'founder') {
      const { data, error } = await client.rpc('founder_credit_summary');
      if (error) throw error;
      return Array.isArray(data) ? data[0] : data;
    }
    throw new Error(`Unknown wallet role: ${role}`);
  }

  function speak(role, data, options) {
    if (role === 'student') {
      const summary = summarise(data, options);
      // No rows at all means the school has not recorded a credit yet, not that this
      // student has spent everything. Only a ledger with movements can say "nothing left".
      if (!summary.movements.length) return null;
      return studentVoice(summary, options);
    }
    return voice(role, data, options);
  }

  async function mount(options) {
    const opts = options || {};
    const container = opts.container;
    if (!container || !opts.role) return;
    const t = makeTranslator(opts.translate);
    try {
      const data = await load(opts.client, opts.role);
      const spoken = speak(opts.role, data, { now: opts.now, translate: opts.translate });
      container.innerHTML = renderStrip(spoken);
      container.hidden = !spoken;
      // The page sometimes needs the numbers behind the sentence, not just the sentence.
      if (typeof opts.onData === 'function') {
        try {
          opts.onData(spoken ? data : null, spoken);
        } catch (error) {
          console.warn('[Wallet] onData failed:', error && error.message ? error.message : error);
        }
      }
    } catch (error) {
      // A school that has not recorded any credit yet should not shout at anyone.
      console.warn('[Wallet] Credits are unavailable:', error && error.message ? error.message : error);
      container.innerHTML = '';
      container.hidden = true;
    }
    return container;
  }

  window.CosyWallet = {
    WINDOW_DAYS,
    ENGLISH,
    summarise,
    studentVoice,
    teacherVoice,
    founderVoice,
    voice,
    speak,
    renderStrip,
    load,
    mount
  };
})();
