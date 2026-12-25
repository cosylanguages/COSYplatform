/**
 * CosyLessonVocab — sends words from a lesson wordlist to the learner's own vocabulary.
 *
 * A lesson wordlist carries the COSYdictionary id, a definition and an example; the profile's
 * vocabulary workspace reads the same shape ({id, term, meaning, example, pos, source}).
 * Signed-in learners get the words in `vocabulary_lists`; everyone else keeps them on the
 * device under `cosy_vocab_words:<lang>` so the button still works before sign-in.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.CosyLessonVocab = factory(root);
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function (root) {
  'use strict';

  var LS_PREFIX = 'cosy_vocab_words:';

  function clean(value, max) {
    return String(value == null ? '' : value).trim().slice(0, max || 400);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /**
   * The muted "= hi, hey" line under a headword. Register variants are listed too
   * (привет = здравствуйте), so the card shows the pair a beginner will hear.
   */
  function synonymLine(value) {
    var seen = {};
    var words = String(value == null ? '' : value).split(',')
      .map(function (word) { return clean(word, 40); })
      .filter(function (word) {
        var key = word.toLowerCase();
        if (!word || seen[key]) return false;
        seen[key] = 1;
        return true;
      })
      .slice(0, 3);
    if (!words.length) return '';
    return '<div class="cosy-vocab-item__syn">= ' + words.map(escapeHtml).join(', ') + '</div>';
  }

  function normalise(word) {
    if (!word) return null;
    var term = clean(word.term || word.word, 120);
    if (!term) return null;
    return {
      id: clean(word.id, 160),
      term: term,
      meaning: clean(word.meaning || word.definition, 400),
      example: clean(word.example, 400),
      pos: clean(word.pos, 40),
      source: clean(word.source, 200)
    };
  }

  function keysOf(word) {
    var keys = [];
    var id = String((word && word.id) || '').toLowerCase().trim();
    var term = String((word && (word.term || word.word)) || '').toLowerCase().trim();
    if (id) keys.push('id:' + id);
    if (term) keys.push('term:' + term);
    return keys;
  }

  /** Merge incoming words into an existing list; existing entries win, order is preserved. */
  function mergeWords(existing, incoming) {
    var out = Array.isArray(existing) ? existing.slice() : [];
    var seen = {};
    function remember(word) { keysOf(word).forEach(function (key) { seen[key] = true; }); }
    out.forEach(remember);
    (Array.isArray(incoming) ? incoming : []).forEach(function (raw) {
      var word = normalise(raw);
      if (!word) return;
      var keys = keysOf(word);
      if (keys.some(function (key) { return seen[key]; })) return;
      remember(word);
      out.push(word);
    });
    return out;
  }

  function localKey(language) { return LS_PREFIX + String(language || 'en').toLowerCase(); }

  function readLocal(language) {
    try {
      var raw = root.localStorage && root.localStorage.getItem(localKey(language));
      return raw ? JSON.parse(raw) : [];
    } catch (err) { return []; }
  }

  function writeLocal(language, words) {
    try {
      if (root.localStorage) root.localStorage.setItem(localKey(language), JSON.stringify(words));
      return true;
    } catch (err) { return false; }
  }

  function client() {
    return root.CosyAuth && root.CosyAuth.client ? root.CosyAuth.client : null;
  }

  async function signedInUser(supabase) {
    if (!supabase || !supabase.auth || typeof supabase.auth.getUser !== 'function') return null;
    try {
      var result = await supabase.auth.getUser();
      return result && result.data ? result.data.user : null;
    } catch (err) { return null; }
  }

  async function addToCloud(supabase, user, language, words) {
    var listQuery = await supabase
      .from('vocabulary_lists')
      .select('id, words')
      .eq('student_id', user.id)
      .eq('language', language)
      .order('updated_at', { ascending: false })
      .limit(1);
    if (listQuery.error) throw listQuery.error;
    var list = (listQuery.data || [])[0];

    if (!list) {
      var created = await supabase.from('vocabulary_lists').insert({
        student_id: user.id,
        title: 'My words · ' + language.toUpperCase(),
        language: language,
        words: words
      }).select('id, words').single();
      if (created.error) throw created.error;
      return { added: words.length, listId: created.data.id };
    }

    var merged = mergeWords(list.words, words);
    var added = merged.length - (Array.isArray(list.words) ? list.words.length : 0);
    if (added > 0) {
      var updated = await supabase.from('vocabulary_lists')
        .update({ words: merged })
        .eq('id', list.id);
      if (updated.error) throw updated.error;
    }
    return { added: added, listId: list.id };
  }

  /**
   * Save words for a learner. Returns {added, where, listId?} where `where` is 'cloud' or 'device'.
   * Never throws: the button reports a failure message instead of breaking the lesson.
   */
  async function addWords(words, options) {
    var opts = options || {};
    var language = String(opts.language || 'en').toLowerCase();
    var incoming = (Array.isArray(words) ? words : []).map(normalise).filter(Boolean);
    if (!incoming.length) return { added: 0, where: 'none' };

    var supabase = client();
    var user = await signedInUser(supabase);
    if (supabase && user) {
      try {
        var cloud = await addToCloud(supabase, user, language, incoming);
        return { added: cloud.added, where: 'cloud', listId: cloud.listId };
      } catch (err) {
        // Fall through to the device copy so the learner keeps the words.
      }
    }

    var before = readLocal(language);
    var merged = mergeWords(before, incoming);
    writeLocal(language, merged);
    return { added: merged.length - before.length, where: 'device' };
  }

  /** Words kept on this device for a language (used by the profile page before sign-in). */
  function localWords(language) { return readLocal(language); }

  function payloadOf(item) {
    try { return JSON.parse(item.getAttribute('data-word') || '{}'); } catch (err) { return null; }
  }

  /**
   * Save the words behind one wordlist button. `data-scope="all"` takes the whole list,
   * anything else takes the single item that holds the button.
   */
  async function addFromButton(button) {
    var box = button && button.closest ? button.closest('.cosy-vocab') : null;
    if (!box) return null;
    var status = box.querySelector('.cosy-vocab__status');
    var scope = button.getAttribute('data-scope');
    var words = Array.prototype.slice.call(box.querySelectorAll('.cosy-vocab-item'))
      .filter(function (item) { return scope === 'all' || item.contains(button); })
      .map(payloadOf)
      .filter(Boolean);
    if (!words.length) return null;
    button.disabled = true;
    if (status) status.textContent = 'Saving…';
    var result = await addWords(words, { language: box.getAttribute('data-language') || 'en' });
    button.disabled = false;
    button.setAttribute('data-saved', '1');
    if (status) {
      var where = result.where === 'cloud' ? 'your vocabulary list' : 'this device';
      status.textContent = result.added > 0
        ? result.added + (result.added === 1 ? ' word added to ' : ' words added to ') + where + '.'
        : 'These words are already in your vocabulary.';
    }
    return result;
  }

  // Wordlists rendered without an inline handler (the classroom) are served by one delegated listener.
  var delegated = false;
  function delegate() {
    if (delegated || typeof document === 'undefined' || !document.addEventListener) return;
    delegated = true;
    document.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('.add-vocab-btn') : null;
      if (!button || button.hasAttribute('onclick')) return;
      event.preventDefault();
      addFromButton(button);
    }, false);
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', delegate);
    else delegate();
  }

  return {
    addWords: addWords,
    addFromButton: addFromButton,
    localWords: localWords,
    mergeWords: mergeWords,
    normalise: normalise,
    synonymLine: synonymLine
  };
}));
