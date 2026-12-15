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

// The loop, end to end: the teacher's grading has to reach the student's own screens.
test('the student hears about the feedback the teacher just wrote', async ({ browser }) => {
  const mock = new SupabaseMock({ submissions: true, submittedHomework: true });
  const teacherContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const teacher = await teacherContext.newPage();
  await mock.install(teacher);
  await teacher.goto('/login.html');
  await teacher.fill('#email', 'teacher@cosy.test');
  await teacher.fill('#password', 'cosy-test');
  await teacher.click('#submit-btn');
  await teacher.waitForURL(/\/teacher\.html/);
  await teacher.goto('/teacher.html?view=review');
  await teacher.waitForSelector('#student-submissions-container textarea');
  await teacher.locator('#student-submissions-container textarea').first().fill('Ottimo uso del passato prossimo.');
  await teacher.locator('#student-submissions-container button:has-text("Mark reviewed")').first().click();
  await teacher.waitForSelector('.teacher-review-next');

  // Same browser, same mock: the student now opens their dashboard.
  const studentContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const student = await studentContext.newPage();
  await mock.install(student);
  await student.goto('/login.html');
  await student.fill('#email', 'student@cosy.test');
  await student.fill('#password', 'cosy-test');
  await student.click('#submit-btn');
  await student.waitForSelector('.cosy-shell__nav a[data-view]');

  const card = student.locator('#student-attention');
  const row = card.locator('.student-attention__item').filter({ hasText: 'Feedback on' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Riscrivi la storia');
  await expect(row).toContainText('Ottimo uso del passato prossimo.');
  await expect(row).toContainText('Read the feedback');

  // The work is no longer "with your teacher": it came back.
  await expect(card).not.toContainText('with your teacher');

  // And the bell agrees, or the student trusts neither surface.
  await student.click('#cosy-shell-bell');
  await expect(student.locator('.cosy-shell__bell-item').filter({ hasText: 'Feedback on' })).toHaveCount(1);

  await teacherContext.close();
  await studentContext.close();
});
