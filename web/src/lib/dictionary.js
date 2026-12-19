/**
 * Compatibility exports for the live lookup service.
 *
 * The implementation moved to src/services/cosyLookup.js so the classroom can
 * share one cache and one COSYdata/COSYtools contract. Existing imports keep
 * working through these aliases.
 */
export {
  lookupCosyEntry as lookupDictionaryEntry,
  dictionaryUrl,
  clearLookupCache,
  COSYDATA_BASE,
  COSYTOOLS_BASE
} from '../services/cosyLookup.js';

export { COSYDATA_BASE as DICTIONARY_SITE, COSYTOOLS_BASE as TOOLS_SITE } from '../config/ecosystem.js';
