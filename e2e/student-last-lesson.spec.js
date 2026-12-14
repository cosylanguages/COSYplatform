'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(browser, mock) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'student@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  return { context, page };
}

test('the student home says what just happened, and opens the recap', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ teachingHistory: true }));
  const card = page.locator('#student-last-lesson');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Last lesson');
  await expect(card).toContainText('Raccontare un episodio');
  await expect(card).toContainText('yesterday');
  await expect(card).toContainText('Your recap is ready');

  await card.locator('[data-student-nav="recaps"]').click();
  await expect(page).toHaveURL(/view=recaps/);
  await expect(page.locator('#student-recaps')).toBeVisible();
  await context.close();
});

test('a student with no lesson history is not shown an empty card', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock());
  await expect(page.locator('#student-last-lesson')).toBeHidden();
  await context.close();
});
