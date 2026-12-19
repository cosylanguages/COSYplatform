const BASE = import.meta.env?.BASE_URL || '/';

export const asset = (path) => `${BASE}${String(path).replace(/^\/+/, '')}`;

export async function loadJson(path) {
  const response = await fetch(asset(path), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

export async function loadText(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.text();
}

export const loadManifest = () => loadJson('data/course-manifest.json');
export const loadStats = () => loadJson('data/platform-stats.json');
export const loadSamples = () => loadJson('data/sample-lessons.json');
export const loadRoadmap = (courseId) => loadJson(`roadmaps/${courseId}.json`);

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'French', native: 'Français', flag: '🇫🇷' },
  { code: 'ru', name: 'Russian', native: 'Русский', flag: '🇷🇺' },
  { code: 'it', name: 'Italian', native: 'Italiano', flag: '🇮🇹' },
  { code: 'el', name: 'Greek', native: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'de', name: 'German', native: 'Deutsch', flag: '🇩🇪' },
  { code: 'es', name: 'Spanish', native: 'Español', flag: '🇪🇸' },
  { code: 'pt', name: 'Portuguese', native: 'Português', flag: '🇵🇹' }
];

export const FAMILIES = [
  { key: 'General', tracks: ['general'], label: 'General', blurb: 'A full course from the entry band to C2.' },
  { key: 'Speaking', tracks: ['spoken'], label: 'Speaking', blurb: 'Conversation-first lessons and speaking clubs.' },
  { key: 'Exam', tracks: ['exam'], label: 'Exam', blurb: 'Preparation for recognised language exams.' },
  { key: 'Travelling', tracks: ['travelling'], label: 'Travelling', blurb: 'The language you need on the road.' },
  { key: 'Relocation', tracks: ['relocation'], label: 'Relocation', blurb: 'Settling in, paperwork and daily life abroad.' },
  { key: 'Professional', tracks: ['professional'], label: 'Professional', blurb: 'Workplace and industry language.' },
  { key: 'Grammar', tracks: ['grammar'], label: 'Grammar', blurb: 'Focused grammar practice tracks.' },
  { key: 'Pronunciation', tracks: ['pronunciation'], label: 'Pronunciation', blurb: 'Sounds, stress and rhythm.' },
  { key: 'Discussion', tracks: ['discussion'], label: 'Discussion', blurb: 'Ideas, debate and academic talk.' }
];

export const LEVEL_ORDER = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export const isAvailable = (course) => course.status !== 'not_yet_available';

export function levelRank(level) {
  const index = LEVEL_ORDER.indexOf(String(level || '').toLowerCase());
  return index === -1 ? LEVEL_ORDER.length : index;
}

export function familyOf(track) {
  const key = String(track || '').toLowerCase();
  const family = FAMILIES.find((entry) => entry.tracks.includes(key));
  return family || { key: 'Other', tracks: [], label: 'Other', blurb: 'Additional course material.' };
}

export function languageInfo(code) {
  const key = String(code || '').toLowerCase();
  return (
    LANGUAGES.find((entry) => entry.code === key) || {
      code: key,
      name: key ? key.toUpperCase() : 'Language',
      native: '',
      flag: '🌐'
    }
  );
}

export function sortCourses(courses) {
  return [...courses].sort((a, b) => levelRank(a.level) - levelRank(b.level) || String(a.title).localeCompare(String(b.title)));
}

/** Language -> family -> courses, with only the families that actually exist. */
export function groupManifest(manifest) {
  const languages = new Map();
  for (const course of manifest || []) {
    const language = languageInfo(course.lang);
    if (!languages.has(course.lang)) languages.set(course.lang, { ...language, families: new Map() });
    const family = familyOf(course.track);
    const entry = languages.get(course.lang);
    if (!entry.families.has(family.key)) entry.families.set(family.key, { ...family, courses: [] });
    entry.families.get(family.key).courses.push(course);
  }
  for (const language of languages.values()) {
    for (const family of language.families.values()) family.courses = sortCourses(family.courses);
  }
  const order = LANGUAGES.map((entry) => entry.code);
  return [...languages.values()].sort((a, b) => {
    const ai = order.indexOf(a.code);
    const bi = order.indexOf(b.code);
    return (ai === -1 ? order.length : ai) - (bi === -1 ? order.length : bi);
  });
}

/** Flatten a roadmap into lessons grouped by unit, preserving order. */
export function groupRoadmap(sequence) {
  const groups = [];
  for (const lesson of sequence || []) {
    const unit = lesson.unit || 'Lessons';
    let group = groups.find((entry) => entry.unit === unit);
    if (!group) {
      group = { unit, lessons: [] };
      groups.push(group);
    }
    group.lessons.push(lesson);
  }
  return groups;
}
