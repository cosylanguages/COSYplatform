'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

const STUDENT_ID = '11111111-1111-4111-8111-111111111111';
const AWAITING_ID = 'session-awaiting-1';

// Every save goes through Review (asks) and Approve (answers).
async function approve(row) {
  await row.locator('[data-review]').click();
  await row.locator('[data-approve]').click();
}

async function signIn(browser, mock, email, path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('dialog', dialog => dialog.accept());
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

test('a lesson is charged when the teacher says it took place', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await expect(row).toBeVisible();
  await row.locator('.tss-select').selectOption('completed');
  await approve(row);

  await expect
    .poll(() => mock.credits.filter(credit => credit.teaching_session_id === AWAITING_ID).length)
    .toBe(1);
  const charge = mock.credits.find(credit => credit.teaching_session_id === AWAITING_ID);
  expect(charge.student_id).toBe(STUDENT_ID);
  expect(charge.delta).toBe(-1);
  expect(charge.reason).toBe('lesson');
  // The screen agrees with the database: the row is gone and nothing failed.
  await expect(page.locator('.teacher-session-status [role="alert"]')).toHaveCount(0);
  await expect(page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`)).toHaveCount(0);
  await context.close();
});

test('the same lesson is never charged twice', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('completed');
  await approve(row);
  await expect
    .poll(() => mock.credits.filter(credit => credit.teaching_session_id === AWAITING_ID).length)
    .toBe(1);

  // The trigger's guard, mirrored: flipping the same session again writes nothing new.
  mock.chargeCompletedSession(mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID));
  expect(mock.credits.filter(credit => credit.teaching_session_id === AWAITING_ID)).toHaveLength(1);
  await context.close();
});

test('a cancelled lesson costs the student nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('cancelled');
  await approve(row);

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('cancelled');
  expect(mock.credits.filter(credit => credit.teaching_session_id === AWAITING_ID)).toHaveLength(0);
  await expect(page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`)).toHaveCount(0);
  await context.close();
});

test('a no-show costs the lesson, and is never counted as teaching', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('no_show');
  await approve(row);

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('no_show');
  const charges = mock.credits.filter(credit => credit.teaching_session_id === AWAITING_ID);
  expect(charges).toHaveLength(1);
  expect(charges[0].delta).toBe(-1);
  // The reason keeps it out of "lessons taught", which counts reason = 'lesson'.
  expect(charges[0].reason).toBe('no_show');
  await context.close();
});

test('the founder sees completed lessons that were never charged, and can close the gap', async ({ browser }) => {
  // One completed lesson from history, no charge row for it: exactly the pre-trigger gap.
  const mock = new SupabaseMock({ teachingHistory: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'founder@cosy.test', '/founder.html');

  // The notice belongs to the People view, where the repair happens.
  await page.click('.cosy-shell__nav a[data-view="people"]');
  const notice = page.locator('#credits-notices');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('1 completed lesson is not charged yet');

  await notice.locator('[data-credits-charge-unbilled]').click();

  await expect
    .poll(() => mock.credits.filter(credit => credit.teaching_session_id === 'session-student-done-1').length)
    .toBe(1);
  await expect(notice).toBeHidden();
  await context.close();
});

test('a school with nothing unbilled says nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ credits: true });
  const { context, page } = await signIn(browser, mock, 'founder@cosy.test', '/founder.html');
  await expect(page.locator('#credits-notices')).toBeHidden();
  await context.close();
});
