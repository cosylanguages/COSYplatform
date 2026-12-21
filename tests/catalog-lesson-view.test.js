'use strict';

// The catalog's lesson view: a founder reads a deck, its week's homework, and edits the words of a
// slide without leaving the catalog. The panel is only worth having if what it shows is the deck the
// lesson pages show, so the tests load a real deck and render it through the shared renderer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const DECK = path.join(ROOT, 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml');
const XML = fs.readFileSync(DECK, 'utf8');

function boot(options) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://cosylanguages.test/teacher.html' });
  global.window = dom.window;
  global.document = dom.window.document;
  global.DOMParser = dom.window.DOMParser;
  global.XMLSerializer = dom.window.XMLSerializer;
  delete require.cache[require.resolve('../shared/js/catalog-lesson-view.js')];
  require('../shared/js/catalog-lesson-view.js');
  const module = dom.window.CosyCatalogLessonView;
  const calls = { saved: [], published: [] };
  const lessons = {
    loadLessonContent: async (lessonPath) => (lessonPath === 'broken.xml' ? '<cosy-slide>' : XML),
    saveLessonToSupabase: async (payload) => { calls.saved.push(payload); return {}; },
    publishLesson: async (payload) => {
      calls.published.push(payload);
      if (options && options.publishFails) throw new Error('You are not authorized to publish lessons.');
      return { lesson_id: payload.lesson_id };
    }
  };
  const view = module.mount(Object.assign({ root: dom.window.document.body, lessons, role: 'founder' }, options || {}));
  return { dom, module, view, calls };
}

const roadmap = {
  sequence: [
    { lessonNumber: 1, title: 'Hello', lessonFile: 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', unit: 'Week 1' },
    { lessonNumber: 2, title: 'People', lessonFile: 'lessons/general-english-a1/en-a1-w1-l2-how-are-you.xml', unit: 'Week 1' },
    { lessonNumber: 3, title: 'Homework — Week 1', lessonFile: 'lessons/general-english-a1/en-a1-w1-hw-phonetique-ou-u.xml', unit: 'Homework — Week 1' },
    { lessonNumber: 4, title: 'Homework — Week 2', lessonFile: 'lessons/general-english-a1/en-a1-w2-hw-ville.xml', unit: 'Homework — Week 2' }
  ]
};

test('a lesson knows its week, and the homework of that week is what the panel offers', () => {
  const { module } = boot();
  assert.equal(module.weekOf('lessons/general-english-a1/en-a1-w1-l1-hello.xml'), 'w1');
  assert.equal(module.weekOf('lessons/x/fr-a1-w3-hw-routine.xml'), 'w3');
  assert.equal(module.weekOf('lessons/x/no-week-here.xml'), '');

  const sameWeek = module.homeworkLessons(roadmap, 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml');
  assert.deepEqual(sameWeek.map((row) => row.title), ['Homework — Week 1']);

  // A week with no homework of its own falls back to the course's set rather than showing nothing.
  const fallback = module.homeworkLessons(roadmap, 'lessons/general-english-a1/en-a1-w9-l1-nowhere.xml');
  assert.deepEqual(fallback.map((row) => row.title), ['Homework — Week 1', 'Homework — Week 2']);

  // A deck filed under a homework unit is found even without the `-hw-` marker in its name.
  const byUnit = module.homeworkLessons({ sequence: [{ title: 'Devoirs', unit: 'Devoirs — Semaine 1', lessonFile: 'lessons/x/fr-a1-w1-hw-ou-u.xml' }] }, 'lessons/x/fr-a1-w1-l1-bonjour.xml');
  assert.equal(byUnit.length, 1);
});

test('a slide edits as blocks, one field each, and the emphasis survives the round trip', () => {
  const { module } = boot();
  const doc = module.parseDeck(XML);
  const slides = module.slideNodes(doc);
  assert.ok(slides.length >= 8, 'the deck parses into slides');

  // The opening slide is the cover and one dialogue: one block, not five fragments.
  const fields = module.blockFields(slides[0]);
  assert.deepEqual(fields.map((field) => field.tag), ['cosy-blockquote']);
  assert.match(fields[0].value, /Hello, my name is James/);

  // A sentence with a bold word inside is one field, and the bold is written as **…**.
  const grammarSlide = slides.find((slide) => slide.querySelector('strong'));
  const marked = module.blockFields(grammarSlide).find((field) => field.value.indexOf('**') !== -1);
  assert.ok(marked, 'emphasis is carried in the field, not split into a field of its own');

  const before = marked.value;
  module.writeBlock(doc, marked.block, before.replace(/James/, 'Maria'));
  const after = module.blockFields(grammarSlide).find((field) => field.block === marked.block);
  assert.equal(after.value, before.replace(/James/, 'Maria'));

  const xml = module.serialize(doc);
  assert.match(xml, /^<\?xml/);
  assert.match(xml, /<strong>/, 'bold is written back as an element');
  assert.match(xml, /<cosy-lesson\b/, 'the root element survives the round trip');
  assert.equal(module.slideNodes(module.parseDeck(xml)).length, slides.length, 'no slide is lost');
});

test('a list stays a list: one line per item, and the round trip keeps the items apart', () => {
  const { module } = boot();
  const doc = module.parseDeck(XML);
  const slides = module.slideNodes(doc);
  const listSlide = slides.find((slide) => slide.querySelector('ul, ol'));
  if (!listSlide) return;
  const field = module.blockFields(listSlide).find((row) => row.block.querySelector('li'));
  assert.ok(field);
  const lines = field.value.split('\n');
  assert.ok(lines.length >= 2, 'each item is its own line');
  assert.equal(field.lossy, false, 'a list is carried, not flagged');

  module.writeBlock(doc, field.block, lines.concat('A new item').join('\n'));
  const after = module.blockFields(listSlide).find((row) => row.block === field.block);
  assert.deepEqual(after.value.split('\n'), lines.concat('A new item'));
  assert.equal(field.block.querySelectorAll('li').length, lines.length + 1);
});

test('a block holding markup the draft cannot carry says so instead of flattening it silently', () => {
  const { module } = boot();
  const doc = module.parseDeck(XML);
  const slides = module.slideNodes(doc);
  const withLink = slides.find((slide) => slide.querySelector('cosy-link'));
  if (withLink) {
    const field = module.blockFields(withLink).find((row) => row.block.querySelector('cosy-link'));
    if (field) assert.equal(field.lossy, true);
  }
  // Every deck here at least reports its own state: the flag exists and is a boolean.
  module.blockFields(slides[0]).forEach((field) => assert.equal(typeof field.lossy, 'boolean'));
});

test('the preview goes through the shared renderer and the slide shell', () => {
  const { dom, module } = boot();
  const doc = module.parseDeck(XML);
  const slide = module.slideNodes(doc)[2];
  const html = module.previewHtml(slide, 2, 9, {
    skin: dom.window.CosyLessonSkin,
    renderer: null,
    escapeHtml: (value) => String(value == null ? '' : value)
  });
  assert.match(html, /class="ls-slide"/);
  assert.match(html, /class="ls-body"/);

  // Without a renderer the shell still opens: a preview that cannot render says so by being empty,
  // never by throwing.
  assert.doesNotMatch(html, /undefined/);
});

test('the panel opens on a lesson, steps through it and lists its homework', async () => {
  const { dom, view } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');
  const panel = dom.window.document.querySelector('.clv-panel');

  assert.match(panel.textContent, /Hello/);
  assert.match(panel.textContent, /1 \/ \d+/);

  const next = panel.querySelector('[data-step="1"]');
  next.click();
  assert.match(dom.window.document.querySelector('.clv-panel').textContent, /2 \/ \d+/);

  const homeworkTab = Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'homework');
  homeworkTab.click();
  const rows = dom.window.document.querySelectorAll('[data-homework]');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].getAttribute('data-title'), 'Homework — Week 1');
});

test('the edit tab lists the slide words, and saving writes the edited deck', async () => {
  const { dom, view, calls } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');

  const editTab = Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit');
  assert.ok(editTab, 'a founder gets the edit tab');
  editTab.click();

  const fields = dom.window.document.querySelectorAll('[data-block]');
  assert.ok(fields.length >= 1);
  fields[0].value = 'Buna ziua';
  const titleField = dom.window.document.querySelector('[data-slide-title]');
  titleField.value = 'Hello, my name is James';

  dom.window.document.querySelector('[data-save]').click();
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(calls.saved.length, 1);
  assert.equal(calls.saved[0].lesson_id, 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml');
  assert.match(calls.saved[0].xml_content, /Buna ziua/);
  assert.match(calls.saved[0].xml_content, /title="Hello, my name is James"/);
  assert.match(dom.window.document.querySelector('.clv-panel').textContent, /draft/i);
});

test('publishing sends the edited deck for everyone, with its language and level', async () => {
  const { dom, view, calls } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');

  Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit')
    .click();
  const field = dom.window.document.querySelector('[data-block]');
  field.value = 'Hello, my name is Maria.';

  dom.window.document.querySelector('[data-publish]').click();
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(calls.published.length, 1, 'one publish per click');
  assert.equal(calls.published[0].lesson_id, 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml');
  assert.match(calls.published[0].body, /Hello, my name is Maria\./);
  assert.equal(calls.published[0].language, 'en');
  assert.equal(calls.published[0].level, 'A1');
  assert.deepEqual(calls.saved, [], 'publishing is not the staff draft');
  assert.match(dom.window.document.querySelector('.clv-panel').textContent, /Published\. This is now the lesson everyone opens\./);
});

test('a dialogue keeps its two lines through an edit and a publish', async () => {
  const { dom, view, calls } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');
  Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit')
    .click();

  const field = dom.window.document.querySelector('[data-block]');
  assert.match(field.value, /\n/, 'the two speaker turns are two lines');
  field.value = 'A: Hello, my name is James.\nB: Hello, my name is Maria.';
  dom.window.document.querySelector('[data-publish]').click();
  await new Promise((resolve) => setTimeout(resolve, 20));

  const body = calls.published[0].body;
  assert.match(body, /A: Hello, my name is James\.\n\s*B: Hello, my name is Maria\./, 'the published deck keeps the turn on its own line');
  assert.doesNotMatch(body, /James\. B:/, 'the two turns are not run together');
});

test('a refused publish says why, and keeps the words on screen', async () => {
  const { dom, view } = boot({ roadmap, publishFails: true });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');
  Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit')
    .click();
  const field = dom.window.document.querySelector('[data-block]');
  field.value = 'Hello, my name is Maria.';

  dom.window.document.querySelector('[data-publish]').click();
  await new Promise((resolve) => setTimeout(resolve, 20));

  const text = dom.window.document.querySelector('.clv-panel').textContent;
  assert.match(text, /Could not publish: You are not authorized to publish lessons\./);
  assert.equal(dom.window.document.querySelector('[data-block]').value, 'Hello, my name is Maria.');
});

test('an exercise is shown in the editor but not offered as a text field', async () => {
  const { dom, view } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');

  // Slide 2 is the picture match: its answers live in attributes, so the block is read-only.
  dom.window.document.querySelector('[data-step="1"]').click();
  const editTab = Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit');
  editTab.click();

  const readonly = dom.window.document.querySelectorAll('.clv-readonly');
  assert.ok(readonly.length >= 1, 'the match task is shown');
  assert.match(dom.window.document.querySelector('.clv-panel').textContent, /Studio/);

  // Every block that is writable gets a field, and the match task is not one of them.
  const module = dom.window.CosyCatalogLessonView;
  const doc = module.parseDeck(XML);
  const slide = module.slideNodes(doc)[1];
  const fields = module.blockFields(slide);
  const writable = fields.filter((field) => !field.lossy).length;
  assert.equal(dom.window.document.querySelectorAll('[data-block]').length, writable);
  const match = fields.find((field) => field.tag === 'cosy-match');
  assert.equal(match.lossy, true, 'the picture match keeps its answers out of the editor');
});

test('a student gets no edit tab, and a broken deck says why', async () => {
  const { dom, view } = boot({ roadmap, role: 'student' });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');
  const tabs = Array.from(dom.window.document.querySelectorAll('[data-tab]')).map((button) => button.getAttribute('data-tab'));
  assert.deepEqual(tabs, ['slides', 'homework']);

  await view.open('broken.xml', 'Broken');
  assert.match(dom.window.document.querySelector('.clv-panel').textContent, /not valid XML/i);
});

test('reading and writing every block of every week deck changes no word', () => {
  const { module } = boot();
  const folders = ['general-english-a1', 'general-french-a1', 'general-italian-a1', 'general-russian-a1', 'general-greek-a1'];
  let decks = 0, blocks = 0, lossy = 0;
  folders.forEach((folder) => {
    const dir = path.join(ROOT, 'lessons', folder);
    fs.readdirSync(dir).filter((name) => name.endsWith('.xml')).forEach((name) => {
      const doc = module.parseDeck(fs.readFileSync(path.join(dir, name), 'utf8'));
      decks += 1;
      module.slideNodes(doc).forEach((slide) => {
        module.blockFields(slide).forEach((field) => {
          blocks += 1;
          if (field.lossy) { lossy += 1; return; }
          module.writeBlock(doc, field.block, field.value);
          const again = module.blockFields(slide).find((row) => row.block === field.block);
          assert.equal(again.value, field.value, `${folder}/${name}: a block changed by being read and written back`);
        });
      });
    });
  });
  assert.ok(decks >= 60, `every week deck is covered (${decks})`);
  assert.ok(blocks > 500, `every block is covered (${blocks})`);
  // What is not editable is the tasks themselves: every match, quiz, table and link keeps its
  // answers in attributes, so the panel shows them and leaves them alone. The prose is the rest.
  assert.ok(lossy < blocks / 3, `the tasks are the lossy blocks, not the prose (${lossy} of ${blocks})`);
  assert.ok(blocks - lossy > 4000, `the prose of the week decks is editable (${blocks - lossy} blocks)`);
});

test('the catalog row and the page carry the button that opens the panel', () => {
  const page = fs.readFileSync(path.join(ROOT, 'teacher.html'), 'utf8');
  assert.match(page, /shared\/js\/catalog-lesson-view\.js\?v=/);
  assert.match(page, /shared\/css\/catalog-lesson-view\.css\?v=/);
  assert.match(page, /class="roadmap-slides-btn" data-slides=/);
  assert.match(page, /CosyCatalogLessonView\.mount\(/);
  assert.match(page, /closest\('\[data-slides\]'\)/);
});

// The blank in the opening exchange is a `<cosy-gap/>` in the deck and `______` in the editor field.
// If the panel did not carry both, the first save would quietly turn the learner's box back into
// underscores, or drop the dialogue from the editor altogether.
test('the edit tab carries the dialogue blank in both directions', async () => {
  const { dom, view } = boot({ roadmap });
  await view.open('lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', 'Hello');
  Array.from(dom.window.document.querySelectorAll('[data-tab]'))
    .find((button) => button.getAttribute('data-tab') === 'edit')
    .click();

  const field = dom.window.document.querySelector('[data-block]');
  assert.ok(field, 'the exchange is editable, not read-only');
  assert.match(field.value, /______/, 'the blank is not shown as a blank');
  assert.ok(!/cosy-gap/.test(field.value), 'the field shows markup instead of the blank');

  // The same round trip through the module: the field reads as a blank and writes back as the tag.
  const module = dom.window.CosyCatalogLessonView;
  const doc = module.parseDeck(XML);
  const slide = module.slideNodes(doc).find((s) => s.querySelector('cosy-blockquote'));
  const field2 = module.blockFields(slide).find((f) => f.tag === 'cosy-blockquote');
  assert.match(field2.value, /______/);
  module.writeBlock(doc, field2.block, field2.value);
  assert.match(new dom.window.XMLSerializer().serializeToString(doc), /<cosy-gap\/>/,
    'saving the untouched field lost the blank');
});
