import '../../../shared/js/course-catalog.js';

const BASE = import.meta.env?.BASE_URL || '/';
const catalog = globalThis.CosyCourseCatalog;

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

export const LANGUAGES = catalog.LANGUAGES;
export const FAMILIES = catalog.FAMILIES;
export const LEVEL_ORDER = catalog.LEVEL_ORDER;

export const isAvailable = (course) => course.status !== 'not_yet_available';

export function levelRank(level) {
  return catalog.levelRank(level);
}

export function familyOf(track) {
  return catalog.familyMeta(catalog.familyOf({ track }));
}

export function languageInfo(code) {
  return catalog.languageInfo(code);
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
