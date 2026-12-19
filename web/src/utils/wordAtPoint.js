const WORD_CHAR = /[\p{L}\p{N}\p{M}'’_-]/u;
const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

function isWordChar(character) {
  return Boolean(character) && WORD_CHAR.test(character);
}

function trimWord(value) {
  return String(value || '').replace(EDGE_PUNCTUATION, '');
}

/**
 * Return the word under a viewport point. Used for Alt+click on ordinary
 * lesson text; inline <term> buttons handle their own click first.
 */
export function wordAtPoint(x, y, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return '';
  let node = null;
  let offset = 0;

  if (typeof doc.caretPositionFromPoint === 'function') {
    const position = doc.caretPositionFromPoint(x, y);
    node = position?.offsetNode || null;
    offset = position?.offset || 0;
  } else if (typeof doc.caretRangeFromPoint === 'function') {
    const range = doc.caretRangeFromPoint(x, y);
    node = range?.startContainer || null;
    offset = range?.startOffset || 0;
  }

  if (!node || node.nodeType !== 3) return '';
  const text = node.nodeValue || '';
  let start = Math.min(Math.max(offset, 0), text.length);
  let end = start;

  while (start > 0 && isWordChar(text[start - 1])) start -= 1;
  while (end < text.length && isWordChar(text[end])) end += 1;

  return trimWord(text.slice(start, end));
}

export function selectedWord(doc = typeof document !== 'undefined' ? document : null) {
  const selection = doc?.getSelection?.();
  const value = selection?.toString?.().trim() || '';
  if (!value) return '';
  return trimWord(value.split(/\s+/)[0]);
}

export default wordAtPoint;
