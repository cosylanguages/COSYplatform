import { ArrowLeft, ArrowRight, CheckCircle2, Eye, GraduationCap } from 'lucide-react';
import Badge from '../Badge.jsx';
import { SlideBlocks } from '../LessonXmlView.jsx';

const STAGE_LABELS = {
  warmup: 'Warm-up',
  'vocab-list': 'Vocabulary',
  grammar: 'Grammar',
  'gap-fill': 'Practice',
  matching: 'Practice',
  speaking: 'Speaking',
  text: 'Reading'
};

function stageLabel(slide) {
  const first = slide.blocks.find((block) => STAGE_LABELS[block.type]);
  return first ? STAGE_LABELS[first.type] : 'Lesson';
}

export default function SlideStage({
  slide,
  slideIndex,
  totalSlides,
  viewRole,
  syncEnabled,
  revealAnswers,
  instantCheck = false,
  initialResponses = {},
  highlightedTerm,
  onLookup,
  onExerciseInput,
  onPrev,
  onNext,
  lessonEnded
}) {
  if (!slide) {
    return (
      <section className="rounded-card border border-border-soft bg-warm-white p-8 text-center shadow-paper">
        <p className="font-reading text-ink-muted">This lesson has no slides yet.</p>
      </section>
    );
  }

  const isTeacher = viewRole === 'teacher';
  const canNavigate = isTeacher || !syncEnabled;

  return (
    <section data-slide-stage className="overflow-hidden rounded-card border border-border-soft bg-warm-white shadow-paper">
      <div className="border-b border-border-soft bg-[linear-gradient(135deg,_#fffdf8_0%,_#f7f1e7_100%)] px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-sage">
            Slide {String(slideIndex + 1).padStart(2, '0')} · {stageLabel(slide)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {slide.homework ? <Badge tone="honey">Homework</Badge> : null}
            <Badge tone="neutral">{slideIndex + 1} / {totalSlides}</Badge>
          </div>
        </div>
        <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">{slide.title}</h2>
        <p className="mt-1 font-reading text-sm text-ink-muted">
          {isTeacher
            ? 'Teacher view: notes and answer keys live in the controls panel.'
            : syncEnabled
              ? 'Your teacher is leading this slide. Follow along.'
              : 'You are viewing this lesson independently.'}
        </p>
      </div>

      {highlightedTerm ? (
        <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-honey/30 bg-honey-pale px-3 py-2 sm:mx-7">
          <Eye size={16} className="mt-0.5 shrink-0 text-honey" />
          <p className="font-reading text-sm leading-relaxed text-ink-muted">
            <span className="font-sans font-semibold text-ink">Highlighted:</span> “{highlightedTerm}”
          </p>
        </div>
      ) : null}

      {revealAnswers && !isTeacher ? (
        <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-honey/30 bg-honey-pale px-3 py-2 sm:mx-7">
          <Eye size={16} className="mt-0.5 shrink-0 text-honey" />
          <p className="font-reading text-sm leading-relaxed text-ink-muted">
            <span className="font-sans font-semibold text-ink">Answers revealed.</span> Your teacher has shared the expected answers for this slide.
          </p>
        </div>
      ) : null}

      {lessonEnded ? (
        <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-sage-soft/40 bg-sage-mist px-3 py-2 sm:mx-7">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage-dark" />
          <p className="font-reading text-sm leading-relaxed text-ink-muted">
            <span className="font-sans font-semibold text-ink">Lesson ended.</span> Homework has been assigned from today&apos;s words and practice.
          </p>
        </div>
      ) : null}

      <div className="px-5 pb-6 pt-2 sm:px-7">
        <SlideBlocks
          slide={slide}
          teacherMode={false}
          revealAnswers={revealAnswers}
          instantCheck={instantCheck}
          initialResponses={initialResponses}
          onLookup={onLookup}
          highlightTerm={highlightedTerm}
          onExerciseInput={onExerciseInput}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft bg-cream/40 px-5 py-3 sm:px-7">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!canNavigate || slideIndex === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-warm-white px-3 py-1.5 text-xs font-semibold text-ink-muted transition enabled:hover:border-sage-soft enabled:hover:text-sage-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft size={13} /> Previous
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!canNavigate || slideIndex >= totalSlides - 1}
            className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-warm-white transition enabled:hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ArrowRight size={13} />
          </button>
        </div>
        <p className="inline-flex items-center gap-1.5 font-sans text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
          {isTeacher ? (
            <>
              <GraduationCap size={12} /> Arrow keys move the class
            </>
          ) : syncEnabled ? (
            <>
              <GraduationCap size={12} /> Following teacher
            </>
          ) : (
            'Free view'
          )}
        </p>
      </div>
    </section>
  );
}
