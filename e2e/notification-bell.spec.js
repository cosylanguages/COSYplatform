'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(browser, mock, email) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', email);
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  return { context, page };
}

test('the founder bell counts a pending request and opens it', async ({ browser }) => {
  const mock = new SupabaseMock();
  mock.requests.push({
    request_id: 'aaaaaaaa-0000-4000-8000-000000000001',
    student_id: '11111111-1111-4111-8111-111111111111',
    course_id: 'general-fr-a1',
    note: 'Please add me to French A1.',
    status: 'pending',
    created_at: new Date().toISOString()
  });

  const { context, page } = await signIn(browser, mock, 'founder@cosy.test');
  await page.waitForURL(/\/founder\.html/);
  await page.waitForSelector('.cosy-shell__side');

  await expect(page.locator('#cosy-shell-bell-count')).toHaveText('1');
  await page.click('#cosy-shell-bell');
  const item = page.locator('.cosy-shell__bell-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('1 course request');
  await expect(item).toContainText('Schedules & course access');

  await item.click();
  await expect(page).toHaveURL(/view=access/);
  await expect(page.locator('#cosy-shell-bell-panel')).toBeHidden();
  await expect(page.locator('#grants-table-container')).toBeVisible();

  await context.close();
});

test('the teacher bell opens with the empty state when nothing is waiting', async ({ browser }) => {
  const mock = new SupabaseMock();
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  await expect(page.locator('#cosy-shell-bell-count')).toBeHidden();
  await page.click('#cosy-shell-bell');
  await expect(page.locator('#cosy-shell-bell-panel')).toBeVisible();
  await expect(page.locator('.cosy-shell__bell-empty')).toContainText('Nothing needs you right now.');

  await page.keyboard.press('Escape');
  await expect(page.locator('#cosy-shell-bell-panel')).toBeHidden();
  await expect(page.locator('#cosy-shell-bell')).toHaveAttribute('aria-expanded', 'false');

  await context.close();
});
