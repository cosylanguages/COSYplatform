/*
 * CosyShell: one sidebar + one view at a time, for teacher, student and founder.
 *
 * CosyShell.mount({
 *   root: document.getElementById('app-root'),
 *   role: 'teacher',                       // teacher | student | founder (sets the accent colour)
 *   user: { name: 'Damir', label: 'Teacher', labelKey: 'shell.role.teacher',
 *           meta: 'damir@example.com',      // optional muted line under the role
 *           badge: 'Main teacher', badgeKey: 'teacher.mainTeacherBadge' },
 *   switcher: '<div id="founder-mode-switcher"></div>',   // optional; mount after CosyShell.mount
 *   footer: [
 *     { label: 'My profile', key: 'shell.nav.profile', icon: 'user', href: 'profile.html?mode=teacher' },
 *     { label: 'Log out', key: 'common.logout', icon: 'logout', action: 'logout' }
 *   ],
 *   defaultView: 'home',
 *   viewTitles: true,                       // add an <h1> with the nav label to every view
 *                                           // an object like { home: false } skips the named views
 *   brand: false,                           // hide the logo when the page already has a header
 *   notifications: { items: [] },           // optional bell; pages update it with CosyShell.setNotifications()
 *                                           // an item may be { title, meta, view|href, tone, hint }
 *   translate: (key) => text,              // optional; defaults to CosyI18n.t when the page loads it
 *   nav: [
 *     { id: 'home', label: 'Home', key: 'shell.nav.home', icon: 'home' },   // key is optional; label is the English fallback
 *     { id: 'review', label: 'Work to review', icon: 'check', badge: 0, badgeId: 'sidebar-review-count' },
 *     { group: 'Extras' },
 *     { id: 'studio', label: 'Lesson Studio', icon: 'pen', href: 'lesson-studio.html' }
 *   ],
 *   views: {
 *     home:   (el, ctx) => { el.innerHTML = '...'; },        // render only this view
 *     review: async (el, ctx) => { el.innerHTML = '...'; await loadTeacherSubmissions(); }
 *   }
 * });
 *
 * A view may return a function; it is called when the person leaves that view.
 * Only the active view exists in the DOM, so loaders never look for missing elements.
 * The URL is ?view=<id>, which keeps links shareable and the Back button working.
 */
(function () {
  'use strict';
  var ICONS = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',
    users: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 8a3 3 0 010 6M21 20c0-2-1.5-3.5-3-4',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', check: 'M5 12l5 5 9-10',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    key: 'M14 10a4 4 0 11-3 6.5L4 17v3H2v-3l7-7M16 8h.01', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    pen: 'M4 20l4-1L20 7l-3-3L5 16z', link: 'M10 14a4 4 0 005.6 0l3-3a4 4 0 00-5.6-5.6l-1 1M14 10a4 4 0 00-5.6 0l-3 3a4 4 0 005.6 5.6l1-1',
    live: 'M5 12a7 7 0 0114 0M8.5 12a3.5 3.5 0 017 0M12 12h.01M3 20h18',
    help: 'M12 17h.01M9.5 9a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 22a10 10 0 100-20 10 10 0 000 20z',
    globe: 'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20',
    flame: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    logout: 'M9 4H5v16h4M15 8l4 4-4 4M19 12H9',
    bell: 'M12 3a5 5 0 00-5 5v4l-2 4h14l-2-4V8a5 5 0 00-5-5zM9.5 19a2.5 2.5 0 005 0',
    send: 'M3 11l18-8-8 18-2-7-8-3z'
  };
  var state = null, cleanup = null, listening = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.grid) + '"/></svg>';
  }
  // Labels come from the page's translator when it knows the key, and from the English label otherwise.
  function translator(cfg) {
    if (typeof cfg.translate === 'function') return cfg.translate;
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return function (key) { return window.CosyI18n.t(key); };
    }
    return null;
  }
  function say(cfg, key, fallback) {
    var t = translator(cfg);
    if (!key || !t) return fallback;
    try {
      var out = t(key);
      return out && out !== key ? out : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function i18nAttr(key) {
    return key ? ' data-i18n="' + esc(key) + '"' : '';
  }
  function viewFromUrl(cfg) {
    var id = new URLSearchParams(location.search).get('view');
    return id && cfg.views[id] ? id : cfg.defaultView;
  }
  function navHtml(cfg, active) {
    return cfg.nav.map(function (n) {
      if (n.group) return '<h6' + i18nAttr(n.key) + '>' + esc(say(cfg, n.key, n.group)) + '</h6>';
      var ext = !!n.href, href = ext ? n.href : '?view=' + encodeURIComponent(n.id);
      var cur = !ext && n.id === active ? ' aria-current="page"' : '';
      var blank = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
      var badge = '<span class="cosy-shell__badge"' + (n.badgeId ? ' id="' + esc(n.badgeId) + '"' : '') + ' data-badge="' + esc(n.id) + '"' + (n.badge ? '' : ' hidden') + '>' + esc(n.badge || 0) + '</span>';
      return '<a href="' + esc(href) + '"' + (ext ? '' : ' data-view="' + esc(n.id) + '"') + cur + blank + '>' +
        icon(n.icon) + '<span' + i18nAttr(n.key) + '>' + esc(say(cfg, n.key, n.label)) + '</span>' + badge + '</a>';
    }).join('');
  }
  function footHtml(cfg) {
    return (cfg.footer || []).map(function (n) {
      var label = '<span' + i18nAttr(n.key) + '>' + esc(say(cfg, n.key, n.label)) + '</span>';
      if (n.action === 'logout') {
        return '<button type="button" class="cosy-shell__foot-item" data-shell-action="logout">' +
          icon(n.icon || 'logout') + label + '</button>';
      }
      var href = n.href || '#';
      var blank = /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '';
      return '<a class="cosy-shell__foot-item" href="' + esc(href) + '"' + blank + '>' + icon(n.icon) + label + '</a>';
    }).join('');
  }
  function bellHtml(cfg) {
    if (!cfg.notifications) return '';
    var label = say(cfg, 'shell.bell.label', 'Notifications');
    return '<div class="cosy-shell__top">' +
      (cfg.brand === false ? '' : '<a class="cosy-shell__brand" href="index.html"><strong>COSYlanguages</strong></a>') +
      '<button type="button" class="cosy-shell__bell" id="cosy-shell-bell" aria-expanded="false" aria-controls="cosy-shell-bell-panel"' +
      ' aria-label="' + esc(label) + '" data-i18n-aria="shell.bell.label">' + icon('bell') +
      '<span class="cosy-shell__bell-count" id="cosy-shell-bell-count" hidden>0</span></button>' +
      '</div>' +
      '<div class="cosy-shell__bell-panel" id="cosy-shell-bell-panel" role="dialog" aria-label="' + esc(say(cfg, 'shell.bell.title', 'Waiting for you')) + '" hidden>' +
      '<p class="cosy-shell__bell-head"' + i18nAttr('shell.bell.title') + '>' + esc(say(cfg, 'shell.bell.title', 'Waiting for you')) + '</p>' +
      '<div class="cosy-shell__bell-list" id="cosy-shell-bell-list"></div></div>';
  }
  function bellListHtml(cfg) {
    var items = (cfg.notifications && cfg.notifications.items) || [];
    if (!items.length) {
      return '<p class="cosy-shell__bell-empty"' + i18nAttr('shell.bell.empty') + '>' + esc(say(cfg, 'shell.bell.empty', 'Nothing needs you right now.')) + '</p>';
    }
    return items.map(function (n) {
      var hasView = !!(n.view && cfg.views && cfg.views[n.view]);
      var href = n.href || (hasView ? '?view=' + encodeURIComponent(n.view) : '#');
      var attrs = (hasView ? ' data-bell-view="' + esc(n.view) + '"' : '') +
        (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '');
      return '<a class="cosy-shell__bell-item' + (n.tone ? ' is-' + esc(n.tone) : '') + '" href="' + esc(href) + '"' + attrs + '>' +
        '<strong>' + esc(n.title) + '</strong>' + (n.meta ? '<small>' + esc(n.meta) + '</small>' : '') + '</a>';
    }).join('');
  }
  function renderBell() {
    if (!state || !state.notifications) return;
    var items = state.notifications.items || [];
    // A hint points at the view that can count, so it is listed but never counted.
    // Items that stand for several things ("3 homework due") count as all of them.
    var pending = items.reduce(function (sum, n) {
      if (n.hint) return sum;
      var many = Number(n.count);
      return sum + (many > 0 ? many : 1);
    }, 0);
    var count = state.root.querySelector('#cosy-shell-bell-count');
    if (count) { count.textContent = String(pending); count.hidden = !pending; }
    var list = state.root.querySelector('#cosy-shell-bell-list');
    if (list) list.innerHTML = bellListHtml(state);
  }
  function closeBell() {
    if (!state) return;
    var panel = state.root.querySelector('#cosy-shell-bell-panel');
    var button = state.root.querySelector('#cosy-shell-bell');
    if (panel) panel.hidden = true;
    if (button) button.setAttribute('aria-expanded', 'false');
  }
  function bindBell(cfg) {
    var button = cfg.root.querySelector('#cosy-shell-bell');
    var panel = cfg.root.querySelector('#cosy-shell-bell-panel');
    if (!button || !panel) return;
    button.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    });
    panel.addEventListener('click', function (e) {
      var link = e.target.closest('[data-bell-view]');
      if (!link) return;
      e.preventDefault();
      closeBell();
      show(link.dataset.bellView, true);
    });
    document.addEventListener('click', function (e) {
      if (panel.hidden) return;
      if (panel.contains(e.target) || button.contains(e.target)) return;
      closeBell();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || panel.hidden) return;
      closeBell();
      button.focus();
    });
  }
  function frame(cfg) {
    var u = cfg.user || {}, initial = esc((u.name || '?').trim().charAt(0).toUpperCase());
    cfg.root.classList.add('cosy-shell');
    cfg.root.dataset.role = cfg.role || 'teacher';
    cfg.root.innerHTML =
      '<aside class="cosy-shell__side" aria-label="' + esc(say(cfg, 'shell.aria.workspace', 'Workspace navigation')) + '">' +
      (cfg.notifications ? bellHtml(cfg) : (cfg.brand === false ? '' : '<a class="cosy-shell__brand" href="index.html"><strong>COSYlanguages</strong></a>')) +
      '<div class="cosy-shell__user"><span class="cosy-shell__avatar">' + initial + '</span><span class="cosy-shell__who">' +
      '<strong>' + esc(u.name) + '</strong><small' + i18nAttr(u.labelKey) + '>' + esc(say(cfg, u.labelKey, u.label)) + '</small>' +
      (u.meta ? '<small class="cosy-shell__meta" data-i18n-skip>' + esc(u.meta) + '</small>' : '') +
      (u.badge ? '<span class="cosy-shell__pill"' + i18nAttr(u.badgeKey) + '>' + esc(say(cfg, u.badgeKey, u.badge)) + '</span>' : '') +
      '</span></div>' +
      (cfg.switcher ? '<div class="cosy-shell__switch" id="cosy-shell-switch">' + cfg.switcher + '</div>' : '') +
      '<nav class="cosy-shell__nav" id="cosy-shell-nav" aria-label="' + esc(say(cfg, 'shell.aria.sections', 'Sections')) + '"></nav>' +
      '<div class="cosy-shell__foot" id="cosy-shell-foot">' + footHtml(cfg) + '</div></aside>' +
      '<main class="cosy-shell__main" id="cosy-shell-view" tabindex="-1"></main>';
    cfg.root.querySelector('#cosy-shell-nav').addEventListener('click', function (e) {
      var a = e.target.closest('a[data-view]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      show(a.dataset.view, true);
    });
    var foot = cfg.root.querySelector('#cosy-shell-foot');
    if (foot) foot.addEventListener('click', function (e) {
      if (!e.target.closest('[data-shell-action="logout"]')) return;
      e.preventDefault();
      if (window.CosyAuth && typeof window.CosyAuth.logout === 'function') window.CosyAuth.logout();
    });
    bindBell(cfg);
    renderBell();
  }
  async function show(id, push) {
    var cfg = state;
    if (!cfg.views[id]) id = cfg.defaultView;
    closeBell();
    if (push) history.pushState({ view: id }, '', '?view=' + encodeURIComponent(id));
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.warn('[shell] cleanup', e); } }
    cleanup = null;
    var navEl = cfg.root.querySelector('#cosy-shell-nav');
    if (!navEl.children.length) {
      navEl.innerHTML = navHtml(cfg, id);
    } else {
      navEl.querySelectorAll('a[data-view]').forEach(function (a) {
        if (a.dataset.view === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    var el = cfg.root.querySelector('#cosy-shell-view');
    el.innerHTML = '';
    var item = cfg.nav.filter(function (n) { return n.id === id; })[0];
    var itemLabel = item ? say(cfg, item.key, item.label) : '';
    document.title = (item ? itemLabel + ' | ' : '') + 'COSY';
    var wantsTitle = cfg.viewTitles === true ||
      (cfg.viewTitles && typeof cfg.viewTitles === 'object' && cfg.viewTitles[id] !== false);
    if (wantsTitle && item) {
      var h = document.createElement('h1');
      h.className = 'cosy-shell__title';
      h.textContent = itemLabel;
      el.appendChild(h);
    }
    try {
      cleanup = await cfg.views[id](el, { view: id, go: function (v) { show(v, true); }, setBadge: setBadge });
    } catch (err) {
      console.error('[shell] view failed', id, err);
      el.innerHTML = '<div class="cosy-shell__error" role="alert"><strong>' + esc(say(cfg, 'shell.loadError', 'This page could not load.')) + '</strong><p>' + esc(err && err.message) + '</p></div>';
    }
    if (push) { el.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  }
  function setBadge(id, n) {
    var b = state && state.root.querySelector('[data-badge="' + id + '"]');
    if (!b) return;
    b.textContent = n; b.hidden = !n;
    state.nav.forEach(function (x) { if (x.id === id) x.badge = n; });
  }
  function mount(cfg) {
    state = cfg;
    frame(cfg);
    if (!listening) {
      listening = true;
      window.addEventListener('popstate', function () { show(viewFromUrl(state), false); });
    }
    return show(viewFromUrl(cfg), false);
  }
  function setNotifications(items) {
    if (!state || !state.notifications) return;
    state.notifications.items = Array.isArray(items) ? items : [];
    renderBell();
  }
  window.CosyShell = { mount: mount, go: function (v) { show(v, true); }, setBadge: setBadge, setNotifications: setNotifications };
})();
