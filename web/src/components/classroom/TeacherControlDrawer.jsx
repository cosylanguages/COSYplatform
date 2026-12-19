import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, ShieldCheck, X } from 'lucide-react';

function collectNotes(slide, lessonNotes) {
  const notes = (lessonNotes || []).map((text) => ({ scope: 'Lesson', text }));
  (slide.teacherNotes || []).forEach((text) => notes.push({ scope: 'Slide', text }));
  slide.blocks.forEach((block, index) => {
    (block.teacherNotes || []).forEach((text) => {
      notes.push({ scope: `Block ${index + 1} · ${block.type}`, text });
    });
  });
  return notes;
}

export default function TeacherControlDrawer({
  open,
  onClose,
  slide,
  slideIndex,
  totalSlides,
  lessonNotes,
  answersRevealed,
  onToggleReveal,
  onEndLesson,
  lessonEnded
}) {
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    setConfirmEnd(false);
  }, [slide?.id, open]);

  if (!open || !slide) return null;

  const notes = collectNotes(slide, lessonNotes);
  const gapBlocks = slide.blocks.filter((block) => block.type === 'gap-fill');

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close teacher controls"
        onClick={onClose}
        className="absolute inset-0 bg-sage-deep/30 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="teacher-controls-title"
        className="absolute inset-y-0 left-0 flex w-full max-w-md flex-col overflow-y-auto border-r border-border-soft bg-warm-white shadow-lift"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-soft bg-warm-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sage-mist text-sage-dark">
              <ShieldCheck size={17} />
            </span>
            <div>
              <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-sage">Teacher only</p>
              <h2 id="teacher-controls-title" className="font-display text-lg font-semibold text-ink">Teacher controls</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full border border-border-soft text-ink-muted hover:border-sage-soft hover:text-sage-dark"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5">
          <p className="font-reading text-sm leading-relaxed text-ink-muted">
            Slide {slideIndex + 1} of {totalSlides} · <span className="font-sans font-semibold text-ink">{slide.title}</span>
          </p>

          <section>
            <h3 className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-faint">Teacher notes</h3>
            {notes.length ? (
              <ul className="mt-2 space-y-2">
                {notes.map((note, index) => (
                  <li key={`${note.scope}-${index}`} className="rounded-xl border border-honey/25 bg-honey-pale px-3 py-2">
                    <p className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.14em] text-honey">{note.scope}</p>
                    <p className="mt-1 font-reading text-sm leading-relaxed text-ink-muted">{note.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-xl border border-border-soft bg-cream/60 px-3 py-2 font-reading text-sm text-ink-muted">
                No teacher notes on this slide.
              </p>
            )}
          </section>

          <section>
            <h3 className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-ink-faint">Expected answers</h3>
            {gapBlocks.length ? (
              <div className="mt-2 space-y-3">
                {gapBlocks.map((block, blockIndex) => (
                  <div key={`${block.id}-${blockIndex}`} className="rounded-xl border border-border-soft bg-cream/50 px-3 py-2">
                    <p className="font-sans text-xs font-semibold text-ink">{block.title || 'Gap-fill'}</p>
                    <ul className="mt-1.5 space-y-1">
                      {block.gaps.map((gap) => (
                        <li key={gap.id} className="flex flex-wrap items-baseline gap-x-2 font-reading text-sm text-ink-muted">
                          <span className="font-sans text-[0.65rem] font-bold uppercase tracking-wide text-sage-dark">{gap.id}</span>
                          <span>{gap.answers.join(' / ')}</span>
                          {gap.hint ? <span className="text-xs text-ink-faint">({gap.hint})</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 rounded-xl border border-border-soft bg-cream/60 px-3 py-2 font-reading text-sm text-ink-muted">
                No gap-fill answers on this slide.
              </p>
            )}
          </section>

          <section className="space-y-2">
            <button
              type="button"
              onClick={onToggleReveal}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-sage-soft bg-sage-mist px-4 py-2.5 text-sm font-semibold text-sage-deep hover:bg-sage-pale"
            >
              {answersRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
              {answersRevealed ? 'Hide answers from students' : 'Reveal answers to student'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmEnd(true)}
              disabled={lessonEnded}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-sage px-4 py-2.5 text-sm font-semibold text-warm-white transition enabled:hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 size={15} />
              {lessonEnded ? 'Lesson ended · homework assigned' : 'End lesson & assign homework'}
            </button>
          </section>

          {confirmEnd ? (
            <section className="rounded-xl border border-honey/40 bg-honey-pale p-3">
              <p className="flex items-start gap-2 font-reading text-sm leading-relaxed text-ink-muted">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-honey" />
                <span>
                  End the live lesson and assign homework from today&apos;s words, gap-fill and speaking task? Students will see the lesson as complete.
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEnd(false);
                    onEndLesson();
                  }}
                  className="rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-warm-white hover:bg-sage-dark"
                >
                  Confirm and assign
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEnd(false)}
                  className="rounded-full border border-border-soft bg-warm-white px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft"
                >
                  Cancel
                </button>
              </div>
            </section>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
