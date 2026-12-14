'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

// One ledger, three questions. The numbers below come from the same fixture: ten lessons
// bought, three taught, so the student has seven left, the teacher taught three, and the
// founder still owes seven.
async function signIn(browser, mock, email, path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', email);
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  await page.goto(path);
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  return { context, page };
}

test('a student is told how many lessons they have left', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ credits: true }), 'student@cosy.test', '/student.html');
  const strip = page.locator('#student-credits');
  await expect(strip).toBeVisible();
  await expect(strip.locator('.wallet-strip__value')).toHaveText('7');
  await expect(strip).toContainText('lessons left');
  await expect(strip).toContainText('3 used in the last 30 days');
  await context.close();
});

test('a student with no ledger sees no strip at all', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock(), 'student@cosy.test', '/student.html');
  await expect(page.locator('#student-credits')).toBeHidden();
  await context.close();
});

test('a teacher is told how many lessons they taught', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ credits: true }), 'teacher@cosy.test', '/teacher.html');
  const strip = page.locator('#teacher-credits');
  await expect(strip).toBeVisible();
  await expect(strip.locator('.wallet-strip__value')).toHaveText('3');
  await expect(strip).toContainText('lessons taught in 30 days');
  await context.close();
});

test('a founder is told how many lessons are sold but not yet taught', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ credits: true }), 'founder@cosy.test', '/founder.html');
  const strip = page.locator('#founder-credits');
  await expect(strip).toBeVisible();
  await expect(strip.locator('.wallet-strip__value')).toHaveText('7');
  await expect(strip).toContainText('lessons sold, not yet taught');
  await expect(strip).toContainText('3 taught · 10 sold in 30 days');
  await context.close();
});
