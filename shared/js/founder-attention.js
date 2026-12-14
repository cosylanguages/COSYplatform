/**
 * Founder "Needs a founder" queue: a named, actionable view of the access
 * requests and moderation reports the founder portal already loads. It adds no
 * queries and no new permissions.
 */
(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function defaultTranslate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function mapGet(map, key) {
    if (!map || key == null) return null;
    if (typeof map.get === 'function') return map.get(key);
    return map[key] || null;
  }

  function shortId(id) {
    return String(id || '').slice(0, 8);
  }

  function studentName(profiles, id) {
    const profile = mapGet(profiles, id);
    if (profile && typeof profile.display_name === 'string' && profile.display_name.trim()) {
      return profile.display_name.trim();
    }
    return `Student ${shortId(id)}`;
  }

  function courseName(courses, id) {
    const course = mapGet(courses, id);
    if (course && (course.title || course.id)) return course.title || course.id;
    return id ? String(id) : 'Course';
  }

  function personName(names, id) {
    const name = mapGet(names, id);
    if (typeof name === 'string' && name.trim()) return name.trim();
    return `User ${shortId(id)}`;
  }

  function reportPair(report, names) {
    const reporter = personName(names, report.reporter_id);
    const target = personName(names, report.target_user_id || report.target_id);
    return `${reporter} → ${target}`;
  }

  function computeFounderAttention({ requests, reports, now = Date.now() }) {
    const pendingRequests = (Array.isArray(requests) ? requests : [])
      .filter(item => item && (item.status || 'pending') === 'pending')
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));

    const openReports = (Array.isArray(reports) ? reports : [])
      .filter(item => item && ['open', 'triaged'].includes(item.status));

    const urgent = openReports
      .filter(item => item.priority === 'urgent')
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));

    const other = openReports
      .filter(item => item.priority !== 'urgent')
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));

    return {
      requests: pendingRequests,
      urgent,
      other,
      total: pendingRequests.length + urgent.length + other.length
    };
  }

  function namesFor(items, limit, formatter) {
    return items.slice(0, limit).map(formatter).join(' · ');
  }

  function glyph(name) {
    return window.CosyIcons && typeof window.CosyIcons.svg === 'function'
      ? window.CosyIcons.svg(name, 'cosy-icon founder-attention__glyph')
      : '';
  }

  function formatDay(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    if (window.CosyI18n && typeof window.CosyI18n.formatDate === 'function') {
      return window.CosyI18n.formatDate(date, { day: 'numeric', month: 'short' });
    }
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }

  // Requests are decided on the spot when the page hands over its handlers; the queue
  // otherwise keeps the summary row that links to the full list.
  function decisionRows(state, t, { profiles, courses, actions }) {
    const limit = 3;
    const rows = state.requests.slice(0, limit).map(request => {
      const id = escapeHtml(request.request_id);
      const who = `${escapeHtml(studentName(profiles, request.student_id))} · ${escapeHtml(courseName(courses, request.course_id))}`;
      const when = formatDay(request.created_at);
      return `
        <div class="founder-attention__item founder-attention__item--decision" data-request-id="${id}">
          <span class="founder-attention__icon" aria-hidden="true">${glyph('key')}</span>
          <span class="founder-attention__body">
            <strong>${who}</strong>
            <small>${escapeHtml(t('founder.attention.requested', { date: when }))}</small>
          </span>
          <span class="founder-attention__actions">
            <button type="button" class="founder-attention__button founder-attention__button--approve" data-request-approve="${id}">${escapeHtml(t('founder.attention.approve'))}</button>
            <button type="button" class="founder-attention__button" data-request-decline="${id}">${escapeHtml(t('founder.attention.decline'))}</button>
          </span>
        </div>`;
    });

    const hidden = state.requests.length - limit;
    if (hidden > 0) {
      rows.push(`
        <a class="founder-attention__item" href="#access-requests-container">
          <span class="founder-attention__icon" aria-hidden="true">${glyph('ellipsis')}</span>
          <span class="founder-attention__body">
            <strong>${escapeHtml(t('founder.attention.moreRequests', { count: hidden }))}</strong>
          </span>
          <span class="founder-attention__action">${escapeHtml(t('founder.attention.reviewAccess'))}</span>
        </a>`);
    }
    return rows;
  }

  function render(state, translate, { profiles, courses, reportNames, actions } = {}) {
    const t = typeof translate === 'function' ? translate : defaultTranslate;
    const total = state && state.total ? state.total : 0;
    const countLabel = total === 1 ? t('founder.attention.itemsOne') : t('founder.attention.items', { count: total });

    if (!state || total === 0) {
      return `
        <section class="portal-section founder-attention" aria-labelledby="founder-attention-title">
          <div class="founder-attention__head">
            <div>
              <p class="founder-attention__eyebrow">${escapeHtml(t('founder.attention.kicker'))}</p>
              <h2 id="founder-attention-title">${escapeHtml(t('founder.attention.title'))}</h2>
              <p class="founder-attention__hint">${escapeHtml(t('founder.attention.hint'))}</p>
            </div>
            <span class="founder-attention__pill founder-attention__pill--green">${escapeHtml(t('founder.attention.allClear'))}</span>
          </div>
          <p class="founder-attention__clear">${escapeHtml(t('founder.attention.allClearHint'))}</p>
        </section>`;
    }

    const rows = [];

    if (state.requests.length > 0) {
      if (actions && (typeof actions.approve === 'function' || typeof actions.decline === 'function')) {
        rows.push(...decisionRows(state, t, { profiles, courses, actions }));
      } else {
        const title = state.requests.length === 1
          ? t('founder.attention.accessTitleOne')
          : t('founder.attention.accessTitle', { count: state.requests.length });
        const names = namesFor(
          state.requests,
          3,
          request => `${studentName(profiles, request.student_id)} · ${courseName(courses, request.course_id)}`
        );
        rows.push(`
          <a class="founder-attention__item" href="#access-requests-container">
            <span class="founder-attention__icon" aria-hidden="true">${glyph('key')}</span>
            <span class="founder-attention__body">
              <strong>${escapeHtml(title)}</strong>
              <small>${escapeHtml(names)}</small>
            </span>
            <span class="founder-attention__action">${escapeHtml(t('founder.attention.reviewAccess'))}</span>
          </a>`);
      }
    }

    if (state.urgent.length > 0) {
      const title = state.urgent.length === 1
        ? t('founder.attention.urgentTitleOne')
        : t('founder.attention.urgentTitle', { count: state.urgent.length });
      const names = namesFor(state.urgent, 3, report => reportPair(report, reportNames));
      rows.push(`
        <a class="founder-attention__item founder-attention__item--urgent" href="#moderation-reports-section">
          <span class="founder-attention__icon" aria-hidden="true">${glyph('shield')}</span>
          <span class="founder-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="founder-attention__action">${escapeHtml(t('founder.attention.openQueue'))}</span>
        </a>`);
    }

    if (state.other.length > 0) {
      const title = state.other.length === 1
        ? t('founder.attention.openTitleOne')
        : t('founder.attention.openTitle', { count: state.other.length });
      const names = namesFor(state.other, 3, report => reportPair(report, reportNames));
      rows.push(`
        <a class="founder-attention__item" href="#moderation-reports-section">
          <span class="founder-attention__icon" aria-hidden="true">${glyph('shield')}</span>
          <span class="founder-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="founder-attention__action">${escapeHtml(t('founder.attention.openQueue'))}</span>
        </a>`);
    }

    return `
      <section class="portal-section founder-attention" aria-labelledby="founder-attention-title">
        <div class="founder-attention__head">
          <div>
            <p class="founder-attention__eyebrow">${escapeHtml(t('founder.attention.kicker'))}</p>
            <h2 id="founder-attention-title">${escapeHtml(t('founder.attention.title'))}</h2>
            <p class="founder-attention__hint">${escapeHtml(t('founder.attention.hint'))}</p>
          </div>
          <span class="founder-attention__pill founder-attention__pill--amber">${escapeHtml(countLabel)}</span>
        </div>
        <div class="founder-attention__list">${rows.join('')}</div>
      </section>`;
  }

  function mount({ container, requests, profiles, courses, reports, reportNames, now, translate, actions }) {
    if (!container) return;
    const state = computeFounderAttention({ requests, reports, now });
    container.innerHTML = render(state, translate || defaultTranslate, { profiles, courses, reportNames, actions });
    container.hidden = false;

    if (!actions || container.dataset.attentionWired === 'true') return;
    container.dataset.attentionWired = 'true';
    container.addEventListener('click', event => {
      const button = event.target.closest('[data-request-approve], [data-request-decline]');
      if (!button) return;
      event.preventDefault();
      const approve = button.hasAttribute('data-request-approve');
      const id = button.getAttribute(approve ? 'data-request-approve' : 'data-request-decline');
      const handler = approve ? actions.approve : actions.decline;
      if (id && typeof handler === 'function') handler(id);
    });
  }

  window.CosyFounderAttention = { computeFounderAttention, render, mount };
})();
