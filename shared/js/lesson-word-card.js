/**
 * COSYplatform - the word card a lesson opens when a learner taps a word.
 *
 * A wordlist row shows two things, the word and its meaning. Everything else a dictionary holds -
 * the other senses, the examples, the gender, the article - is one tap away and comes from COSYdictionary,
 * so the lesson never carries a second copy of the dictionary.
 *
 *   CosyWordCard.open({ word: 'tea', id: 'en:tea:noun' })
 *
 * The id is the `cosydictionary` attribute of the row; without it the word is looked up in the shipped
 * index (`shared/js/vocab-index.js`), and a word the dictionary does not hold says so.
 */
(function (global) {
  'use strict';

  var REPO = 'https://raw.githubusercontent.com/cosylanguages/COSYdictionary/main';
  var DATA = REPO + '/vocabulary';
  var SITE = 'https://cosylanguages.github.io/COSYdictionary/?q=';
  var files = {};

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function asList(value) {
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  }

  /** The level view of an entry, which is where definitions and examples live. */
  function view(entry, level) {
    if (!entry) return {};
    if (entry.levels && level && entry.levels[level]) return entry.levels[level];
    if (entry.view) return entry.view;
    var keys = entry.levels ? Object.keys(entry.levels) : [];
    return keys.length ? entry.levels[keys[0]] : entry;
  }

  function exampleText(item) {
    if (!item) return '';
    return typeof item === 'string' ? item : (item.sentence || item.text || '');
  }

  /** Everything the card prints, from one COSYdictionary entry. Pure, so it can be tested. */
  function model(entry, level) {
    if (!entry) return null;
    var v = view(entry, level);
    var senses = asList(v.definitions).length ? asList(v.definitions) : asList(entry.definitions);
    if (!senses.length && entry.definition) senses = [entry.definition];
    return {
      id: entry.id || '',
      word: entry.word || '',
      pos: entry.form || entry.pos || '',
      gender: entry.gender || v.gender || '',
      article: entry.article || v.article || '',
      plural: entry.plural_form || '',
      transcription: entry.transcription || '',
      senses: senses.filter(Boolean),
      examples: asList(v.examples).map(exampleText).filter(Boolean).slice(0, 3),
      level: entry.level || level || ''
    };
  }

  /** `en:tea:noun` -> { lang: 'en', file: 'a1/food_drink.json' } through the shipped index. */
  function locate(word, id) {
    var index = global.CosyVocabIndex || {};
    var key = String(word || '').toLowerCase();
    var rows = index[key] || [];
    if (id) {
      var exact = rows.filter(function (r) { return r.id === id; });
      if (exact.length) return exact[0];
    }
    if (rows.length) return rows[0];
    return null;
  }

  function fetchEntry(lang, file, id) {
    var key = lang + '/' + file;
    if (!files[key]) {
      files[key] = fetch(DATA + '/' + key).then(function (r) {
        if (!r.ok) throw new Error('COSYdictionary ' + r.status);
        return r.json();
      }).catch(function (error) {
        delete files[key];
        throw error;
      });
    }
    return files[key].then(function (payload) {
      var entries = payload.entries || payload.words || payload || [];
      if (!Array.isArray(entries)) entries = Object.values(entries);
      return entries.filter(function (e) { return e && e.id === id; })[0] || null;
    });
  }

  function cardHtml(data, word) {
    if (!data) {
      return '<div class="cosy-word-card__body"><p class="cosy-word-card__empty">' +
        esc(word) + ' is not in COSYdictionary yet.</p></div>';
    }
    var meta = [data.pos, data.gender, data.article ? 'article ' + data.article : '', data.plural ? 'pl. ' + data.plural : '']
      .filter(Boolean).join(' · ');
    return '<div class="cosy-word-card__body">' +
      '<p class="cosy-word-card__head"><strong>' + esc(data.word || word) + '</strong>' +
        (data.transcription ? ' <span class="cosy-word-card__ipa">/' + esc(data.transcription.replace(/^\/|\/$/g, '')) + '/</span>' : '') +
      '</p>' +
      (meta ? '<p class="cosy-word-card__meta">' + esc(meta) + '</p>' : '') +
      (data.senses.length ? '<ol class="cosy-word-card__senses">' + data.senses.map(function (s) {
        return '<li>' + esc(s) + '</li>';
      }).join('') + '</ol>' : '') +
      (data.examples.length ? '<ul class="cosy-word-card__examples">' + data.examples.map(function (e) {
        return '<li>' + esc(e) + '</li>';
      }).join('') + '</ul>' : '') +
      '<a class="cosy-word-card__link" href="' + esc(SITE + encodeURIComponent(data.word || word)) +
        '" target="_blank" rel="noopener">Open in COSYdictionary</a>' +
      '</div>';
  }

  function mount() {
    var host = document.getElementById('cosy-word-card');
    if (host) return host;
    host = document.createElement('div');
    host.id = 'cosy-word-card';
    host.className = 'cosy-word-card';
    host.setAttribute('hidden', '');
    host.innerHTML = '<div class="cosy-word-card__sheet" role="dialog" aria-modal="true" aria-labelledby="cosy-word-card-title">' +
      '<button type="button" class="cosy-word-card__close" aria-label="Close">×</button>' +
      '<h2 id="cosy-word-card-title" class="cosy-word-card__title"></h2>' +
      '<div class="cosy-word-card__content"></div></div>';
    document.body.appendChild(host);
    host.addEventListener('click', function (event) {
      if (event.target === host || event.target.closest('.cosy-word-card__close')) close();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !host.hasAttribute('hidden')) close();
    });
    return host;
  }

  function close() {
    var host = document.getElementById('cosy-word-card');
    if (host) host.setAttribute('hidden', '');
  }

  function open(options) {
    var word = (options && options.word) || '';
    var id = (options && options.id) || '';
    var host = mount();
    host.removeAttribute('hidden');
    host.querySelector('.cosy-word-card__title').textContent = word;
    var content = host.querySelector('.cosy-word-card__content');
    content.innerHTML = '<p class="cosy-word-card__empty">Loading…</p>';
    host.querySelector('.cosy-word-card__close').focus();

    var hit = locate(word, id);
    var entryId = id || (hit && hit.id) || '';
    if (!hit || !entryId) {
      content.innerHTML = cardHtml(null, word);
      return Promise.resolve(null);
    }
    var lang = String(entryId).split(':')[0] || 'en';
    return fetchEntry(lang, hit.file, entryId).then(function (entry) {
      var data = model(entry, '');
      content.innerHTML = cardHtml(data, word);
      return data;
    }).catch(function () {
      content.innerHTML = cardHtml(null, word);
      return null;
    });
  }

  global.CosyWordCard = { open: open, close: close, model: model, locate: locate, view: view };

  if (typeof document !== 'undefined') {
    document.addEventListener('click', function (event) {
      var button = event.target.closest('[data-word-card]');
      if (!button) return;
      event.preventDefault();
      open({ word: button.getAttribute('data-word-card'), id: button.getAttribute('data-word-card-id') || '' });
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
