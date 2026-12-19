import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Target } from 'lucide-react';
import Badge from '../components/Badge.jsx';
import { deckMeta, JsonDeck, XmlDeck } from '../components/DeckView.jsx';
import { ErrorState, Loading } from '../components/State.jsx';
import { asset, languageInfo, loadText } from '../lib/data.js';

function isSafeLessonPath(file) {
  return /^(lessons|data\/lessons)\//.test(file) && !file.includes('..');
}

export default function Deck() {
  const [params] = useSearchParams();
  const file = params.get('file') || '';
  const courseId = params.get('course') || '';
  const [deck, setDeck] = useState(null);
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setDeck(null);
    setDoc(null);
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
          setDoc(parsed);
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

  const meta = deckMeta(deck, doc);
  const language = languageInfo(meta.language);
  const backTo = courseId ? `/course/${encodeURIComponent(courseId)}` : '/catalog';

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
              <a
                href={`${asset('classroom.html')}?lesson=${encodeURIComponent(file)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-sm font-semibold text-warm-white hover:bg-sage-dark"
              >
                Open in the classroom <ExternalLink size={14} />
              </a>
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
          </div>
        </>
      )}
    </div>
  );
}
