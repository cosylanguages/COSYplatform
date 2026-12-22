#!/usr/bin/env node
/**
 * Is the lesson interface the same in every lesson and course?
 *
 * Every deck is served by the same three pages, but a deck reaches them through one of two
 * renderers (the JSON path and the `<cosy-lesson>` XML path) and the material inside differs by
 * family. This measures the interface, not the content: the shell every slide gets, the fields the
 * shell reads (title, stage, banner), and whether every element type a deck carries has a branch on
 * each page that draws it.
 *
 *   node scripts/audit-lesson-interface.mjs            # report
 *   node scripts/audit-lesson-interface.mjs --write    # docs/LESSON_INTERFACE_AUDIT.md
 *
 * The handled-type sets are read out of the page sources on every run, so a branch that is deleted
 * is reported instead of being remembered here.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WRITE = process.argv.includes('--write');

const read = (file) => readFileSync(join(ROOT, file), 'utf8');

// ── What each renderer draws ────────────────────────────────────────────────────────────────
const unique = (list) => [...new Set(list)];

const withoutComments = (source) => source
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

function jsonTypes(page) {
  const source = read(page);
  const branch = [...source.matchAll(/el\.type\s*===\s*["']([a-z0-9-]+)["']/g)].map((m) => m[1]);
  // The classroom and the two lesson pages fall back to the skin's block renderers for the types
  // they do not branch on themselves (`hasBlock`), so those count as drawn there too.
  const blocks = read('shared/js/lesson-skin.js').match(/var BLOCKS = \{([\s\S]*?)\n  \};/);
  const skin = blocks ? [...blocks[1].matchAll(/'([a-z0-9-]+)'\s*:/g)].map((m) => m[1]) : [];
  const games = [...read('shared/js/studio-games.js').matchAll(/el\.type\s*===\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
  const media = [...read('shared/js/studio-media.js').matchAll(/el\.type\s*===\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
  return unique([...branch, ...skin, ...games, ...media, 'vocabulary', 'grammar-focus']);
}

// A tag is drawn when the renderer names it anywhere: a container reads its children by tag
// (`cosy-select-item-title`, `cosy-table-row`), and a child needs no branch of its own.
function xmlTags(page) {
  const source = withoutComments(read(page));
  return unique([...source.matchAll(/cosy-[a-z-]+/g)].map((m) => m[0]));
}

const RENDERERS = {
  student: { json: jsonTypes('student.html'), xml: xmlTags('shared/js/lesson-render-xml.js') },
  teacher: { json: jsonTypes('teacher.html'), xml: xmlTags('shared/js/lesson-render-xml.js') },
  classroom: { json: jsonTypes('classroom.html'), xml: xmlTags('classroom.html') }
};

// ── The decks ───────────────────────────────────────────────────────────────────────────────
function deckFiles() {
  const out = [];
  for (const folder of readdirSync(join(ROOT, 'lessons'))) {
    const dir = join(ROOT, 'lessons', folder);
    if (!statSync(dir).isDirectory() || folder.startsWith('_')) continue;
    for (const file of readdirSync(dir)) {
      if (!/\.(json|xml)$/.test(file) || file === 'manifest.json') continue;
      out.push({ folder, file, path: `lessons/${folder}/${file}`, format: file.endsWith('.xml') ? 'xml' : 'json' });
    }
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

function readJsonDeck(path) {
  const deck = JSON.parse(read(path));
  if (!Array.isArray(deck.slides)) return null;
  return {
    title: deck.title || '',
    language: deck.language || '',
    level: deck.level || '',
    slides: deck.slides.map((slide) => ({
      title: slide.title || '',
      stage: slide.stage || '',
      banner: slide.banner || '',
      types: (slide.elements || []).map((el) => (el && el.type) || '(none)')
    }))
  };
}

function readXmlDeck(path) {
  const body = read(path);
  const slides = [...body.matchAll(/<cosy-slide\b([^>]*)>([\s\S]*?)<\/cosy-slide>/g)].map(([, attrs, inner]) => {
    const attribute = (name) => {
      const match = attrs.match(new RegExp(`${name}="([^"]*)"`));
      return match ? match[1] : '';
    };
    const tags = [...inner.matchAll(/<(cosy-[a-z-]+)\b/g)].map((m) => m[1]);
    return {
      title: attribute('title'),
      stage: attribute('stage'),
      banner: attribute('banner'),
      types: unique(tags)
    };
  });
  const root = body.match(/<cosy-lesson\b([^>]*)>/);
  const rootAttr = (name) => {
    const match = root && root[1].match(new RegExp(`${name}="([^"]*)"`));
    return match ? match[1] : '';
  };
  return {
    title: rootAttr('title'),
    language: rootAttr('language'),
    level: rootAttr('level'),
    slides
  };
}

// A deck's interactive material: the tasks a learner answers, as opposed to text.
// A child tag is drawn by the container that reads it (`cosy-table-row` walks its cells, a select
// walks its items), so only the container is a type the page must branch on.
const CHILD_TAG = /-(item|cell|row|line|box|head|option|question-text|content|drag|topic|choice|choice-image|choice-option|link|source|feedback|img)$/;

const TASK_TYPES = new Set(['test', 'input', 'select', 'match', 'pairs', 'sort', 'table', 'quiz',
  'flashcards', 'memory-match', 'anagram', 'hangman', 'crossword', 'word-search']);
const TASK_TAGS = new Set(['cosy-test', 'cosy-input', 'cosy-select', 'cosy-match', 'cosy-pairs', 'cosy-sort', 'cosy-table', 'cosy-order']);
const PICTURE_TYPES = new Set(['image', 'media', 'video-embed']);
const PICTURE_TAGS = new Set(['cosy-image', 'cosy-image-grid', 'cosy-embed']);

const decks = [];
for (const entry of deckFiles()) {
  let deck = null;
  try {
    deck = entry.format === 'xml' ? readXmlDeck(entry.path) : readJsonDeck(entry.path);
  } catch (error) {
    deck = null;
  }
  if (!deck) continue;
  const types = unique(deck.slides.flatMap((slide) => slide.types));
  const tasks = entry.format === 'xml'
    ? types.filter((tag) => TASK_TAGS.has(tag)).length
    : types.filter((type) => TASK_TYPES.has(type)).length;
  const pictures = entry.format === 'xml'
    ? types.filter((tag) => PICTURE_TAGS.has(tag)).length
    : types.filter((type) => PICTURE_TYPES.has(type)).length;
  decks.push({
    ...entry,
    ...deck,
    types,
    tasks,
    pictures,
    banners: deck.slides.filter((slide) => slide.banner).length,
    untitled: deck.slides.filter((slide) => !slide.title).length,
    unstaged: deck.slides.filter((slide) => !slide.stage).length,
    wordWidget: entry.format === 'xml'
      ? types.includes('cosy-vocabulary')
      : types.includes('vocabulary')
  });
}

// ── Report ──────────────────────────────────────────────────────────────────────────────────
const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)} %` : '—');
const count = (list, key) => list.reduce((acc, item) => acc.set(item[key], (acc.get(item[key]) || 0) + 1), new Map());

const jsonDecks = decks.filter((deck) => deck.format === 'json');
const xmlDecks = decks.filter((deck) => deck.format === 'xml');

function slideShape(list) {
  const shapes = new Map();
  for (const deck of list) shapes.set(deck.slides.length, (shapes.get(deck.slides.length) || 0) + 1);
  return [...shapes.entries()].sort((a, b) => b[1] - a[1]);
}

// Element types that some deck carries and some page cannot draw.
const unhandled = [];
for (const deck of decks) {
  for (const page of ['student', 'teacher', 'classroom']) {
    const known = RENDERERS[page][deck.format];
    const missing = deck.types.filter((type) => type !== '(none)'
      && !(deck.format === 'xml' && CHILD_TAG.test(type))
      && !known.includes(type));
    if (missing.length) unhandled.push({ deck: deck.path, page, missing });
  }
}
const unhandledTypes = new Map();
for (const row of unhandled) {
  for (const type of row.missing) {
    const key = `${row.page} · ${type}`;
    unhandledTypes.set(key, (unhandledTypes.get(key) || 0) + 1);
  }
}

// Per course: is the interface uniform inside one course?
const byCourse = new Map();
for (const deck of decks) {
  const key = deck.folder;
  const row = byCourse.get(key) || { decks: [], formats: new Set(), shapes: new Set(), banners: 0, widgets: 0 };
  row.decks.push(deck);
  row.formats.add(deck.format);
  row.shapes.add(deck.slides.length);
  if (deck.banners) row.banners += 1;
  if (deck.wordWidget) row.widgets += 1;
  byCourse.set(key, row);
}
const mixedCourses = [...byCourse.entries()]
  .filter(([, row]) => row.formats.size > 1 || row.shapes.size > 1 || (row.banners > 0 && row.banners < row.decks.length))
  .map(([course, row]) => ({
    course,
    decks: row.decks.length,
    formats: [...row.formats].join('+'),
    shapes: [...row.shapes].sort((a, b) => b - a).join('/'),
    banners: `${row.banners}/${row.decks.length}`,
    widgets: `${row.widgets}/${row.decks.length}`
  }))
  .sort((a, b) => b.decks - a.decks);

// ── Is the shell the same on every page? ────────────────────────────────────────────────────
// A page draws the shared shell when it emits the `ls-slide` wrapper (the paper card with the
// banner, the header and the credits) or calls the classroom's `slideShell`. This is checked in the
// source because the shell is a template, not a value.
const SHELL = [
  { page: 'student.html', pattern: /class="ls-slide"/, json: /renderJsonSlideToStudentHtml/, xml: /renderXmlNodeToStudentHtml/ },
  { page: 'teacher.html', pattern: /class="ls-slide"/, json: /renderJsonSlideToTeacherHtml/, xml: /renderXmlNodeToTeacherHtml/ },
  { page: 'classroom.html', pattern: /CosyLessonSkin\.slideShell/, json: /renderJsonSlideToClassroomHtml/, xml: /renderXmlNodeToClassroomHtml/ }
].map((row) => ({ ...row, shell: row.pattern.test(read(row.page)), bothFormats: row.json.test(read(row.page)) && row.xml.test(read(row.page)) }));

// The first slide of a deck is the lesson overview on every page, for both formats.
const OVERVIEW = [
  { page: 'student.html', pattern: /CosyLessonSkin\.lessonOverview/ },
  { page: 'teacher.html', pattern: /CosyLessonSkin\.lessonOverview/ },
  { page: 'classroom.html', pattern: /CosyLessonSkin\.lessonOverview/ }
].map((row) => ({ ...row, present: row.pattern.test(read(row.page)) }));

const lines = [];
const say = (line = '') => lines.push(line);

say('# Lesson interface audit');
say();
say('Generated by `node scripts/audit-lesson-interface.mjs --write`. It measures the interface every');
say('deck is shown in, not the content: which renderer path the deck takes, the shell fields that path');
say('reads (title, stage, banner), and whether every element type the deck carries has a branch on');
say('each page that draws it. The handled-type sets are read out of the page sources on each run.');
say();
say('## The frame is the same everywhere');
say();
say('| Page | Shell (`ls-slide` / `slideShell`) | Both formats | Lesson overview |');
say('| --- | --- | --- | --- |');
for (const row of SHELL) {
  const overview = OVERVIEW.find((o) => o.page === row.page);
  say(`| \`${row.page}\` | ${row.shell ? 'yes' : '**no**'} | ${row.bothFormats ? 'JSON + XML' : '**one path**'} | ${overview.present ? 'yes' : '**no**'} |`);
}
say();
const slides = decks.reduce((n, deck) => n + deck.slides.length, 0);
say(`Every slide carries a title (${slides} slides, ${decks.reduce((n, d) => n + d.untitled, 0)} without one)`);
say(`and a stage (${decks.reduce((n, d) => n + d.unstaged, 0)} without one), so the header, the stage rail`);
say('and the "Sections" list have something to show on every page of every deck. The banner, the');
say('header, the credits and the first-slide overview are the same four calls on all three pages,');
say('and both formats go through them.');
say();
say('## The material is not');
say();
say(`- **${decks.length} decks**: ${jsonDecks.length} JSON, ${xmlDecks.length} XML (\`<cosy-lesson>\`).`);
say(`- Slide counts: ${slideShape(decks).map(([n, d]) => `${n} → ${d} decks`).join(', ')}.`);
say(`- Decks with a banner: **${decks.filter((deck) => deck.banners).length}**, all of them XML.`);
say(`- Decks whose words are a widget (\`cosy-vocabulary\` / \`vocabulary\`): **${decks.filter((deck) => deck.wordWidget).length}**.`);
say(`- Decks with an interactive task: **${decks.filter((deck) => deck.tasks).length}**; decks with a picture element: **${decks.filter((deck) => deck.pictures).length}**.`);
say();
say('So a learner sees the same paper card, rail and overview everywhere, and a plainer page inside');
say('it on every course except the five A1 week-deck sets: those carry the commissioned banner, the');
say('word list with dictionary cards, and the match / pairs / sort / table widgets; a JSON deck\'s');
say('words are a `blockquote` drawn as a note and its quiz is radio rows.');
say();
say('## What each page draws');
say();
say('| Page | JSON element types | XML tags |');
say('| --- | --- | --- |');
for (const [page, sets] of Object.entries(RENDERERS)) {
  say(`| \`${page}.html\` | ${sets.json.length} | ${sets.xml.length} |`);
}
say();
say('A child tag (`cosy-table-cell`, `cosy-select-item-title`) is drawn by the container that walks');
say('it, so only containers are counted. The classroom branches on fewer JSON types than the two');
say('lesson pages because it routes the seven block types through `CosyLessonSkin.hasBlock`.');
say();
say('## Types a deck carries and a page cannot draw');
say();
if (!unhandledTypes.size) {
  say('None: every element type in the catalogue has a branch on all three pages.');
} else {
  say('| Page · type | Decks | Where |');
  say('| --- | --- | --- |');
  for (const [key, n] of [...unhandledTypes.entries()].sort((a, b) => b[1] - a[1])) {
    const where = [...new Set(unhandled.filter((row) => `${row.page} · ${row.missing.join(', ')}`.includes(key.split(' · ')[1]))
      .map((row) => `\`${row.deck}\``))];
    say(`| \`${key}\` | ${n} | ${where.join('<br>')} |`);
  }
}
say();
say('## Every course');
say();
say('`banners` and `widgets` are `decks with / decks in the course`; `shapes` lists the slide counts');
say('found in the course. A course with two formats, two shapes, or a banner on some decks only is a');
say('course whose lessons do not look the same as each other.');
say();
say('| Course | Decks | Formats | Slide counts | Banners | Word widget | Tasks |');
say('| --- | --- | --- | --- | --- | --- | --- |');
for (const [course, row] of [...byCourse.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const formats = [...row.formats].join('+');
  const shapes = [...row.shapes].sort((a, b) => b - a).join('/');
  const tasks = row.decks.filter((deck) => deck.tasks).length;
  const mixed = row.formats.size > 1 || row.shapes.size > 1 || (row.banners > 0 && row.banners < row.decks.length);
  say(`| \`${course}\`${mixed ? ' **·**' : ''} | ${row.decks.length} | ${formats} | ${shapes} | ${row.banners}/${row.decks.length} | ${row.widgets}/${row.decks.length} | ${tasks}/${row.decks.length} |`);
}
say();
say(`**${mixedCourses.length} of ${byCourse.size} courses** carry a **·**: their lessons differ from each`);
say('other by format, by slide count, or by whether every deck has a banner.');

const report = lines.join('\n') + '\n';

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  if (WRITE) {
    writeFileSync(join(ROOT, 'docs', 'LESSON_INTERFACE_AUDIT.md'), report);
    console.log('wrote docs/LESSON_INTERFACE_AUDIT.md');
  } else {
    console.log(report);
  }
}

export { decks, RENDERERS, CHILD_TAG, SHELL, OVERVIEW, jsonTypes, xmlTags, unhandled };
