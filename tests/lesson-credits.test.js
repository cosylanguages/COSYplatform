'use strict';

// A slide states where its pictures come from, the way a published page lists its photographs.
// The line is derived from the assets on the slide, so a lesson never credits a picture it does not
// show and never claims a licence the file does not have.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Skin = require('../shared/js/lesson-skin.js');

const ROOT = path.join(__dirname, '..');

const pic = (src) => `<figure class="cosy-img"><img src="${src}" alt=""></figure>`;

test('the banner is the owner\'s artwork and is credited as generated with Gemini', () => {
  const html = Skin.slideCredits({ banner: 'lessons/_media/banners/en-a1-w1-l1-hello.jpg' }, '');
  assert.match(html, /class="ls-credit"/);
  assert.match(html, /Sources/);
  assert.match(html, /Images generated with Gemini/);
  assert.ok(!/OpenMoji|Drawn for COSY/.test(html), 'a banner-only slide names one source');
});

test('the commissioned week-1 word pictures are Gemini artwork, the OpenMoji pair is not', () => {
  assert.match(Skin.slideCredits({}, pic('lessons/_media/week1/greeting-1-hello.png')), /Images generated with Gemini/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/week1/cafe-3-coffee.png')), /Images generated with Gemini/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/week1/greeting-8-sorry.svg')), /OpenMoji \(CC BY-SA 4\.0\)/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/week1/greeting-9-ok.svg')), /OpenMoji \(CC BY-SA 4\.0\)/);
});

test('the four classroom-verb drawings are Gemini artwork too', () => {
  for (const file of ['listen', 'read', 'write', 'speak']) {
    const html = Skin.slideCredits({}, pic(`lessons/_media/skills/${file}.png`));
    assert.match(html, /Images generated with Gemini/, `${file}.png`);
    assert.ok(!/Drawn for COSY|OpenMoji/.test(html), `${file}.png names one source`);
  }
});

test('the week-2 people set and the drawn sets are credited to their real source', () => {
  assert.match(Skin.slideCredits({}, pic('lessons/_media/week2/people-1-boy.svg')), /OpenMoji/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/people/figure-girl.svg')), /Drawn for COSY/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/family-scenes/dog.svg')), /Drawn for COSY/);
  assert.match(Skin.slideCredits({}, pic('lessons/_media/time/time-morning.svg')), /Drawn for COSY/);
});

test('a match board mixing sources names each one once, in a stable order', () => {
  const body = pic('lessons/_media/week1/greeting-1-hello.png') +
    pic('lessons/_media/week1/greeting-8-sorry.svg') +
    pic('lessons/_media/week1/greeting-2-goodbye.png') +
    pic('lessons/_media/week1/greeting-9-ok.svg');
  const html = Skin.slideCredits({ banner: 'lessons/_media/banners/fr-a1-w1-l1-hello.jpg' }, body);
  const value = html.match(/ls-credit__v">([^<]+)</)[1];
  assert.equal(value, 'Images generated with Gemini · OpenMoji (CC BY-SA 4.0)');
});

test('a slide with no picture we can vouch for says nothing at all', () => {
  assert.equal(Skin.slideCredits({}, '<p>Hello</p>'), '');
  assert.equal(Skin.slideCredits({}, pic('lessons/spoken-en-b2/images/stock-photo.jpg')), '');
  assert.equal(Skin.slideCredits({}, pic('https://example.com/photo.jpg')), '');
  assert.equal(Skin.slideCredits({ banner: 'javascript:alert(1)' }, ''), '');
});

test('the closing slide keeps its own credit paragraph and only adds the banner', () => {
  const body = pic('lessons/_media/week1/greeting-1-hello.png') +
    '<p class="lesson-credit"><small>Pictures: drawn for COSY; OpenMoji, CC BY-SA 4.0 (openmoji.org).</small></p>';
  const html = Skin.slideCredits({ banner: 'lessons/_media/banners/en-a1-w1-l1-hello.jpg' }, body);
  assert.match(html, /Images generated with Gemini/);
  assert.ok(!/OpenMoji|Drawn for COSY/.test(html), 'the deck already names those two');
});

test('the line is escaped and reads as two quiet lines, not a task box', () => {
  const html = Skin.slideCredits({ banner: 'lessons/_media/banners/en-a1-w1-l1-hello.jpg' }, '');
  assert.match(html, /^<footer class="ls-credit">/);
  assert.match(html, /<span class="ls-credit__h">Sources<\/span><span class="ls-credit__v">/);
  assert.ok(!/onclick|<div/.test(html));
});

test('the classroom shell puts the credit after the body, and both page renderers call it', () => {
  const shell = Skin.slideShell({ title: 'x', stage: 'warm-up', banner: 'lessons/_media/banners/en-a1-w1-l1-hello.jpg' }, 0, 3, '<p>x</p>');
  assert.ok(shell.indexOf('ls-credit') > shell.indexOf('ls-body'), 'the credit closes the slide');

  for (const page of ['student.html', 'teacher.html']) {
    const source = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.match(source, /CosyLessonSkin\.slideCredits\(slide, slide\.htmlContent\)/, `${page} must render the credit`);
  }
});

test('the credit labels exist in all five locales', () => {
  const langs = ['en', 'fr', 'ru', 'it', 'el'];
  for (const lang of langs) {
    const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared', 'i18n', `${lang}.json`), 'utf8'));
    for (const key of ['lesson.skin.sources', 'lesson.skin.srcGemini', 'lesson.skin.srcOpenMoji', 'lesson.skin.srcCosy']) {
      assert.ok(dict[key], `${lang}.json lacks ${key}`);
    }
  }
});
