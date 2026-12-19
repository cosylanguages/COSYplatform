import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff
} from 'lucide-react';
import Badge from '../Badge.jsx';

function OnlineDot({ label, count, tone }) {
  const online = count > 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted" title={`${label}: ${count} online`}>
      <span className={`relative flex h-2 w-2 ${online ? '' : 'opacity-40'}`}>
        {online ? <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${tone} opacity-50`} /> : null}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${online ? tone : 'bg-ink-faint'}`} />
      </span>
      <span className="font-sans uppercase tracking-[0.12em]">{label}</span>
      {count > 0 ? <span className="text-ink-faint">{count}</span> : null}
    </span>
  );
}

function Stepper({ slides, slideIndex, onSelect, canNavigate }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5" aria-label="Lesson progress">
      {slides.map((slide, index) => {
        const current = index === slideIndex;
        const done = index < slideIndex;
        const state = current ? 'bg-sage' : done ? 'bg-sage/45' : 'bg-border-soft';
        return (
          <button
            key={slide.id}
            type="button"
            onClick={() => (canNavigate ? onSelect(index) : undefined)}
            disabled={!canNavigate}
            title={`${index + 1}. ${slide.title}`}
            aria-label={`Slide ${index + 1}: ${slide.title}`}
            aria-current={current ? 'step' : undefined}
            className={`h-1.5 min-w-2 flex-1 rounded-full transition ${state} ${
              canNavigate ? 'cursor-pointer hover:bg-sage/70' : 'cursor-default'
            }`}
          />
        );
      })}
    </div>
  );
}

export default function ClassroomTopBar({
  lessonTitle,
  level,
  language,
  slides,
  slideIndex,
  viewRole,
  canTeach,
  teacherCount,
  studentCount,
  connected,
  solo = false,
  syncEnabled,
  onToggleSync,
  onOpenTeacher,
  onOpenReference,
  wordCount,
  onSelectSlide,
  onToggleRole
}) {
  const isTeacher = viewRole === 'teacher';
  const canNavigate = isTeacher || !syncEnabled;

  return (
    <header className="sticky top-0 z-40 border-b border-border-soft bg-warm-white/95 shadow-paper backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/catalog"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft hover:text-sage-dark"
          >
            <ArrowLeft size={13} /> Catalog
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="sage">{level || 'Lesson'}</Badge>
              {language ? <Badge tone="neutral">{language}</Badge> : null}
              <Badge tone={isTeacher ? 'honey' : 'neutral'}>{isTeacher ? 'Teacher view' : 'Student view'}</Badge>
              {solo ? <Badge tone="honey">Solo demo</Badge> : null}
            </div>
            <h1 className="mt-1 truncate font-display text-lg font-semibold leading-tight text-ink sm:text-xl">{lessonTitle}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canTeach ? (
              <button
                type="button"
                onClick={onToggleRole}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft hover:text-sage-dark"
              >
                {isTeacher ? <EyeOff size={13} /> : <Eye size={13} />}
                {isTeacher ? 'Student view' : 'Teacher view'}
              </button>
            ) : null}
            {isTeacher ? (
              <button
                type="button"
                onClick={onOpenTeacher}
                className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-warm-white hover:bg-sage-dark"
              >
                <ShieldCheck size={13} /> Teacher controls
              </button>
            ) : null}
            <button
              type="button"
              onClick={onOpenReference}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft hover:text-sage-dark"
            >
              <BookOpen size={13} /> Reference
              {wordCount > 0 ? <span className="rounded-full bg-sage-mist px-1.5 py-0.5 text-[0.6rem] text-sage-deep">{wordCount}</span> : null}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex min-w-[220px] flex-1 items-center gap-3">
            <span className="shrink-0 font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-faint">
              Slide {slideIndex + 1} / {slides.length}
            </span>
            <Stepper slides={slides} slideIndex={slideIndex} onSelect={onSelectSlide} canNavigate={canNavigate} />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <OnlineDot label="Teacher" count={teacherCount} tone="bg-sage" />
            <OnlineDot label="Student" count={studentCount} tone="bg-student" />
            <span className="inline-flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
              {solo ? <WifiOff size={12} /> : connected ? <Wifi size={12} className="text-sage" /> : <WifiOff size={12} />}
              {solo ? 'Solo / demo' : connected ? 'Live' : 'Offline'}
            </span>
            {isTeacher ? (
              <button
                type="button"
                role="switch"
                aria-checked={syncEnabled}
                onClick={onToggleSync}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  syncEnabled
                    ? 'border-sage-soft bg-sage-mist text-sage-deep'
                    : 'border-border-soft bg-warm-white text-ink-muted'
                }`}
              >
                <span className={`relative h-4 w-7 rounded-full transition ${syncEnabled ? 'bg-sage' : 'bg-border-soft'}`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-warm-white transition ${syncEnabled ? 'left-3.5' : 'left-0.5'}`} />
                </span>
                Sync student view
              </button>
            ) : (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                syncEnabled ? 'bg-sage-mist text-sage-deep' : 'bg-cream-dark text-ink-muted'
              }`}>
                {syncEnabled ? <GraduationCap size={13} /> : <Users size={13} />}
                {syncEnabled ? 'Following teacher' : 'Free view'}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
