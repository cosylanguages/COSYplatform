'use strict';

// The Lesson Studio is the authoring surface and nothing in the suite opened it. Its gate reads
// `lesson_authors`, which the first migration backfilled with the teachers that already existed, so
// the mock carries that grant and a teacher can author here the way they can in production.

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(page, email) {
  await page.goto('/login.html');
  await page.fill('#email', email);
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForTimeout(1200);
}

test('an authoring teacher builds, checks and saves a lesson', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const page = await context.newPage();
  await mock.install(page);
  await signIn(page, 'teacher@cosy.test');

  await page.goto('/lesson-studio.html');
  await expect(page.locator('h1')).toHaveText('Create a lesson');
  await expect(page.locator('.studio-add-btn')).toHaveCount(25);
  await expect(page.locator('#save-status')).toHaveText('New draft');

  for (const id of ['add-text', 'add-quiz', 'add-flashcards']) {
    await page.locator('#' + id).click();
  }
  await expect(page.locator('#save-status')).toHaveText('Unsaved changes');

  await page.locator('#preview-button').click();
  await expect(page.locator('#lesson-preview')).toContainText('Slide 1');

  await page.locator('#save-button').click();
  await expect(page.locator('#save-status')).toHaveText('Draft saved to COSY', { timeout: 8000 });

  await context.close();
});

test('a teacher without the author grant is refused, and so is a student', async ({ browser }) => {
  // The page guard refuses a student before the studio script runs ("Access Restricted"); a teacher
  // passes the guard and the studio's own lesson_authors check refuses them.
  const noGrant = new SupabaseMock({ notAnAuthor: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  await noGrant.install(page);
  await signIn(page, 'teacher@cosy.test');
  await page.goto('/lesson-studio.html');
  await expect(page.locator('h1')).toHaveText('Lesson Studio unavailable');
  await expect(page.locator('.studio-constructor')).toHaveCount(0);
  await context.close();

  const asStudent = new SupabaseMock();
  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await asStudent.install(studentPage);
  await signIn(studentPage, 'student@cosy.test');
  await studentPage.goto('/lesson-studio.html');
  await expect(studentPage.locator('h1')).toHaveText('Access Restricted');
  await expect(studentPage.locator('.studio-constructor')).toHaveCount(0);
  await studentContext.close();
});
