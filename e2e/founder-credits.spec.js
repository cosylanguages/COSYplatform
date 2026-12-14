'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

const STUDENT_ID = '11111111-1111-4111-8111-111111111111';

// The founder is the only role that writes to the ledger: a pack a student paid for,
// or a lesson that was taught.
async function founderOnPeople(browser) {
  const mock = new SupabaseMock({ credits: true });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await context.newPage();
  page.on('dialog', dialog => dialog.accept());
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'founder@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  await page.goto('/founder.html');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  await page.click('.cosy-shell__nav a[data-view="people"]');
  await page.waitForSelector('.credits-panel [data-credits-student]');
  return { context, page, mock };
}

const badge = page => page.locator(`[data-credits-balance="${STUDENT_ID}"]`);

test('the panel offers students only, with the balance on their row', async ({ browser }) => {
  const { context, page } = await founderOnPeople(browser);
  await expect(badge(page)).toHaveText('7 left');
  const options = await page.locator('[data-credits-student] option').allTextContents();
  expect(options).toContain('Test Student');
  expect(options.some(name => /Teacher|Founder/.test(name))).toBe(false);
  await context.close();
});

test('a founder adds a pack, and the balance grows by exactly that', async ({ browser }) => {
  const { context, page, mock } = await founderOnPeople(browser);
  await page.locator('[data-credits-student]').selectOption(STUDENT_ID);
  await page.locator('[data-credits-pack]').fill('5');
  await page.locator('[data-credits-add]').click();

  await expect(badge(page)).toHaveText('12 left');
  const written = mock.credits.filter(row => row.reason === 'purchase' && row.delta === 5);
  expect(written).toHaveLength(1);
  expect(written[0].created_by).toBeTruthy();
  await context.close();
});

test('a founder charges a lesson, and the balance falls by one', async ({ browser }) => {
  const { context, page, mock } = await founderOnPeople(browser);
  await page.locator('[data-credits-student]').selectOption(STUDENT_ID);
  await page.locator('[data-credits-charge]').click();

  await expect(badge(page)).toHaveText('6 left');
  const charges = mock.credits.filter(row => row.reason === 'lesson' && row.delta === -1 && row.credit_id);
  const newest = charges.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  expect(newest.student_id).toBe(STUDENT_ID);
  await context.close();
});

test('a pack size typed wrong is refused before anything is written', async ({ browser }) => {
  const { context, page, mock } = await founderOnPeople(browser);
  const before = mock.credits.length;

  await page.locator('[data-credits-student]').selectOption(STUDENT_ID);
  await page.locator('[data-credits-pack]').fill('0');
  await page.locator('[data-credits-add]').click();

  await expect(page.locator('[data-credits-status]')).toContainText('whole number from 1 to 100');
  expect(mock.credits.length).toBe(before);
  await context.close();
});

test('the founder\'s own liability line follows the ledger', async ({ browser }) => {
  const { context, page } = await founderOnPeople(browser);
  const strip = page.locator('#founder-credits');
  await expect(strip.locator('.wallet-strip__value')).toHaveText('7');

  await page.locator('[data-credits-student]').selectOption(STUDENT_ID);
  await page.locator('[data-credits-pack]').fill('3');
  await page.locator('[data-credits-add]').click();

  await expect(badge(page)).toHaveText('10 left');
  await expect(strip.locator('.wallet-strip__value')).toHaveText('10');
  await context.close();
});
