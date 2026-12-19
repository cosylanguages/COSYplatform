import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, TriangleAlert } from 'lucide-react';
import ClassroomTopBar from '../components/classroom/ClassroomTopBar.jsx';
import SlideStage from '../components/classroom/SlideStage.jsx';
import TeacherControlDrawer from '../components/classroom/TeacherControlDrawer.jsx';
import ReferenceSidebar from '../components/classroom/ReferenceSidebar.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useClassroomSession } from '../lib/classroom-session.js';
import { languageInfo, loadText } from '../lib/data.js';
import { LessonXmlError, parseLessonXml, toStudentLesson } from '../utils/parseLessonXml.js';

const LESSON_ID = /^[a-z0-9][a-z0-9._-]*$/i;

function collectVocabulary(lesson) {
  const seen = new Set();
  const words = [];
  for (const slide of lesson.slides) {
    for (const block of slide.blocks) {
      if (block.type !== 'vocab-list') continue;
      for (const item of block.items) {
        const key = item.word.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        words.push(item.word.trim());
      }
    }
  }
  return words;
}

function clamp(value, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(max, Math.trunc(number)));
}

function ClassroomFrame({ children }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#fffdf8_0%,_#faf7f2_42%,_#f1ebe1_100%)] text-ink">
      {children}
    </div>
  );
}

function LoadingScreen() {
  return (
    <ClassroomFrame>
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-16">
        <div className="rounded-card border border-border-soft bg-warm-white p-8 shadow-paper">
          <div className="flex items-center gap-2 text-sage-dark">
            <Loader2 size={18} className="animate-spin" />
            <span className="font-sans text-xs font-bold uppercase tracking-[0.18em]">Preparing the classroom</span>
          </div>
          <div className="mt-6 space-y-3" aria-hidden="true">
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-cream-dark" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-cream-dark" />
            <div className="mt-6 h-24 animate-pulse rounded-xl bg-cream/70" />
            <div className="h-3 w-5/6 animate-pulse rounded-full bg-cream-dark" />
            <div className="h-3 w-3/4 animate-pulse rounded-full bg-cream-dark" />
          </div>
        </div>
      </div>
    </ClassroomFrame>
  );
}

function ErrorScreen({ message }) {
  return (
    <ClassroomFrame>
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-16">
        <div className="rounded-card border border-error/30 bg-warm-white p-8 shadow-paper">
          <div className="flex items-center gap-2 text-error">
            <TriangleAlert size={20} />
            <p className="font-sans text-xs font-bold uppercase tracking-[0.18em]">This lesson could not open</p>
          </div>
          <p className="mt-3 font-reading text-sm leading-relaxed text-ink-muted">{message}</p>
          <p className="mt-2 font-reading text-xs leading-relaxed text-ink-faint">
            Check that the lesson file exists at <code className="rounded bg-cream px-1 py-0.5">public/data/lessons/&lt;lessonId&gt;.xml</code> and that its XML is well formed.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/catalog" className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white hover:bg-sage-dark">
              <ArrowLeft size={14} /> Back to catalog
            </Link>
            <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-4 py-2 text-sm font-semibold text-ink-muted hover:border-sage-soft">
              Home
            </Link>
          </div>
        </div>
      </div>
    </ClassroomFrame>
  );
}

export default function Classroom() {
  const { lessonId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { role, status, client, user, profile } = useAuth();

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);
  const [syncEnabled, setSyncEnabled] = useState(true);
  const [answersRevealed, setAnswersRevealed] = useState(false);
  const [lessonEnded, setLessonEnded] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [lookupTerm, setLookupTerm] = useState('');
  const [lookupHint, setLookupHint] = useState('');
  const [words, setWords] = useState([]);

  const canTeach = role === 'teacher' || role === 'founder';
  const requestedRole = params.get('role');
  const viewRole = requestedRole === 'teacher' && canTeach ? 'teacher' : 'student';
  const isTeacher = viewRole === 'teacher';
  const roleNotice = requestedRole === 'teacher' && !canTeach && status !== 'loading';

  const session = useClassroomSession({
    client,
    lessonId,
    role: viewRole,
    user,
    name: profile?.display_name || user?.email || 'Guest'
  });
  const { connected, presence, send, lastEvent } = session;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setLesson(null);
    setSlideIndex(0);
    setAnswersRevealed(false);
    setLessonEnded(false);
    setWords([]);
    setLookupTerm('');
    setLookupHint('');
    setReferenceOpen(false);
    setTeacherOpen(false);

    if (!LESSON_ID.test(lessonId)) {
      setError('That lesson id is not valid.');
      setLoading(false);
      return undefined;
    }

    loadText(`data/lessons/${lessonId}.xml`)
      .then((xml) => {
        if (cancelled) return;
        const parsed = parseLessonXml(xml);
        setLesson(parsed);
        setWords(collectVocabulary(parsed));
        setLoading(false);
      })
      .catch((loadError) => {
        if (cancelled) return;
        const message = loadError instanceof LessonXmlError
          ? loadError.message
          : loadError.message || 'The lesson file could not be loaded.';
        setError(message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  const studentLesson = useMemo(() => (lesson ? toStudentLesson(lesson) : null), [lesson]);
  const activeLesson = isTeacher ? lesson : studentLesson;
  const slides = activeLesson?.slides || [];
  const totalSlides = slides.length;
  const safeIndex = clamp(slideIndex, Math.max(0, totalSlides - 1));
  const activeSlide = slides[safeIndex] || null;
  const teacherSlide = lesson?.slides[safeIndex] || null;
  const language = languageInfo(lesson?.lang);
  const followingTeacher = !isTeacher && syncEnabled && presence.teacher > 0;

  useEffect(() => {
    if (!isTeacher) setTeacherOpen(false);
  }, [isTeacher]);

  useEffect(() => {
    if (totalSlides === 0) return;
    setSlideIndex((current) => clamp(current, totalSlides - 1));
  }, [totalSlides]);

  const goToSlide = useCallback((next) => {
    if (!totalSlides) return;
    const target = clamp(next, totalSlides - 1);
    setSlideIndex(target);
    if (isTeacher && syncEnabled) send('slide-change', { index: target });
  }, [isTeacher, send, syncEnabled, totalSlides]);

  useEffect(() => {
    if (!lastEvent) return;
    const { event, payload } = lastEvent;

    if (!isTeacher) {
      if (event === 'slide-change' && syncEnabled) {
        setSlideIndex(clamp(payload?.index, Math.max(0, totalSlides - 1)));
      } else if (event === 'sync-toggle') {
        setSyncEnabled(Boolean(payload?.enabled));
      } else if (event === 'sync-state') {
        setSyncEnabled(Boolean(payload?.enabled));
        setAnswersRevealed(Boolean(payload?.revealed));
        if (payload?.enabled) setSlideIndex(clamp(payload?.index, Math.max(0, totalSlides - 1)));
      } else if (event === 'answers-reveal') {
        setAnswersRevealed(Boolean(payload?.revealed));
      } else if (event === 'lesson-end') {
        setLessonEnded(true);
      }
    } else if (event === 'sync-request') {
      send('sync-state', { enabled: syncEnabled, index: safeIndex, revealed: answersRevealed });
    }
  }, [answersRevealed, isTeacher, lastEvent, safeIndex, send, syncEnabled, totalSlides]);

  useEffect(() => {
    if (isTeacher || !connected) return;
    send('sync-request', {});
  }, [connected, isTeacher, send]);

  useEffect(() => {
    if (!isTeacher || !connected) return;
    send('sync-state', { enabled: syncEnabled, index: safeIndex, revealed: answersRevealed });
    // Announce the teacher's current state once the channel is live; later
    // changes travel as sync-toggle / slide-change / answers-reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, isTeacher, send]);

  useEffect(() => {
    if (!isTeacher || !totalSlides) return undefined;
    const handleKey = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      event.preventDefault();
      goToSlide(safeIndex + (event.key === 'ArrowRight' ? 1 : -1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goToSlide, isTeacher, safeIndex, totalSlides]);

  const toggleRole = () => {
    const next = new URLSearchParams(params);
    if (isTeacher) next.delete('role');
    else next.set('role', 'teacher');
    setParams(next, { replace: true });
  };

  const toggleSync = () => {
    if (!isTeacher) return;
    const next = !syncEnabled;
    setSyncEnabled(next);
    send('sync-toggle', { enabled: next });
    if (next) send('slide-change', { index: safeIndex });
  };

  const toggleReveal = () => {
    const next = !answersRevealed;
    setAnswersRevealed(next);
    if (isTeacher) send('answers-reveal', { revealed: next });
  };

  const endLesson = () => {
    setLessonEnded(true);
    if (isTeacher) send('lesson-end', {});
  };

  const addWord = (term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setWords((current) => {
      if (current.some((word) => word.toLowerCase() === clean.toLowerCase())) return current;
      return [...current, clean];
    });
  };

  const handleLookup = (term, hint = '') => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setLookupTerm(clean);
    setLookupHint(hint || '');
    setReferenceOpen(true);
    addWord(clean);
  };

  const removeWord = (term) => {
    setWords((current) => current.filter((word) => word !== term));
  };

  if (loading) return <LoadingScreen />;
  if (error || !lesson) return <ErrorScreen message={error || 'The lesson file is empty.'} />;

  return (
    <ClassroomFrame>
      <ClassroomTopBar
        lessonTitle={lesson.title}
        level={lesson.level}
        language={language.name}
        slides={slides}
        slideIndex={safeIndex}
        viewRole={viewRole}
        canTeach={canTeach}
        teacherCount={presence.teacher}
        studentCount={presence.student}
        connected={connected}
        syncEnabled={isTeacher ? syncEnabled : followingTeacher}
        onToggleSync={toggleSync}
        onOpenTeacher={() => setTeacherOpen(true)}
        onOpenReference={() => setReferenceOpen(true)}
        wordCount={words.length}
        onSelectSlide={goToSlide}
        onToggleRole={toggleRole}
      />

      <main className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8 lg:py-8">
        {roleNotice ? (
          <div className="mb-4 rounded-xl border border-honey/35 bg-honey-pale px-4 py-3">
            <p className="font-reading text-sm leading-relaxed text-ink-muted">
              <span className="font-sans font-semibold text-ink">Teacher view needs a teacher account.</span> You are seeing the student view; teacher notes and answer keys stay hidden.
            </p>
          </div>
        ) : null}

        <SlideStage
          slide={activeSlide}
          slideIndex={safeIndex}
          totalSlides={totalSlides}
          viewRole={viewRole}
          syncEnabled={isTeacher ? syncEnabled : followingTeacher}
          revealAnswers={answersRevealed}
          onLookup={handleLookup}
          onPrev={() => goToSlide(safeIndex - 1)}
          onNext={() => goToSlide(safeIndex + 1)}
          lessonEnded={lessonEnded}
        />

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 font-sans text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          <span>{lesson.lang.toUpperCase()} · {lesson.level} · {lesson.id}</span>
          <span>Dictionary by COSYdata · verbs by COSYtools</span>
        </footer>
      </main>

      {isTeacher ? (
        <TeacherControlDrawer
          open={teacherOpen}
          onClose={() => setTeacherOpen(false)}
          slide={teacherSlide}
          slideIndex={safeIndex}
          totalSlides={totalSlides}
          lessonNotes={lesson.teacherNotes}
          answersRevealed={answersRevealed}
          onToggleReveal={toggleReveal}
          onEndLesson={endLesson}
          lessonEnded={lessonEnded}
        />
      ) : null}

      <ReferenceSidebar
        open={referenceOpen}
        onClose={() => setReferenceOpen(false)}
        words={words}
        lookupTerm={lookupTerm}
        lookupHint={lookupHint}
        onLookup={handleLookup}
        onRemoveWord={removeWord}
        lang={lesson.lang}
        level={lesson.level}
      />
    </ClassroomFrame>
  );
}
