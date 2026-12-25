import assert from 'node:assert/strict';
import test from 'node:test';
import { clearLookupCache, lookupCosyEntry } from '../web/src/services/cosyLookup.js';

function response(data, ok = true) {
  return {
    ok,
    status: ok ? 200 : 404,
    json: async () => data
  };
}

function createFetch(routes, calls) {
  return async (url) => {
    calls.push(url);
    for (const [suffix, data] of Object.entries(routes)) {
      if (url.endsWith(suffix)) return response(data);
    }
    return response(null, false);
  };
}

test('COSYdictionary definitions are joined with COSYtools conjugation forms', async () => {
  clearLookupCache();
  const calls = [];
  const fetchImpl = createFetch({
    '/vocabulary/en/index.json': { 'en:break:verb': 'a1/verbs.json' },
    '/vocabulary/en/a1/verbs.json': [{
      id: 'en:break:verb',
      word: 'break',
      form: 'verb',
      level: 'A1',
      transcription: '/breɪk/',
      collocations: ['break a rule'],
      cefr_views: { A1: { definitions: ['to separate into pieces'], examples: ['Do not break the glass.'] } }
    }],
    '/shared/data/verbs-en.json': {
      break: {
        base: 'break',
        third_person_singular: 'breaks',
        past_simple: 'broke',
        past_participle: 'broken'
      }
    },
    '/tools/en/verb-prep/data/verbs.json': {},
    '/shared/data/preposition-rules.json': { en: [] }
  }, calls);

  const result = await lookupCosyEntry('break', { lang: 'en', level: 'A1', fetchImpl });

  assert.equal(result.word, 'break');
  assert.equal(result.pos, 'verb');
  assert.equal(result.definition, 'to separate into pieces');
  assert.deepEqual(result.examples, ['Do not break the glass.']);
  assert.deepEqual(result.collocations, ['break a rule']);
  assert.equal(result.conjugations[0].label, 'Principal forms');
  assert.deepEqual(result.conjugations[0].forms.map((form) => form.value), ['break', 'breaks', 'broke', 'broken']);
});

test('COSYtools supplies verb + preposition collocations for a phrasal verb', async () => {
  clearLookupCache();
  const fetchImpl = createFetch({
    '/vocabulary/en/index.json': { 'en:look-forward-to:verb': 'b1/phrasal-verbs.json' },
    '/vocabulary/en/b1/phrasal-verbs.json': [{
      id: 'en:look-forward-to:verb',
      word: 'look forward to',
      form: 'verb',
      level: 'B1',
      cefr_views: { B1: { definitions: ['to feel excited about a future event'], examples: ['I look forward to it.'] } }
    }],
    '/shared/data/verbs-en.json': {},
    '/tools/en/verb-prep/data/verbs.json': {
      'look forward to': {
        prepositions: ['to'],
        pattern: 'look forward to + [noun / gerund]',
        grammar_rule: 'To is a preposition; use a noun or -ing form.',
        examples: ['I look forward to meeting you.'],
        common_mistake: '❌ look forward to meet ➜ ✅ look forward to meeting'
      }
    },
    '/shared/data/preposition-rules.json': { en: [] }
  }, []);

  const result = await lookupCosyEntry('look forward to', { lang: 'en', level: 'B1', fetchImpl });

  assert.equal(result.word, 'look forward to');
  assert.equal(result.prepositions.length, 1);
  assert.equal(result.prepositions[0].preposition, 'to');
  assert.equal(result.prepositions[0].pattern, 'look forward to + [noun / gerund]');
  assert.match(result.prepositions[0].mistake, /look forward to meeting/);
});

test('a non-Latin term resolves through the COSYdictionary flat index', async () => {
  clearLookupCache();
  const fetchImpl = createFetch({
    '/vocabulary/ru/index.json': { 'ru:chitat:verb': 'a1/verbs.json' },
    '/vocabulary/ru/flat-index.json': { 'читать': [{ id: 'ru:chitat:verb', field: 'word' }] },
    '/vocabulary/ru/a1/verbs.json': [{
      id: 'ru:chitat:verb',
      word: 'читать',
      form: 'verb',
      level: 'A1',
      cefr_views: { A1: { definitions: ['воспринимать текст'], examples: ['Я читаю книгу.'] } }
    }],
    '/shared/data/verbs-ru.json': {
      'читать': { tenses: { pres: ['я читаю', 'ты читаешь'] } }
    },
    '/shared/data/preposition-rules.json': { ru: [] }
  }, []);

  const result = await lookupCosyEntry('читать', { lang: 'ru', level: 'A1', fetchImpl });

  assert.equal(result.word, 'читать');
  assert.equal(result.definition, 'воспринимать текст');
  assert.deepEqual(result.conjugations[0].forms, ['я читаю', 'ты читаешь']);
});

test('repeated lookups are served from the in-memory cache', async () => {
  clearLookupCache();
  const calls = [];
  const fetchImpl = createFetch({
    '/vocabulary/en/index.json': { 'en:look:verb': 'a1/verbs.json' },
    '/vocabulary/en/a1/verbs.json': [{
      id: 'en:look:verb',
      word: 'look',
      form: 'verb',
      level: 'A1',
      cefr_views: { A1: { definitions: ['to direct your eyes'], examples: ['Look at me.'] } }
    }],
    '/shared/data/verbs-en.json': {},
    '/tools/en/verb-prep/data/verbs.json': {
      look: { prepositions: ['at'], pattern: 'look at [something]', grammar_rule: 'Use at.' }
    },
    '/shared/data/preposition-rules.json': { en: [] }
  }, calls);

  const first = await lookupCosyEntry('look', { lang: 'en', level: 'A1', fetchImpl });
  const callsAfterFirst = calls.length;
  const second = await lookupCosyEntry('look', { lang: 'en', level: 'A1', fetchImpl });

  assert.deepEqual(first, second);
  assert.equal(calls.length, callsAfterFirst);
  assert.equal(first.prepositions[0].preposition, 'at');
});

test('a term missing from both repositories returns null', async () => {
  clearLookupCache();
  const fetchImpl = createFetch({
    '/vocabulary/en/index.json': {},
    '/vocabulary/en/flat-index.json': {},
    '/shared/data/verbs-en.json': {},
    '/tools/en/verb-prep/data/verbs.json': {},
    '/shared/data/preposition-rules.json': { en: [] }
  }, []);

  assert.equal(await lookupCosyEntry('not-a-word', { lang: 'en', fetchImpl }), null);
});
