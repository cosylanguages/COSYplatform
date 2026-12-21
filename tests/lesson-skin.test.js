const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Skin = require('../shared/js/lesson-skin.js');

test('classify recognises dialogue, questions, overview, wordlist and notes', () => {
  assert.equal(Skin.classify('A: Hi\nB: Hello').kind, 'dialogue');
  assert.equal(Skin.classify('1. One?\n2. Two?').kind, 'questions');
  assert.equal(Skin.classify('Lesson overview:\n- Level: A2\n- Time: 60 minutes').kind, 'overview');
  assert.equal(Skin.classify('You have the right to ...\nVoting is ...\nIt is protected by ...').kind, 'wordlist');
  assert.equal(Skin.classify('This is one long sentence that is just a paragraph of prose, nothing more to it than that, really, truly.').kind, 'note');
  assert.equal(Skin.classify('   ').kind, 'empty');
});

test('a picture can name the speaker, and it is drawn as the bubble label', () => {
  const turns = '🤵 Un café, s\'il vous plaît.\n👨🏻‍💼 Un thé ?\n🤵 Non, un café.';
  assert.equal(Skin.classify(turns).kind, 'dialogue');
  const html = Skin.blockquote(turns);
  assert.match(html, /ls-bubble--a"><span class="ls-bubble__who ls-bubble__who--picture">🤵<\/span><p>Un café, s&#39;il vous plaît\.<\/p>/);
  assert.match(html, /ls-bubble--b"><span class="ls-bubble__who ls-bubble__who--picture">👨🏻‍💼<\/span><p>Un thé \?<\/p>/);
  assert.match(html, /ls-bubble--a"><span class="ls-bubble__who ls-bubble__who--picture">🤵<\/span><p>Non, un café\.<\/p>/);
  // The face is drawn as a face: no coloured disc behind it (see lesson-skin.css).
  assert.match(html, /ls-bubble__who--picture/);
  // One marker is a note: an emoji at the start of every line does not make two people talk.
  assert.equal(Skin.classify('🤵 Un café.\n🤵 Et un thé.').kind, 'note');
  // A letter dialogue is untouched by the picture rule.
  assert.equal(Skin.classify('A: Hi\nB: Hello').kind, 'dialogue');
  assert.match(Skin.blockquote('A: Hi\nB: Hello'), /ls-bubble__who">A<\/span>/);
  assert.ok(!Skin.blockquote('A: Hi\nB: Hello').includes('ls-bubble__who--picture'), 'a letter keeps its badge');
});

test('everything user-supplied is escaped', () => {
  const evil = '<img src=x onerror=alert(1)>';
  assert.ok(!Skin.instruction(evil).includes('<img'));
  assert.ok(!Skin.blockquote('A: ' + evil + '\nB: ok').includes('<img'));
  assert.ok(!Skin.slideHeader({ title: evil, stage: evil }, 0, 3).includes('<img'));
  assert.ok(!Skin.cardList([{ title: evil, stage: 'input' }], 0).includes('<img'));
});

test('the slide header is screen-reader only: no number, title or stage stamp on screen', () => {
  const h = Skin.slideHeader({ title: '3. Core Chunks', stage: 'input' }, 2, 10);
  assert.match(h, /^<h2 class="ls-sr-only">3\. Core Chunks<\/h2>$/);
  assert.ok(!/ls-hero|ls-tone|of 10/.test(h), 'nothing visible is rendered');
  assert.match(Skin.slideHeader({ title: 'x', stage: 'unknown-stage' }, 0, 1), /1\. x/);
});

test('a slide banner renders only for an allowed media path', () => {
  assert.equal(Skin.slideBanner({}), '');
  assert.equal(Skin.slideBanner({ banner: 'javascript:alert(1)' }), '');
  assert.equal(Skin.slideBanner({ banner: 'lessons/_media/banners/../secret.png' }), '');
  const html = Skin.slideBanner({ banner: 'lessons/_media/banners/en-a1-w1-l3.jpg' });
  assert.match(html, /<figure class="ls-banner"><img src="lessons\/_media\/banners\/en-a1-w1-l3\.jpg"/);
  const shell = Skin.slideShell({ title: 'Hi', stage: 'warm-up', banner: 'lessons/_media/banners/en-a1-w1-l3.jpg' }, 0, 3, '<p>x</p>');
  assert.ok(!/ls-hero/.test(shell), 'no visible header');
  assert.ok(shell.indexOf('ls-banner') < shell.indexOf('ls-body'), 'the banner opens the slide');
});

test('every spoken-en-b2 blockquote renders to something non-empty', () => {
  const dir = path.join(__dirname, '..', 'lessons', 'spoken-en-b2');
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json') && x !== 'manifest.json')) {
    const deck = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const s of deck.slides || []) for (const el of s.elements || []) {
      if (el.type === 'blockquote' && String(el.content || '').trim()) {
        assert.ok(Skin.blockquote(el.content).length > 0, f);
        n++;
      }
    }
  }
  assert.ok(n > 0);
});

test('card list marks the current card', () => {
  const html = Skin.cardList([{ title: '1. A', stage: 'warm-up' }, { title: '2. B', stage: 'input' }], 1);
  assert.match(html, /is-current[^>]*data-slide-index="1"/);
  assert.match(html, /2 cards/);
});

test('choice cards and wheel render, escape, and degrade to empty', () => {
  const cards = Skin.choiceCards({ content: 'Pick', options: ['<b>x</b>', { label: 'y', prompt: 'say <i>it</i>' }] });
  assert.ok(!cards.includes('<b>x') && !cards.includes('<i>it'));
  assert.match(cards, /data-ls-prompt="1"[^>]*hidden/);
  assert.equal(Skin.choiceCards({ options: [] }), '');
  const w = Skin.wheel({ items: ['a', 'b', '</script><script>alert(1)</script>'] });
  assert.ok(!w.includes('</script><script>'));
  assert.equal(Skin.wheel({ items: ['only one'] }), '');
});

test('teacher notes fold into details and skip empty notes', () => {
  assert.equal(Skin.teacherNotes([{ content: '  ' }]), '');
  assert.match(Skin.teacherNotes([{ title: 'Aim', content: 'Short' }]), /<details class="ls-notes">/);
});

test('bullet-only blocks become lists; sentence lists use a single column', () => {
  assert.equal(Skin.classify('- one\n- two').kind, 'bullets');
  assert.match(Skin.blockquote('- one\n- two'), /ls-bullets/);
  const sentences = 'Je vous transmettrai les pièces d\'ici mercredi.\nLe dossier sera examiné sous quinze jours.\nNous publierons un avis.';
  assert.match(Skin.blockquote(sentences), /--ls-cols:1/);
});

test('free-text and catalog stage names map to a known stage label', () => {
  assert.match(Skin.slideHeader({ stage: 'Warm-up & Context' }, 0, 1), /Warm-up/);
  assert.match(Skin.slideHeader({ stage: 'Interactive Discussion' }, 0, 1), /Speaking/);
  assert.match(Skin.slideHeader({ stage: 'round-2' }, 0, 1), /Round/);
  assert.match(Skin.slideHeader({ stage: 'homework' }, 0, 1), /Homework/);
});

test('catalog block types render, escape and tolerate missing fields', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const cases = [
    { type: 'lead-in', title: evil, context: evil, questions: [evil] },
    { type: 'reading-insight', source: evil, title: evil, text: evil, takeaway: evil },
    { type: 'vocab-cards', items: [{ word: evil, definition: evil, example: evil }] },
    { type: 'discussion-prompts', prompts: [evil] },
    { type: 'error-correction', pairs: [{ incorrect: evil, correct: evil, note: evil }] },
    { type: 'headline-builder', prompt: evil, headline: evil },
    { type: 'grammar-spotlight', title: evil, content: evil + '\nWord Bank:\n' + evil + '\nTask 1: ' + evil }
  ];
  for (const el of cases) {
    assert.ok(Skin.hasBlock(el.type), el.type);
    const html = Skin.block(el);
    assert.ok(html.length > 0, el.type);
    assert.ok(!html.includes('<img'), el.type + ' escapes');
    assert.doesNotThrow(() => Skin.block({ type: el.type }), el.type + ' with no fields');
  }
  assert.equal(Skin.hasBlock('instruction'), false);
  assert.equal(Skin.block({ type: 'unknown' }), '');
  assert.equal(Skin.block(null), '');
});

test('grammar spotlight splits explanation, word bank and tasks', () => {
  const html = Skin.block({ type: 'grammar-spotlight', title: 'G', content: 'Rule one.\nWord Bank:\nargued\nfelt\nTask 1: fill the gaps' });
  assert.match(html, /<p>Rule one\.<\/p>/);
  assert.equal((html.match(/ls-chips__w/g) || []).length, 2);
  assert.match(html, /ls-spot__task">Task 1: fill the gaps/);
});

test('every catalog block of a supported type renders in the real lessons', () => {
  const root = path.join(__dirname, '..', 'lessons');
  const types = new Set(['lead-in', 'reading-insight', 'vocab-cards', 'discussion-prompts', 'error-correction', 'headline-builder', 'grammar-spotlight']);
  let n = 0;
  for (const dir of fs.readdirSync(root)) {
    const dp = path.join(root, dir);
    if (!fs.statSync(dp).isDirectory()) continue;
    for (const f of fs.readdirSync(dp).filter((x) => x.endsWith('.json') && x !== 'manifest.json')) {
      let deck; try { deck = JSON.parse(fs.readFileSync(path.join(dp, f), 'utf8')); } catch (e) { continue; }
      for (const s of (deck && deck.slides) || []) for (const el of s.elements || []) {
        if (types.has(el.type)) { assert.ok(Skin.block(el).length > 0, dir + '/' + f + ' ' + el.type); n++; }
      }
    }
  }
  assert.ok(n > 300, 'expected the catalog to contain these blocks, found ' + n);
});

test('classroom page draws every skin block type', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'classroom.html'), 'utf8');
  assert.match(html, /CosyLessonSkin\.hasBlock\(el\.type\)/);
});

test('record is a display-only voice task block', () => {
  assert.ok(Skin.hasBlock('record'));
  const html = Skin.block({ type: 'record', time: 90 });
  assert.match(html, /Voice task/);
  assert.match(html, /90/);
  assert.match(Skin.block({ type: 'record' }), /120/);
  assert.ok(!Skin.block({ type: 'record', time: '<img src=x>' }).includes('<img'));
});

test('student page draws JSON record blocks with the legacy widget id', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'student.html'), 'utf8');
  assert.match(html, /el\.type === "record"[\s\S]{0,400}getCosyRecordWidgetHtml\(`rec_\$\{recKey\}`/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'teacher.html'), 'utf8'), /el\.type === "record"/);
});

test('lesson overview is built from existing lesson fields, escaped, and teacher tiles are teacher-only', () => {
  const meta = { canDo: 'I can <b>discuss</b> civic life.', unit: 'B2 Spoken', objectives: ['discuss rights', 'use passives & modals'], materials: 'Cards', assessment: 'Task', homework: 'Record 2 min' };
  const t = Skin.lessonOverview(meta, { teacher: true });
  assert.match(t, /Lesson description/);
  assert.match(t, /Your student will learn to:/);
  assert.match(t, /<strong>discuss<\/strong> rights/);
  assert.ok(!t.includes('<b>discuss</b>') && t.includes('&lt;b&gt;'));
  assert.match(t, /ls-intro__tile/);
  const s = Skin.lessonOverview(meta, { teacher: false });
  assert.match(s, /In this lesson, you will:/);
  assert.doesNotMatch(s, /ls-intro__tile|Record 2 min|Assessment/);
  assert.equal(Skin.lessonOverview({}, {}), '');
  assert.equal(Skin.lessonOverview(null), '');
});

test('card list has a list/grid toggle and the pages render the overview on card 1', () => {
  assert.match(Skin.cardList([{ title: 'A' }, { title: 'B' }], 0), /data-rail-view="grid"/);
  for (const [page, meta] of [['classroom.html', 'currentLessonMeta'], ['student.html', 'currentStudentLessonMeta'], ['teacher.html', 'currentTeacherLessonMeta']]) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    assert.match(html, new RegExp('lessonOverview\\(.*' + meta), page);
  }
});

// A dialogue line can carry something to draw (a blank is a box), so the skin takes an inline
// renderer. It must be used for the words and the speaker label must stay escaped.
test('a dialogue can hand each line to an inline renderer', () => {
  const html = Skin.blockquote('A: J’ai \u00010\u0001 frères.\nB: Bien !', {
    inline: (text) => text.replace(/\u0001(\d+)\u0001/g, '<input data-gap="$1">'),
  });
  assert.match(html, /<p>J’ai <input data-gap="0"> frères\.<\/p>/);
  assert.match(html, /<span class="ls-bubble__who">A<\/span>/);
  // The renderer owns the words, so it must escape them itself.
  const escaped = Skin.blockquote('A: <b>hi</b>\nB: ok', { inline: (t) => t });
  assert.match(escaped, /<p><b>hi<\/b><\/p>/, 'the inline renderer was not used');
});
