'use strict';

// The teacher's menu has four answers, and only one of them costs the student a lesson.
// These tests hold that line from the outside, through the real page and the mock database.

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

const AWAITING_ID = 'session-awaiting-1';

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

function chargesFor(mock, sessionId) {
  return mock.credits.filter(credit => credit.teaching_session_id === sessionId);
}

test('the menu offers four outcomes and says what each one does', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  const select = row.locator('.tss-select');
  await expect(select).toHaveValue('');
  const labels = await select.locator('option').allTextContents();
  expect(labels).toEqual([
    'Choose what happened',
    'Lesson took place',
    'Student did not come',
    'I could not teach',
    'Lesson was rescheduled',
    'Lesson was cancelled'
  ]);

  // Nothing is promised before a choice is made, and the consequence follows the choice.
  const consequence = row.locator('[data-consequence]');
  await expect(consequence).toHaveText('');
  await select.selectOption('teacher_absent');
  await expect(consequence).toContainText('We owe');
  await select.selectOption('completed');
  await expect(consequence).toContainText('Uses one of');
  await context.close();
});

test('pressing Confirm without choosing saves nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('[data-confirm]').click();

  // The card carries the message, not the row, so the teacher sees why nothing happened.
  await expect(page.locator('.teacher-session-status [role="alert"]')).toContainText('Choose what happened');
  await expect(row).toBeVisible();
  expect(mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status).toBe('scheduled');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('a student who did not come does not lose a lesson automatically', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('no_show');
  await row.locator('[data-confirm]').click();

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('no_show');
  // Whether an absence costs a lesson is the founder's call, so nothing is written here.
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('a lesson we could not teach is recorded, and costs nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('teacher_absent');
  await row.locator('[data-confirm]').click();

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('teacher_absent');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('a rescheduled lesson keeps the credit until the new date is taught', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('rescheduled');
  await row.locator('[data-confirm]').click();

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('rescheduled');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('the founder sees the absences without going looking for them', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  // One student absence and one lesson we could not teach, both inside the last 30 days.
  mock.teachingSessions.push(
    Object.assign({}, mock.teachingSessions[0], {
      teaching_session_id: 'session-missed', status: 'no_show',
      starts_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString()
    }),
    Object.assign({}, mock.teachingSessions[0], {
      teaching_session_id: 'session-not-taught', status: 'teacher_absent',
      starts_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()
    })
  );

  const { context, page } = await signIn(browser, mock, 'founder@cosy.test', '/founder.html');
  await page.click('.cosy-shell__nav a[data-view="people"]');
  const notices = page.locator('#credits-notices');
  await expect(notices).toBeVisible();
  await expect(notices).toContainText('1 lesson was missed by a student');
  await expect(notices).toContainText('1 lesson could not be taught');
  await context.close();
});

test('a student sees a lesson we failed to teach in their own history', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, credits: true });
  mock.teachingSessions.push(
    Object.assign({}, mock.teachingSessions[0], {
      teaching_session_id: 'session-not-taught', status: 'teacher_absent',
      starts_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()
    })
  );

  const { context, page } = await signIn(browser, mock, 'student@cosy.test', '/student.html');
  await page.click('.cosy-shell__nav a[data-view="lessons"]');
  const list = page.locator('.student-lessons__list');
  await expect(list).toContainText('Teacher absent');
  await expect(page.locator('.student-lessons__summary')).toContainText('Teacher absent: 1');
  await context.close();
});
