import { Link } from 'react-router-dom';
import { ArrowRight, Clock3 } from 'lucide-react';
import Badge from './Badge.jsx';
import { familyOf, isAvailable, languageInfo } from '../lib/data.js';

export default function CourseCard({ course }) {
  const language = languageInfo(course.lang);
  const family = familyOf(course.track);
  const available = isAvailable(course);
  const level = String(course.level || '').toUpperCase();

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
            <span className="rounded bg-cream-dark px-1.5 py-0.5 text-[0.6rem] tracking-[0.08em] text-ink-muted">{language.code.toUpperCase()}</span>
            {language.name}
          </p>
          <h3 className="mt-1.5 truncate font-serif text-lg font-semibold text-ink">{course.title}</h3>
        </div>
        <Badge tone={available ? 'sage' : 'neutral'}>{available ? level : 'Soon'}</Badge>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{family.blurb}</p>
      <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-sage-dark">
        {available ? (
          <>
            Open roadmap <ArrowRight size={15} />
          </>
        ) : (
          <>
            <Clock3 size={14} /> In preparation
          </>
        )}
      </p>
    </>
  );

  const shell =
    'group block rounded-card border border-border-soft bg-warm-white p-4 shadow-paper transition hover:-translate-y-0.5 hover:border-sage-soft hover:shadow-lift';

  if (!available) {
    return <div className={`${shell} cursor-default opacity-75`}>{body}</div>;
  }

  return (
    <Link to={`/course/${encodeURIComponent(course.id)}`} className={shell}>
      {body}
    </Link>
  );
}
