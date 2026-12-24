'use strict';

// A week-1 deck is the first thing a new learner opens, and the student page turns any exception
// in the slide renderer into "This lesson could not be loaded" with no clue. Open one deck per
// language through the real player and fail on the error panel or on any page error.

const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

// The family lesson is week 1 lesson 4: the plural lesson moved into slot 3 when the week was
// reshaped, and this list kept the old names, so every run opened a file that does not exist.
const DECKS = [
  'lessons/general-english-a1/en-a1-w1-l3-my-family.xml',
  'lessons/general-french-a1/fr-a1-w1-l3-ma-famille.xml',
  'lessons/general-italian-a1/it-a1-w1-l3-la-mia-famiglia.xml',
  'lessons/general-russian-a1/ru-a1-w1-l3-moya-semya.xml',
  'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml',
];

test('each language opens its week-1 lesson in the student player', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await new SupabaseMock().install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'founder@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');

  for (const deck of DECKS) {
    const pageErrors = [];
    const onError = (e) => pageErrors.push(e.message);
    page.on('pageerror', onError);
    await page.goto(`/student.html?lesson=${encodeURIComponent(deck)}`);
    await expect(page.locator('.slide-card').first()).toBeVisible();
    await expect(page.locator('#app-root')).not.toContainText('This lesson could not be loaded');
    expect(pageErrors, deck).toEqual([]);
    page.off('pageerror', onError);
  }
  await context.close();
});

test('a cached skin without the new methods still shows the lesson', async ({ browser }) => {
  // The lesson page checks that window.CosyLessonSkin exists, and a returning browser can hold a
  // copy from before reading() and embed() were written. That copy made every lesson with a passage
  // die with "This lesson could not be loaded", so the page must check the method, not the object.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const skin = fs.readFileSync('shared/js/lesson-skin.js', 'utf8');
  await page.route('**/shared/js/lesson-skin.js*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `${skin}
delete window.CosyLessonSkin.reading;
delete window.CosyLessonSkin.embed;
delete window.CosyLessonSkin.sources;`,
  }));
  await new SupabaseMock().install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'founder@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');

  await page.goto('/student.html?lesson=lessons%2Fgeneral-french-a1%2Ffr-a1-w1-l3-ma-famille.xml');
  await expect(page.locator('#app-root')).not.toContainText('This lesson could not be loaded');
  await expect(page.locator('.slide-card').first()).toBeVisible();
  await page.getByRole('button', { name: 'Scroll All' }).click();
  await expect(page.locator('.ls-reading')).toContainText('Voici ma famille');
  await context.close();
});

// Lesson 1's grammar slide is a word-order table with the practice under it. The widget is only
// real if a learner can build the sentence and see it marked, so this opens the deck in the student
// player and taps the chips of the first sentence in the order the deck authored.
const LESSON1 = {
  fr: 'lessons/general-french-a1/fr-a1-w1-l1-bonjour-cafe-ou-the.xml',
  en: 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml',
  it: 'lessons/general-italian-a1/it-a1-w1-l1-ciao-caffe-o-te.xml',
  ru: 'lessons/general-russian-a1/ru-a1-w1-l1-zdravstvuyte-kofe-ili-chay.xml',
  el: 'lessons/general-greek-a1/el-a1-w1-l1-geia-sou-kafes-i-tsai.xml',
};

test('lesson 1 shows the word-order practice under its table, and it grades', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  const page = await context.newPage();
  await new SupabaseMock().install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'founder@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');

  for (const [lang, deck] of Object.entries(LESSON1)) {
    await page.goto(`/student.html?lesson=${encodeURIComponent(deck)}`);
    await expect(page.locator('#app-root')).not.toContainText('This lesson could not be loaded');
    await page.getByRole('button', { name: 'Scroll All' }).click();

    const card = page.locator('.slide-card').filter({ has: page.locator('[data-order-item]') }).first();
    await expect(card, lang).toBeVisible();
    await expect(card.locator('.cosy-table')).toHaveCount(1, `${lang}: the table and the practice share the slide`);
    const first = card.locator('[data-order-item]').first();

    const words = fs.readFileSync(deck, 'utf8').match(/<cosy-order-item answer="[^"]*" words="([^"]*)"/)[1]
      .split('|').map((w) => w.trim());
    for (const word of words) {
      await first.locator(`[data-order-bank] [data-word="${word}"]`).click();
    }
    await expect(first.locator('[data-order-line]'), lang).toHaveClass(/is-ok/);
    // The label is the widget's own copy in five languages; the class is the contract.
    await expect(first.locator('[data-order-feedback]'), lang).toHaveClass(/is-ok/);
  }
  await context.close();
});

// A blank in the opening exchange is a box, not an underscore: the learner types their own name,
// family or town into the line. It has to appear where the blank was, hold what was typed, and
// still hold it after a reload, because that box is the lesson's first act of production.
const OPENING_GAPS = [
  { deck: 'lessons/general-english-a1/en-a1-w1-l1-hello-coffee-or-tea.xml', gaps: 1, sentence: 'Hello, my name is' },
  { deck: 'lessons/general-french-a1/fr-a1-w1-l3-ma-famille.xml', gaps: 2, sentence: 'frères et' },
  { deck: 'lessons/general-russian-a1/ru-a1-w1-l3-moya-semya.xml', gaps: 2, sentence: 'брата и' },
  { deck: 'lessons/general-greek-a1/el-a1-w1-l3-i-oikogeneia-mou.xml', gaps: 2, sentence: 'αδερφούς και' },
];

test('a blank in the opening dialogue is a box the learner types into', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await new SupabaseMock().install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'founder@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');

  for (const { deck, gaps, sentence } of OPENING_GAPS) {
    await page.goto(`/student.html?lesson=${encodeURIComponent(deck)}`);
    const boxes = page.locator('.slide-card').first().locator('.cosy-gap__input');
    await expect(boxes, deck).toHaveCount(gaps);
    // The sentence around the box is untouched: only the underscore became a control. The box's own
    // bubble is the one to read, not the last one — lesson 1 closes the exchange on "nice to meet
    // you too", which carries no blank.
    const bubble = page.locator('.ls-bubble').filter({ has: page.locator('.cosy-gap__input') }).first();
    await expect(bubble).toContainText(sentence);
    await expect(page.locator('.ls-dialogue')).not.toContainText('______');

    await boxes.first().fill('Maria');
    await boxes.first().blur();
    await page.reload();
    await expect(page.locator('.slide-card').first().locator('.cosy-gap__input').first(), deck)
      .toHaveValue('Maria');
  }
  await context.close();
});

