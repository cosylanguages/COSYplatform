import { asset } from '../lib/data.js';

const TASK_TAGS = new Set(['cosy-match', 'cosy-pairs', 'cosy-sort', 'cosy-test', 'cosy-select', 'cosy-dnd-text']);

function JsonElement({ element }) {
  const type = element.type || '';
  if (type === 'instruction' || type === 'text') {
    return <p className="text-sm leading-relaxed text-ink-soft">{element.content}</p>;
  }
  if (type === 'blockquote') {
    return (
      <blockquote className="whitespace-pre-line rounded-r-xl border-l-2 border-sage-soft bg-sage-mist/60 px-3 py-2 text-sm leading-relaxed text-ink-muted">
        {element.content}
      </blockquote>
    );
  }
  if (type === 'test') {
    return (
      <div className="rounded-xl border border-border-soft bg-cream/60 p-3">
        <p className="text-sm font-medium text-ink">{element.content}</p>
        {Array.isArray(element.options) ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {element.options.map((option) => (
              <li key={option} className="rounded-full border border-border-soft bg-warm-white px-3 py-1 text-xs text-ink-muted">
                {option}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  if (type === 'input') {
    return <div className="rounded-xl border border-dashed border-sage-soft px-3 py-2 text-sm text-ink-faint">{element.placeholder || 'Write your answer…'}</div>;
  }
  if (type === 'record') {
    return <div className="inline-flex items-center gap-1.5 rounded-full bg-student-light px-3 py-1 text-xs font-semibold text-student">🎙 Record your answer</div>;
  }
  if (element.content) {
    return <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">{element.content}</p>;
  }
  return null;
}

function XmlNode({ node }) {
  const tag = node.tagName;
  const text = (node.textContent || '').trim();

  if (tag === 'cosy-image') {
    const src = node.getAttribute('src');
    return (
      <figure className="overflow-hidden rounded-xl border border-border-soft bg-cream p-2">
        {src ? <img src={asset(src)} alt={node.getAttribute('alt') || ''} className="mx-auto max-h-64 w-auto rounded-lg" loading="lazy" /> : null}
        {node.getAttribute('caption') ? <figcaption className="mt-1 text-center text-xs text-ink-faint">{node.getAttribute('caption')}</figcaption> : null}
      </figure>
    );
  }
  if (tag === 'cosy-instruction') {
    return <p className="text-sm font-medium leading-relaxed text-ink-soft">{text}</p>;
  }
  if (tag === 'cosy-blockquote') {
    return (
      <blockquote className="whitespace-pre-line rounded-r-xl border-l-2 border-sage-soft bg-sage-mist/60 px-3 py-2 text-sm leading-relaxed text-ink-muted">
        {text}
      </blockquote>
    );
  }
  if (tag === 'cosy-input') {
    return <div className="rounded-xl border border-dashed border-sage-soft px-3 py-2 text-sm text-ink-faint">{node.getAttribute('placeholder') || 'Write your answer…'}</div>;
  }
  if (tag === 'cosy-record') {
    return <div className="inline-flex items-center gap-1.5 rounded-full bg-student-light px-3 py-1 text-xs font-semibold text-student">🎙 Record {node.getAttribute('time') ? `${node.getAttribute('time')}s` : 'your answer'}</div>;
  }
  if (tag === 'cosy-vocabulary') {
    const words = [...node.querySelectorAll('cosy-vocabulary-item')];
    return (
      <ul className="grid gap-2 sm:grid-cols-2">
        {words.map((word, index) => (
          <li key={`${word.getAttribute('word')}-${index}`} className="rounded-xl border border-border-soft bg-cream/60 px-3 py-2">
            <p className="text-sm font-semibold text-ink">
              {word.getAttribute('word')}
              {word.getAttribute('pos') ? <span className="ml-1.5 text-xs font-normal text-ink-faint">{word.getAttribute('pos')}</span> : null}
            </p>
            {word.getAttribute('definition') ? <p className="mt-0.5 text-xs text-ink-muted">{word.getAttribute('definition')}</p> : null}
          </li>
        ))}
      </ul>
    );
  }
  if (TASK_TAGS.has(tag)) {
    const items = node.children.length;
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-sage-soft bg-sage-pale/50 px-3 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-sage-dark">Interactive task</span>
        <span className="text-xs text-ink-muted">{items} {items === 1 ? 'item' : 'items'} · open the classroom to answer</span>
      </div>
    );
  }
  if (tag === 'cosy-link') {
    const href = node.getAttribute('href');
    return href?.startsWith('https://') ? (
      <a href={href} className="inline-flex rounded-full border border-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage-pale" target="_blank" rel="noreferrer">
        {node.getAttribute('label') || 'Open the grammar page'}
      </a>
    ) : null;
  }
  if (text) {
    return <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">{text}</p>;
  }
  return null;
}

function SlideCard({ slide, index }) {
  const title = slide.title || `Slide ${index + 1}`;
  return (
    <section className="rounded-card border border-border-soft bg-warm-white p-5 shadow-paper">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-3">
        <h3 className="font-serif text-lg font-semibold text-ink">
          <span className="mr-2 text-sage">{String(index + 1).padStart(2, '0')}</span>
          {title}
        </h3>
        {slide.stage ? <span className="rounded-full bg-cream-dark px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-ink-muted">{slide.stage}</span> : null}
      </div>
      <div className="mt-4 space-y-3">
        {slide.elements.map((element, elementIndex) => (
          <div key={`${index}-${elementIndex}`}>{element}</div>
        ))}
      </div>
    </section>
  );
}

export function JsonDeck({ deck }) {
  const slides = (deck.slides || []).map((slide, index) => ({
    title: slide.title,
    stage: slide.stage,
    elements: (slide.elements || []).map((element, elementIndex) => <JsonElement key={elementIndex} element={element} />)
  }));
  return <SlideList slides={slides} />;
}

export function XmlDeck({ doc }) {
  const root = doc.documentElement;
  const slides = [...root.querySelectorAll('cosy-slide')].map((slide) => ({
    title: slide.getAttribute('title'),
    stage: slide.getAttribute('stage'),
    elements: [...slide.children].map((child, index) => <XmlNode key={index} node={child} />)
  }));
  return <SlideList slides={slides} />;
}

function SlideList({ slides }) {
  if (slides.length === 0) {
    return <p className="rounded-card border border-dashed border-border-soft bg-warm-white px-6 py-10 text-center text-sm text-ink-muted">This deck has no slides yet.</p>;
  }
  return (
    <div className="space-y-4">
      {slides.map((slide, index) => (
        <SlideCard key={index} slide={slide} index={index} />
      ))}
    </div>
  );
}

export function deckMeta(deck, doc) {
  if (deck) {
    return {
      title: deck.title || deck.id || 'Lesson',
      level: deck.level,
      language: deck.language,
      unit: deck.unit,
      canDo: deck.canDo,
      objectives: deck.objectives || []
    };
  }
  const root = doc?.documentElement;
  return {
    title: root?.getAttribute('title') || 'Lesson',
    level: root?.getAttribute('level'),
    language: root?.getAttribute('language'),
    unit: root?.getAttribute('unit'),
    canDo: root?.getAttribute('canDo') || '',
    objectives: []
  };
}
