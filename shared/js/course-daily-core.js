/**
 * Course-aware daily challenge selection.
 *
 * Pure functions only: no DOM, no fetch, no storage. The student dashboard
 * supplies the prompt banks and renders the two challenges this module picks.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.CosyCourseDailyCore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LEVEL_BANDS = ['a0-a1', 'a2', 'b1-b2', 'c1-c2'];

  const BAND_LABELS = {
    'a0-a1': 'A0–A1',
    a2: 'A2',
    'b1-b2': 'B1–B2',
    'c1-c2': 'C1–C2'
  };

  const COURSE_LABELS = {
    general: 'General',
    exam: 'Exam preparation',
    spoken: 'Spoken',
    travelling: 'Travelling',
    relocation: 'Relocation',
    professional: 'Professional',
    pronunciation: 'Pronunciation',
    discussion: 'Discussion',
    cinema: 'Cinema',
    grammar: 'Grammar',
    vocabulary: 'Vocabulary',
    'phrasal-verbs': 'Phrasal verbs'
  };

  const VERTICALS = [
    { id: 'academic', label: 'Academic & Research', icon: '🎓' },
    { id: 'it', label: 'IT', icon: '💻' },
    { id: 'hospitality', label: 'Hospitality & Tourism', icon: '🛎️' },
    { id: 'legal', label: 'Legal & Translation', icon: '⚖️' },
    { id: 'marketing', label: 'Marketing & Content', icon: '📣' },
    { id: 'career', label: 'Career & Interviews', icon: '🧭' }
  ];

  const RECIPES = {
    general: [
      { skill: 'speaking', label: 'Speak', icon: '🗣️' },
      { skill: 'writing', label: 'Write', icon: '✍️' }
    ],
    exam: [
      { skill: 'speaking', label: 'Exam speaking', icon: '🗣️' },
      { skill: 'writing', label: 'Exam writing', icon: '✍️' }
    ],
    spoken: [
      { skill: 'speaking', focus: 'fluency', label: 'Fluency sprint', icon: '⚡' },
      { skill: 'speaking', focus: 'interaction', label: 'Interaction drill', icon: '💬' }
    ],
    travelling: [
      { skill: 'speaking', label: 'Travel role-play', icon: '🧳' },
      { skill: 'issue', label: 'Fix it', icon: '🧩' }
    ],
    relocation: [
      { skill: 'speaking', label: 'Relocation role-play', icon: '🏠' },
      { skill: 'issue', label: 'Fix it', icon: '🧩' }
    ],
    professional: [
      { skill: 'speaking', label: 'Workplace speaking', icon: '🗣️' },
      { skill: 'writing', label: 'Workplace writing', icon: '✍️' }
    ],
    cinema: [
      { skill: 'speaking', label: 'Scene talk', icon: '🎬' },
      { skill: 'writing', label: 'Film review', icon: '✍️' }
    ],
    discussion: [
      { skill: 'speaking', label: 'Open the debate', icon: '💬' },
      { skill: 'speaking', label: 'Respond and rebut', icon: '🗣️' }
    ],
    pronunciation: [
      { skill: 'speaking', focus: 'sound', label: 'Sound drill', icon: '🔊' },
      { skill: 'speaking', focus: 'shadowing', label: 'Shadowing', icon: '🎧' }
    ],
    grammar: [
      { skill: 'writing', label: 'Grammar in context', icon: '✍️' },
      { skill: 'speaking', label: 'Use it aloud', icon: '🗣️' }
    ],
    vocabulary: [
      { skill: 'speaking', label: 'Use the new words', icon: '💬' },
      { skill: 'writing', label: 'Write with them', icon: '✍️' }
    ],
    'phrasal-verbs': [
      { skill: 'speaking', label: 'Phrasal verb drill', icon: '💬' },
      { skill: 'writing', label: 'Put them in a scene', icon: '✍️' }
    ]
  };

  const COURSE_ALIASES = {
    'exam-preparation': 'exam',
    'exam prep': 'exam',
    exam_preparation: 'exam',
    'exam-preparation-course': 'exam',
    'general-english': 'general',
    'spoken-english': 'spoken',
    'travel-english': 'travelling',
    travel: 'travelling',
    'relocation-english': 'relocation',
    'professional-english': 'professional',
    business: 'professional',
    'business-english': 'professional'
  };

  function normalizeCourseType(value) {
    const key = String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[_\s]+/g, '-');
    return COURSE_ALIASES[key] || key || 'general';
  }

  function levelToBand(level) {
    const value = String(level || '').toLowerCase();
    if (/\ba0\b|\ba1\b/.test(value)) return 'a0-a1';
    if (/\ba2\b/.test(value)) return 'a2';
    if (/\bb1\b|\bb2\b/.test(value)) return 'b1-b2';
    if (/\bc1\b|\bc2\b/.test(value)) return 'c1-c2';
    return 'b1-b2';
  }

  function bandLabel(band) {
    return BAND_LABELS[band] || String(band || '').toUpperCase();
  }

  function courseLabel(course) {
    return COURSE_LABELS[normalizeCourseType(course)] || String(course || 'General');
  }

  function verticalLabel(id) {
    const found = VERTICALS.find((item) => item.id === id);
    return found ? found.label : String(id || '');
  }

  function verticalIcon(id) {
    const found = VERTICALS.find((item) => item.id === id);
    return found ? found.icon : '💼';
  }

  function getRecipe(course) {
    return RECIPES[normalizeCourseType(course)] || RECIPES.general;
  }

  function hashString(value) {
    let hash = 2166136261;
    const text = String(value || '');
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function cardId(card, fallback) {
    if (card && card.id) return String(card.id);
    return `${fallback}:${hashString(JSON.stringify(card || {}))}`;
  }

  function normalizeExistingCard(card, skill) {
    if (!card || !card.prompt) return null;
    const track = String(card.track || '').toLowerCase();
    const topicTitle = String(card.topic || '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
    return {
      id: cardId(card, `existing:${skill}`),
      course: card.course ? normalizeCourseType(card.course) : (track === 'general' ? 'general' : 'exam'),
      skill,
      focus: String(card.activity || '').toLowerCase(),
      level: String(card.level || ''),
      band: levelToBand(card.level),
      title: String(card.title || card.task || card.part || card.exam || topicTitle || (skill === 'speaking' ? 'Speaking prompt' : 'Writing prompt')),
      prompt: String(card.prompt || ''),
      task: String(card.task || ''),
      part: String(card.part || ''),
      genre: String(card.genre || ''),
      success: Array.isArray(card.checklist) ? card.checklist.slice() : [],
      seconds: Number(card.speak_seconds || card.prep_seconds || 0) || null,
      minutes: Number(card.write_minutes || 0) || null,
      wordMin: Number(card.word_min || 0) || null,
      wordMax: Number(card.word_max || 0) || null,
      exam: String(card.exam || ''),
      source: 'existing'
    };
  }

  function normalizeCourseCard(card) {
    if (!card || !card.id || !card.prompt) return null;
    const skill = String(card.skill || '').toLowerCase();
    if (!['speaking', 'writing', 'issue'].includes(skill)) return null;
    return {
      id: String(card.id),
      course: normalizeCourseType(card.course),
      vertical: card.vertical ? String(card.vertical).toLowerCase() : '',
      skill,
      focus: String(card.focus || '').toLowerCase(),
      level: String(card.level || ''),
      band: levelToBand(card.level || card.band),
      title: String(card.title || card.task || 'Daily challenge'),
      prompt: String(card.prompt || ''),
      task: String(card.task || ''),
      success: Array.isArray(card.success) ? card.success.slice() : [],
      seconds: Number(card.seconds || 0) || null,
      minutes: Number(card.minutes || 0) || null,
      wordMin: Number(card.word_min || 0) || null,
      wordMax: Number(card.word_max || 0) || null,
      exam: String(card.exam || ''),
      source: 'course'
    };
  }

  function normalizeBank(bank) {
    if (!bank || !Array.isArray(bank.cards)) return [];
    return bank.cards.map(normalizeCourseCard).filter(Boolean);
  }

  function normalizeExistingBank(speaking, writing) {
    const cards = [];
    (Array.isArray(speaking) ? speaking : []).forEach((card) => {
      const normalized = normalizeExistingCard(card, 'speaking');
      if (normalized) cards.push(normalized);
    });
    (Array.isArray(writing) ? writing : []).forEach((card) => {
      const normalized = normalizeExistingCard(card, 'writing');
      if (normalized) cards.push(normalized);
    });
    return cards;
  }

  function matchesCourse(card, course) {
    return normalizeCourseType(card.course) === normalizeCourseType(course);
  }

  function matchesBand(card, band) {
    if (!card.band) return true;
    return card.band === band;
  }

  function matchesFocus(card, focus) {
    if (!focus) return true;
    return card.focus === focus;
  }

  function pickIndex(seed, length) {
    if (!length) return -1;
    return hashString(seed) % length;
  }

  function recentIds(history, today, days) {
    const cutoff = new Date(`${today}T00:00:00Z`);
    cutoff.setUTCDate(cutoff.getUTCDate() - (Number(days) || 7));
    const cutoffKey = cutoff.toISOString().slice(0, 10);
    return new Set(
      (Array.isArray(history) ? history : [])
        .filter((entry) => entry && entry.date >= cutoffKey && entry.date < today)
        .map((entry) => entry.id)
    );
  }

  function chooseForSlot(pool, options) {
    const course = normalizeCourseType(options.course);
    const slot = options.slot;
    const exclude = options.exclude || new Set();
    const recent = options.recent || new Set();

    const byCourse = pool.filter((card) => matchesCourse(card, course));
    const bySkill = byCourse.filter((card) => card.skill === slot.skill);
    const byFocus = bySkill.filter((card) => matchesFocus(card, slot.focus));
    const exact = byFocus.filter((card) => matchesBand(card, options.band));

    const tiers = [
      exact,
      byFocus,
      bySkill,
      pool.filter((card) => matchesBand(card, options.band) && card.skill === slot.skill),
      pool.filter((card) => card.skill === slot.skill),
      pool.filter((card) => matchesBand(card, options.band)),
      pool
    ];

    for (const tier of tiers) {
      const available = tier.filter((card) => !exclude.has(card.id));
      if (!available.length) continue;
      const fresh = available.filter((card) => !recent.has(card.id));
      const candidates = fresh.length ? fresh : available;
      const index = pickIndex(`${options.seed}|${slot.skill}|${slot.focus || ''}`, candidates.length);
      return candidates[index];
    }
    return null;
  }

  function selectDailyChallenges(input) {
    const lang = String(input.lang || 'en').toLowerCase();
    const course = normalizeCourseType(input.course);
    const band = levelToBand(input.level || input.band);
    const vertical = input.vertical ? String(input.vertical).toLowerCase() : '';
    const date = String(input.date || new Date().toISOString().slice(0, 10));
    const recipe = getRecipe(course);

    const existing = normalizeExistingBank(input.speaking, input.writing);
    const courseCards = normalizeBank(input.courseBank).filter((card) => {
      if (input.courseBank && input.courseBank.language && input.courseBank.language !== lang) return false;
      return true;
    });
    let pool = existing.concat(courseCards);

    if (course === 'professional' && vertical) {
      const verticalCards = courseCards.filter((card) => card.vertical === vertical);
      const genericCourseCards = courseCards.filter((card) => !card.vertical);
      pool = existing.concat(verticalCards, genericCourseCards);
    }

    const recent = recentIds(input.history, date, 7);
    const selected = [];
    const used = new Set();

    recipe.forEach((slot, index) => {
      const card = chooseForSlot(pool, {
        course,
        band,
        slot,
        exclude: used,
        recent,
        seed: `${date}|${lang}|${band}|${course}|${vertical}|${index}`
      });
      if (card) {
        selected.push(card);
        used.add(card.id);
      }
    });

    return {
      lang,
      course,
      band,
      vertical,
      date,
      recipe,
      challenges: selected
    };
  }

  function selectionKey(lang, level, course, vertical) {
    return [
      String(lang || 'en').toLowerCase(),
      levelToBand(level),
      normalizeCourseType(course),
      String(vertical || '').toLowerCase()
    ].join('|');
  }

  return {
    LEVEL_BANDS,
    BAND_LABELS,
    COURSE_LABELS,
    VERTICALS,
    RECIPES,
    normalizeCourseType,
    levelToBand,
    bandLabel,
    courseLabel,
    verticalLabel,
    verticalIcon,
    getRecipe,
    hashString,
    normalizeExistingCard,
    normalizeCourseCard,
    normalizeBank,
    normalizeExistingBank,
    recentIds,
    selectDailyChallenges,
    selectionKey
  };
});
