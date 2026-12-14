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
      await expect(page.locator('.teacher-catalog-panel')).toBeVisible();
      await expect(page.locator('#teacher-catalog-matrix .teacher-category-card').first()).toBeVisible();
    }
    await context.close();
  }
});
