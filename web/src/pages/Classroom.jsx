import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, TriangleAlert } from 'lucide-react';
import ClassroomTopBar from '../components/classroom/ClassroomTopBar.jsx';
import SlideStage from '../components/classroom/SlideStage.jsx';
import TeacherControlDrawer from '../components/classroom/TeacherControlDrawer.jsx';
import ReferenceSidebar from '../components/classroom/ReferenceSidebar.jsx';
import { useAuth } from '../lib/auth.jsx';
import { CLASSROOM_EVENTS, useClassroomSync } from '../hooks/useClassroomSync.js';
import { languageInfo, loadText } from '../lib/data.js';
import { LessonXmlError, parseLessonXml, toStudentLesson } from '../utils/parseLessonXml.js';
import { homeworkSlideIds, saveCompletedClassroom } from '../services/classroomPersistence.js';
import { selectedWord, wordAtPoint } from '../utils/wordAtPoint.js';

const LESSON_FILE = /^(lessons|data\/lessons)\/[a-z0-9][a-z0-9._/-]*\.(xml|json)$/i;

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
  const [persistence, setPersistence] = useState({ status: 'idle', message: '' });
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [lookupTerm, setLookupTerm] = useState('');
  const [lookupHint, setLookupHint] = useState('');
  const [words, setWords] = useState([]);
  const [highlightedTerm, setHighlightedTerm] = useState('');
  const [studentAnswers, setStudentAnswers] = useState({});
  const highlightTimerRef = useRef(null);

  const canTeach = role === 'teacher' || role === 'founder';
  const requestedRole = params.get('role');
  const viewRole = requestedRole === 'teacher' && canTeach ? 'teacher' : 'student';
  const isTeacher = viewRole === 'teacher';
  const roleNotice = requestedRole === 'teacher' && !canTeach && status !== 'loading';
  const sessionId = params.get('session') || lessonId;
  const forceSolo = params.get('solo') === '1' || params.get('demo') === '1';
  const fileParam = params.get('file') || '';
  const lessonPath = LESSON_FILE.test(fileParam) ? fileParam : `data/lessons/${lessonId}.xml`;

  const session = useClassroomSync({
    client,
    roomId: sessionId,
    lessonId: lessonPath,
    role: viewRole,
    user,
    name: profile?.display_name || user?.email || 'Guest',
    enabled: !forceSolo
  });
  const {
    connected,
    solo,
    presence,
    participants,
    lastEvent,
    send,
    sendSlideChange,
    sendExerciseInput,
    sendHighlightWord,
    sendWordSaved,
    sendRevealAnswers
  } = session;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setLesson(null);
    setSlideIndex(0);
    setAnswersRevealed(false);
    setLessonEnded(false);
    setPersistence({ status: 'idle', message: '' });
    setWords([]);
    setLookupTerm('');
    setLookupHint('');
    setReferenceOpen(false);
    setTeacherOpen(false);
    setHighlightedTerm('');
    setStudentAnswers({});

    if (!LESSON_FILE.test(lessonPath)) {
      setError('That lesson file is not valid.');
      setLoading(false);
      return undefined;
    }

    loadText(lessonPath)
      .then((xml) => {
        if (cancelled) return;
        // Published decks are either JSON or the <cosy-lesson> XML the legacy
        // classroom renders. Send those to the real classroom instead of
        // pretending the authoring-spec parser understands them.
        if (lessonPath.toLowerCase().endsWith('.json') || /<cosy-lesson[\s>]/i.test(xml.slice(0, 2000))) {
          const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
          window.location.replace(`${base}classroom.html?lesson=${encodeURIComponent(lessonPath)}`);
          return;
        }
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
  }, [lessonPath]);

  const studentLesson = useMemo(() => (lesson ? toStudentLesson(lesson) : null), [lesson]);
  const activeLesson = isTeacher ? lesson : studentLesson;
  const slides = activeLesson?.slides || [];
  const totalSlides = slides.length;
  const safeIndex = clamp(slideIndex, Math.max(0, totalSlides - 1));
  const activeSlide = slides[safeIndex] || null;
  const teacherSlide = lesson?.slides[safeIndex] || null;
  const language = languageInfo(lesson?.lang);
  const followingTeacher = !isTeacher && syncEnabled && presence.teacher > 0;
  const queryStudentId = params.get('student') || '';
  const presentStudent = participants.find((person) => person.role === 'student' && person.user_id);
  const linkedStudentId = queryStudentId || (isTeacher ? presentStudent?.user_id || '' : user?.id || '');
  const linkedStudentName = participants.find((person) => person.user_id === linkedStudentId)?.name
    || (linkedStudentId ? 'Linked student' : 'No student linked');
  const homeworkSlides = useMemo(() => homeworkSlideIds(lesson), [lesson]);

  const addWord = useCallback((term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setWords((current) => {
      if (current.some((word) => word.toLowerCase() === clean.toLowerCase())) return current;
      return [...current, clean];
    });
  }, []);

  const markHighlight = useCallback((term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setHighlightedTerm(clean);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setHighlightedTerm(''), 10000);
  }, []);

  const handleRemoteHighlight = useCallback((payload) => {
    const term = String(payload?.term || '').trim();
    if (!term) return;
    setLookupTerm(term);
    setLookupHint(payload?.lookup || '');
    setReferenceOpen(true);
    markHighlight(term);
  }, [markHighlight]);

  const handleLookup = useCallback((term, hint = '', options = {}) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setLookupTerm(clean);
    setLookupHint(hint || '');
    setReferenceOpen(true);
    markHighlight(clean);
    if (options.broadcast !== false) {
      sendHighlightWord({
        term: clean,
        lookup: hint || '',
        slideId: activeSlide?.id || '',
        slideIndex: safeIndex
      });
    }
  }, [activeSlide?.id, markHighlight, safeIndex, sendHighlightWord]);

  const saveWord = useCallback((term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    addWord(clean);
    sendWordSaved(clean);
  }, [addWord, sendWordSaved]);

  const handleExerciseInput = useCallback((payload) => {
    if (isTeacher) return;
    sendExerciseInput({
      ...payload,
      slideId: activeSlide?.id || payload?.slideId || '',
      slideIndex: safeIndex
    });
  }, [activeSlide?.id, isTeacher, safeIndex, sendExerciseInput]);

  useEffect(() => () => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
  }, [lessonId]);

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
    if (isTeacher && syncEnabled) sendSlideChange(target);
  }, [isTeacher, sendSlideChange, syncEnabled, totalSlides]);

  useEffect(() => {
    if (!lastEvent) return;
    const { event, payload } = lastEvent;

    if (event === CLASSROOM_EVENTS.WORD_SAVED) {
      addWord(payload?.term);
      return;
    }

    if (!isTeacher) {
      if (event === CLASSROOM_EVENTS.SLIDE_CHANGE && syncEnabled) {
        setSlideIndex(clamp(payload?.index, Math.max(0, totalSlides - 1)));
      } else if (event === CLASSROOM_EVENTS.SYNC_TOGGLE) {
        setSyncEnabled(Boolean(payload?.enabled));
      } else if (event === CLASSROOM_EVENTS.SYNC_STATE) {
        setSyncEnabled(Boolean(payload?.enabled));
        setAnswersRevealed(Boolean(payload?.revealed));
        if (payload?.enabled) setSlideIndex(clamp(payload?.index, Math.max(0, totalSlides - 1)));
      } else if (event === CLASSROOM_EVENTS.REVEAL_ANSWERS) {
        setAnswersRevealed(Boolean(payload?.revealed));
      } else if (event === CLASSROOM_EVENTS.HIGHLIGHT_WORD) {
        handleRemoteHighlight(payload);
      } else if (event === CLASSROOM_EVENTS.LESSON_END) {
        setLessonEnded(true);
      }
    } else if (event === CLASSROOM_EVENTS.SYNC_REQUEST) {
      send(CLASSROOM_EVENTS.SYNC_STATE, { enabled: syncEnabled, index: safeIndex, revealed: answersRevealed });
    } else if (event === CLASSROOM_EVENTS.EXERCISE_INPUT) {
      const key = payload?.from?.id || payload?.from?.name || 'student';
      setStudentAnswers((current) => ({
        ...current,
        [key]: { ...payload, receivedAt: Date.now() }
      }));
    } else if (event === CLASSROOM_EVENTS.HIGHLIGHT_WORD) {
      handleRemoteHighlight(payload);
    }
  }, [addWord, answersRevealed, handleRemoteHighlight, isTeacher, lastEvent, safeIndex, send, syncEnabled, totalSlides]);

  useEffect(() => {
    if (isTeacher || !connected) return;
    send(CLASSROOM_EVENTS.SYNC_REQUEST, {});
  }, [connected, isTeacher, send]);

  useEffect(() => {
    if (!isTeacher || !connected) return;
    send(CLASSROOM_EVENTS.SYNC_STATE, { enabled: syncEnabled, index: safeIndex, revealed: answersRevealed });
    // Announce the teacher's current state once the channel is live; later
    // changes travel as SYNC_TOGGLE / SLIDE_CHANGE / REVEAL_ANSWERS.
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

  useEffect(() => {
    const handleAltClick = (event) => {
      if (!event.altKey) return;
      if (!event.target.closest?.('[data-slide-stage]')) return;
      if (event.target.closest?.('input, textarea, select, option, a, button')) return;
      const word = wordAtPoint(event.clientX, event.clientY) || selectedWord();
      if (!word) return;
      event.preventDefault();
      handleLookup(word);
    };
    document.addEventListener('click', handleAltClick);
    return () => document.removeEventListener('click', handleAltClick);
  }, [handleLookup]);

  useEffect(() => {
    const handleDoubleClick = (event) => {
      if (!event.target.closest?.('[data-slide-stage]')) return;
      if (event.target.closest?.('input, textarea, select, option, a, button')) return;
      const word = wordAtPoint(event.clientX, event.clientY) || selectedWord();
      if (!word) return;
      event.preventDefault();
      handleLookup(word);
    };
    document.addEventListener('dblclick', handleDoubleClick);
    return () => document.removeEventListener('dblclick', handleDoubleClick);
  }, [handleLookup]);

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
    send(CLASSROOM_EVENTS.SYNC_TOGGLE, { enabled: next });
    if (next) sendSlideChange(safeIndex);
  };

  const toggleReveal = () => {
    const next = !answersRevealed;
    setAnswersRevealed(next);
    if (isTeacher) sendRevealAnswers(next);
  };

  const endLesson = async () => {
    setLessonEnded(true);
    if (isTeacher) send(CLASSROOM_EVENTS.LESSON_END, {});
    if (!isTeacher) return;

    if (!client || !user) {
      setPersistence({
        status: 'local',
        message: 'Demo mode: the lesson ended locally. Sign in as a teacher to save it.'
      });
      return;
    }

    setPersistence({ status: 'saving', message: 'Saving the lesson and assigning homework…' });
    try {
      const saved = await saveCompletedClassroom(client, {
        roomId: sessionId,
        lesson,
        lessonPath,
        studentId: linkedStudentId || null,
        savedWords: words
      });
      const slideCount = saved.slideIds?.length || 0;
      setPersistence({
        status: 'saved',
        message: saved.homeworkId
          ? `Lesson saved. ${slideCount} homework slide${slideCount === 1 ? '' : 's'} assigned.`
          : saved.persisted
            ? 'Lesson saved. No student was linked, so no homework was assigned.'
            : 'The lesson ended locally; persistence is unavailable.'
      });
    } catch (saveError) {
      setPersistence({
        status: 'error',
        message: saveError.message || 'The lesson could not be saved.'
      });
    }
  };

  const removeWord = (term) => {
    setWords((current) => current.filter((word) => word !== term));
  };

  const studentAnswerList = useMemo(
    () => Object.values(studentAnswers).sort((a, b) => (b.receivedAt || 0) - (a.receivedAt || 0)),
    [studentAnswers]
  );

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
        solo={solo}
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
          highlightedTerm={highlightedTerm}
          onLookup={handleLookup}
          onExerciseInput={handleExerciseInput}
          onPrev={() => goToSlide(safeIndex - 1)}
          onNext={() => goToSlide(safeIndex + 1)}
          lessonEnded={lessonEnded}
        />

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 font-sans text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          <span>{lesson.lang.toUpperCase()} · {lesson.level} · {lesson.id}</span>
          <span>Dictionary by COSYdictionary · verbs by COSYtools</span>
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
          slides={lesson.slides}
          studentAnswers={studentAnswerList}
          answersRevealed={answersRevealed}
          onToggleReveal={toggleReveal}
          onEndLesson={endLesson}
          lessonEnded={lessonEnded}
          studentId={linkedStudentId}
          studentName={linkedStudentName}
          homeworkSlideIds={homeworkSlides}
          persistence={persistence}
        />
      ) : null}

      <ReferenceSidebar
        open={referenceOpen}
        onClose={() => setReferenceOpen(false)}
        words={words}
        lookupTerm={lookupTerm}
        lookupHint={lookupHint}
        onLookup={handleLookup}
        onSaveWord={saveWord}
        onRemoveWord={removeWord}
        lang={lesson.lang}
        level={lesson.level}
      />
    </ClassroomFrame>
  );
}
