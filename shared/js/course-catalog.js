/**
 * CosyCourseCatalog — one role-aware Course Explorer for every surface.
 *
 * Language rail, family shelves, one level row per course. The student
 * workspace, teacher catalog, founder catalog and classroom picker mount the
 * same renderer; only scope and actions change.
 *
 * UMD like lesson-match.js so the model can be tested in Node.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.CosyCourseCatalog = api;
  if (root && !root.CosyCourseCatalog) root.CosyCourseCatalog = api;
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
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

  var FAMILIES = [
    { key: 'General', tracks: ['general'], label: 'General', blurb: 'A full course from the entry band to C2.' },
    { key: 'Speaking', tracks: ['spoken'], label: 'Speaking', blurb: 'Conversation-first lessons and speaking clubs.' },
    { key: 'Exam', tracks: ['exam'], label: 'Exam', blurb: 'Preparation for recognised language exams.' },
    { key: 'Travelling', tracks: ['travelling'], label: 'Travelling', blurb: 'The language you need on the road.' },
    { key: 'Relocation', tracks: ['relocation'], label: 'Relocation', blurb: 'Settling in, paperwork and daily life abroad.' },
    { key: 'Professional', tracks: ['professional'], label: 'Professional', blurb: 'Workplace and industry language.' },
    { key: 'Grammar', tracks: ['grammar'], label: 'Grammar', blurb: 'Focused grammar practice tracks.' },
    { key: 'Vocabulary', tracks: ['vocabulary'], label: 'Vocabulary', blurb: 'Words, lexical sets and dictionary practice.' },
    { key: 'Phrasal Verbs', tracks: ['phrasal verbs', 'phrasal-verbs', 'phrasal_verbs'], label: 'Phrasal verbs', blurb: 'The verbs that change meaning with a particle.' },
    { key: 'Pronunciation', tracks: ['pronunciation'], label: 'Pronunciation', blurb: 'Sounds, stress and rhythm.' },
    { key: 'Discussion', tracks: ['discussion'], label: 'Discussion', blurb: 'Ideas, debate and academic talk.' },
    { key: 'Introductory', tracks: ['introductory'], label: 'Introductory', blurb: 'Short diagnostic and orientation sets.' }
  ];

  var LEVEL_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

  var LABELS = {
    en: { languages: 'Languages', search: 'Search a course…', empty: 'No course matches this view.', soon: 'Soon', hidden: 'Hidden', restricted: 'Not your level', allFamilies: 'All families', allLevels: 'All levels', courses: '{n} courses', course: '{n} course', noLanguages: 'No courses are available for your account yet.' },
    fr: { languages: 'Langues', search: 'Chercher un cours…', empty: 'Aucun cours ne correspond.', soon: 'Bientôt', hidden: 'Masqué', restricted: 'Pas votre niveau', allFamilies: 'Toutes les familles', allLevels: 'Tous les niveaux', courses: '{n} cours', course: '{n} cours', noLanguages: 'Aucun cours n’est disponible pour votre compte.' },
    it: { languages: 'Lingue', search: 'Cerca un corso…', empty: 'Nessun corso corrisponde.', soon: 'Presto', hidden: 'Nascosto', restricted: 'Non è il tuo livello', allFamilies: 'Tutte le famiglie', allLevels: 'Tutti i livelli', courses: '{n} corsi', course: '{n} corso', noLanguages: 'Nessun corso disponibile per il tuo account.' },
    ru: { languages: 'Языки', search: 'Найти курс…', empty: 'Курсы не найдены.', soon: 'Скоро', hidden: 'Скрыт', restricted: 'Не ваш уровень', allFamilies: 'Все семейства', allLevels: 'Все уровни', courses: '{n} курсов', course: '{n} курс', noLanguages: 'Для вашей учётной записи пока нет курсов.' },
    el: { languages: 'Γλώσσες', search: 'Αναζήτηση μαθήματος…', empty: 'Δεν βρέθηκε μάθημα.', soon: 'Σύντομα', hidden: 'Κρυφό', restricted: 'Δεν είναι το επίπεδό σας', allFamilies: 'Όλες οι οικογένειες', allLevels: 'Όλα τα επίπεδα', courses: '{n} μαθήματα', course: '{n} μάθημα', noLanguages: 'Δεν υπάρχουν μαθήματα για τον λογαριασμό σας.' }
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function lower(value) {
    return String(value == null ? '' : value).trim().toLowerCase();
  }

  function trackOf(course) {
    return lower(course && (course.track || course.course_type || 'General')) || 'general';
  }

  function langOf(course) {
    return lower(course && (course.lang || course.language || ''));
  }

  function familyOf(course) {
    var track = trackOf(course);
    for (var i = 0; i < FAMILIES.length; i++) {
      if (FAMILIES[i].tracks.indexOf(track) !== -1) return FAMILIES[i].key;
    }
    return 'Other';
  }

  function familyMeta(key) {
    for (var i = 0; i < FAMILIES.length; i++) {
      if (FAMILIES[i].key === key) return FAMILIES[i];
    }
    return { key: 'Other', label: 'Other', blurb: 'Additional course material.' };
  }

  function levelRank(level) {
    var index = LEVEL_ORDER.indexOf(lower(level));
    return index === -1 ? LEVEL_ORDER.length : index;
  }

  function levelLabel(level) {
    var raw = lower(level);
    return LEVEL_ORDER.indexOf(raw) === -1 ? '—' : raw.toUpperCase();
  }

  function languageInfo(code) {
    var key = lower(code);
    for (var i = 0; i < LANGUAGES.length; i++) {
      if (LANGUAGES[i].code === key) return LANGUAGES[i];
    }
    return { code: key, name: key ? key.toUpperCase() : 'Language', native: '', flag: '🌐' };
  }

  function normalizeLanguages(profile) {
    var value = profile && profile.language_access;
    if (typeof value === 'string') {
      try { value = JSON.parse(value); } catch (e) { value = value.split(','); }
    }
    if (!Array.isArray(value)) return [];
    return value.map(lower).filter(Boolean);
  }

  function normalizeLevels(value) {
    var values = Array.isArray(value) ? value : [value];
    var result = [];
    values.forEach(function (entry) {
      if (typeof entry !== 'string') return;
      var normalized = lower(entry);
      if (!normalized) return;
      if (normalized === '*') { result.push('*'); return; }
      if (/^[a-c][0-2]-[a-c][0-2]$/.test(normalized)) {
        result = result.concat(normalized.split('-'));
        return;
      }
      result = result.concat(normalized.split(',').map(lower).filter(Boolean));
    });
    return result;
  }

  function addCourseIds(target, value) {
    if (!value) return;
    if (typeof value === 'string') { target.add(value); return; }
    if (typeof value.forEach === 'function') {
      value.forEach(function (entry) { addCourseIds(target, entry); });
      return;
    }
    if (typeof value === 'object') {
      [value.id, value.course_id, value.courseId, value.course].forEach(function (id) {
        if (id) target.add(String(id));
      });
    }
  }

  /**
   * founder: every manifest entry, including hidden.
   * teacher: every course and every level in a language they teach.
   * student: only enrolled, granted or taught courses.
   * visitor: published manifest entries only.
   */
  function scopeCourses(options) {
    var opts = options || {};
    var courses = Array.isArray(opts.courses) ? opts.courses : (Array.isArray(opts.manifest) ? opts.manifest : []);
    var role = lower(opts.role || (opts.profile && opts.profile.role) || 'visitor');
    if (role === 'founder') return courses.slice();
    if (role === 'teacher') {
      var allowed = normalizeLanguages(opts.profile);
      if (!allowed.length) return [];
      if (allowed.indexOf('*') !== -1) return courses.slice();
      return courses.filter(function (course) { return allowed.indexOf(langOf(course)) !== -1; });
    }
    if (role === 'student') {
      var ids = new Set();
      addCourseIds(ids, opts.grants || (typeof window !== 'undefined' && window.CosyAuth && window.CosyAuth.grantedCourseIds));
      addCourseIds(ids, opts.enrollments || (typeof window !== 'undefined' && window.CosyAuth && window.CosyAuth.activeEnrollments));
      addCourseIds(ids, opts.enrollmentIds || (typeof window !== 'undefined' && window.CosyAuth && window.CosyAuth.enrollmentCourseIds));
      addCourseIds(ids, opts.taught);
      return courses.filter(function (course) {
        return course && ids.has(String(course.id)) && course.status !== 'not_yet_available';
      });
    }
    return courses.filter(function (course) { return course && course.status !== 'not_yet_available'; });
  }

  function teacherCanOpen(course, profile) {
    var allowed = normalizeLanguages(profile);
    if (!allowed.length) return false;
    return allowed.indexOf('*') !== -1 || allowed.indexOf(langOf(course)) !== -1;
  }

  function canOpenCourse(course, profile, role) {
    var currentRole = lower(role || (profile && profile.role) || 'visitor');
    if (!course || course.status === 'not_yet_available') return currentRole === 'founder';
    if (currentRole === 'founder') return true;
    if (currentRole === 'teacher') return teacherCanOpen(course, profile);
    if (typeof window !== 'undefined' && window.CosyAuth && typeof window.CosyAuth.isCourseAccessible === 'function') {
      return window.CosyAuth.isCourseAccessible(course, profile);
    }
    return true;
  }

  function group(courses, lang) {
    var wanted = lower(lang);
    var byFamily = {};
    (courses || []).forEach(function (course) {
      if (langOf(course) !== wanted) return;
      var key = familyOf(course);
      (byFamily[key] = byFamily[key] || []).push(course);
    });
    var families = FAMILIES.concat([{ key: 'Other', label: 'Other', blurb: 'Additional course material.' }]);
    return families.map(function (family) {
      var rows = (byFamily[family.key] || []).slice().sort(function (a, b) {
        var delta = levelRank(a.level) - levelRank(b.level);
        if (delta !== 0) return delta;
        return String(a.title || '').localeCompare(String(b.title || ''));
      });
      return { key: family.key, label: family.label, blurb: family.blurb, rows: rows };
    }).filter(function (family) { return family.rows.length > 0; });
  }

  function languagesWithCourses(courses) {
    var seen = {};
    (courses || []).forEach(function (course) {
      var code = langOf(course);
      if (code) seen[code] = true;
    });
    return LANGUAGES.filter(function (language) { return seen[language.code]; });
  }

  function plural(labels, count) {
    var template = count === 1 ? labels.course : labels.courses;
    return String(template).replace('{n}', String(count));
  }

  function uniqueLevels(courses) {
    var seen = {};
    var levels = [];
    (courses || []).forEach(function (course) {
      var raw = lower(course.level);
      if (!raw || seen[raw]) return;
      seen[raw] = true;
      levels.push(raw);
    });
    return levels.sort(function (a, b) { return levelRank(a) - levelRank(b); });
  }

  function mount(rootEl, options) {
    if (!rootEl) return null;
    var opts = options || {};
    var profile = opts.profile || null;
    var role = lower(opts.role || (profile && profile.role) || 'visitor');
    var labels = Object.assign({}, LABELS.en, opts.labels || {});
    var familyLabels = opts.familyLabels || {};
    var compact = opts.mode === 'compact' || opts.mode === 'modal';
    var allCourses = opts.scoped ? (opts.manifest || opts.courses || []) : scopeCourses({
      courses: opts.courses || opts.manifest || [],
      profile: profile,
      role: role,
      grants: opts.grants,
      enrollments: opts.enrollments,
      enrollmentIds: opts.enrollmentIds,
      taught: opts.taught
    });
    var languages = languagesWithCourses(allCourses);
    var requested = lower(opts.lang);
    var preferred = languages.some(function (language) { return language.code === requested; })
      ? requested
      : (languages[0] ? languages[0].code : '');
    var state = { lang: preferred, query: '', family: '', level: '' };
    var canOpen = typeof opts.canOpen === 'function'
      ? opts.canOpen
      : function (course) { return canOpenCourse(course, profile, role); };
    var onPick = typeof opts.onPick === 'function' ? opts.onPick : null;
    var onLanguageChange = typeof opts.onLanguageChange === 'function' ? opts.onLanguageChange : null;

    rootEl.classList.add('cosy-explorer');
    if (compact) rootEl.classList.add('cosy-explorer--compact');
    rootEl.innerHTML =
      '<div class="cosy-explorer__shell">' +
        '<aside class="cosy-explorer__rail" aria-label="' + esc(labels.languages) + '">' +
          '<p class="cosy-explorer__rail-title">' + esc(labels.languages) + '</p>' +
          '<div class="cosy-explorer__languages" data-lang-list></div>' +
        '</aside>' +
        '<div class="cosy-explorer__main">' +
          '<header class="cosy-explorer__head"><div>' +
            '<p class="cosy-explorer__eyebrow">' + esc(opts.eyebrow || 'Library') + '</p>' +
            '<h2>' + esc(opts.title || 'Course catalog') + '</h2>' +
            '<p class="cosy-explorer__intro">' + esc(opts.description || 'Choose a language, then a course family.') + '</p>' +
          '</div><span class="cosy-explorer__total" data-total></span></header>' +
          '<div class="cosy-explorer__toolbar">' +
            (opts.search === false ? '' : '<label class="cosy-explorer__search"><span aria-hidden="true">⌕</span><input type="search" data-search placeholder="' + esc(labels.search) + '" aria-label="' + esc(labels.search) + '"></label>') +
            '<div class="cosy-explorer__filters" data-family-filters></div>' +
            '<div class="cosy-explorer__filters" data-level-filters></div>' +
          '</div>' +
          '<div class="cosy-explorer__results" data-results></div>' +
        '</div>' +
      '</div>';

    var langList = rootEl.querySelector('[data-lang-list]');
    var familyFilters = rootEl.querySelector('[data-family-filters]');
    var levelFilters = rootEl.querySelector('[data-level-filters]');
    var results = rootEl.querySelector('[data-results]');
    var total = rootEl.querySelector('[data-total]');
    var search = rootEl.querySelector('[data-search]');

    function languageCourses() {
      return allCourses.filter(function (course) { return langOf(course) === state.lang; });
    }

    function renderLanguages() {
      langList.innerHTML = languages.map(function (language) {
        var count = allCourses.filter(function (course) { return langOf(course) === language.code; }).length;
        var active = language.code === state.lang;
        return '<button type="button" class="cosy-explorer__lang' + (active ? ' is-active' : '') + '" data-lang="' + esc(language.code) + '" aria-pressed="' + active + '">' +
          '<span class="cosy-explorer__flag" aria-hidden="true">' + esc(language.flag) + '</span>' +
          '<span class="cosy-explorer__lang-copy"><strong>' + esc(language.name) + '</strong><small>' + esc(language.native) + '</small></span>' +
          '<span class="cosy-explorer__lang-count">' + count + '</span></button>';
      }).join('') || '<p class="cosy-explorer__empty">' + esc(labels.noLanguages) + '</p>';
    }

    function renderFilters() {
      var families = group(allCourses, state.lang);
      var familyButtons = ['<button type="button" class="cosy-explorer__chip' + (!state.family ? ' is-active' : '') + '" data-family="">' + esc(labels.allFamilies) + '</button>'];
      families.forEach(function (family) {
        var label = familyLabels[family.key] || family.label;
        familyButtons.push('<button type="button" class="cosy-explorer__chip' + (state.family === family.key ? ' is-active' : '') + '" data-family="' + esc(family.key) + '">' + esc(label) + '</button>');
      });
      familyFilters.innerHTML = familyButtons.join('');

      var levelButtons = ['<button type="button" class="cosy-explorer__chip' + (!state.level ? ' is-active' : '') + '" data-level="">' + esc(labels.allLevels) + '</button>'];
      uniqueLevels(languageCourses()).forEach(function (level) {
        levelButtons.push('<button type="button" class="cosy-explorer__chip' + (state.level === level ? ' is-active' : '') + '" data-level="' + esc(level) + '">' + esc(levelLabel(level)) + '</button>');
      });
      levelFilters.innerHTML = levelButtons.join('');
    }

    function statusBadge(course) {
      if (course.status === 'not_yet_available') {
        return '<span class="cosy-explorer__badge is-soon">' + esc(role === 'founder' ? labels.hidden : labels.soon) + '</span>';
      }
      if (!canOpen(course)) return '<span class="cosy-explorer__badge is-restricted">' + esc(labels.restricted) + '</span>';
      return '';
    }

    function renderResults() {
      var query = lower(state.query);
      var shown = 0;
      var html = group(allCourses, state.lang).map(function (family) {
        if (state.family && family.key !== state.family) return '';
        var rows = family.rows.filter(function (course) {
          if (state.level && lower(course.level) !== state.level) return false;
          if (!query) return true;
          return [course.title, course.id, course.track, course.level, course.lang, family.label].join(' ').toLowerCase().indexOf(query) !== -1;
        });
        if (!rows.length) return '';
        shown += rows.length;
        var familyLabel = familyLabels[family.key] || family.label;
        var body = rows.map(function (course) {
          var open = canOpen(course);
          var language = languageInfo(langOf(course));
          var meta = [familyLabel, language.name, levelLabel(course.level)].filter(Boolean).join(' · ');
          return '<div class="cosy-explorer__row"><button type="button" class="cosy-explorer__course' + (open ? '' : ' is-locked') + '" data-course-id="' + esc(course.id) + '"' + (open ? '' : ' disabled') + '>' +
            '<span class="cosy-explorer__level">' + esc(levelLabel(course.level)) + '</span>' +
            '<span class="cosy-explorer__course-copy"><strong>' + esc(course.title || course.id) + '</strong><small>' + esc(meta) + '</small></span>' +
            statusBadge(course) +
            '<span class="cosy-explorer__arrow" aria-hidden="true">' + (open ? '→' : '·') + '</span></button>' +
            '<div class="cosy-explorer__slot" hidden></div></div>';
        }).join('');
        return '<section class="cosy-explorer__family" data-family-key="' + esc(family.key) + '">' +
          '<header class="cosy-explorer__family-head"><div><h3>' + esc(familyLabel) + '</h3><p>' + esc(family.blurb) + '</p></div>' +
          '<span>' + esc(plural(labels, rows.length)) + '</span></header>' +
          '<div class="cosy-explorer__rows">' + body + '</div></section>';
      }).join('');
      results.innerHTML = shown ? html : '<p class="cosy-explorer__empty">' + esc(labels.empty) + '</p>';
      total.textContent = plural(labels, shown);
    }

    function render() {
      if (!languages.length) {
        rootEl.querySelector('.cosy-explorer__shell').innerHTML =
          '<div class="cosy-explorer__empty-state"><strong>' + esc(labels.empty) + '</strong><p>' + esc(labels.noLanguages) + '</p></div>';
        return;
      }
      renderLanguages();
      renderFilters();
      renderResults();
    }

    function pick(courseId, slotEl) {
      var course = allCourses.filter(function (item) { return String(item.id) === String(courseId); })[0];
      if (!course || !onPick || !canOpen(course)) return;
      if (slotEl) slotEl.hidden = false;
      onPick(course, slotEl);
    }

    rootEl.addEventListener('click', function (event) {
      var langButton = event.target.closest('button[data-lang]');
      if (langButton) {
        state.lang = langButton.getAttribute('data-lang');
        state.query = '';
        state.family = '';
        state.level = '';
        if (search) search.value = '';
        render();
        if (onLanguageChange) onLanguageChange(state.lang);
        return;
      }
      var familyButton = event.target.closest('button[data-family]');
      if (familyButton) {
        state.family = familyButton.getAttribute('data-family');
        state.level = '';
        render();
        return;
      }
      var levelButton = event.target.closest('button[data-level]');
      if (levelButton) {
        state.level = levelButton.getAttribute('data-level');
        render();
        return;
      }
      var courseButton = event.target.closest('button[data-course-id]');
      if (courseButton && !courseButton.disabled) {
        pick(courseButton.getAttribute('data-course-id'), courseButton.parentElement.querySelector('.cosy-explorer__slot'));
      }
    });

    if (search) {
      search.addEventListener('input', function () {
        state.query = search.value.trim();
        renderResults();
      });
    }

    render();

    return {
      element: rootEl,
      getLanguage: function () { return state.lang; },
      setLanguage: function (code) {
        if (!languages.some(function (language) { return language.code === lower(code); })) return;
        state.lang = lower(code);
        state.family = '';
        state.level = '';
        render();
      },
      setQuery: function (value) {
        state.query = String(value || '').trim();
        if (search) search.value = state.query;
        renderResults();
      },
      refresh: function () { render(); },
      getCourses: function () { return allCourses.slice(); }
    };
  }

  return {
    mount: mount,
    scopeCourses: scopeCourses,
    canOpenCourse: canOpenCourse,
    group: group,
    familyOf: familyOf,
    familyMeta: familyMeta,
    levelRank: levelRank,
    levelLabel: levelLabel,
    languageInfo: languageInfo,
    languagesWithCourses: languagesWithCourses,
    LANGUAGES: LANGUAGES,
    FAMILIES: FAMILIES,
    LEVEL_ORDER: LEVEL_ORDER
  };
}));
