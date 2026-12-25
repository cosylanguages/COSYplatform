import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Clock3, RotateCcw } from 'lucide-react';
import Badge from './Badge.jsx';
import { normalizeAnswer, validateGapBlock } from '../utils/answers.js';

const DICTIONARY_URL = 'https://cosylanguages.github.io/COSYdictionary/';

function lookupHref(term) {
  return `${DICTIONARY_URL}?q=${encodeURIComponent(term)}`;
}

function formatTimer(seconds) {
  if (!seconds) return null;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightText(value, term) {
  const needle = String(term || '').trim();
  if (!needle) return value;
  const pattern = new RegExp(`(${escapeRegExp(needle)})`, 'gi');
  return String(value)
    .split(pattern)
    .map((part, index) =>
      index % 2 ? (
        <mark key={`${part}-${index}`} className="rounded bg-honey-pale px-0.5 text-ink">
          {part}
        </mark>
      ) : (
        part
      )
    );
}

function stableShuffle(values) {
  const rank = (value) => {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) | 0;
    }
    return hash;
  };
  return [...values].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function TimerBadge({ seconds }) {
  const label = formatTimer(seconds);
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-ink-muted">
      <Clock3 size={12} /> {label}
    </span>
  );
}

function TeacherNotes({ notes }) {
  if (!notes?.length) return null;
  return (
    <aside className="mt-3 rounded-xl border border-border-soft bg-honey-pale px-3 py-2">
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-honey">Teacher note</p>
      {notes.map((note, index) => (
        <p key={index} className="mt-1 text-xs leading-relaxed text-ink-muted">{note}</p>
      ))}
    </aside>
  );
}

function Inline({ nodes, gapState, onGapChange, teacherMode, revealAnswers, onLookup, highlightTerm }) {
  return nodes.map((node, index) => {
    if (node.type === 'text') return <span key={index}>{highlightText(node.value, highlightTerm)}</span>;
    if (node.type === 'break') return <br key={index} />;
    if (node.type === 'term') {
      const title = node.lookup ? `Look up ${node.lookup}: ${node.value}` : `Look up ${node.value}`;
      const className = 'border-b border-dotted border-sage-soft font-medium text-sage-deep decoration-sage-soft hover:border-sage hover:text-sage';
      const highlighted = highlightTerm && normalizeAnswer(node.value) === normalizeAnswer(highlightTerm);
      const highlightClass = highlighted ? 'rounded bg-honey-pale px-0.5 ring-1 ring-honey/40' : '';
      if (typeof onLookup === 'function') {
        return (
          <button
            key={index}
            type="button"
            onClick={() => onLookup(node.value, node.lookup)}
            title={title}
            className={`${className} ${highlightClass} cursor-pointer bg-transparent p-0 text-left`}
          >
            {node.value}
          </button>
        );
      }
      return (
        <a key={index} href={lookupHref(node.value)} target="_blank" rel="noreferrer" title={title} className={`${className} ${highlightClass}`}>
          {node.value}
        </a>
      );
    }
    if (node.type === 'emphasis') {
      const Tag = node.tag === 'strong' || node.tag === 'b' ? 'strong' : 'em';
      return (
        <Tag key={index}>
          <Inline
            nodes={node.children}
            gapState={gapState}
            onGapChange={onGapChange}
            teacherMode={teacherMode}
            revealAnswers={revealAnswers}
            onLookup={onLookup}
            highlightTerm={highlightTerm}
          />
        </Tag>
      );
    }
    if (node.type === 'gap') {
      const state = gapState?.[node.id] || { value: '', status: '' };
      const tone = state.status === 'ok'
        ? 'border-success bg-success-light text-ink'
        : state.status === 'bad'
          ? 'border-error bg-error-light text-ink'
          : 'border-sage-soft bg-warm-white text-ink';
      return (
        <span key={index} className="inline-flex flex-col align-middle">
          <input
            value={state.value}
            onChange={(event) => onGapChange(node.id, event.target.value)}
            placeholder={teacherMode || revealAnswers ? node.hint || '…' : '…'}
            aria-label={teacherMode || revealAnswers ? (node.hint ? `Gap ${node.id}: ${node.hint}` : `Gap ${node.id}`) : `Gap ${node.id}`}
            className={`mx-1 inline-block w-44 max-w-full rounded-md border px-2 py-0.5 font-reading text-sm outline-none focus:border-sage ${tone}`}
          />
          {teacherMode || revealAnswers ? (
            <span className="mt-0.5 text-[0.65rem] text-ink-faint">Answer: {node.answers.join(' / ')}</span>
          ) : null}
        </span>
      );
    }
    return null;
  });
}

function Warmup({ block, onLookup, highlightTerm }) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold uppercase tracking-[0.14em] text-sage-dark">Warm-up</h4>
        <TimerBadge seconds={block.timer} />
      </div>
      <p className="mt-2 font-reading text-base leading-relaxed text-ink">
        <Inline nodes={block.question} onLookup={onLookup} highlightTerm={highlightTerm} />
      </p>
    </section>
  );
}

function VocabList({ block, onLookup, highlightTerm }) {
  return (
    <section>
      <h4 className="text-sm font-bold uppercase tracking-[0.14em] text-sage-dark">
        {block.title || 'Vocabulary'}
      </h4>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {block.items.map((item, index) => (
          <li key={`${item.word}-${index}`} className="rounded-xl border border-border-soft bg-cream/60 px-3 py-2">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {typeof onLookup === 'function' ? (
                <button
                  type="button"
                  onClick={() => onLookup(item.word, item.lookup)}
                  className={`bg-transparent p-0 text-left font-sans text-sm font-semibold text-ink hover:text-sage-dark ${
                    highlightTerm && normalizeAnswer(item.word) === normalizeAnswer(highlightTerm)
                      ? 'rounded bg-honey-pale px-0.5 ring-1 ring-honey/40'
                      : ''
                  }`}
                  title={`Look up ${item.word}`}
                >
                  {item.word}
                </button>
              ) : (
                <span className="text-sm font-semibold text-ink">{item.word}</span>
              )}
              {item.pos ? <span className="text-[0.65rem] uppercase tracking-wide text-ink-faint">{item.pos}</span> : null}
            </div>
            {item.definition ? <p className="mt-0.5 font-reading text-xs leading-relaxed text-ink-muted">{item.definition}</p> : null}
            {item.lookup ? (
              <a
                href={lookupHref(item.word)}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[0.65rem] font-semibold text-sage-dark hover:text-sage"
              >
                <BookOpen size={11} /> {item.lookup}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Grammar({ block, onLookup, highlightTerm }) {
  return (
    <section>
      <h4 className="font-display text-lg font-semibold text-ink">{block.title}</h4>
      <div className="mt-2 space-y-2">
        {block.explanation.map((paragraph, index) => (
          <p key={index} className="font-reading text-sm leading-relaxed text-ink-soft">
            <Inline nodes={paragraph} onLookup={onLookup} highlightTerm={highlightTerm} />
          </p>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {block.examples.map((example, index) => (
          <li key={index} className="rounded-r-lg border-l-2 border-sage-soft bg-sage-mist/60 px-3 py-1.5 font-reading text-sm text-ink-muted">
            <Inline nodes={example} onLookup={onLookup} highlightTerm={highlightTerm} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function GapFill({ block, teacherMode, revealAnswers, instantCheck, initialValues, onLookup, highlightTerm, onInput }) {
  const [values, setValues] = useState(initialValues || {});
  const [checkedStatus, setCheckedStatus] = useState({});
  const status = revealAnswers || instantCheck ? validateGapBlock(block, values) : checkedStatus;

  const gapState = useMemo(
    () => Object.fromEntries(
      block.gaps.map((gap) => [gap.id, { value: values[gap.id] || '', status: status[gap.id] || '' }])
    ),
    [block.gaps, values, status]
  );

  const setValue = (id, value) => {
    const next = { ...values, [id]: value };
    setValues(next);
    setCheckedStatus((previous) => ({ ...previous, [id]: '' }));
    onInput?.(next);
  };

  const check = () => {
    setCheckedStatus(validateGapBlock(block, values, { markEmpty: true }));
  };

  const reset = () => {
    setValues({});
    setCheckedStatus({});
    onInput?.({});
  };

  const answered = block.gaps.filter((gap) => status[gap.id]).length;
  const correct = block.gaps.filter((gap) => status[gap.id] === 'ok').length;

  return (
    <section>
      <h4 className="text-sm font-bold uppercase tracking-[0.14em] text-sage-dark">
        {block.title || 'Gap-fill'}
      </h4>
      <div className="mt-2 space-y-3">
        {block.paragraphs.map((paragraph, index) => (
          <p key={index} className="font-reading text-sm leading-loose text-ink-soft">
            <Inline
              nodes={paragraph}
              gapState={gapState}
              onGapChange={setValue}
              teacherMode={teacherMode}
              revealAnswers={revealAnswers}
              onLookup={onLookup}
              highlightTerm={highlightTerm}
            />
          </p>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={check}
          className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-warm-white hover:bg-sage-dark"
        >
          <Check size={13} /> Check
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft"
        >
          <RotateCcw size={13} /> Reset
        </button>
        {answered ? (
          <span className="text-xs font-semibold text-ink-muted">{correct} / {block.gaps.length} correct</span>
        ) : null}
      </div>
    </section>
  );
}

function Matching({ block, teacherMode, revealAnswers, instantCheck, initialChoices, onInput }) {
  const rights = useMemo(() => stableShuffle(block.pairs.map((pair) => pair.right)), [block.pairs]);
  const [choices, setChoices] = useState(initialChoices || {});
  const [checked, setChecked] = useState(false);

  const setChoice = (left, value) => {
    const next = { ...choices, [left]: value };
    setChoices(next);
    setChecked(false);
    onInput?.(next);
  };

  const showValidation = checked || revealAnswers || instantCheck;
  const correct = block.pairs.filter((pair) => choices[pair.left] === pair.right).length;

  return (
    <section>
      <h4 className="text-sm font-bold uppercase tracking-[0.14em] text-sage-dark">
        {block.title || 'Matching'}
      </h4>
      <div className="mt-2 space-y-2">
        {block.pairs.map((pair) => {
          const ok = choices[pair.left] === pair.right;
          return (
            <div key={pair.left} className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <span className="rounded-lg border border-border-soft bg-cream/60 px-3 py-1.5 text-sm font-medium text-ink">
                {pair.left}
              </span>
              <span className="hidden text-ink-faint sm:block">→</span>
              <select
                value={choices[pair.left] || ''}
                onChange={(event) => setChoice(pair.left, event.target.value)}
                className={`rounded-lg border px-2 py-1.5 text-sm ${
                  showValidation && choices[pair.left]
                    ? ok
                      ? 'border-success bg-success-light'
                      : 'border-error bg-error-light'
                    : 'border-sage-soft bg-warm-white'
                }`}
              >
                <option value="">Choose a meaning…</option>
                {rights.map((right) => <option key={right} value={right}>{right}</option>)}
              </select>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setChecked(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-semibold text-warm-white hover:bg-sage-dark"
        >
          <Check size={13} /> Check
        </button>
        <button
          type="button"
          onClick={() => { setChoices({}); setChecked(false); onInput?.({}); }}
          className="inline-flex items-center gap-1.5 rounded-full border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-sage-soft"
        >
          <RotateCcw size={13} /> Reset
        </button>
        {showValidation ? <span className="text-xs font-semibold text-ink-muted">{correct} / {block.pairs.length} correct</span> : null}
        {teacherMode || revealAnswers ? (
          <span className="text-[0.65rem] text-ink-faint">
            Key: {block.pairs.map((pair) => `${pair.left} = ${pair.right}`).join('; ')}
          </span>
        ) : null}
      </div>
    </section>
  );
}

function Speaking({ block, onLookup, highlightTerm }) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold uppercase tracking-[0.14em] text-sage-dark">Speaking</h4>
        <TimerBadge seconds={block.timer} />
      </div>
      <p className="mt-2 font-reading text-sm leading-relaxed text-ink">
        <Inline nodes={block.prompt} onLookup={onLookup} highlightTerm={highlightTerm} />
      </p>
      {block.followUps.length ? (
        <ul className="mt-2 space-y-1.5">
          {block.followUps.map((followUp, index) => (
            <li key={index} className="rounded-lg bg-sage-mist/70 px-3 py-1.5 font-reading text-sm text-ink-muted">
              <span className="mr-1 font-sans font-semibold text-sage-dark">Follow-up:</span>
              <Inline nodes={followUp} onLookup={onLookup} highlightTerm={highlightTerm} />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function TextBlock({ block, onLookup, highlightTerm }) {
  return (
    <section className="space-y-2">
      {block.paragraphs.map((paragraph, index) => (
        <p key={index} className="font-reading text-sm leading-relaxed text-ink-soft">
          <Inline nodes={paragraph} onLookup={onLookup} highlightTerm={highlightTerm} />
        </p>
      ))}
    </section>
  );
}

function Block({ block, teacherMode, revealAnswers, instantCheck, initialResponses, onLookup, highlightTerm, onExerciseInput }) {
  let content = null;
  if (block.type === 'warmup') content = <Warmup block={block} onLookup={onLookup} highlightTerm={highlightTerm} />;
  else if (block.type === 'vocab-list') content = <VocabList block={block} onLookup={onLookup} highlightTerm={highlightTerm} />;
  else if (block.type === 'grammar') content = <Grammar block={block} onLookup={onLookup} highlightTerm={highlightTerm} />;
  else if (block.type === 'gap-fill') {
    content = (
      <GapFill
        block={block}
        teacherMode={teacherMode}
        revealAnswers={revealAnswers}
        instantCheck={instantCheck}
        initialValues={initialResponses?.gaps}
        onLookup={onLookup}
        highlightTerm={highlightTerm}
        onInput={(values) => onExerciseInput?.('gaps', values)}
      />
    );
  } else if (block.type === 'matching') {
    content = (
      <Matching
        block={block}
        teacherMode={teacherMode}
        revealAnswers={revealAnswers}
        instantCheck={instantCheck}
        initialChoices={initialResponses?.matching}
        onInput={(choices) => onExerciseInput?.('matching', choices)}
      />
    );
  } else if (block.type === 'speaking') content = <Speaking block={block} onLookup={onLookup} highlightTerm={highlightTerm} />;
  else if (block.type === 'text') content = <TextBlock block={block} onLookup={onLookup} highlightTerm={highlightTerm} />;

  return (
    <div>
      {content}
      {teacherMode ? <TeacherNotes notes={block.teacherNotes} /> : null}
    </div>
  );
}

export function SlideBlocks({
  slide,
  teacherMode = false,
  revealAnswers = false,
  instantCheck = false,
  initialResponses = {},
  onLookup,
  highlightTerm,
  onExerciseInput
}) {
  const exerciseRef = useRef({
    gaps: initialResponses?.gaps || {},
    matching: initialResponses?.matching || {}
  });

  useEffect(() => {
    exerciseRef.current = {
      gaps: initialResponses?.gaps || {},
      matching: initialResponses?.matching || {}
    };
  }, [initialResponses, slide.id]);

  const emitExercise = (kind, values) => {
    exerciseRef.current = { ...exerciseRef.current, [kind]: values };
    onExerciseInput?.({ slideId: slide.id, ...exerciseRef.current });
  };

  return (
    <div className="mt-4 space-y-5">
      {slide.blocks.map((block, blockIndex) => (
        <Block
          key={`${slide.id}-${blockIndex}`}
          block={block}
          teacherMode={teacherMode}
          revealAnswers={revealAnswers}
          instantCheck={instantCheck}
          initialResponses={initialResponses}
          onLookup={onLookup}
          highlightTerm={highlightTerm}
          onExerciseInput={emitExercise}
        />
      ))}
    </div>
  );
}

function SlideCard({ slide, index, teacherMode, revealAnswers, onLookup, highlightTerm, onExerciseInput }) {
  return (
    <section className="rounded-card border border-border-soft bg-warm-white p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-3">
        <h3 className="font-display text-lg font-semibold text-ink">
          <span className="mr-2 text-sage">{String(index + 1).padStart(2, '0')}</span>
          {slide.title}
        </h3>
        {slide.homework ? <Badge tone="honey">Homework</Badge> : null}
      </div>
      {teacherMode ? <TeacherNotes notes={slide.teacherNotes} /> : null}
      <SlideBlocks
        slide={slide}
        teacherMode={teacherMode}
        revealAnswers={revealAnswers}
        onLookup={onLookup}
        highlightTerm={highlightTerm}
        onExerciseInput={onExerciseInput}
      />
    </section>
  );
}

export default function LessonXmlView({
  lesson,
  teacherMode = false,
  revealAnswers = false,
  onLookup,
  highlightTerm,
  onExerciseInput
}) {
  return (
    <div className="space-y-4">
      {teacherMode ? <TeacherNotes notes={lesson.teacherNotes} /> : null}
      {lesson.slides.map((slide, index) => (
        <SlideCard
          key={slide.id}
          slide={slide}
          index={index}
          teacherMode={teacherMode}
          revealAnswers={revealAnswers}
          onLookup={onLookup}
          highlightTerm={highlightTerm}
          onExerciseInput={onExerciseInput}
        />
      ))}
    </div>
  );
}
