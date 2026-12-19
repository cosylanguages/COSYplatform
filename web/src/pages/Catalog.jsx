import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import CourseCard from '../components/CourseCard.jsx';
import { EmptyState, ErrorState, Loading } from '../components/State.jsx';
import { groupManifest, isAvailable, loadManifest } from '../lib/data.js';

export default function Catalog() {
  const [manifest, setManifest] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [params, setParams] = useSearchParams();
  const familyFilter = params.get('family') || '';

  useEffect(() => {
    let cancelled = false;
    loadManifest()
      .then((data) => {
        if (!cancelled) setManifest(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = useMemo(() => groupManifest(manifest || []), [manifest]);
  const activeLanguage = language || grouped[0]?.code || '';
  const current = grouped.find((entry) => entry.code === activeLanguage);

  const families = useMemo(() => {
    if (!current) return [];
    const list = [...current.families.values()];
    const filtered = familyFilter ? list.filter((family) => family.key === familyFilter) : list;
    const needle = query.trim().toLowerCase();
    return filtered
      .map((family) => ({
        ...family,
        courses: needle
          ? family.courses.filter((course) => `${course.title} ${course.level} ${course.track}`.toLowerCase().includes(needle))
          : family.courses
      }))
      .filter((family) => family.courses.length > 0);
  }, [current, familyFilter, query]);

  const setFamily = (key) => {
    const next = new URLSearchParams(params);
    if (!key) next.delete('family');
    else next.set('family', key);
    setParams(next, { replace: true });
  };

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <ErrorState message={error} />
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <Loading label="Loading the course catalog…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">Catalog</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-ink">Choose a language, then a course</h1>
        <p className="mt-3 text-ink-muted">
          Every published course in the manifest. A course marked “Soon” is visible so you can see the shape of the shelf before it opens.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {grouped.map((entry) => {
          const available = [...entry.families.values()].reduce((total, family) => total + family.courses.filter(isAvailable).length, 0);
          const active = entry.code === activeLanguage;
          return (
            <button
              key={entry.code}
              type="button"
              onClick={() => setLanguage(entry.code)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                active ? 'border-sage bg-sage text-warm-white' : 'border-border-soft bg-warm-white text-ink-soft hover:border-sage-soft'
              }`}
            >
              <span className={`rounded px-1.5 py-0.5 text-[0.6rem] font-bold tracking-[0.08em] ${active ? 'bg-warm-white/20' : 'bg-cream-dark text-ink-muted'}`}>
                {entry.code.toUpperCase()}
              </span>
              {entry.name}
              <span className={`rounded-full px-1.5 text-[0.65rem] font-semibold ${active ? 'bg-warm-white/20' : 'bg-cream-dark text-ink-faint'}`}>{available}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-card border border-border-soft bg-warm-white p-3 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-xl bg-cream px-3 py-2">
          <Search size={16} className="text-ink-faint" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a course…"
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
            aria-label="Search courses"
          />
          {query ? (
            <button type="button" onClick={() => setQuery('')} className="text-ink-faint hover:text-ink" aria-label="Clear search">
              <X size={15} />
            </button>
          ) : null}
        </label>
        <div className="flex items-center gap-2 overflow-x-auto">
          <SlidersHorizontal size={15} className="shrink-0 text-ink-faint" />
          <button
            type="button"
            onClick={() => setFamily('')}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${!familyFilter ? 'bg-sage-pale text-sage-dark' : 'text-ink-muted hover:bg-cream'}`}
          >
            All families
          </button>
          {[...(current?.families.values() || [])].map((family) => (
            <button
              key={family.key}
              type="button"
              onClick={() => setFamily(family.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                familyFilter === family.key ? 'bg-sage-pale text-sage-dark' : 'text-ink-muted hover:bg-cream'
              }`}
            >
              {family.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 space-y-10">
        {families.length === 0 ? (
          <EmptyState title="No course matches this search">
            Try another word, or <button type="button" className="font-semibold text-sage-dark underline" onClick={() => { setQuery(''); setFamily(''); }}>clear the filters</button>.
          </EmptyState>
        ) : (
          families.map((family) => (
            <section key={family.key}>
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-ink">{family.label}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{family.blurb}</p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">{family.courses.length} courses</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {family.courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
