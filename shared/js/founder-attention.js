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

  function render(state, translate, { profiles, courses, reportNames } = {}) {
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
          <span class="founder-attention__icon" aria-hidden="true">🔑</span>
          <span class="founder-attention__body">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(names)}</small>
          </span>
          <span class="founder-attention__action">${escapeHtml(t('founder.attention.reviewAccess'))}</span>
        </a>`);
    }

    if (state.urgent.length > 0) {
      const title = state.urgent.length === 1
        ? t('founder.attention.urgentTitleOne')
        : t('founder.attention.urgentTitle', { count: state.urgent.length });
      const names = namesFor(state.urgent, 3, report => reportPair(report, reportNames));
      rows.push(`
        <a class="founder-attention__item founder-attention__item--urgent" href="#moderation-reports-section">
          <span class="founder-attention__icon" aria-hidden="true">🛡️</span>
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
          <span class="founder-attention__icon" aria-hidden="true">📝</span>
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

  function mount({ container, requests, profiles, courses, reports, reportNames, now, translate }) {
    if (!container) return;
    const state = computeFounderAttention({ requests, reports, now });
    container.innerHTML = render(state, translate || defaultTranslate, { profiles, courses, reportNames });
    container.hidden = false;
  }

  window.CosyFounderAttention = { computeFounderAttention, render, mount };
})();
