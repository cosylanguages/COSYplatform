import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  NotebookPen,
  RotateCcw,
  TriangleAlert
} from 'lucide-react';
import SlideStage from '../components/classroom/SlideStage.jsx';
import { useAuth } from '../lib/auth.jsx';
import {
  filterHomeworkSlides,
  loadHomeworkLesson,
  loadStudentClassroomDashboard,
  normaliseSavedWords,
  saveHomeworkResponses,
  savedWordUrl
} from '../services/classroomPersistence.js';

function clamp(value, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(max, Math.trunc(number)));
}

function formatDate(value) {
  if (!value) return 'Date not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date not recorded';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function Spinner({ label }) {
  return (
    <span className="inline-flex items-center gap-2 font-reading text-sm text-ink-muted">
      <Loader2 size={15} className="animate-spin" /> {label}
    </span>
  );
}

function SavedWords({ words }) {
  const terms = normaliseSavedWords(words);
  if (!terms.length) {
    return <p className="font-reading text-sm text-ink-faint">No words were saved in this lesson.</p>;
  }
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {terms.map((term) => (
        <a
          key={term}
          href={savedWordUrl(term)}
          target="_blank"
          rel="noreferrer"
          className="group rounded-xl border border-border-soft bg-cream/60 px-3 py-2 transition hover:border-sage-soft hover:bg-sage-mist"
        >
          <span className="flex items-start justify-between gap-2">
            <span className="font-sans text-sm font-semibold text-ink group-hover:text-sage-dark">{term}</span>
            <ExternalLink size={12} className="mt-0.5 shrink-0 text-ink-faint group-hover:text-sage-dark" />
          </span>
          <span className="mt-0.5 block font-reading text-[0.68rem] text-ink-faint">Open in COSYdictionary</span>
        </a>
      ))}
    </div>
  );
}

function PastLessonCard({ session }) {
  const words = normaliseSavedWords(session.saved_words);
  return (
    <article className="rounded-card border border-border-soft bg-warm-white p-4 shadow-paper">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-sans text-[0.62rem] font-bold uppercase tracking-[0.16em] text-sage">Past lesson</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-ink">
            {session.lesson_title || session.lesson_id || 'Classroom lesson'}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 font-sans text-[0.65rem] font-semibold text-ink-muted">
          <CalendarDays size={12} /> {formatDate(session.ended_at || session.started_at)}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 font-sans text-[0.65rem] font-semibold uppercase tracking-wide text-ink-faint">
        <span className="inline-flex items-center gap-1"><BookOpen size={12} /> {words.length} word{words.length === 1 ? '' : 's'} learned</span>
        {session.lesson_id ? <span>· {session.lesson_id}</span> : null}
      </div>
      <SavedWords words={session.saved_words} />
    </article>
  );
}

function JsonHomeworkSlide({ slide, responses, onInput }) {
  const inputs = responses?.inputs || {};
  const choices = responses?.choices || {};
  return (
    <section className="rounded-card border border-border-soft bg-warm-white p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-3">
        <h3 className="font-display text-xl font-semibold text-ink">{slide.title || 'Homework'}</h3>
        {slide.stage ? (
          <span className="rounded-full bg-cream px-2.5 py-0.5 font-sans text-[0.62rem] font-semibold uppercase tracking-wide text-ink-muted">
            {slide.stage}
          </span>
        ) : null}
      </div>
      <div className="mt-4 space-y-3">
        {(slide.elements || []).map((element, index) => {
          const type = element.type || '';
          if (type === 'input' || type === 'studio-input' || type === 'essay') {
            return (
              <label key={index} className="block">
                <span className="mb-1 block font-reading text-xs font-semibold text-ink-muted">
                  {element.label || element.placeholder || 'Your answer'}
                </span>
                <textarea
                  value={inputs[index] || ''}
                  onChange={(event) => onInput(index, event.target.value)}
                  placeholder={element.placeholder || 'Write your answer…'}
                  rows={type === 'essay' ? 5 : 2}
                  className="w-full rounded-xl border border-border-soft bg-cream/40 px-3 py-2 font-reading text-sm text-ink outline-none focus:border-sage-soft focus:bg-warm-white"
                />
              </label>
            );
          }
          if (type === 'test' || type === 'quiz') {
            return (
              <fieldset key={index} className="rounded-xl border border-border-soft bg-cream/40 p-3">
                <legend className="px-1 font-reading text-sm font-semibold text-ink">
                  {element.content || element.question || 'Choose an answer'}
                </legend>
                <div className="mt-2 space-y-1.5">
                  {(element.options || []).map((option) => (
                    <label key={option} className="flex cursor-pointer items-center gap-2 rounded-lg bg-warm-white px-3 py-2 font-reading text-sm text-ink-muted">
                      <input
                        type="radio"
                        name={`${slide.id}-${index}`}
                        value={option}
                        checked={choices[index] === option}
                        onChange={() => onInput(index, option, true)}
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }
          if (type === 'record') {
            return (
              <p key={index} className="rounded-xl bg-sage-mist px-3 py-2 font-reading text-sm text-sage-deep">
                🎙 {element.content || 'Record your answer.'}
              </p>
            );
          }
          if (type === 'blockquote') {
            return (
              <blockquote key={index} className="whitespace-pre-line rounded-r-xl border-l-2 border-sage-soft bg-sage-mist/60 px-3 py-2 font-reading text-sm leading-relaxed text-ink-muted">
                {element.content}
              </blockquote>
            );
          }
          if (element.content) {
            return (
              <p key={index} className="whitespace-pre-line font-reading text-sm leading-relaxed text-ink-soft">
                {element.content}
              </p>
            );
          }
          return null;
        })}
      </div>
    </section>
  );
}

function HomeworkRunner({ assignment, client, studentId, onCompleted }) {
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [responses, setResponses] = useState(assignment.responses || {});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [finished, setFinished] = useState(Boolean(assignment.completed_at));
  const saveTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLesson(null);
    setLoading(true);
    setError('');
    setSlideIndex(0);
    setResponses(assignment.responses || {});
    setFinished(Boolean(assignment.completed_at));

    loadHomeworkLesson(assignment.lesson_id)
      .then((nextLesson) => {
        if (cancelled) return;
        setLesson(nextLesson);
        setLoading(false);
      })
      .catch((loadError) => {
        if (cancelled) return;
        setError(loadError.message || 'The homework lesson could not be loaded.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assignment.id, assignment.lesson_id, assignment.responses]);

  const slides = useMemo(
    () => filterHomeworkSlides(lesson, assignment.slide_ids || []),
    [assignment.slide_ids, lesson]
  );
  const safeIndex = clamp(slideIndex, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeIndex] || null;

  useEffect(() => {
    setSlideIndex((current) => clamp(current, Math.max(0, slides.length - 1)));
  }, [slides.length]);

  const persist = useCallback(async (nextResponses, completedAt) => {
    setSaving(true);
    setSaveError('');
    try {
      await saveHomeworkResponses(client, assignment.id, {
        studentId,
        responses: nextResponses,
        completedAt
      });
      return true;
    } catch (persistError) {
      setSaveError(persistError.message || 'Your answers could not be saved.');
      return false;
    } finally {
      setSaving(false);
    }
  }, [assignment.id, client, studentId]);

  useEffect(() => {
    if (loading || error) return undefined;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      persist(responses);
    }, 650);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [error, loading, persist, responses]);

  const handleExerciseInput = useCallback((payload) => {
    if (!payload?.slideId) return;
    setResponses((current) => ({
      ...current,
      [payload.slideId]: {
        ...(current[payload.slideId] || {}),
        gaps: payload.gaps || {},
        matching: payload.matching || {}
      }
    }));
  }, []);

  const handleJsonInput = useCallback((slideId, index, value, isChoice = false) => {
    setResponses((current) => {
      const previous = current[slideId] || {};
      const field = isChoice ? 'choices' : 'inputs';
      return {
        ...current,
        [slideId]: {
          ...previous,
          [field]: {
            ...(previous[field] || {}),
            [index]: value
          }
        }
      };
    });
  }, []);

  const finish = async () => {
    const saved = await persist(responses, new Date().toISOString());
    if (!saved) return;
    setFinished(true);
    onCompleted?.();
  };

  if (loading) {
    return (
      <div className="rounded-card border border-border-soft bg-warm-white p-6 shadow-paper">
        <Spinner label="Loading homework…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-card border border-error/30 bg-warm-white p-6 shadow-paper">
        <p className="flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-[0.16em] text-error">
          <TriangleAlert size={15} /> Homework unavailable
        </p>
        <p className="mt-2 font-reading text-sm leading-relaxed text-ink-muted">{error}</p>
        <p className="mt-1 font-reading text-xs text-ink-faint">
          The lesson file <code className="rounded bg-cream px-1">{assignment.lesson_id}</code> could not be opened.
        </p>
      </div>
    );
  }

  if (!slides.length) {
    return (
      <div className="rounded-card border border-border-soft bg-warm-white p-6 shadow-paper">
        <p className="font-reading text-sm text-ink-muted">This assignment has no slides to show.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-sans text-[0.62rem] font-bold uppercase tracking-[0.16em] text-sage">Homework</p>
          <h3 className="font-display text-lg font-semibold text-ink">{lesson.title}</h3>
        </div>
        <span className="rounded-full bg-cream px-3 py-1 font-sans text-[0.65rem] font-semibold text-ink-muted">
          {slides.length} assigned slide{slides.length === 1 ? '' : 's'}
        </span>
      </div>

      {lesson.kind === 'json' || activeSlide.kind === 'json' ? (
        <div className="space-y-3">
          <JsonHomeworkSlide
            slide={activeSlide}
            responses={responses[activeSlide.id] || {}}
            onInput={(index, value, isChoice) => handleJsonInput(activeSlide.id, index, value, isChoice)}
          />
          <div className="flex items-center justify-between gap-2 rounded-card border border-border-soft bg-warm-white px-3 py-2 shadow-paper">
            <button
              type="button"
              onClick={() => setSlideIndex(safeIndex - 1)}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 font-sans text-xs font-semibold text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={13} /> Previous
            </button>
            <span className="font-sans text-[0.65rem] font-semibold uppercase tracking-wide text-ink-faint">
              {safeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => setSlideIndex(safeIndex + 1)}
              disabled={safeIndex >= slides.length - 1}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 font-sans text-xs font-semibold text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ArrowRight size={13} />
            </button>
          </div>
        </div>
      ) : (
        <SlideStage
          slide={activeSlide}
          slideIndex={safeIndex}
          totalSlides={slides.length}
          viewRole="student"
          syncEnabled={false}
          revealAnswers={false}
          instantCheck
          initialResponses={responses[activeSlide.id] || {}}
          onExerciseInput={handleExerciseInput}
          onPrev={() => setSlideIndex(safeIndex - 1)}
          onNext={() => setSlideIndex(safeIndex + 1)}
          lessonEnded={false}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border-soft bg-warm-white px-4 py-3 shadow-paper">
        <div>
          <p className="font-reading text-sm text-ink-muted">
            {finished
              ? 'You marked this homework done.'
              : 'Answers check as you type. Your work saves automatically.'}
          </p>
          {saving ? <p className="mt-1 font-reading text-xs text-ink-faint">Saving…</p> : null}
          {saveError ? <p className="mt-1 font-reading text-xs text-error">{saveError}</p> : null}
        </div>
        <button
          type="button"
          onClick={finish}
          disabled={finished || saving}
          className="inline-flex items-center gap-2 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white transition enabled:hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {finished ? <CheckCircle2 size={15} /> : <NotebookPen size={15} />}
          {finished ? 'Homework done' : 'Mark homework done'}
        </button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { client, user, profile, status: authStatus } = useAuth();
  const [data, setData] = useState({ sessions: [], homework: [] });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');

  const load = useCallback(async () => {
    if (!client || !user) {
      setData({ sessions: [], homework: [] });
      setStatus('ready');
      return;
    }
    setStatus('loading');
    setError('');
    try {
      const next = await loadStudentClassroomDashboard(client, user.id);
      setData(next);
      setStatus('ready');
    } catch (loadError) {
      setError(loadError.message || 'Your classroom data could not be loaded.');
      setStatus('error');
    }
  }, [client, user]);

  useEffect(() => {
    if (authStatus === 'loading') return;
    load();
  }, [authStatus, load]);

  const pending = useMemo(
    () => data.homework.filter((assignment) => !assignment.completed_at),
    [data.homework]
  );
  const completed = useMemo(
    () => data.homework.filter((assignment) => assignment.completed_at),
    [data.homework]
  );
  const selected = data.homework.find((assignment) => assignment.id === selectedId) || pending[0] || null;

  useEffect(() => {
    if (!selectedId && pending[0]) setSelectedId(pending[0].id);
    const current = data.homework.find((assignment) => assignment.id === selectedId);
    if (selectedId && (!current || current.completed_at)) {
      setSelectedId(pending[0]?.id || '');
    }
  }, [data.homework, pending, selectedId]);

  if (authStatus === 'loading') {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16">
        <Spinner label="Opening your dashboard…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <div className="rounded-card border border-border-soft bg-warm-white p-8 shadow-paper">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-pale text-sage-dark">
            <GraduationCap size={22} />
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-ink">Your learning dashboard</h1>
          <p className="mt-2 font-reading text-sm leading-relaxed text-ink-muted">
            Sign in to see finished lessons, the words you saved and the homework your teacher assigned.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white hover:bg-sage-dark"
          >
            Sign in <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-sage">Student dashboard</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-ink">
            {profile?.display_name ? `${profile.display_name}'s learning` : 'Your learning'}
          </h1>
          <p className="mt-2 max-w-2xl font-reading text-sm leading-relaxed text-ink-muted">
            Revisit the words from your last lesson and finish homework at your own pace.
          </p>
        </div>
        <Link to="/catalog" className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-warm-white px-3.5 py-2 text-sm font-semibold text-ink-muted hover:border-sage-soft">
          <ArrowLeft size={14} /> Catalog
        </Link>
      </div>

      {status === 'loading' ? (
        <div className="mt-8"><Spinner label="Loading your lessons…" /></div>
      ) : null}

      {status === 'error' ? (
        <div className="mt-8 rounded-card border border-error/30 bg-warm-white p-6 shadow-paper">
          <p className="flex items-center gap-2 font-sans text-xs font-bold uppercase tracking-[0.16em] text-error">
            <TriangleAlert size={15} /> Dashboard unavailable
          </p>
          <p className="mt-2 font-reading text-sm text-ink-muted">{error}</p>
          <button type="button" onClick={load} className="mt-4 inline-flex items-center gap-2 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white hover:bg-sage-dark">
            <RotateCcw size={14} /> Try again
          </button>
        </div>
      ) : null}

      {status === 'ready' ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Pending homework</h2>
                <p className="mt-1 font-reading text-sm text-ink-muted">
                  {pending.length ? `${pending.length} assignment${pending.length === 1 ? '' : 's'} waiting.` : 'Nothing waiting right now.'}
                </p>
              </div>
              {completed.length ? (
                <span className="rounded-full bg-cream px-3 py-1 font-sans text-[0.65rem] font-semibold text-ink-muted">
                  {completed.length} done
                </span>
              ) : null}
            </div>

            {pending.length ? (
              <div className="mt-4 space-y-3">
                {pending.map((assignment) => (
                  <button
                    key={assignment.id}
                    type="button"
                    onClick={() => setSelectedId(assignment.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-card border px-4 py-3 text-left shadow-paper transition ${
                      selected?.id === assignment.id
                        ? 'border-sage-soft bg-sage-mist'
                        : 'border-border-soft bg-warm-white hover:border-sage-soft'
                    }`}
                  >
                    <span>
                      <span className="block font-sans text-sm font-semibold text-ink">
                        {assignment.lesson_id || 'Classroom homework'}
                      </span>
                      <span className="mt-0.5 block font-reading text-xs text-ink-muted">
                        {Array.isArray(assignment.slide_ids) ? assignment.slide_ids.length : 0} slide
                        {Array.isArray(assignment.slide_ids) && assignment.slide_ids.length === 1 ? '' : 's'} · assigned {formatDate(assignment.created_at)}
                      </span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-sage-dark" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-card border border-border-soft bg-warm-white p-6 shadow-paper">
                <p className="font-reading text-sm text-ink-muted">
                  Your teacher has not assigned homework yet. When a live lesson ends, the slides marked as homework appear here.
                </p>
              </div>
            )}

            {selected ? (
              <div className="mt-5">
                <HomeworkRunner
                  key={selected.id}
                  assignment={selected}
                  client={client}
                  studentId={user.id}
                  onCompleted={load}
                />
              </div>
            ) : null}
          </section>

          <section>
            <h2 className="font-display text-2xl font-semibold text-ink">Past lessons</h2>
            <p className="mt-1 font-reading text-sm text-ink-muted">Words learned today stay here for review.</p>
            <div className="mt-4 space-y-3">
              {data.sessions.length ? (
                data.sessions.map((session) => <PastLessonCard key={session.session_id || session.id} session={session} />)
              ) : (
                <div className="rounded-card border border-border-soft bg-warm-white p-6 shadow-paper">
                  <p className="font-reading text-sm text-ink-muted">
                    No finished lessons yet. Your saved words appear after your teacher ends a lesson.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
