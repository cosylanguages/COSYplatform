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

test('homework past its due date reaches both the teacher queue and the bell', async ({ browser }) => {
  const mock = new SupabaseMock({ overdueHomework: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  // The queue and the bell are two renderings of one computation, so both must show it.
  const queue = page.locator('#teacher-attention');
  await expect(queue.locator('.teacher-attention__item')).toHaveCount(1);
  await expect(queue).toContainText('Overdue homework');
  await expect(queue).toContainText('Rewrite the introduction');
  // Days, not a date: the same words the student sees on their own row.
  await expect(queue).toContainText('overdue by 2 days');

  await expect(page.locator('#cosy-shell-bell-count')).toHaveText('1');
  await page.click('#cosy-shell-bell');
  const item = page.locator('.cosy-shell__bell-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('1 homework past its due date');
  await expect(item).toContainText('Overdue homework');

  await context.close();
});

test('the teacher bell counts on the dashboard and points there from the catalog', async ({ browser }) => {
  const mock = new SupabaseMock();
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  // The dashboard loads the queues, so its bell speaks for itself.
  await expect(page.locator('#cosy-shell-bell-count')).toBeHidden();
  await page.click('#cosy-shell-bell');
  await expect(page.locator('.cosy-shell__bell-empty')).toContainText('Nothing needs you right now.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#cosy-shell-bell-panel')).toBeHidden();
  await expect(page.locator('#cosy-shell-bell')).toHaveAttribute('aria-expanded', 'false');

  // The catalog page loads no queues: no count, one pointer back to the dashboard.
  await page.click('.cosy-shell__side nav a[href="teacher.html?view=catalog"]');
  await page.waitForURL(/view=catalog/);
  await page.waitForSelector('#cosy-shell-bell');
  await expect(page.locator('#cosy-shell-bell-count')).toBeHidden();
  await page.click('#cosy-shell-bell');
  const hint = page.locator('.cosy-shell__bell-item');
  await expect(hint).toHaveCount(1);
  await expect(hint).toContainText('See what needs you');

  await hint.click();
  await expect(page).toHaveURL(/view=home/);

  await context.close();
});

test('the founder bell also reports students waiting for help on the floor', async ({ browser }) => {
  const mock = new SupabaseMock({ liveRoom: true });
  const { context, page } = await signIn(browser, mock, 'founder@cosy.test');
  await page.waitForURL(/\/founder\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  // Two people are waiting, so the badge says two even though it is one line.
  await expect(page.locator('#cosy-shell-bell-count')).toHaveText('2');
  await page.click('#cosy-shell-bell');
  const item = page.locator('.cosy-shell__bell-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('2 students waiting for help');
  await expect(item).toContainText('Live classroom');

  // Home already shows the floor, so the click lands there and closes the panel.
  await item.click();
  await expect(page.locator('#cosy-shell-bell-panel')).toBeHidden();
  await expect(page.locator('#founder-live-floor')).toBeVisible();
  await context.close();
});

test('the teacher bell counts finished lessons that still need a recap', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  await expect(page.locator('#cosy-shell-bell-count')).toHaveText('1');
  await page.click('#cosy-shell-bell');
  const item = page.locator('.cosy-shell__bell-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('1 lesson to recap');

  await item.click();
  await expect(page).toHaveURL(/view=recaps/);
  await expect(page.locator('#teacher-recaps-section')).toBeVisible();
  await context.close();
});

test('the teacher bell hears a hand up in their own live room', async ({ browser }) => {
  const mock = new SupabaseMock({ liveRoom: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');

  // Two students are waiting, the oldest for four minutes: that is amber, not a hint.
  await expect(page.locator('#cosy-shell-bell-count')).toHaveText('2');
  await page.click('#cosy-shell-bell');
  const item = page.locator('.cosy-shell__bell-item').first();
  await expect(item).toContainText('2 students waiting for help');
  await expect(item).toContainText('Live classroom');
  await expect(item).toHaveClass(/is-amber/);

  // The attention queue says the same thing, in the same order.
  const queue = page.locator('#teacher-attention');
  await expect(queue).toContainText('2 students waiting for help');
  await expect(queue).toContainText('Test Student');
  await expect(queue).toContainText('Open classroom');
  await context.close();
});

test('a teacher with no live room is not told about help', async ({ browser }) => {
  const mock = new SupabaseMock();
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('#cosy-shell-bell');
  await page.waitForTimeout(800);

  await page.click('#cosy-shell-bell');
  const panel = page.locator('#cosy-shell-bell-panel');
  await expect(panel).toBeVisible();
  await expect(panel).not.toContainText('waiting for help');
  await context.close();
});
