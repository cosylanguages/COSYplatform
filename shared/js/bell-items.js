/**
 * The one vocabulary the bell speaks, for every role.
 *
 * Each workspace decides what is worth saying; this module decides how it is
 * said: a count becomes a translated singular or plural title, an empty count
 * produces nothing at all, and the list is ordered so the amber items — the
 * ones that need someone now — come first.
 */
(function () {
  'use strict';

  function defaultTranslate(key, params) {
    if (window.CosyI18n && typeof window.CosyI18n.t === 'function') {
      return window.CosyI18n.t(key, params);
    }
    return key;
  }

  function fill(text, params) {
    if (!params) return text;
    return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
  }

  function say(t, key, params) {
    const out = t(key, params);
    if (!out || out === key) return '';
    return fill(out, params);
  }

  // "1 submission to review" / "3 submissions to review", with the English
  // wording as the fallback when a locale has not caught up yet.
  function plural(t, key, count, params, fallback) {
    const one = count === 1;
    const text = say(t, key + (one ? '.one' : '.many'), params) ||
      fill((fallback && (one ? fallback.one : fallback.many)) || '', params);
    return text;
  }

  function item(options) {
    const opts = options || {};
    const count = Number(opts.count) || 0;
    if (!count && !opts.always) return null;
    const t = typeof opts.translate === 'function' ? opts.translate : defaultTranslate;
    const params = Object.assign({ count }, opts.params);
    const title = opts.title || plural(t, opts.key, count, params, opts.fallback);
    if (!title) return null;

    // The count travels with the item so the badge can total what is waiting.
    const out = { id: opts.id || opts.key || title, title, count };
    if (opts.view) out.view = opts.view;
    if (opts.href) out.href = opts.href;
    if (opts.tone) out.tone = opts.tone;
    const meta = opts.meta || (opts.metaKey ? say(t, opts.metaKey, params) : '');
    if (meta) out.meta = meta;
    return out;
  }

  // A pointer that names where to look without pretending something is due.
  function hint(options) {
    const opts = options || {};
    const t = typeof opts.translate === 'function' ? opts.translate : defaultTranslate;
    const title = opts.title || say(t, opts.key, opts.params);
    if (!title) return null;
    const out = { id: opts.id || opts.key || title, title, hint: true };
    if (opts.view) out.view = opts.view;
    if (opts.href) out.href = opts.href;
    const meta = opts.meta || (opts.metaKey ? say(t, opts.metaKey, opts.params) : '');
    if (meta) out.meta = meta;
    return out;
  }

  function normalise(items) {
    const seen = new Set();
    const list = [];
    (Array.isArray(items) ? items : []).forEach(entry => {
      if (!entry || !entry.title) return;
      const id = entry.id || entry.title;
      if (seen.has(id)) return;
      seen.add(id);
      list.push(entry);
    });
    const urgent = list.filter(entry => entry.tone === 'amber');
    return urgent.concat(list.filter(entry => entry.tone !== 'amber'));
  }

  function set(items) {
    if (!window.CosyShell || typeof window.CosyShell.setNotifications !== 'function') return [];
    const list = normalise(items);
    window.CosyShell.setNotifications(list);
    return list;
  }

  window.CosyBell = { plural, item, hint, normalise, set };
})();
