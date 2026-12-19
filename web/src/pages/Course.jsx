import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import Badge from '../components/Badge.jsx';
import { EmptyState, ErrorState, Loading } from '../components/State.jsx';
import { asset, familyOf, groupRoadmap, languageInfo, loadManifest, loadRoadmap } from '../lib/data.js';

function lessonHref(courseId, lesson) {
  return `/deck?file=${encodeURIComponent(lesson.lessonFile)}&course=${encodeURIComponent(courseId)}&lesson=${encodeURIComponent(lesson.id || '')}`;
}

export default function Course() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.allSettled([loadManifest(), loadRoadmap(courseId)])
      .then(([manifestResult, roadmapResult]) => {
        if (cancelled) return;
        if (manifestResult.status === 'fulfilled') {
          setCourse(manifestResult.value.find((entry) => entry.id === courseId) || null);
        }
        if (roadmapResult.status === 'fulfilled') setRoadmap(roadmapResult.value);
        else setRoadmap(null);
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
  }, [courseId]);

  const groups = useMemo(() => groupRoadmap(roadmap?.sequence), [roadmap]);
  const lessonCount = roadmap?.sequence?.length || 0;
  const withFiles = (roadmap?.sequence || []).filter((lesson) => lesson.lessonFile).length;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <Loading label="Loading the roadmap…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16">
        <ErrorState message={error} />
      </div>
    );
  }

  const language = languageInfo(course?.lang);
  const family = familyOf(course?.track);
  const title = course?.title || roadmap?.title || courseId;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <Link to="/catalog" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-sage-dark">
        <ArrowLeft size={15} /> Back to the catalog
      </Link>

      <header className="mt-5 rounded-card border border-border-soft bg-warm-white p-6 shadow-paper sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
              <span className="rounded bg-cream-dark px-1.5 py-0.5 text-[0.6rem] tracking-[0.08em] text-ink-muted">{language.code.toUpperCase()}</span>
              {language.name} · {family.label}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
            {roadmap?.curriculumId ? <p className="mt-2 text-sm text-ink-muted">Curriculum: {roadmap.curriculumId}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sage">{String(course?.level || '').toUpperCase() || 'Course'}</Badge>
            <Badge tone="honey">{lessonCount} lessons</Badge>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-cream px-4 py-3">
            <p className="font-serif text-2xl font-semibold text-sage-dark">{lessonCount}</p>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">Roadmap slots</p>
          </div>
          <div className="rounded-xl bg-cream px-4 py-3">
            <p className="font-serif text-2xl font-semibold text-sage-dark">{withFiles}</p>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">With a deck</p>
          </div>
          <div className="col-span-2 rounded-xl bg-cream px-4 py-3 sm:col-span-1">
            <a href={asset(`catalog.html?course=${encodeURIComponent(courseId)}`)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-dark hover:underline">
              Open the full catalog <ExternalLink size={13} />
            </a>
            <p className="mt-1 text-xs text-ink-faint">The legacy catalog shows the same roadmap with every published deck.</p>
          </div>
        </div>
      </header>

      {groups.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No roadmap has been published for this course yet">
            The course is in the manifest, but its roadmap file is not available. You can still browse the{' '}
            <Link to="/catalog" className="font-semibold text-sage-dark underline">other courses</Link>.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {groups.map((group) => (
            <section key={group.unit}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-xl font-semibold text-ink">{group.unit}</h2>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">{group.lessons.length} lessons</span>
              </div>
              <div className="mt-3 divide-y divide-border-soft overflow-hidden rounded-card border border-border-soft bg-warm-white">
                {group.lessons.map((lesson) => {
                  const hasFile = Boolean(lesson.lessonFile);
                  const content = (
                    <>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-xs font-bold text-ink-muted">
                        {lesson.lessonNumber}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">{lesson.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-faint">
                          <span>{lesson.isOptional ? 'Optional' : 'Core'}</span>
                          {lesson.status ? <span>· {lesson.status}</span> : null}
                          {lesson.lessonFile ? <span>· {lesson.lessonFile.split('.').pop().toUpperCase()}</span> : null}
                        </span>
                      </span>
                      {hasFile ? (
                        <ArrowRight size={16} className="shrink-0 text-sage-soft" />
                      ) : (
                        <Badge tone="neutral">Planned</Badge>
                      )}
                    </>
                  );
                  return hasFile ? (
                    <Link key={lesson.lessonNumber} to={lessonHref(courseId, lesson)} className="flex items-center gap-3 px-4 py-3 transition hover:bg-sage-mist">
                      {content}
                    </Link>
                  ) : (
                    <div key={lesson.lessonNumber} className="flex items-center gap-3 px-4 py-3 opacity-70">
                      {content}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="mt-8 text-xs text-ink-faint">
        Decks open in the React lesson viewer. The live classroom and the graded widgets stay on the classroom page.
      </p>
    </div>
  );
}
