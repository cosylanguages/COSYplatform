import {
  COSYDICTIONARY_BASE,
  COSYTOOLS_BASE,
  dictionaryUrl,
  ecosystemUrl
} from '../config/ecosystem.js';

/**
 * Live COSYdictionary / COSYtools lookup service.
 *
 * COSYdictionary owns dictionary content (word, form, definition, examples).
 * COSYtools owns conjugation tables and verb + preposition patterns. This
 * module never copies one repository's data into the other; it joins the two
 * responses by the lookup term and keeps the source links on the result.
 */

const JSON_CACHE = new Map();
const LOOKUP_CACHE = new Map();

const VERB_FILES = {
  en: 'shared/data/verbs-en.json',
  fr: 'shared/data/verbs-fr.json',
  it: 'shared/data/verbs-it.json',
  el: 'shared/data/verbs-el.json',
  ru: 'shared/data/verbs-ru.json'
};

const PREPOSITION_FILES = {
  en: 'tools/en/verb-prep/data/verbs.json',
  fr: 'tools/fr/regime/data/verbs.json',
  it: 'tools/it/reggenza/data/verbs.json',
  el: 'tools/el/syntaxi/data/verbs.json'
};

const TENSE_LABELS = {
  pres: 'Present',
  imp: 'Imperfect',
  fut: 'Future',
  cond: 'Conditional',
  subj: 'Subjunctive',
  impv: 'Imperative',
  part: 'Participle',
  perf: 'Perfect',
  aor: 'Aorist',
  past: 'Past',
  indicatif_present: 'Présent',
  indicatif_imparfait: 'Imparfait',
  indicatif_futur_simple: 'Futur simple',
  conditionnel_present: 'Conditionnel présent',
  subjonctif_present: 'Subjonctif présent',
  pc: 'Passé composé'
};

export function normalizeTerm(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function slugTerm(value) {
  return normalizeTerm(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stripLeadingTo(value) {
  return normalizeTerm(value).replace(/^to\s+/, '');
}

function candidateTerms(term, entry = null) {
  const entries = Array.isArray(entry) ? entry : entry ? [entry] : [];
  const values = [term];
  for (const item of entries) {
    values.push(item.word);
    if (item.id) values.push(item.id.split(':')[1]?.replace(/-/g, ' '));
    for (const related of item.related_forms || []) {
      values.push(String(related).replace(/^COSYtools:[^:]+:/, '').replace(/^to\s+/, ''));
    }
  }
  return [...new Set(values.map(normalizeTerm).filter(Boolean))];
}

function resolveFetch(fetchImpl) {
  const implementation = fetchImpl || (typeof globalThis !== 'undefined' ? globalThis.fetch : null);
  if (typeof implementation !== 'function') throw new Error('No fetch implementation is available.');
  return implementation;
}

async function getJson(url, fetchImpl) {
  const request = fetchImpl || resolveFetch(null);
  if (JSON_CACHE.has(url)) return JSON_CACHE.get(url);

  const promise = request(url).then(async (response) => {
    if (!response.ok) throw new Error(`Ecosystem request failed (${response.status})`);
    return response.json();
  }).catch((error) => {
    JSON_CACHE.delete(url);
    throw error;
  });

  JSON_CACHE.set(url, promise);
  return promise;
}

function pickView(entry, level) {
  const views = entry.cefr_views || {};
  const requested = String(level || '').toUpperCase();
  return views[requested] || views[entry.level] || Object.values(views)[0] || {};
}

function findDictionaryIds(flatIndex, index, term, lang) {
  const ids = [];
  const candidates = [normalizeTerm(term), stripLeadingTo(term)];
  for (const candidate of candidates) {
    const hits = flatIndex?.[candidate] || [];
    for (const hit of hits) {
      if (hit?.id?.startsWith(`${lang}:`) && index?.[hit.id] && !ids.includes(hit.id)) ids.push(hit.id);
    }
  }
  if (ids.length) return ids;

  const slug = slugTerm(term);
  if (!slug) return ids;
  const keys = Object.keys(index || {});
  for (const key of keys) {
    if (key.startsWith(`${lang}:${slug}:`) || key.includes(`:${slug}:`)) ids.push(key);
  }
  return [...new Set(ids)];
}

async function lookupDictionary(term, lang, level, fetchImpl) {
  const clean = String(term || '').trim();
  if (!clean) return [];

  const index = await getJson(ecosystemUrl('COSYdictionary', `vocabulary/${lang}/index.json`), fetchImpl);
  let ids = findDictionaryIds({}, index, clean, lang);
  if (!ids.length) {
    const flatIndex = await getJson(
      ecosystemUrl('COSYdictionary', `vocabulary/${lang}/flat-index.json`),
      fetchImpl
    ).catch(() => ({}));
    ids = findDictionaryIds(flatIndex, index, clean, lang);
  }
  if (!ids.length) return [];

  const files = [...new Set(ids.map((id) => index[id]))];
  const fileEntries = await Promise.all(files.map((file) =>
    getJson(ecosystemUrl('COSYdictionary', `vocabulary/${lang}/${file}`), fetchImpl)
  ));
  const entriesById = new Map();
  for (const entries of fileEntries) {
    for (const entry of entries) entriesById.set(entry.id, entry);
  }

  const slug = slugTerm(clean);
  return ids
    .map((id) => entriesById.get(id))
    .filter(Boolean)
    .filter((entry) => normalizeTerm(entry.word) === normalizeTerm(clean) || entry.id.startsWith(`${lang}:${slug}:`));
}

function pickDictionaryEntry(entries, tools, term, lang) {
  if (!entries?.length) return null;
  if (tools?.verb || tools?.conjugations?.length || tools?.prepositions?.length) {
    const exactVerbId = `${lang}:${slugTerm(term)}:verb`;
    const exactVerb = entries.find((entry) => entry.id === exactVerbId);
    if (exactVerb) return exactVerb;
    const anyVerb = entries.find((entry) => /verb/i.test(entry.form || entry.pos || '') || entry.id.endsWith(':verb'));
    if (anyVerb) return anyVerb;
  }
  return entries[0];
}

function dictionaryResult(entry, clean, level) {
  if (!entry) return null;
  const view = pickView(entry, level);
  const definitions = Array.isArray(view.definitions)
    ? view.definitions
    : view.definitions
      ? [view.definitions]
      : [];
  return {
    id: entry.id,
    word: entry.word || clean,
    pos: entry.form || entry.pos || '',
    level: entry.level || '',
    transcription: entry.transcription || '',
    theme: entry.theme || '',
    definition: definitions[0] || '',
    examples: (Array.isArray(view.examples) ? view.examples : view.examples ? [view.examples] : [])
      .map(normaliseExample)
      .filter(Boolean)
      .slice(0, 3),
    collocations: (Array.isArray(entry.collocations) ? entry.collocations : entry.collocations ? [entry.collocations] : [])
      .map((item) => (typeof item === 'string' ? item : item?.text || item?.phrase || ''))
      .filter(Boolean)
      .slice(0, 6),
    dictionaryUrl: dictionaryUrl(clean),
    toolsUrl: COSYTOOLS_BASE,
    source: 'COSYdictionary'
  };
}

function normaliseExample(example) {
  if (!example) return '';
  return typeof example === 'string' ? example : example.sentence || example.text || '';
}

function normaliseVerbForms(value) {
  const groups = [];
  if (value?.tenses && typeof value.tenses === 'object') {
    for (const [tense, forms] of Object.entries(value.tenses)) {
      if (!Array.isArray(forms) || !forms.length) continue;
      groups.push({
        id: tense,
        label: TENSE_LABELS[tense] || tense.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        forms: forms.map((form) => String(form))
      });
    }
  }

  if (!groups.length) {
    const principal = [];
    if (value?.base) principal.push({ label: 'Base', value: value.base });
    if (value?.third_person_singular) principal.push({ label: 'Third person', value: value.third_person_singular });
    if (value?.past_simple) principal.push({ label: 'Past', value: value.past_simple });
    if (value?.past_participle) principal.push({ label: 'Past participle', value: value.past_participle });
    if (principal.length) groups.push({ id: 'principal', label: 'Principal forms', forms: principal });
  }

  return groups;
}

function normalisePreposition(value, fallbackVerb = '') {
  if (!value) return null;
  const rawPrepositions = Array.isArray(value.prepositions)
    ? value.prepositions
    : value.prepositions
      ? [value.prepositions]
      : value.government?.map((item) => item.preposition) ||
        (value.preposition ? [value.preposition] : []);
  const prepositions = rawPrepositions
    .filter(Boolean)
    .filter((preposition) => preposition !== 'none');
  const rawExamples = Array.isArray(value.examples)
    ? value.examples
    : value.examples
      ? [value.examples]
      : [];
  const examples = rawExamples.map(normaliseExample).filter(Boolean).slice(0, 3);
  return {
    verb: value.verb || fallbackVerb,
    preposition: prepositions.join(' / '),
    pattern: value.pattern || '',
    rule: value.grammar_rule || value.definition || '',
    examples,
    mistake: value.common_mistake || '',
    source: 'COSYtools'
  };
}

function dedupePrepositions(items) {
  const seen = new Set();
  return items.filter((item) => {
    const baseVerb = normalizeTerm(item.verb).split(' ')[0];
    const key = `${baseVerb}|${normalizeTerm(item.preposition)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function lookupTools(term, lang, entry, fetchImpl) {
  const candidates = candidateTerms(term, entry);
  const verbFile = VERB_FILES[lang];
  const prepFile = PREPOSITION_FILES[lang];

  const [verbResult, prepResult, ruleResult] = await Promise.allSettled([
    verbFile ? getJson(ecosystemUrl('COSYtools', verbFile), fetchImpl) : Promise.resolve(null),
    prepFile ? getJson(ecosystemUrl('COSYtools', prepFile), fetchImpl) : Promise.resolve(null),
    getJson(ecosystemUrl('COSYtools', 'shared/data/preposition-rules.json'), fetchImpl)
  ]);

  const verbs = verbResult.status === 'fulfilled' ? verbResult.value || {} : {};
  const prepMap = prepResult.status === 'fulfilled' ? prepResult.value || {} : {};
  const rules = ruleResult.status === 'fulfilled' ? ruleResult.value || {} : {};

  const verbKey = candidates.find((candidate) => verbs[candidate]);
  const exactPrepKeys = candidates.filter((candidate) => prepMap[candidate]);
  const prefixPrepKeys = Object.keys(prepMap)
    .filter((key) => candidates.some((candidate) => key.startsWith(`${candidate} `)));
  const prepKeys = [...new Set([...exactPrepKeys, ...prefixPrepKeys])];
  const verb = verbKey ? verbs[verbKey] : null;
  const prepositionEntries = [];

  for (const prepKey of prepKeys) {
    const rich = normalisePreposition(prepMap[prepKey], prepKey);
    if (rich) prepositionEntries.push(rich);
  }

  if (!prepKeys.length) {
    for (const candidate of candidates) {
      const rule = (rules[lang] || []).find((item) => normalizeTerm(item.verb) === candidate);
      const normalised = normalisePreposition(rule, rule?.verb || candidate);
      if (normalised) prepositionEntries.push(normalised);
    }
  }

  return {
    verb,
    conjugations: normaliseVerbForms(verb),
    prepositions: dedupePrepositions(prepositionEntries)
  };
}

function mergeResult(dictionaryEntries, tools, term, lang, level) {
  const entry = pickDictionaryEntry(dictionaryEntries, tools, term, lang);
  if (!entry && !tools?.conjugations?.length && !tools?.prepositions?.length) return null;
  const source = dictionaryResult(entry, term, level) || {};
  const verb = tools?.verb || {};
  return {
    id: source.id || '',
    word: source.word || verb.base || term,
    pos: source.pos || (verb.base ? 'verb' : ''),
    level: source.level || verb.level || '',
    transcription: source.transcription || verb.transcription || '',
    theme: source.theme || '',
    definition: source.definition || verb.definition || tools?.prepositions?.[0]?.rule || '',
    examples: source.examples?.length
      ? source.examples
      : (Array.isArray(verb.examples) ? verb.examples : verb.examples ? [verb.examples] : [])
        .map(normaliseExample)
        .filter(Boolean)
        .slice(0, 3),
    collocations: source.collocations || [],
    conjugations: tools?.conjugations || [],
    prepositions: tools?.prepositions || [],
    dictionaryUrl: source.dictionaryUrl || dictionaryUrl(term),
    toolsUrl: source.toolsUrl || COSYTOOLS_BASE,
    source: source.source || 'COSYtools'
  };
}

/**
 * Look up a term in COSYdictionary and enrich it with COSYtools verb data.
 * The returned promise is cached per language, level and normalised term.
 */
export async function lookupCosyEntry(term, { lang = 'en', level = '', fetchImpl = null } = {}) {
  const clean = String(term || '').trim();
  if (!clean) return null;

  const cacheKey = `${lang}:${String(level || '').toUpperCase()}:${normalizeTerm(clean)}`;
  if (LOOKUP_CACHE.has(cacheKey)) return LOOKUP_CACHE.get(cacheKey);

  const request = (async () => {
    let dictionary = [];
    let dictionaryError = null;
    try {
      dictionary = await lookupDictionary(clean, lang, level, fetchImpl);
    } catch (error) {
      dictionaryError = error;
    }
    const tools = await lookupTools(clean, lang, dictionary, fetchImpl);
    const merged = mergeResult(dictionary, tools, clean, lang, level);
    if (!merged && dictionaryError) throw dictionaryError;
    return merged;
  })().catch((error) => {
    LOOKUP_CACHE.delete(cacheKey);
    throw error;
  });

  LOOKUP_CACHE.set(cacheKey, request);
  return request;
}

export function clearLookupCache() {
  JSON_CACHE.clear();
  LOOKUP_CACHE.clear();
}

export { dictionaryUrl, COSYDICTIONARY_BASE, COSYTOOLS_BASE };
