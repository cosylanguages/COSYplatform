/**
 * Ecosystem base URLs.
 *
 * The values mirror COSYlanguages/js/core/config.js so COSYplatform resolves
 * the same production repositories as the rest of the ecosystem. Vite env
 * variables and a runtime window.COSY_CONFIG.urls map can override them for
 * local previews without changing application code.
 */

const PRODUCTION_URLS = Object.freeze({
  COSYdictionary: 'https://cosylanguages.github.io/COSYdictionary/',
  COSYtools: 'https://cosylanguages.github.io/COSYtools/'
});

const DEV_URLS = Object.freeze({
  COSYdictionary: 'http://localhost:3008/',
  COSYtools: 'http://localhost:3005/'
});

const PREVIEW_URLS = Object.freeze({
  COSYdictionary: 'https://preview-data.cosylanguages.com/',
  COSYtools: 'https://preview-tools.cosylanguages.com/'
});

function readRuntimeEnv() {
  try {
    return import.meta.env || {};
  } catch {
    return {};
  }
}

function detectEnvironment(env) {
  if (env.COSY_ENV) return env.COSY_ENV;
  if (env.MODE === 'development' || env.DEV === true) return 'development';
  if (typeof window !== 'undefined' && window.COSY_ENV) return window.COSY_ENV;
  if (typeof window !== 'undefined') {
    const host = window.location?.hostname || '';
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.')) return 'development';
    if (host.includes('preview') || host.includes('staging') || host.includes('vercel.app') || host.includes('netlify.app')) {
      return 'preview';
    }
  }
  return 'production';
}

function normaliseBase(value) {
  if (!value || typeof value !== 'string') return '';
  return value.endsWith('/') ? value : `${value}/`;
}

function buildEcosystem(env) {
  const environment = detectEnvironment(env);
  const baseSet = environment === 'development'
    ? { ...DEV_URLS }
    : environment === 'preview'
      ? { ...PREVIEW_URLS }
      : { ...PRODUCTION_URLS };

  const overrides = {
    COSYdictionary: env.VITE_COSY_DICTIONARY_URL || env.COSY_DICTIONARY_URL,
    COSYtools: env.VITE_COSY_TOOLS_URL || env.COSY_TOOLS_URL
  };

  if (typeof window !== 'undefined' && window.COSY_CONFIG?.urls) {
    Object.assign(overrides, window.COSY_CONFIG.urls);
  }

  for (const [repo, value] of Object.entries(overrides)) {
    if (value) baseSet[repo] = value;
  }

  return Object.freeze(
    Object.fromEntries(Object.entries(baseSet).map(([repo, value]) => [repo, normaliseBase(value)]))
  );
}

const env = readRuntimeEnv();
export const ECOSYSTEM = buildEcosystem(env);
export const COSYDICTIONARY_BASE = ECOSYSTEM.COSYdictionary;
export const COSYTOOLS_BASE = ECOSYSTEM.COSYtools;

export function ecosystemUrl(repo, path = '') {
  const base = ECOSYSTEM[repo];
  if (!base) return '';
  const cleanPath = String(path || '').replace(/^\/+/, '');
  return cleanPath ? `${base}${cleanPath}` : base;
}

export function dictionaryUrl(term) {
  return `${COSYDICTIONARY_BASE}?q=${encodeURIComponent(String(term || '').trim())}`;
}

export function toolsUrl(path = '') {
  return ecosystemUrl('COSYtools', path);
}

export default ECOSYSTEM;
