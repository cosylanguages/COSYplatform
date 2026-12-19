import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Eye, EyeOff, Target } from 'lucide-react';
import Badge from '../components/Badge.jsx';
import { deckMeta, JsonDeck, XmlDeck } from '../components/DeckView.jsx';
import LessonXmlView from '../components/LessonXmlView.jsx';
import { ErrorState, Loading } from '../components/State.jsx';
import { useAuth } from '../lib/auth.jsx';
import { asset, languageInfo, loadText } from '../lib/data.js';
import { parseLessonXml, toStudentLesson } from '../utils/parseLessonXml.js';

function isSafeLessonPath(file) {
  return /^(lessons|data\/lessons)\//.test(file) && !file.includes('..');
}

export default function Deck() {
  const [params, setParams] = useSearchParams();
  const { role } = useAuth();
  const file = params.get('file') || '';
  const courseId = params.get('course') || '';
  const teacherMode = params.get('teacher') === '1';
  const canUseTeacherMode = role === 'teacher' || role === 'founder';
  const teacherView = canUseTeacherMode && teacherMode;
  const [deck, setDeck] = useState(null);
  const [doc, setDoc] = useState(null);
  const [lessonXml, setLessonXml] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setDeck(null);
    setDoc(null);
    setLessonXml(null);
    setError('');
    if (!file || !isSafeLessonPath(file)) {
      setError(file ? 'That lesson path is not available.' : 'No lesson was selected.');
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    loadText(file)
      .then((text) => {
        if (cancelled) return;
        if (file.endsWith('.json')) {
          setDeck(JSON.parse(text));
        } else {
          const parsed = new DOMParser().parseFromString(text, 'application/xml');
          if (parsed.querySelector('parsererror')) throw new Error('The lesson file could not be parsed.');
          if (parsed.documentElement.tagName === 'lesson') {
            setLessonXml(parseLessonXml(text));
          } else {
            setDoc(parsed);
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const meta = lessonXml
    ? {
        title: lessonXml.title,
        level: lessonXml.level,
        language: lessonXml.lang,
        unit: '',
        canDo: '',
        objectives: []
      }
    : deckMeta(deck, doc);
  const language = languageInfo(meta.language);
  const backTo = courseId ? `/course/${encodeURIComponent(courseId)}` : '/catalog';

  const renderedLesson = useMemo(
    () => (lessonXml ? (teacherView ? lessonXml : toStudentLesson(lessonXml)) : null),
    [lessonXml, teacherView]
  );

  const toggleTeacherMode = () => {
    const next = new URLSearchParams(params);
    if (teacherView) next.delete('teacher');
    else next.set('teacher', '1');
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-sage-dark">
        <ArrowLeft size={15} /> {courseId ? 'Back to the roadmap' : 'Back to the catalog'}
      </Link>

      {loading ? (
        <Loading label="Opening the deck…" />
      ) : error ? (
        <div className="mt-6">
          <ErrorState message={error} />
        </div>
      ) : (
        <>
          <header className="mt-5 rounded-card border border-border-soft bg-warm-white p-6 shadow-paper sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="sage">{meta.level || 'Lesson'}</Badge>
              <Badge tone="neutral">{language.name}</Badge>
              {meta.unit ? <Badge tone="honey">{meta.unit}</Badge> : null}
              {lessonXml ? <Badge tone="honey">Authoring XML</Badge> : null}
            </div>
            <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{meta.title}</h1>
            {meta.canDo ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-sage-mist px-4 py-3 text-sm font-medium text-sage-deep">
                <Target size={16} className="mt-0.5 shrink-0" /> {meta.canDo}
              </p>
            ) : null}
            {meta.objectives.length ? (
              <ul className="mt-3 space-y-1 text-sm text-ink-muted">
                {meta.objectives.map((objective) => (
                  <li key={objective} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage-soft" /> {objective}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2">
              {lessonXml && canUseTeacherMode ? (
                <button
                  type="button"
                  onClick={toggleTeacherMode}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-4 py-2 text-sm font-semibold text-ink-muted hover:border-sage-soft hover:text-sage-dark"
                >
                  {teacherView ? <EyeOff size={14} /> : <Eye size={14} />}
                  {teacherView ? 'Student view' : 'Teacher notes'}
                </button>
              ) : null}
              {lessonXml ? (
                <Link
                  to={`/classroom/${encodeURIComponent(lessonXml.id)}?file=${encodeURIComponent(file)}${teacherView ? '&role=teacher' : ''}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white hover:bg-sage-dark"
                >
                  Open in the classroom <ExternalLink size={14} />
                </Link>
              ) : (
                <a
                  href={`${asset('classroom.html')}?lesson=${encodeURIComponent(file)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white hover:bg-sage-dark"
                >
                  Open in the classroom <ExternalLink size={14} />
                </a>
              )}
              <a
                href={asset(file)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-4 py-2 text-sm font-semibold text-ink-soft hover:border-sage-soft"
              >
                View the source file
              </a>
            </div>
          </header>

          <div className="mt-6">
            {deck ? <JsonDeck deck={deck} /> : null}
            {doc ? <XmlDeck doc={doc} /> : null}
            {renderedLesson ? <LessonXmlView lesson={renderedLesson} teacherMode={teacherView} /> : null}
          </div>
        </>
      )}
    </div>
  );
}
