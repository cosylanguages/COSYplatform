import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Languages, Loader2, Search, Sparkles, Trash2, X } from 'lucide-react';
import { lookupDictionaryEntry, DICTIONARY_SITE, TOOLS_SITE } from '../../lib/dictionary.js';

function DictionaryResult({ result }) {
  if (!result) return null;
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
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={result.dictionaryUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-warm-white px-2.5 py-1 text-[0.65rem] font-semibold text-sage-dark hover:border-sage-soft"
        >
          COSYdata <ExternalLink size={10} />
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

export default function ReferenceSidebar({
  open,
  onClose,
  words,
  lookupTerm,
  lookupHint,
  onLookup,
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

  const runLookup = async (term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setError('');
    setResult(null);
    setSearched(clean);
    try {
      const entry = await lookupDictionaryEntry(clean, { lang, level });
      if (requestRef.current !== requestId) return;
      setResult(entry);
    } catch (lookupError) {
      if (requestRef.current !== requestId) return;
      setError(lookupError.message || 'The dictionary could not be reached.');
    } finally {
      if (requestRef.current === requestId) setLoading(false);
    }
  };

  useEffect(() => {
    if (!lookupTerm) return;
    setQuery(lookupTerm);
    runLookup(lookupTerm);
    // The lookup is deliberately tied to the term, not to every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupTerm]);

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
              onLookup(query.trim());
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
            <div className="flex items-center gap-2 rounded-xl border border-border-soft bg-cream/50 px-3 py-3 text-sm text-ink-muted">
              <Loader2 size={15} className="animate-spin text-sage" /> Searching COSYdata…
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl border border-error/30 bg-error-light px-3 py-3">
              <p className="font-sans text-xs font-bold uppercase tracking-[0.14em] text-error">Dictionary offline</p>
              <p className="mt-1 font-reading text-sm text-ink-muted">{error}</p>
              <a href={DICTIONARY_SITE} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                Open COSYdata <ExternalLink size={11} />
              </a>
            </div>
          ) : null}

          {!loading && !error && searched && !result ? (
            <div className="rounded-xl border border-border-soft bg-cream/50 px-3 py-3">
              <p className="font-reading text-sm text-ink-muted">
                No dictionary entry for <span className="font-semibold text-ink">“{searched}”</span> yet.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`${DICTIONARY_SITE}?q=${encodeURIComponent(searched)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Search COSYdata <ExternalLink size={11} />
                </a>
                <a href={TOOLS_SITE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline">
                  Open COSYtools <ExternalLink size={11} />
                </a>
              </div>
            </div>
          ) : null}

          {!loading && result ? <DictionaryResult result={result} /> : null}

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
                <Sparkles size={13} className="mr-1 inline text-sage" /> Click a highlighted term or a vocabulary word to collect it here.
              </p>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
