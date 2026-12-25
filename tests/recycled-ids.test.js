const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const curriculumPath = path.join(root, 'curriculums', 'it', 'general', 'B1.json');
const roadmapPath = path.join(root, 'roadmaps', 'general-it-b1.json');
const prefixes = ['grammar:', 'cosydictionary:', 'pending:'];

function lessons() {
  const data = JSON.parse(fs.readFileSync(curriculumPath, 'utf8'));
  const out = [];
  for (const unit of data.units) {
    for (const lesson of unit.lessons || []) out.push({ unit: unit.unit, lesson });
  }
  return out;
}

function parseReturns(notes) {
  const match = /returns:\s*(\[.*?\])\s*$/s.exec(notes || '');
  if (!match) return [];
  let data;
  try {
    data = JSON.parse(match[1]);
  } catch {
    return [];
  }
  return data.filter((row) => row && typeof row === 'object' && row.q && row.block).map((row) => row.block);
}

test('every lesson with a retrieval set carries the same blocks in recycledIds', () => {
  const withReturns = lessons().filter(({ lesson }) => parseReturns(lesson.teacher_notes).length);
  assert.ok(withReturns.length >= 14, `only ${withReturns.length} lessons carry a retrieval set`);
  for (const { unit, lesson } of withReturns) {
    assert.deepEqual(lesson.recycledIds, parseReturns(lesson.teacher_notes),
      `unit ${unit} lesson ${lesson.lesson} ${lesson.title}`);
  }
});

test('recycledIds names blocks by a known prefix', () => {
  for (const { lesson } of lessons()) {
    for (const block of lesson.recycledIds || []) {
      assert.ok(prefixes.some((prefix) => block.startsWith(prefix)), `${lesson.title}: ${block}`);
      assert.ok(block.length > 9, `${lesson.title}: ${block} names no block`);
    }
  }
});

test('the deck and the curriculum name the same returning blocks', () => {
  // lesson numbers restart inside every unit, so the title is what joins a roadmap entry to its curriculum lesson
  const byTitle = new Map(lessons().map(({ lesson }) => [lesson.title, lesson]));
  const roadmap = JSON.parse(fs.readFileSync(roadmapPath, 'utf8'));
  let checked = 0;
  for (const entry of roadmap.sequence || roadmap.lessons || []) {
    const file = entry.lessonFile && path.join(root, entry.lessonFile);
    if (!file || !fs.existsSync(file)) continue;
    const deck = JSON.parse(fs.readFileSync(file, 'utf8'));
    const blocks = (deck.recycling || {}).priorBlocks;
    if (!blocks) continue;
    const lesson = byTitle.get(entry.title);
    assert.ok(lesson, `no curriculum lesson titled ${entry.title} for ${entry.lessonFile}`);
    assert.deepEqual(blocks, lesson.recycledIds, `${entry.lessonFile} against ${lesson.title}`);
    checked += 1;
  }
  assert.ok(checked >= 14, `only ${checked} decks compared`);
});
