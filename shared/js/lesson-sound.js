/**
 * Lesson answer sounds.
 *
 * The practice app (COSYpractice) rewards a correct answer with a recorded voice reaction and a
 * two-note tone; the lessons reuse the same recordings and keep the tones as the fallback for the
 * languages that have no recordings yet (it, ru, el). Both the voice and the tone vary on every
 * play, so a run of right answers never sounds like a stuck record.
 */
(function (root) {
  'use strict';

  var VOICES = {
    fr: {
      correct: ['bien-sur.ogg', 'ouioui.ogg', 'ouais.ogg'],
      wrong: ['mais-non-ca-va-pas.ogg', 'mais-pourquoi.ogg']
    },
    en: {
      correct: ['yes.ogg', 'of-course.ogg'],
      wrong: ['no.ogg', 'why.ogg', 'oh-really.ogg']
    }
  };

  // Three shapes per kind: same musical idea, different pitch, so repetition is not a jingle.
  var TONES = {
    correct: [[523.25, 659.25], [587.33, 783.99], [659.25, 880.0]],
    wrong: [[196.0, 146.83], [185.0, 138.81], [174.61, 130.81]],
    complete: [
      [523.25, 659.25, 783.99, 1046.5],
      [587.33, 739.99, 880.0, 1174.66],
      [493.88, 622.25, 739.99, 987.77]
    ]
  };

  var STORAGE_KEY = 'cosy-lesson-sound';
  var MIN_GAP_MS = 220;

  var state = {
    enabled: true,
    language: 'en',
    base: '',
    lastVoice: '',
    lastTone: -1,
    lastPlayed: 0
  };

  function pick(list, last) {
    if (!list || !list.length) return '';
    if (list.length === 1) return list[0];
    var pool = list.filter(function (item) { return item !== last; });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function pickReaction(kind, language, last) {
    var set = VOICES[String(language || '').toLowerCase()];
    if (!set || !set[kind]) return '';
    return pick(set[kind], last);
  }

  function pickTone(kind, lastIndex) {
    var shapes = TONES[kind];
    if (!shapes) return null;
    var next = (lastIndex + 1 + Math.floor(Math.random() * (shapes.length - 1))) % shapes.length;
    return { index: next, notes: shapes[next] };
  }

  function storedPreference() {
    try {
      return root.localStorage ? root.localStorage.getItem(STORAGE_KEY) : null;
    } catch (e) {
      return null;
    }
  }

  function persistPreference(value) {
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, value);
    } catch (e) { /* private mode: the choice just does not survive the page */ }
  }

  function teacherMode() {
    return !!(root.document && root.document.documentElement.classList.contains('cosy-teacher'));
  }

  function setEnabled(value) {
    state.enabled = !!value;
    persistPreference(state.enabled ? 'on' : 'off');
    return state.enabled;
  }

  function isEnabled() { return state.enabled; }

  function toggle() { return setEnabled(!state.enabled); }

  function setLanguage(code) {
    state.language = String(code || 'en').toLowerCase();
    return state.language;
  }

  function setBase(path) {
    if (!path) return state.base;
    state.base = path.replace(/\/?$/, '/');
    return state.base;
  }

  function baseFromScript() {
    var doc = root.document;
    if (!doc) return '';
    var script = doc.currentScript || doc.querySelector('script[src*="lesson-sound"]');
    if (!script || !script.src) return '';
    // shared/js/lesson-sound.js sits beside shared/audio; a flat copy (preview, CDN bundle) sits
    // beside its own audio folder, so only a trailing js/ is dropped.
    var dir = script.src.replace(/[^/]*$/, '');
    if (/\/js\/$/.test(dir)) dir = dir.replace(/js\/$/, '');
    return dir + 'audio/reactions/';
  }

  function playVoice(kind) {
    var file = pickReaction(kind, state.language, state.lastVoice);
    if (!file) return false;
    var AudioCtor = root.Audio;
    if (!AudioCtor) return false;
    state.lastVoice = file;
    try {
      var audio = new AudioCtor(state.base + file);
      audio.volume = 0.55;
      var played = audio.play();
      if (played && typeof played.catch === 'function') played.catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  function playTone(kind) {
    var AudioContextCtor = root.AudioContext || root.webkitAudioContext;
    if (!AudioContextCtor) return false;
    var shape = pickTone(kind, state.lastTone);
    if (!shape) return false;
    state.lastTone = shape.index;
    var ctx;
    try {
      ctx = new AudioContextCtor();
    } catch (e) {
      return false;
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(function () {});
    var start = ctx.currentTime;
    var step = kind === 'complete' ? 0.08 : 0.08;
    shape.notes.forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = kind === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start + i * step);
      gain.gain.setValueAtTime(0.12, start + i * step);
      gain.gain.exponentialRampToValueAtTime(0.01, start + i * step + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + i * step);
      osc.stop(start + i * step + 0.4);
    });
    setTimeout(function () { try { ctx.close(); } catch (e) {} }, 900);
    return true;
  }

  function play(kind, options) {
    options = options || {};
    if (!state.enabled) return false;
    if (!options.force && teacherMode()) return false;
    var now = Date.now();
    if (now - state.lastPlayed < MIN_GAP_MS) return false;
    state.lastPlayed = now;
    if (kind === 'complete') return playTone('complete');
    var voiced = playVoice(kind);
    return voiced || playTone(kind);
  }

  function optionIsCorrect(option) {
    return !!(option && option.getAttribute('data-correct') === '1');
  }

  function panelOf(node) {
    if (!node || !node.closest) return null;
    return node.closest('.cosy-test, .quiz-panel, .ccq-panel') ||
      node.closest('.slide-card, section, .ls-body') || null;
  }

  /** True when every radio group in the panel is answered and every answer is the right one. */
  function panelComplete(panel) {
    if (!panel || !panel.querySelectorAll) return false;
    var options = panel.querySelectorAll('.cosy-test-option');
    var groups = {};
    for (var i = 0; i < options.length; i++) {
      var input = options[i].querySelector('input');
      if (!input) continue;
      var name = input.name || 'solo';
      if (!groups[name]) groups[name] = null;
      if (input.checked) groups[name] = options[i];
    }
    var names = Object.keys(groups);
    if (names.length < 2) return false;
    return names.every(function (key) { return optionIsCorrect(groups[key]); });
  }

  function onOptionChange(event) {
    var input = event.target;
    if (!input || input.type !== 'radio') return;
    var option = input.closest ? input.closest('.cosy-test-option') : null;
    if (!option) return;
    if (panelComplete(panelOf(option))) {
      play('complete');
      return;
    }
    play(optionIsCorrect(option) ? 'correct' : 'wrong');
  }

  function init(options) {
    options = options || {};
    state.enabled = storedPreference() !== 'off';
    setBase(options.base || baseFromScript());
    setLanguage(options.language || (root.document && root.document.documentElement.lang) || 'en');
    if (options.bind !== false && root.document) {
      root.document.addEventListener('change', onOptionChange, true);
    }
    return api;
  }

  var api = {
    init: init,
    play: play,
    toggle: toggle,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    setLanguage: setLanguage,
    setBase: setBase,
    pickReaction: pickReaction,
    pickTone: pickTone,
    panelComplete: panelComplete,
    _state: state
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CosyLessonSound = api;
})(typeof window !== 'undefined' ? window : globalThis);
