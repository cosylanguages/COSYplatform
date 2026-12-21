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
  'lessons/general-english-a1/en-a1-w1-l4-my-family.xml',
  'lessons/general-french-a1/fr-a1-w1-l4-ma-famille.xml',
  'lessons/general-italian-a1/it-a1-w1-l4-la-mia-famiglia.xml',
  'lessons/general-russian-a1/ru-a1-w1-l4-moya-semya.xml',
  'lessons/general-greek-a1/el-a1-w1-l4-i-oikogeneia-mou.xml',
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

  await page.goto('/student.html?lesson=lessons%2Fgeneral-french-a1%2Ffr-a1-w1-l4-ma-famille.xml');
  await expect(page.locator('#app-root')).not.toContainText('This lesson could not be loaded');
  await expect(page.locator('.slide-card').first()).toBeVisible();
  await page.getByRole('button', { name: 'Scroll All' }).click();
  await expect(page.locator('.ls-reading')).toContainText('Voici ma famille');
  await context.close();
});
