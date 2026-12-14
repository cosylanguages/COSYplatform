'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

// The menu is the same shell in all three workspaces; what changes is the order,
// so each role reads its own day before it reads its tools.
async function menu(page) {
  return page.locator('.cosy-shell__nav > a').evaluateAll(links =>
    links.map(link => link.getAttribute('data-view') || link.getAttribute('href'))
  );
}

async function signIn(browser, mock, email, path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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

test('a student reads the week first and the library second', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock(), 'student@cosy.test', '/student.html');
  const order = await menu(page);
  expect(order.slice(0, 4)).toEqual(['home', 'schedule', 'homework', 'recaps']);
  expect(order.indexOf('lessons')).toBeGreaterThan(order.indexOf('recaps'));
  await expect(page.locator('.cosy-shell__nav')).toContainText('My learning');
  await context.close();
});

test('a teacher reads who needs them before the tools', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock(), 'teacher@cosy.test', '/teacher.html');
  const order = await menu(page);
  expect(order.slice(0, 5)).toEqual(['home', 'schedule', 'students', 'review', 'recaps']);
  expect(order.findIndex(entry => entry.includes('catalog'))).toBeGreaterThan(order.indexOf('recaps'));
  await expect(page.locator('.cosy-shell__nav')).toContainText('Teaching');
  await context.close();
});

test('a founder reads the decisions before the records', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock(), 'founder@cosy.test', '/founder.html');
  const order = await menu(page);
  expect(order.slice(0, 5)).toEqual(['overview', 'moderation', 'access', 'people', 'links']);
  expect(order.indexOf('audit')).toBeGreaterThan(order.indexOf('links'));
  await expect(page.locator('.cosy-shell__nav')).toContainText('Records');
  await context.close();
});
