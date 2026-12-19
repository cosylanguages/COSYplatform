/**
 * Parser for the <lesson> authoring XML format (docs/LESSON_XML_SPEC.md).
 *
 * It is deliberately dependency-free: the browser's DOMParser does the XML
 * parsing, and this module turns the document into a plain, JSON-safe AST.
 * The legacy <cosy-lesson> decks are not parsed here.
 */

const BLOCK_TAGS = new Set(['warmup', 'vocab-list', 'grammar', 'gap-fill', 'matching', 'speaking']);
const EMPHASIS_TAGS = new Set(['strong', 'b', 'em', 'i']);
const FOLLOW_UP_TAGS = new Set(['FollowUp', 'follow-up', 'followup']);
const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export class LessonXmlError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'LessonXmlError';
    this.line = Number.isInteger(details.line) ? details.line : null;
    this.column = Number.isInteger(details.column) ? details.column : null;
    this.tag = details.tag || null;
  }
}

function resolveDomParser(options = {}) {
  const Parser = options.DOMParser || (typeof globalThis.DOMParser === 'function' ? globalThis.DOMParser : null);
  if (!Parser) {
    throw new LessonXmlError(
      'No DOMParser is available. Pass { DOMParser } when running outside a browser.'
    );
  }
  return new Parser();
}

function childElements(node) {
  return [...node.childNodes].filter((child) => child.nodeType === 1);
}

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ');
}

function describe(element) {
  const id = element.getAttribute?.('id');
  return `<${element.tagName}${id ? ` id="${id}"` : ''}>`;
}

function locate(source, element) {
  if (!source || !element?.outerHTML) return {};
  const outer = element.outerHTML;
  const first = source.indexOf(outer);
  if (first === -1 || source.indexOf(outer, first + outer.length) !== -1) return {};
  const before = source.slice(0, first);
  const line = before.split('\n').length;
  const column = first - before.lastIndexOf('\n');
  return { line, column };
}

function failAt(context, element, message, tag = element?.tagName) {
  const where = locate(context.source, element);
  const suffix = where.line
    ? ` (line ${where.line}${where.column ? `, column ${where.column}` : ''})`
    : '';
  throw new LessonXmlError(`${message}${suffix}`, { ...where, tag });
}

function requireAttr(element, name, context) {
  const value = element.getAttribute(name);
  if (value == null || value.trim() === '') {
    failAt(context, element, `Missing required attribute "${name}" on ${describe(element)}`, element.tagName);
  }
  return value.trim();
}

function optionalAttr(element, name) {
  const value = element.getAttribute(name);
  return value == null ? '' : value.trim();
}

function parseTimer(element, context) {
  const raw = element.getAttribute('timer');
  if (raw == null || raw.trim() === '') return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    failAt(context, element, `Invalid timer "${raw}" on ${describe(element)}; expected a positive number of seconds`, 'timer');
  }
  return value;
}

function parseHomework(element, context) {
  const raw = element.getAttribute('homework');
  if (raw == null || raw.trim() === '') return false;
  const value = raw.trim().toLowerCase();
  if (value !== 'true' && value !== 'false') {
    failAt(context, element, `Invalid homework "${raw}" on ${describe(element)}; expected true or false`, 'homework');
  }
  return value === 'true';
}

function teacherNoteText(element) {
  return normalizeText(element.textContent || '').trim();
}

function parseGap(element, context) {
  const id = requireAttr(element, 'id', context);
  if (context.gapIds.has(id)) {
    failAt(context, element, `Duplicate gap id "${id}" in slide "${context.slideId}"`, 'gap');
  }
  context.gapIds.add(id);

  const rawAnswer = requireAttr(element, 'answer', context);
  const answers = rawAnswer
    .split('|')
    .map((answer) => answer.trim())
    .filter(Boolean);
  if (answers.length === 0) {
    failAt(context, element, `Gap "${id}" has no accepted answers`, 'gap');
  }

  return {
    type: 'gap',
    id,
    answers,
    hint: optionalAttr(element, 'hint')
  };
}

function trimInline(nodes) {
  if (!nodes.length) return nodes;
  const first = nodes[0];
  if (first.type === 'text') first.value = first.value.replace(/^\s+/, '');
  const last = nodes[nodes.length - 1];
  if (last.type === 'text') last.value = last.value.replace(/\s+$/, '');
  return nodes.filter((node) => !(node.type === 'text' && node.value === ''));
}

function parseInlineNodes(domNodes, context, parentTag, options = {}) {
  const nodes = [];
  const allowGap = options.allowGap ?? context.allowGap;

  const pushText = (value) => {
    const text = normalizeText(value);
    if (!text) return;
    const last = nodes[nodes.length - 1];
    if (last?.type === 'text') last.value += text;
    else nodes.push({ type: 'text', value: text });
  };

  for (const child of domNodes) {
    if (child.nodeType === 3 || child.nodeType === 4) {
      pushText(child.data);
      continue;
    }
    if (child.nodeType !== 1) continue;

    const tag = child.tagName;
    if (tag === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (tag === 'term') {
      const value = normalizeText(child.textContent || '').trim();
      if (!value) {
        failAt(context, child, `<term> is empty inside <${parentTag}>`, 'term');
      }
      nodes.push({ type: 'term', value, lookup: optionalAttr(child, 'lookup') });
      continue;
    }
    if (tag === 'gap') {
      if (!allowGap) {
        failAt(context, child, '<gap> is only allowed inside <gap-fill>', 'gap');
      }
      nodes.push(parseGap(child, context));
      continue;
    }
    if (EMPHASIS_TAGS.has(tag)) {
      nodes.push({
        type: 'emphasis',
        tag: tag.toLowerCase(),
        children: parseInlineNodes([...child.childNodes], context, tag, { trim: false, allowGap: false })
      });
      continue;
    }
    if (tag === 'br') {
      nodes.push({ type: 'break' });
      continue;
    }

    failAt(context, child, `Unknown inline tag <${tag}> inside <${parentTag}>`, tag);
  }

  return options.trim === false ? nodes : trimInline(nodes);
}

function parseInline(element, context) {
  return parseInlineNodes([...element.childNodes], context, element.tagName);
}

function parseWarmup(element, context) {
  let question = null;
  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.tagName === 'question') {
      if (question) failAt(context, child, '<warmup> can only have one <question>', 'question');
      question = parseInline(child, context);
      continue;
    }
    failAt(context, child, `Unknown tag <${child.tagName}> inside <warmup>`, child.tagName);
  }
  if (!question?.length) {
    failAt(context, element, '<warmup> needs a <question>', 'warmup');
  }
  return { type: 'warmup', timer: parseTimer(element, context), question };
}

function parseVocabList(element, context) {
  const items = [];
  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.tagName !== 'item') {
      failAt(context, child, `Unknown tag <${child.tagName}> inside <vocab-list>`, child.tagName);
    }
    if (child.children.length > 0) {
      failAt(context, child, '<item> must be self-closing; put definitions in attributes', 'item');
    }
    items.push({
      word: requireAttr(child, 'word', context),
      pos: optionalAttr(child, 'pos'),
      lookup: optionalAttr(child, 'lookup'),
      definition: optionalAttr(child, 'definition')
    });
  }
  if (!items.length) {
    failAt(context, element, '<vocab-list> needs at least one <item>', 'vocab-list');
  }
  return { type: 'vocab-list', title: optionalAttr(element, 'title'), items };
}

function parseGrammar(element, context) {
  const explanation = [];
  const examples = [];
  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.tagName === 'explanation') {
      const nodes = parseInline(child, context);
      if (nodes.length) explanation.push(nodes);
      continue;
    }
    if (child.tagName === 'example') {
      const nodes = parseInline(child, context);
      if (nodes.length) examples.push(nodes);
      continue;
    }
    failAt(context, child, `Unknown tag <${child.tagName}> inside <grammar>`, child.tagName);
  }
  if (!explanation.length) {
    failAt(context, element, '<grammar> needs at least one <explanation>', 'grammar');
  }
  if (!examples.length) {
    failAt(context, element, '<grammar> needs at least one <example>', 'grammar');
  }
  return {
    type: 'grammar',
    title: requireAttr(element, 'title', context),
    explanation,
    examples
  };
}

function collectGaps(nodes, gaps) {
  for (const node of nodes) {
    if (node.type === 'gap') gaps.push(node);
    else if (node.type === 'emphasis') collectGaps(node.children, gaps);
  }
}

function parseGapFill(element, context) {
  const paragraphs = [];
  const gapContext = { ...context, allowGap: true };
  let loose = [];

  const flush = () => {
    if (!loose.length) return;
    const nodes = parseInlineNodes(loose, gapContext, 'gap-fill');
    loose = [];
    if (nodes.length) paragraphs.push(nodes);
  };

  for (const child of element.childNodes) {
    if (child.nodeType === 1 && child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.nodeType === 1 && child.tagName === 'p') {
      flush();
      const nodes = parseInline(child, gapContext);
      if (nodes.length) paragraphs.push(nodes);
      continue;
    }
    loose.push(child);
  }
  flush();

  if (!paragraphs.length) {
    failAt(context, element, '<gap-fill> needs some text', 'gap-fill');
  }

  const gaps = [];
  for (const paragraph of paragraphs) collectGaps(paragraph, gaps);
  if (!gaps.length) {
    failAt(context, element, '<gap-fill> needs at least one <gap>', 'gap-fill');
  }

  return {
    type: 'gap-fill',
    title: optionalAttr(element, 'title'),
    paragraphs,
    gaps
  };
}

function parseMatching(element, context) {
  const pairs = [];
  const lefts = new Set();
  const rights = new Set();
  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.tagName !== 'pair') {
      failAt(context, child, `Unknown tag <${child.tagName}> inside <matching>`, child.tagName);
    }
    const left = requireAttr(child, 'left', context);
    const right = requireAttr(child, 'right', context);
    if (lefts.has(left)) failAt(context, child, `Duplicate matching left "${left}"`, 'pair');
    if (rights.has(right)) failAt(context, child, `Duplicate matching right "${right}"`, 'pair');
    lefts.add(left);
    rights.add(right);
    pairs.push({ left, right });
  }
  if (pairs.length < 2) {
    failAt(context, element, '<matching> needs at least two <pair> elements', 'matching');
  }
  return { type: 'matching', title: optionalAttr(element, 'title'), pairs };
}

function parseSpeaking(element, context) {
  let prompt = null;
  const followUps = [];
  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) context.notes.push(note);
      continue;
    }
    if (child.tagName === 'prompt') {
      if (prompt) failAt(context, child, '<speaking> can only have one <prompt>', 'prompt');
      prompt = parseInline(child, context);
      continue;
    }
    if (FOLLOW_UP_TAGS.has(child.tagName)) {
      const nodes = parseInline(child, context);
      if (nodes.length) followUps.push(nodes);
      continue;
    }
    failAt(context, child, `Unknown tag <${child.tagName}> inside <speaking>`, child.tagName);
  }
  if (!prompt?.length) {
    failAt(context, element, '<speaking> needs a <prompt>', 'speaking');
  }
  return { type: 'speaking', timer: parseTimer(element, context), prompt, followUps };
}

function parseBlock(element, context) {
  switch (element.tagName) {
    case 'warmup':
      return parseWarmup(element, context);
    case 'vocab-list':
      return parseVocabList(element, context);
    case 'grammar':
      return parseGrammar(element, context);
    case 'gap-fill':
      return parseGapFill(element, context);
    case 'matching':
      return parseMatching(element, context);
    case 'speaking':
      return parseSpeaking(element, context);
    default:
      failAt(context, element, `Unknown block <${element.tagName}>`, element.tagName);
  }
}

function parseSlide(element, context) {
  const slideId = requireAttr(element, 'id', context);
  const title = requireAttr(element, 'title', context);
  const homework = parseHomework(element, context);
  const teacherNotes = [];
  const blocks = [];

  for (const child of childElements(element)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) teacherNotes.push(note);
      continue;
    }
    if (BLOCK_TAGS.has(child.tagName) || child.tagName === 'p') {
      const notes = [];
      const blockContext = { ...context, notes, slideId };
      const block = child.tagName === 'p'
        ? { type: 'text', paragraphs: [parseInline(child, blockContext)] }
        : parseBlock(child, blockContext);
      if (notes.length) block.teacherNotes = notes;
      blocks.push(block);
      continue;
    }
    failAt(context, child, `Unknown block <${child.tagName}> in slide "${slideId}"`, child.tagName);
  }

  if (!blocks.length) {
    failAt(context, element, `Slide "${slideId}" has no content blocks`, 'slide');
  }

  return { id: slideId, title, homework, teacherNotes, blocks };
}

function parseErrorNode(doc) {
  const root = doc.documentElement;
  if (root?.tagName === 'parsererror') return root;
  return doc.getElementsByTagName('parsererror')[0] || doc.querySelector('parsererror');
}

function parseErrorPosition(text) {
  const patterns = [
    /(?:error on\s+)?line\s+(\d+)\s+at\s+column\s+(\d+)/i,
    /line\s+(\d+),\s*column\s+(\d+)/i,
    /^(\d+):(\d+):/m
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return { line: Number(match[1]), column: Number(match[2]) };
  }
  const lineOnly = text.match(/line\s+(\d+)/i);
  return lineOnly ? { line: Number(lineOnly[1]), column: null } : {};
}

function cleanParseMessage(text) {
  return (
    text
      .replace(/^This page contains the following errors:\s*/i, '')
      .replace(/Below is a rendering of the page up to the first error\.?/i, '')
      .replace(/^error on line \d+ at column \d+:\s*/i, '')
      .replace(/^Line number \d+, column \d+:\s*/i, '')
      .replace(/^\d+:\d+:\s*/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 240) || 'the document is not well formed'
  );
}

/**
 * Parse lesson XML into an AST.
 *
 * @param {string} xml
 * @param {{ DOMParser?: typeof DOMParser }} [options]
 * @returns {object}
 */
export function parseLessonXml(xml, options = {}) {
  if (typeof xml !== 'string' || !xml.trim()) {
    throw new LessonXmlError('Lesson XML is empty.');
  }

  const parser = resolveDomParser(options);
  const doc = parser.parseFromString(xml, 'application/xml');
  const errorNode = parseErrorNode(doc);
  if (errorNode) {
    const text = errorNode.textContent || '';
    const position = parseErrorPosition(text);
    const where = position.line
      ? ` at line ${position.line}${position.column ? `, column ${position.column}` : ''}`
      : '';
    throw new LessonXmlError(`Malformed XML${where}: ${cleanParseMessage(text)}`, position);
  }

  const root = doc.documentElement;
  if (!root) throw new LessonXmlError('Lesson XML has no root element.');
  if (root.tagName !== 'lesson') {
    failAt(
      { source: xml },
      root,
      `Expected a <lesson> root, found <${root.tagName}>`,
      root.tagName
    );
  }

  const context = {
    source: xml,
    notes: [],
    gapIds: new Set(),
    slideId: null,
    allowGap: false
  };

  const id = requireAttr(root, 'id', context);
  const lang = requireAttr(root, 'lang', context).toLowerCase();
  if (!/^[a-z]{2}$/.test(lang)) {
    failAt(context, root, `Invalid lang "${lang}" on <lesson>; expected a two-letter code`, 'lang');
  }
  const rawLevel = requireAttr(root, 'level', context).toUpperCase();
  if (!LEVELS.has(rawLevel)) {
    failAt(context, root, `Invalid level "${rawLevel}" on <lesson>; expected A1, A2, B1, B2, C1 or C2`, 'level');
  }
  const title = requireAttr(root, 'title', context);

  const lessonNotes = [];
  const slides = [];
  const slideIds = new Set();

  for (const child of childElements(root)) {
    if (child.tagName === 'teacher-note') {
      const note = teacherNoteText(child);
      if (note) lessonNotes.push(note);
      continue;
    }
    if (child.tagName !== 'slide') {
      failAt(context, child, `Unknown root child <${child.tagName}>; expected <slide>`, child.tagName);
    }
    const slide = parseSlide(child, context);
    if (slideIds.has(slide.id)) {
      failAt(context, child, `Duplicate slide id "${slide.id}"`, 'slide');
    }
    slideIds.add(slide.id);
    slides.push(slide);
  }

  if (!slides.length) {
    failAt(context, root, '<lesson> needs at least one <slide>', 'lesson');
  }

  return { id, lang, level: rawLevel, title, teacherNotes: lessonNotes, slides };
}

/** Deep copy with every teacherNotes key removed. */
export function toStudentLesson(lesson) {
  const clone = typeof structuredClone === 'function'
    ? structuredClone(lesson)
    : JSON.parse(JSON.stringify(lesson));
  delete clone.teacherNotes;
  for (const slide of clone.slides || []) {
    delete slide.teacherNotes;
    for (const block of slide.blocks || []) delete block.teacherNotes;
  }
  return clone;
}

export default parseLessonXml;
