'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function openReview(browser, mock) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'teacher@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('.cosy-shell__side');
  await page.goto('/teacher.html?view=review');
  await page.waitForSelector('#student-submissions-container');
  return { context, page };
}

test('grading a piece of work ends by naming the next step, not by dumping the teacher back in the list', async ({ browser }) => {
  const { context, page } = await openReview(browser, new SupabaseMock({ submissions: true }));

  const box = page.locator('#student-submissions-container textarea').first();
  await expect(box).toBeVisible();
  await box.fill('Ottimo uso del passato prossimo.');

  await page.locator('#student-submissions-container button:has-text("Mark reviewed")').first().click();

  const next = page.locator('#teacher-review-next-step .teacher-review-next');
  await expect(next).toBeVisible();
  await expect(next).toContainText('Review saved.');
  await expect(next).toContainText('the recap is what carries this feedback');
  await expect(next.locator('.teacher-review-next__action')).toHaveText('Write the recap');

  // One confirmation, not two: the banner already says the review is saved.
  await expect(page.locator('.cosy-toast')).toHaveCount(0);

  // An empty list under "unreviewed" is a clear desk, not a failed load.
  await page.selectOption('#teacher-status-filter', 'unreviewed');
  await expect(page.locator('#student-submissions-container')).toContainText('Nothing waiting for review.');

  // The nudge must land where the writing happens, and it must not reload the page.
  await page.evaluate(() => { window.__stayed = true; });
  await next.locator('.teacher-review-next__action').click();

  await expect(page).toHaveURL(/view=recaps/);
  await expect(page.locator('#teacher-recaps-section')).toBeVisible();
  expect(await page.evaluate(() => window.__stayed)).toBe(true);
  await expect(page.locator('#teacher-review-next-step .teacher-review-next')).toHaveCount(0);

  await context.close();
});
