const COSYDATA_BASE = 'https://raw.githubusercontent.com/cosylanguages/COSYdata/main/vocabulary';
const COSYDATA_SITE = 'https://cosylanguages.github.io/COSYdata/';
const COSYTOOLS_SITE = 'https://cosylanguages.github.io/COSYtools/';

const indexCache = new Map();
const fileCache = new Map();

export const DICTIONARY_SITE = COSYDATA_SITE;
export const TOOLS_SITE = COSYTOOLS_SITE;

export function dictionaryUrl(term) {
  return `${COSYDATA_SITE}?q=${encodeURIComponent(String(term || '').trim())}`;
}

function normalizeWord(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function slugTerm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`COSYdata request failed (${response.status})`);
  return response.json();
}

function getIndex(lang) {
  if (!indexCache.has(lang)) {
    const request = fetchJson(`${COSYDATA_BASE}/${lang}/index.json`).catch((error) => {
      indexCache.delete(lang);
      throw error;
    });
    indexCache.set(lang, request);
  }
  return indexCache.get(lang);
}

function getFile(lang, file) {
  const key = `${lang}/${file}`;
  if (!fileCache.has(key)) {
    const request = fetchJson(`${COSYDATA_BASE}/${lang}/${file}`).catch((error) => {
      fileCache.delete(key);
      throw error;
    });
    fileCache.set(key, request);
  }
  return fileCache.get(key);
}

function pickView(entry, level) {
  const views = entry.cefr_views || {};
  if (level && views[level]) return views[level];
  const first = Object.values(views)[0];
  return first || {};
}

/**
 * Resolve a word or phrase against the public COSYdata indexes.
 * Returns null when the dictionary has no entry; network failures throw.
 */
export async function lookupDictionaryEntry(term, { lang = 'en', level = '' } = {}) {
  const clean = String(term || '').trim();
  if (!clean) return null;

  const index = await getIndex(lang);
  const slug = slugTerm(clean);
  if (!slug) return null;

  const keys = Object.keys(index);
  const key =
    keys.find((candidate) => candidate.startsWith(`${lang}:${slug}:`)) ||
    keys.find((candidate) => candidate.includes(`:${slug}:`));

  if (!key) return null;

  const entries = await getFile(lang, index[key]);
  const entry =
    entries.find((candidate) => candidate.id === key) ||
    entries.find((candidate) => normalizeWord(candidate.word) === normalizeWord(clean));

  if (!entry) return null;

  const view = pickView(entry, String(level || '').toUpperCase());
  return {
    id: entry.id,
    word: entry.word || clean,
    pos: entry.form || entry.pos || '',
    level: entry.level || '',
    transcription: entry.transcription || '',
    theme: entry.theme || '',
    definition: (view.definitions || [])[0] || '',
    examples: (view.examples || []).slice(0, 3),
    dictionaryUrl: dictionaryUrl(clean),
    toolsUrl: COSYTOOLS_SITE
  };
}
