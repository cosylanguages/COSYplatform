'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(page, mock, email, url = '/login.html') {
  await mock.install(page);
  await page.goto(url);
  await page.fill('#email', email);
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
}

test('a plain sign-in lands each role on its own workspace', async ({ browser }) => {
  for (const [email, target] of [
    ['student@cosy.test', /\/student\.html$/],
    ['teacher@cosy.test', /\/teacher\.html$/],
    ['founder@cosy.test', /\/founder\.html$/]
  ]) {
    const mock = new SupabaseMock();
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, mock, email);
    await page.waitForURL(target);
    await context.close();
  }
});

test('a deep link still wins over the role workspace', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, mock, 'student@cosy.test', '/login.html?redirect=student.html%3Fcourse%3Den-a1');
  await page.waitForURL(/\/student\.html\?course=en-a1/);
  await context.close();
});

test('each workspace has one chrome: the sidebar carries the account actions', async ({ browser }) => {
  for (const [email, workspace, mode] of [
    ['student@cosy.test', 'student', 'student'],
    ['teacher@cosy.test', 'teacher', 'teacher'],
    ['founder@cosy.test', 'founder', 'founder']
  ]) {
    const mock = new SupabaseMock();
    const context = await browser.newContext();
    const page = await context.newPage();
    await signIn(page, mock, email);
    await page.waitForURL(new RegExp(`/${workspace}\\.html$`));

    const side = page.locator('.cosy-shell__side');
    await expect(side).toBeVisible();
    await expect(page.locator('.manual-header, .founder-header')).toHaveCount(0);
    await expect(page.locator('[data-ecosystem-strip]')).toHaveCount(0);
    await expect(side.locator('.cosy-shell__user .cosy-shell__meta')).toHaveText(email);
    await expect(side.locator(`a[href="profile.html?mode=${mode}"]`)).toHaveCount(1);
    await expect(side.locator('.cosy-shell__foot button[data-shell-action="logout"]')).toHaveText(/log out/i);
    if (workspace === 'teacher') {
      await expect(page.locator('#teacher-overview')).toBeVisible();
      await expect(side.locator('a[data-view="home"]')).toHaveAttribute('aria-current', 'page');
    }
    await context.close();
  }
});

test('an in-content shortcut switches the dashboard view instead of scrolling nowhere', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html$/);
  await expect(page.locator('#teacher-overview')).toBeVisible();

  await page.click('.teacher-topbar__actions a[href="#student-roster-section"]');
  await page.waitForURL(/view=review/);
  await expect(page.locator('#student-roster-section')).toBeVisible();
  await expect(page.locator('.cosy-shell__side nav a[data-view="review"]')).toHaveAttribute('aria-current', 'page');

  await context.close();
});

test('the teacher catalog is one click from the dashboard', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html$/);

  await page.click('.cosy-shell__side nav a[href="teacher.html?view=catalog"]');
  await page.waitForURL(/view=catalog/);
  await expect(page.locator('.teacher-catalog-panel')).toBeVisible();
  await expect(page.locator('.cosy-explorer')).toBeVisible();
  await expect(page.locator('.cosy-explorer [data-course-id]').first()).toBeVisible();

  // The catalog's Home link goes back to the dashboard.
  await page.click('.cosy-shell__side nav a[href="teacher.html?view=home"]');
  await page.waitForURL(/view=home/);
  await expect(page.locator('#teacher-overview')).toBeVisible();

  await context.close();
});
