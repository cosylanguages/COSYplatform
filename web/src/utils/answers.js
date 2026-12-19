/**
 * Answer helpers shared by the student widgets, the teacher drawer and the
 * live reveal event. A <gap answer="a|b"> is already split into an array by
 * the XML parser; these helpers only compare a learner's typed value with it.
 */

export function normalizeAnswer(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function gapIsCorrect(gap, value) {
  const normalized = normalizeAnswer(value);
  if (!normalized) return false;
  return (gap?.answers || []).some((answer) => normalizeAnswer(answer) === normalized);
}

/**
 * @param {object} block gap-fill block
 * @param {Record<string, string>} values
 * @param {{ markEmpty?: boolean }} [options]
 * @returns {Record<string, 'ok' | 'bad' | ''>}
 */
export function validateGapBlock(block, values, options = {}) {
  const markEmpty = options.markEmpty === true;
  const status = {};
  for (const gap of block?.gaps || []) {
    const value = normalizeAnswer(values?.[gap.id]);
    if (!value) status[gap.id] = markEmpty ? 'bad' : '';
    else status[gap.id] = gapIsCorrect(gap, value) ? 'ok' : 'bad';
  }
  return status;
}

export function matchingIsCorrect(pair, value) {
  return Boolean(value) && value === pair?.right;
}

export function validateMatchingBlock(block, choices) {
  const status = {};
  for (const pair of block?.pairs || []) {
    const value = choices?.[pair.left];
    status[pair.left] = value ? (value === pair.right ? 'ok' : 'bad') : '';
  }
  return status;
}
