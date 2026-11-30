const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const hasPython = !spawnSync('python3', ['-c', 'import sys'], { encoding: 'utf8' }).error;

function fixture(lessonTitle, noteCando, deckCando) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cosy-cando-'));
  fs.mkdirSync(path.join(base, 'curriculums', 'en', 'general'), { recursive: true });
  fs.mkdirSync(path.join(base, 'roadmaps'), { recursive: true });
  fs.mkdirSync(path.join(base, 'lessons', 'course'), { recursive: true });
  fs.writeFileSync(path.join(base, 'curriculums', 'en', 'general', 'A1.json'), JSON.stringify({
    units: [{ title: 'Unit', lessons: [{
      title: lessonTitle,
      teacher_notes: `code: "X"\ncando: "${noteCando}"\nspeaking: "Pair work."`,
    }] }],
  }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(base, 'roadmaps', 'course.json'), JSON.stringify({
    curriculumId: 'course',
    sequence: [{ lessonNumber: 1, title: lessonTitle.replace(/^\d+\.\d+\s+/, ''),
                 lessonFile: 'lessons/course/deck.json' }],
  }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(base, 'lessons', 'course', 'deck.json'), JSON.stringify({
    title: lessonTitle,
    canDo: deckCando,
    slides: [{ title: 'Aim', content: [{ content: `Communication Goal: ${deckCando}` }] }],
  }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(base, 'spec.json'), JSON.stringify({
    course: 'course',
    curriculum: 'curriculums/en/general/A1.json',
    lessons: [{ title: lessonTitle, from: noteCando, to: 'I can introduce my family and say how each person is related to me' }],
  }, null, 2) + '\n', 'utf8');
  return base;
}

test('the rewrite reaches the note, the canDo field and the slide copy', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture('2.1 Family', 'Can talk about family members', 'I can talk about family members.');
  const result = spawnSync('python3', [path.join(root, 'scripts/content/rewrite_cando.py'),
    '--spec', path.join(base, 'spec.json'), '--root', base, '--write'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);

  const curriculum = JSON.parse(fs.readFileSync(path.join(base, 'curriculums/en/general/A1.json'), 'utf8'));
  assert.match(curriculum.units[0].lessons[0].teacher_notes,
    /cando: "I can introduce my family and say how each person is related to me"/);

  const deck = JSON.parse(fs.readFileSync(path.join(base, 'lessons/course/deck.json'), 'utf8'));
  assert.equal(deck.canDo, 'I can introduce my family and say how each person is related to me');
  assert.equal(deck.slides[0].content[0].content,
    'Communication Goal: I can introduce my family and say how each person is related to me');
  assert.ok(!JSON.stringify(deck).includes('I can talk about family members'), 'the old can-do survives somewhere');

  fs.rmSync(base, { recursive: true, force: true });
});

test('a note and a deck that word the can-do differently still match', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture('1.5 Languages I Speak', 'Can talk about languages spoken',
    'CAN talk about languages spoken.');
  const result = spawnSync('python3', [path.join(root, 'scripts/content/rewrite_cando.py'),
    '--spec', path.join(base, 'spec.json'), '--root', base, '--write'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const deck = JSON.parse(fs.readFileSync(path.join(base, 'lessons/course/deck.json'), 'utf8'));
  assert.equal(deck.canDo, 'I can introduce my family and say how each person is related to me');
  fs.rmSync(base, { recursive: true, force: true });
});

test('Cyrillic can-dos are not mistaken for already applied', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  // the fold used to strip every non-Latin character, so both sides became "" and every Russian can-do
  // looked already applied: 14 lessons silently skipped with exit code 0
  const base = fixture('9.3 Рабочие часы', 'Может говорить о рабочих часах',
    'Может говорить о рабочих часах, расписании и задачах.');
  const specPath = path.join(base, 'spec.json');
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  spec.lessons[0].to = 'Я могу сказать, когда я работаю, и предупредить коллегу, что меня не будет';
  fs.writeFileSync(specPath, JSON.stringify(spec), 'utf8');

  const result = spawnSync('python3', [path.join(root, 'scripts/content/rewrite_cando.py'),
    '--spec', specPath, '--root', base, '--write'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 lessons rewritten/);
  const deck = JSON.parse(fs.readFileSync(path.join(base, 'lessons/course/deck.json'), 'utf8'));
  assert.equal(deck.canDo, spec.lessons[0].to);
  fs.rmSync(base, { recursive: true, force: true });
});

test('a spec that does not match the curriculum is refused, and nothing is written', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const base = fixture('2.1 Family', 'Can talk about family members', 'I can talk about family members.');
  const specPath = path.join(base, 'spec.json');
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  spec.lessons[0].from = 'Can talk about something else entirely';
  fs.writeFileSync(specPath, JSON.stringify(spec), 'utf8');

  const result = spawnSync('python3', [path.join(root, 'scripts/content/rewrite_cando.py'),
    '--spec', specPath, '--root', base, '--write'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /the note says/);
  const deck = JSON.parse(fs.readFileSync(path.join(base, 'lessons/course/deck.json'), 'utf8'));
  assert.equal(deck.canDo, 'I can talk about family members.');
  fs.rmSync(base, { recursive: true, force: true });
});

test('every committed spec is applied, and re-running it changes nothing', (t) => {
  if (!hasPython) { t.skip('python3 is not available'); return; }
  const specs = fs.readdirSync(path.join(root, 'scripts', 'data'))
    .filter((name) => /^cando-rewrite-.*\.json$/.test(name));
  assert.ok(specs.length >= 2, 'expected the English A1 and French A1 specs');
  for (const name of specs) {
    const spec = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'data', name), 'utf8'));
    const curriculum = JSON.parse(fs.readFileSync(path.join(root, spec.curriculum), 'utf8'));
    const notes = curriculum.units.flatMap((unit) => unit.lessons)
      .map((lesson) => lesson.teacher_notes || '');
    for (const change of spec.lessons) {
      assert.ok(notes.some((note) => note.includes(`cando: "${change.to}"`)),
        `${name} / ${change.title}: the curriculum does not carry the rewritten can-do`);
      assert.ok(!notes.some((note) => note.includes(`cando: "${change.from}"`)),
        `${name} / ${change.title}: the old can-do is still in the curriculum`);
    }
    const result = spawnSync('python3', [path.join(root, 'scripts/content/rewrite_cando.py'),
      '--spec', path.join(root, 'scripts/data', name)], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /0 lessons rewritten, 0 problems/);
  }
});
