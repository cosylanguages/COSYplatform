/**
 * A language is named in its own language, never translated.
 *
 * `Français`, not "French" on an English page and "Francés" on a Spanish one: a learner who
 * studies Italian should meet `Italiano` in the catalog, on the course card and in the studio's
 * picker, because that is the word the language calls itself and the word the course is titled in.
 * One table, so the five surfaces that show a language name cannot drift apart.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && !root.CosyLanguageNames) root.CosyLanguageNames = api;
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  var NATIVE = {
    en: 'English', fr: 'Français', it: 'Italiano', ru: 'Русский', el: 'Ελληνικά',
    es: 'Español', de: 'Deutsch', pt: 'Português', ba: 'Башҡортса', br: 'Brezhoneg',
    cv: 'Чӑвашла', hy: 'Հայերեն', ka: 'ქართული', tt: 'Татарча'
  };

  function native(code) {
    var key = String(code || '').trim().toLowerCase();
    return NATIVE[key] || key.toUpperCase();
  }

  function code(name) {
    var wanted = String(name || '').trim().toLowerCase();
    for (var key in NATIVE) if (NATIVE[key].toLowerCase() === wanted) return key;
    return wanted.length === 2 ? wanted : '';
  }

  return { NATIVE: NATIVE, native: native, code: code, label: native };
}));
