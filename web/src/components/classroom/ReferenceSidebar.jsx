import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, ExternalLink, Languages, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { lookupCosyEntry } from '../../services/cosyLookup.js';
import { COSYDICTIONARY_BASE as DICTIONARY_SITE, COSYTOOLS_BASE as TOOLS_SITE } from '../../config/ecosystem.js';

function savedWord(words, term) {
  const clean = String(term || '').trim().toLowerCase();
  return Boolean(clean) && (words || []).some((word) => String(word || '').trim().toLowerCase() === clean);
}

function FormValue({ form }) {
  if (typeof form === 'string') return <span>{form}</span>;
  return (
    <>
      <span className="mr-1 font-sans text-[0.6rem] font-bold uppercase tracking-wide text-ink-faint">{form.label}</span>
      <span>{form.value}</span>
    </>
  );
}

function ConjugationSection({ groups }) {
  if (!groups?.length) return null;
  return (
    <section className="mt-3 border-t border-sage-soft/30 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.16em] text-sage-dark">Conjugation</h4>
        <span className="font-sans text-[0.6rem] font-semibold uppercase tracking-wide text-ink-faint">COSYtools</span>
      </div>
      <div className="mt-2 space-y-2">
        {groups.map((group) => (
          <div key={group.id} className="rounded-lg border border-border-soft bg-warm-white/70 px-2.5 py-2">
            <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">{group.label}</p>
            <ul className="mt-1 grid gap-x-3 gap-y-0.5 sm:grid-cols-2">
              {group.forms.map((form, index) => (
                <li key={`${group.id}-${index}`} className="font-reading text-xs leading-relaxed text-ink-soft">
                  <FormValue form={form} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function PrepositionSection({ entries }) {
  if (!entries?.length) return null;
  return (
    <section className="mt-3 border-t border-sage-soft/30 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.16em] text-sage-dark">Verb + preposition</h4>
        <span className="font-sans text-[0.6rem] font-semibold uppercase tracking-wide text-ink-faint">COSYtools</span>
      </div>
      <div className="mt-2 space-y-2">
        {entries.map((entry, index) => (
          <div key={`${entry.preposition}-${index}`} className="rounded-lg border border-border-soft bg-warm-white/70 px-2.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-sage-mist px-2 py-0.5 font-sans text-[0.6rem] font-bold uppercase tracking-wide text-sage-deep">
                {entry.preposition || 'direct object'}
              </span>
              {entry.pattern ? <span className="font-reading text-xs text-ink-soft">{entry.pattern}</span> : null}
            </div>
            {entry.rule ? <p className="mt-1 font-reading text-xs leading-relaxed text-ink-muted">{entry.rule}</p> : null}
            {entry.examples?.length ? (
              <ul className="mt-1 space-y-0.5">
                {entry.examples.map((example, exampleIndex) => (
                  <li key={exampleIndex} className="font-reading text-xs leading-relaxed text-ink-muted">“{example}”</li>
                ))}
              </ul>
            ) : null}
            {entry.mistake ? <p className="mt-1 font-reading text-[0.7rem] leading-relaxed text-error">{entry.mistake}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function DictionaryResult({ result, words, onSaveWord }) {
  if (!result) return null;
  const saved = savedWord(words, result.word);
  return (
    <article className="rounded-xl border border-sage-soft/40 bg-sage-mist/50 p-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3 className="font-display text-xl font-semibold text-ink">{result.word}</h3>
        {result.pos ? <span className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.14em] text-sage-dark">{result.pos}</span> : null}
        {result.level ? <span className="rounded-full bg-warm-white px-2 py-0.5 font-sans text-[0.6rem] font-bold uppercase tracking-wide text-ink-faint">{result.level}</span> : null}
      </div>
      {result.transcription ? <p className="mt-0.5 font-reading text-sm text-ink-muted">{result.transcription}</p> : null}
      {result.definition ? <p className="mt-2 font-reading text-sm leading-relaxed text-ink">{result.definition}</p> : null}
      {result.examples?.length ? (
        <ul className="mt-2 space-y-1">
          {result.examples.map((example, index) => (
            <li key={index} className="font-reading text-sm leading-relaxed text-ink-muted">“{example}”</li>
          ))}
        </ul>
      ) : null}
      {result.collocations?.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {result.collocations.map((collocation) => (
            <span key={collocation} className="rounded-full bg-warm-white/80 px-2 py-0.5 font-reading text-[0.7rem] text-ink-muted">{collocation}</span>
          ))}
        </div>
      ) : null}
      <ConjugationSection groups={result.conjugations} />
      <PrepositionSection entries={result.prepositions} />
      <div className="mt-3 flex flex-wrap gap-2">
        {onSaveWord ? (
          <button
            type="button"
            onClick={() => onSaveWord(result.word)}
            disabled={saved}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold ${
              saved
                ? 'border border-success/30 bg-success-light text-success'
                : 'bg-sage text-warm-white hover:bg-sage-dark'
            }`}
          >
            {saved ? <Check size={11} /> : <Plus size={11} />}
            {saved ? 'Saved to lesson wordlist' : 'Save to lesson wordlist'}
          </button>
        ) : null}
        <a
          href={result.dictionaryUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-warm-white px-2.5 py-1 text-[0.65rem] font-semibold text-sage-dark hover:border-sage-soft"
        >
          COSYdictionary <ExternalLink size={10} />
        </a>
        <a
          href={result.toolsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-warm-white px-2.5 py-1 text-[0.65rem] font-semibold text-sage-dark hover:border-sage-soft"
        >
          COSYtools <ExternalLink size={10} />
        </a>
      </div>
    </article>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading dictionary entry" aria-live="polite">
      <div className="rounded-xl border border-border-soft bg-cream/50 p-3">
        <div className="h-5 w-1/2 animate-pulse rounded-full bg-cream-dark" />
        <div className="mt-2 h-3 w-1/3 animate-pulse rounded-full bg-cream-dark" />
        <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-cream-dark" />
        <div className="mt-2 h-3 w-5/6 animate-pulse rounded-full bg-cream-dark" />
        <div className="mt-4 h-16 animate-pulse rounded-lg bg-cream-dark/70" />
      </div>
      <div className="h-10 w-2/3 animate-pulse rounded-full bg-cream-dark/70" />
    </div>
  );
}

export default function ReferenceSidebar({
  open,
  onClose,
  words = [],
  lookupTerm,
  lookupHint,
  onLookup,
  onSaveWord,
  onRemoveWord,
  lang,
  level
}) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState('');
  const requestRef = useRef(0);

  const runLookup = useCallback(async (term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setError('');
    setResult(null);
    setSearched(clean);
    try {
      const entry = await lookupCosyEntry(clean, { lang, level });
      if (requestRef.current !== requestId) return;
      setResult(entry);
    } catch (lookupError) {
      if (requestRef.current !== requestId) return;
      setError(lookupError.message || 'The ecosystem could not be reached.');
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  }, [lang, level]);

  useEffect(() => {
    if (!lookupTerm) return;
    setQuery(lookupTerm);
    runLookup(lookupTerm);
  }, [lookupTerm, runLookup]);

  useEffect(() => {
    if (!open) return undefined;
    const clean = query.trim();
    if (clean.length < 2 || clean === searched) return undefined;
    const timer = setTimeout(() => {
      runLookup(clean);
    }, 350);
    return () => clearTimeout(timer);
  }, [open, query, runLookup, searched]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close reference"
        onClick={onClose}
        className="absolute inset-0 bg-sage-deep/25 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="reference-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto border-l border-border-soft bg-warm-white shadow-lift"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-soft bg-warm-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sage-mist text-sage-dark">
              <BookOpen size={17} />
            </span>
            <div>
              <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-sage">Live reference</p>
              <h2 id="reference-title" className="font-display text-lg font-semibold text-ink">Dictionary &amp; verbs</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full border border-border-soft text-ink-muted hover:border-sage-soft hover:text-sage-dark"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onLookup?.(query.trim(), '', { broadcast: false });
              runLookup(query);
            }}
            className="space-y-2"
          >
            <label htmlFor="reference-search" className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-faint">
              Look up a word or phrase
            </label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                <input
                  id="reference-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g. look forward to"
                  autoComplete="off"
                  className="w-full rounded-full border border-border-soft bg-cream/50 py-2 pl-9 pr-3 font-reading text-sm text-ink outline-none focus:border-sage"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-sage px-4 py-2 text-xs font-semibold text-warm-white hover:bg-sage-dark"
              >
                Look up
              </button>
            </div>
            {lookupHint ? (
              <p className="inline-flex items-center gap-1 font-sans text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-sage-dark">
                <Languages size={11} /> {lookupHint}
              </p>
            ) : null}
          </form>

          {loading ? (
            <div>
              <p className="mb-2 inline-flex items-center gap-1 font-sans text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-sage-dark">
                Searching COSYdictionary and COSYtools…
              </p>
              <LoadingSkeleton />
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl border border-error/30 bg-error-light px-3 py-3">
              <p className="font-sans text-xs font-bold uppercase tracking-[0.14em] text-error">Ecosystem offline</p>
              <p className="mt-1 font-reading text-sm text-ink-muted">{error}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={DICTIONARY_SITE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Open COSYdictionary <ExternalLink size={11} />
                </a>
                <a href={TOOLS_SITE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Open COSYtools <ExternalLink size={11} />
                </a>
              </div>
            </div>
          ) : null}

          {!loading && !error && searched && !result ? (
            <div className="rounded-xl border border-border-soft bg-cream/50 px-3 py-3">
              <p className="font-reading text-sm text-ink-muted">
                No COSYdictionary or COSYtools entry for <span className="font-semibold text-ink">“{searched}”</span> yet.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`${DICTIONARY_SITE}?q=${encodeURIComponent(searched)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Search COSYdictionary <ExternalLink size={11} />
                </a>
                <a href={TOOLS_SITE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Open COSYtools <ExternalLink size={11} />
                </a>
              </div>
            </div>
          ) : null}

          {!loading && result ? <DictionaryResult result={result} words={words} onSaveWord={onSaveWord} /> : null}

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-faint">Words learned today</h3>
              <span className="rounded-full bg-sage-mist px-2 py-0.5 font-sans text-[0.6rem] font-bold text-sage-deep">{words.length}</span>
            </div>
            {words.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {words.map((word) => (
                  <li key={word} className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-cream/60 py-1 pl-2.5 pr-1">
                    <button
                      type="button"
                      onClick={() => {
                        onLookup(word);
                        runLookup(word);
                      }}
                      className="font-sans text-xs font-semibold text-ink hover:text-sage-dark"
                    >
                      {word}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveWord(word)}
                      className="grid h-5 w-5 place-items-center rounded-full text-ink-faint hover:bg-warm-white hover:text-error"
                      aria-label={`Remove ${word}`}
                    >
                      <Trash2 size={10} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-border-soft px-3 py-3 font-reading text-sm text-ink-muted">
                <Sparkles size={13} className="mr-1 inline text-sage" /> Click a highlighted term, double-click any lesson word, or search above. Save a result to add it here.
              </p>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
