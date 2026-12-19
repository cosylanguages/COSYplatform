/**
 * CosyCourseCatalog — language-first course catalogue.
 *
 * One language at a time, then a column per course family (General, Speaking, Exam, Travelling,
 * Relocation, Professional, Grammar, Pronunciation, Discussion) with one row per level. The
 * dashboard and the classroom modal both mount this, so the two catalogues cannot drift.
 *
 * UMD like lesson-match.js so the grouping logic can be unit-tested in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CosyCourseCatalog = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANGUAGES = [
    { code: 'en', name: 'English', native: 'English', flag: '🇬🇧' },
    { code: 'fr', name: 'French', native: 'Français', flag: '🇫🇷' },
    { code: 'ru', name: 'Russian', native: 'Русский', flag: '🇷🇺' },
    { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸' },
    { code: 'el', name: 'Greek', native: 'Ελληνικά', flag: '🇬🇷' },
    { code: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪' },
    { code: 'it', name: 'Italian', native: 'Italiano', flag: '🇮🇹' },
    { code: 'pt', name: 'Portuguese', native: 'Português', flag: '🇵🇹' },
    { code: 'ba', name: 'Bashkir', native: 'Башҡортса', flag: '🌐' },
    { code: 'br', name: 'Breton', native: 'Brezhoneg', flag: '🌐' },
    { code: 'hy', name: 'Armenian', native: 'Հայերեն', flag: '🌐' },
    { code: 'ka', name: 'Georgian', native: 'ქართული', flag: '🌐' },
    { code: 'tt', name: 'Tatar', native: 'Татарча', flag: '🌐' }
  ];

  // Manifest track -> column. Order is the order the columns appear in.
  var FAMILIES = [
    { key: 'General', tracks: ['general'], label: 'General' },
    { key: 'Speaking', tracks: ['spoken'], label: 'Speaking' },
    { key: 'Exam', tracks: ['exam'], label: 'Exam' },
    { key: 'Travelling', tracks: ['travelling'], label: 'Travelling' },
    { key: 'Relocation', tracks: ['relocation'], label: 'Relocation' },
    { key: 'Professional', tracks: ['professional'], label: 'Professional' },
    { key: 'Grammar', tracks: ['grammar'], label: 'Grammar' },
    { key: 'Pronunciation', tracks: ['pronunciation'], label: 'Pronunciation' },
    { key: 'Discussion', tracks: ['discussion'], label: 'Discussion' }
  ];

  var LEVEL_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

  var LABELS = {
    en: { search: 'Search a course…', empty: 'No course in this language yet.', soon: 'Soon', courses: '{n} courses', course: '{n} course' },
    fr: { search: 'Chercher un cours…', empty: 'Aucun cours dans cette langue.', soon: 'Bientôt', courses: '{n} cours', course: '{n} cours' },
    it: { search: 'Cerca un corso…', empty: 'Nessun corso in questa lingua.', soon: 'Presto', courses: '{n} corsi', course: '{n} corso' },
    ru: { search: 'Найти курс…', empty: 'Курсов на этом языке пока нет.', soon: 'Скоро', courses: '{n} курсов', course: '{n} курс' },
    el: { search: 'Αναζήτηση μαθήματος…', empty: 'Δεν υπάρχει μάθημα σε αυτή τη γλώσσα.', soon: 'Σύντομα', courses: '{n} μαθήματα', course: '{n} μάθημα' }
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function trackOf(course) {
    return String(course.track || 'General').toLowerCase();
  }

  function familyOf(course) {
    var track = trackOf(course);
    for (var i = 0; i < FAMILIES.length; i++) {
      if (FAMILIES[i].tracks.indexOf(track) !== -1) return FAMILIES[i].key;
    }
    return 'Other';
  }

  function levelRank(level) {
    var index = LEVEL_ORDER.indexOf(String(level || '').toLowerCase());
    return index === -1 ? LEVEL_ORDER.length : index;
  }

  /**
   * Groups one language into ordered families and ordered levels.
   * Returns [{ key, label, rows: [course] }] with empty families dropped.
   */
  function group(courses, lang) {
    var wanted = String(lang || '').toLowerCase();
    var byFamily = {};
    (courses || []).forEach(function (course) {
      if (String(course.lang || '').toLowerCase() !== wanted) return;
      var key = familyOf(course);
      (byFamily[key] = byFamily[key] || []).push(course);
    });

    var families = FAMILIES.concat([{ key: 'Other', label: 'Other' }]);
    return families.map(function (family) {
      var rows = (byFamily[family.key] || []).slice().sort(function (a, b) {
        var delta = levelRank(a.level) - levelRank(b.level);
        if (delta !== 0) return delta;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
      return { key: family.key, label: family.label, rows: rows };
    }).filter(function (family) { return family.rows.length > 0; });
  }

  function languagesWithCourses(courses) {
    var seen = {};
    (courses || []).forEach(function (course) {
      var code = String(course.lang || '').toLowerCase();
      if (code) seen[code] = true;
    });
    return LANGUAGES.filter(function (language) { return seen[language.code]; });
  }

  function plural(labels, count) {
    var template = count === 1 ? labels.course : labels.courses;
    return template.replace('{n}', String(count));
  }

  function mount(rootEl, options) {
    if (!rootEl) return null;
    var opts = options || {};
    var courses = opts.manifest || [];
    var labels = Object.assign({}, LABELS.en, opts.labels || {});
    var canOpen = typeof opts.canOpen === 'function' ? opts.canOpen : function () { return true; };
    var isAvailable = typeof opts.isAvailable === 'function'
      ? opts.isAvailable
      : function (course) { return course.status !== 'not_yet_available'; };
    var onPick = typeof opts.onPick === 'function' ? opts.onPick : null;
    var languages = languagesWithCourses(courses);
    var state = {
      lang: opts.lang && languages.some(function (l) { return l.code === opts.lang; })
        ? opts.lang
        : (languages[0] ? languages[0].code : 'en'),
      query: ''
    };

    rootEl.classList.add('cosy-catalog');
    rootEl.innerHTML =
      '<div class="cosy-catalog__bar">' +
        '<label class="cosy-catalog__lang">' +
          '<span class="cosy-catalog__lang-flag" data-lang-flag></span>' +
          '<select data-lang-select aria-label="Language"></select>' +
        '</label>' +
        (opts.search === false ? '' : '<input class="cosy-catalog__search" type="search" data-lang-search placeholder="' + esc(labels.search) + '">') +
        '<span class="cosy-catalog__count" data-lang-count></span>' +
      '</div>' +
      '<div class="cosy-catalog__grid" data-lang-grid></div>';

    var select = rootEl.querySelector('[data-lang-select]');
    var flag = rootEl.querySelector('[data-lang-flag]');
    var search = rootEl.querySelector('[data-lang-search]');
    var count = rootEl.querySelector('[data-lang-count]');
    var grid = rootEl.querySelector('[data-lang-grid]');

    select.innerHTML = languages.map(function (language) {
      var total = courses.filter(function (c) { return String(c.lang).toLowerCase() === language.code; }).length;
      return '<option value="' + esc(language.code) + '">' + esc(language.flag + '  ' + language.native) +
        (total ? ' (' + total + ')' : '') + '</option>';
    }).join('');

    function render() {
      var language = languages.filter(function (l) { return l.code === state.lang; })[0] || languages[0];
      select.value = state.lang;
      flag.textContent = language ? language.flag : '';
      var families = group(courses, state.lang);
      var query = state.query.toLowerCase();
      var shown = 0;

      grid.innerHTML = families.map(function (family) {
        var rows = family.rows.filter(function (course) {
          if (!query) return true;
          return String(course.title || '').toLowerCase().indexOf(query) !== -1;
        });
        if (!rows.length) return '';
        shown += rows.length;
        var body = rows.map(function (course) {
          var available = isAvailable(course);
          var open = available && canOpen(course);
          var rawLevel = String(course.level || '').toLowerCase();
          var level = LEVEL_ORDER.indexOf(rawLevel) === -1 ? '—' : rawLevel.toUpperCase();
          return '<li class="cosy-catalog__row' + (open ? '' : ' is-locked') + '">' +
            '<button type="button" class="cosy-catalog__course" data-course-id="' + esc(course.id) + '"' +
              (open ? '' : ' disabled') + '>' +
              '<span class="cosy-catalog__level">' + esc(level) + '</span>' +
              '<span class="cosy-catalog__title">' + esc(course.title || course.id) + '</span>' +
              (open ? '' : '<span class="cosy-catalog__soon">' + esc(labels.soon) + '</span>') +
            '</button>' +
            '<div class="cosy-catalog__slot" hidden></div>' +
          '</li>';
        }).join('');
        return '<section class="cosy-catalog__col" data-family="' + esc(family.key) + '">' +
          '<h3 class="cosy-catalog__col-title">' + esc(family.label) + '</h3>' +
          '<ul class="cosy-catalog__list">' + body + '</ul>' +
        '</section>';
      }).join('');

      if (!shown) {
        grid.innerHTML = '<p class="cosy-catalog__empty">' + esc(labels.empty) + '</p>';
      }
      count.textContent = plural(labels, shown);
    }

    function pick(courseId, slotEl) {
      var course = courses.filter(function (c) { return String(c.id) === String(courseId); })[0];
      if (!course || !onPick) return;
      if (slotEl) slotEl.hidden = false;
      onPick(course, slotEl);
    }

    grid.addEventListener('click', function (event) {
      var button = event.target.closest('[data-course-id]');
      if (!button || button.disabled) return;
      pick(button.getAttribute('data-course-id'), button.parentElement.querySelector('.cosy-catalog__slot'));
    });

    select.addEventListener('change', function () {
      state.lang = select.value;
      state.query = '';
      if (search) search.value = '';
      render();
    });

    if (search) {
      search.addEventListener('input', function () {
        state.query = search.value.trim();
        render();
      });
    }

    render();

    return {
      element: rootEl,
      getLanguage: function () { return state.lang; },
      setLanguage: function (code) {
        if (languages.some(function (l) { return l.code === code; })) {
          state.lang = code;
          render();
        }
      },
      setQuery: function (value) {
        state.query = String(value || '').trim();
        if (search) search.value = state.query;
        render();
      },
      refresh: render
    };
  }

  return {
    mount: mount,
    group: group,
    familyOf: familyOf,
    levelRank: levelRank,
    languagesWithCourses: languagesWithCourses,
    LANGUAGES: LANGUAGES,
    FAMILIES: FAMILIES
  };
}));
