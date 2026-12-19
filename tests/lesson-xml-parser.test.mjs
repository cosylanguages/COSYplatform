import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import {
  LessonXmlError,
  parseLessonXml,
  toStudentLesson
} from '../web/src/utils/parseLessonXml.js';

const { DOMParser } = new JSDOM('').window;
const demoXml = readFileSync(new URL('../public/data/lessons/demo-en-b1.xml', import.meta.url), 'utf8');

function parse(xml) {
  return parseLessonXml(xml, { DOMParser });
}

test('the B1 demo lesson parses into the expected AST', () => {
  const lesson = parse(demoXml);

  assert.equal(lesson.id, 'demo-en-b1');
  assert.equal(lesson.lang, 'en');
  assert.equal(lesson.level, 'B1');
  assert.equal(lesson.title, 'Getting things done at work');
  assert.deepEqual(lesson.slides.map((slide) => slide.id), ['s1', 's2', 's3', 's4', 's5', 's6', 's7']);
  assert.equal(lesson.teacherNotes.length, 1);
  assert.match(lesson.teacherNotes[0], /every authoring tag/);
});

test('the demo lesson exercises every block type', () => {
  const lesson = parse(demoXml);
  const types = lesson.slides.flatMap((slide) => slide.blocks.map((block) => block.type));

  assert.deepEqual(
    [...new Set(types)].sort(),
    ['gap-fill', 'grammar', 'matching', 'speaking', 'text', 'vocab-list', 'warmup']
  );
});

test('warm-up keeps its timer and inline term', () => {
  const lesson = parse(demoXml);
  const warmup = lesson.slides[0].blocks[0];

  assert.equal(warmup.type, 'warmup');
  assert.equal(warmup.timer, 180);
  const term = warmup.question.find((node) => node.type === 'term');
  assert.ok(term);
  assert.equal(term.value, 'putting off');
  assert.equal(term.lookup, 'phrasal verb');
});

test('vocabulary items keep word, pos, lookup and definition', () => {
  const lesson = parse(demoXml);
  const vocab = lesson.slides[1].blocks[0];

  assert.equal(vocab.type, 'vocab-list');
  assert.equal(vocab.items.length, 6);
  assert.deepEqual(vocab.items[0], {
    word: 'look forward to',
    pos: 'phrasal verb',
    lookup: 'verb + preposition',
    definition: 'feel excited about something that is going to happen'
  });
});

test('grammar has explanation paragraphs, examples and inline terms', () => {
  const lesson = parse(demoXml);
  const grammar = lesson.slides[2].blocks[0];

  assert.equal(grammar.type, 'grammar');
  assert.equal(grammar.title, 'Verb + preposition, not verb + object + preposition');
  assert.ok(grammar.explanation.length >= 2);
  assert.ok(grammar.examples.length >= 3);
  const terms = grammar.explanation.flat().filter((node) => node.type === 'term');
  assert.ok(terms.length >= 1);
});

test('gap-fill keeps natural paragraphs and accepted answers', () => {
  const lesson = parse(demoXml);
  const gapFill = lesson.slides[3].blocks[0];

  assert.equal(lesson.slides[3].homework, true);
  assert.equal(gapFill.type, 'gap-fill');
  assert.equal(gapFill.paragraphs.length, 2);
  assert.equal(gapFill.gaps.length, 6);
  assert.ok(gapFill.paragraphs[0].some((node) => node.type === 'gap'));

  const first = gapFill.gaps[0];
  assert.equal(first.id, 'g1');
  assert.deepEqual(first.answers, ['looking forward to', 'looking forward']);
  assert.equal(first.hint, 'look forward to');
});

test('gap-fill text without <p> wrappers still parses', () => {
  const xml = `<lesson id="x" lang="en" level="A2" title="T">
    <slide id="s1" title="S">
      <gap-fill>I <gap id="g1" answer="am|'m" /> here.</gap-fill>
    </slide>
  </lesson>`;
  const gapFill = parse(xml).slides[0].blocks[0];

  assert.equal(gapFill.type, 'gap-fill');
  assert.equal(gapFill.paragraphs.length, 1);
  assert.equal(gapFill.gaps.length, 1);
});

test('follow-up tag aliases are accepted', () => {
  const xml = `<lesson id="x" lang="en" level="B1" title="T">
    <slide id="s1" title="S">
      <speaking timer="60">
        <prompt>Talk about your week.</prompt>
        <follow-up>Why?</follow-up>
        <followup>When?</followup>
      </speaking>
    </slide>
  </lesson>`;
  const speaking = parse(xml).slides[0].blocks[0];

  assert.equal(speaking.followUps.length, 2);
});

test('matching keeps pairs in source order', () => {
  const lesson = parse(demoXml);
  const matching = lesson.slides[4].blocks[0];

  assert.equal(matching.type, 'matching');
  assert.equal(matching.pairs.length, 6);
  assert.deepEqual(matching.pairs[0], { left: 'look forward to', right: 'feel excited about' });
});

test('speaking keeps its timer, prompt and follow-up questions', () => {
  const lesson = parse(demoXml);
  const speaking = lesson.slides[5].blocks[0];

  assert.equal(speaking.type, 'speaking');
  assert.equal(speaking.timer, 300);
  assert.equal(speaking.followUps.length, 2);
  assert.ok(speaking.prompt.some((node) => node.type === 'term'));
});

test('teacher notes are separated from student content', () => {
  const lesson = parse(demoXml);
  const gapFill = lesson.slides[3].blocks[0];

  assert.equal(lesson.slides[3].teacherNotes.length, 0);
  assert.equal(gapFill.teacherNotes.length, 1);
  assert.match(gapFill.teacherNotes[0], /Accepted answers/);
  assert.ok(!JSON.stringify(gapFill.paragraphs).includes('Accepted answers'));
});

test('toStudentLesson removes every teacher note', () => {
  const lesson = parse(demoXml);
  const student = toStudentLesson(lesson);

  assert.notEqual(student, lesson);
  assert.ok(!JSON.stringify(student).includes('teacherNotes'));
  assert.ok(!JSON.stringify(student).includes('Accepted answers'));
  assert.ok(!JSON.stringify(student).includes('every authoring tag'));
  assert.equal(student.slides.length, lesson.slides.length);
});

test('malformed XML reports a line and column', () => {
  assert.throws(
    () => parse('<lesson><slide></lesson>'),
    (error) => {
      assert.ok(error instanceof LessonXmlError);
      assert.match(error.message, /Malformed XML at line 1, column 24/);
      assert.equal(error.line, 1);
      assert.ok(error.column > 0);
      return true;
    }
  );
});

test('a well-formed document with the wrong root is rejected', () => {
  assert.throws(
    () => parse('<cosy-lesson id="x"><cosy-slide title="S" /></cosy-lesson>'),
    (error) => {
      assert.ok(error instanceof LessonXmlError);
      assert.match(error.message, /Expected a <lesson> root, found <cosy-lesson>/);
      assert.equal(error.tag, 'cosy-lesson');
      return true;
    }
  );
});

test('unknown block tags are named with their slide', () => {
  assert.throws(
    () => parse('<lesson id="x" lang="en" level="B1" title="T"><slide id="s1" title="S"><quiz /></slide></lesson>'),
    (error) => {
      assert.ok(error instanceof LessonXmlError);
      assert.match(error.message, /Unknown block <quiz> in slide "s1"/);
      assert.equal(error.tag, 'quiz');
      return true;
    }
  );
});

test('missing required attributes name the element', () => {
  assert.throws(
    () => parse('<lesson id="x" lang="en" level="B1" title="T"><slide id="s1"><p>Hi</p></slide></lesson>'),
    /Missing required attribute "title" on <slide id="s1">/
  );
});

test('gaps outside a gap-fill are rejected', () => {
  assert.throws(
    () => parse('<lesson id="x" lang="en" level="B1" title="T"><slide id="s1" title="S"><p>I <gap id="g1" answer="x" /> here</p></slide></lesson>'),
    /<gap> is only allowed inside <gap-fill>/
  );
});

test('duplicate gap ids are rejected', () => {
  const xml = `<lesson id="x" lang="en" level="B1" title="T">
    <slide id="s1" title="S">
      <gap-fill>
        <p>A <gap id="g1" answer="one" /> B <gap id="g1" answer="two" />.</p>
      </gap-fill>
    </slide>
  </lesson>`;
  assert.throws(() => parse(xml), /Duplicate gap id "g1" in slide "s1"/);
});

test('invalid timers are rejected', () => {
  const xml = `<lesson id="x" lang="en" level="B1" title="T">
    <slide id="s1" title="S"><warmup timer="soon"><question>Hello?</question></warmup></slide>
  </lesson>`;
  assert.throws(() => parse(xml), /Invalid timer "soon"/);
});

test('a missing DOMParser produces a clear error', () => {
  const saved = globalThis.DOMParser;
  delete globalThis.DOMParser;
  try {
    assert.throws(
      () => parseLessonXml('<lesson id="x" lang="en" level="B1" title="T" />'),
      /No DOMParser is available/
    );
  } finally {
    if (saved) globalThis.DOMParser = saved;
  }
});

test('empty input is rejected before parsing', () => {
  assert.throws(() => parse('   '), /Lesson XML is empty/);
});
