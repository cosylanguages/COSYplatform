'use strict';

// The teacher's menu has four answers, and only one of them costs the student a lesson.
// These tests hold that line from the outside, through the real page and the mock database.

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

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

test('pressing Review without choosing saves nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('[data-review]').click();
  await expect(row.locator('.tss-approve')).toHaveCount(0);

  // The card carries the message, not the row, so the teacher sees why nothing happened.
  await expect(page.locator('.teacher-session-status [role="alert"]')).toContainText('Choose what happened');
  await expect(row).toBeVisible();
  expect(mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status).toBe('scheduled');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('a student who did not come loses the lesson, tagged as an absence', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await expect(row.locator('[data-consequence]')).toHaveCount(1);
  await row.locator('.tss-select').selectOption('no_show');
  // The teacher is told before pressing that the lesson is spent.
  await expect(row.locator('[data-consequence]')).toContainText('Uses one of Test Student’s lessons');
  await approve(row);

  await expect
    .poll(() => mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status)
    .toBe('no_show');
  await expect(page.locator('.teacher-session-status [role="alert"]')).toHaveCount(0);
  const charges = chargesFor(mock, AWAITING_ID);
  expect(charges).toHaveLength(1);
  expect(charges[0].delta).toBe(-1);
  // Tagged apart, so a lesson nobody taught never counts as work the teacher delivered.
  expect(charges[0].reason).toBe('no_show');
  await context.close();
});

test('a lesson we could not teach is recorded, and costs nothing', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('teacher_absent');
  await approve(row);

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
  await approve(row);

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

test('a rescheduled lesson waits for a new time, then goes back on the schedule', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, rescheduled: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const moved = page.locator('.tss-row[data-session-id="session-moved-1"]');
  await expect(moved).toBeVisible();
  await expect(moved.locator('[data-consequence]')).toContainText('No lesson is used until the new time is taught');

  const newTime = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const local = `${newTime.getFullYear()}-${pad(newTime.getMonth() + 1)}-${pad(newTime.getDate())}T${pad(newTime.getHours())}:${pad(newTime.getMinutes())}`;
  await moved.locator('[data-new-time]').fill(local);
  await moved.locator('[data-book]').click();

  await expect(page.locator('.tss-row[data-session-id="session-moved-1"]')).toHaveCount(0);
  await expect(page.locator('.teacher-session-status [role="alert"]')).toHaveCount(0);
  const booked = mock.teachingSessions.find(s => s.teaching_session_id === 'session-moved-1');
  expect(booked.status).toBe('scheduled');
  expect(new Date(booked.starts_at).getTime()).toBeGreaterThan(Date.now());
  // Booking moves the lesson; it never spends a credit on its own.
  expect(chargesFor(mock, 'session-moved-1')).toHaveLength(0);
  await context.close();
});

test('booking refuses a time in the past and keeps the lesson on screen', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, rescheduled: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const moved = page.locator('.tss-row[data-session-id="session-moved-1"]');
  const past = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const local = `${past.getFullYear()}-${pad(past.getMonth() + 1)}-${pad(past.getDate())}T${pad(past.getHours())}:${pad(past.getMinutes())}`;
  await moved.locator('[data-new-time]').fill(local);
  await moved.locator('[data-book]').click();

  await expect(moved.locator('[role="alert"]')).toContainText('has to be in the future');
  expect(mock.teachingSessions.find(s => s.teaching_session_id === 'session-moved-1').status).toBe('rescheduled');
  await context.close();
});

test('a lesson marked rescheduled moves straight into the rebook card', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('rescheduled');
  await approve(row);

  const moved = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await expect(moved.locator('[data-book]')).toBeVisible();
  expect(mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status).toBe('rescheduled');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('a mis-click costs nothing: Review asks, and Go back leaves the lesson alone', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('no_show');
  await row.locator('[data-review]').click();

  // The question names the answer and what it costs, before anything is written.
  const question = row.locator('.tss-approve');
  await expect(question).toBeVisible();
  await expect(question).toContainText('Record “Student did not come” for Test Student?');
  await expect(question).toContainText('Uses one of Test Student’s lessons');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  expect(mock.teachingSessions.find(s => s.teaching_session_id === AWAITING_ID).status).toBe('scheduled');

  await row.locator('[data-back]').click();
  await expect(row.locator('.tss-approve')).toHaveCount(0);
  // The choice survives, so the teacher can fix it rather than start over.
  await expect(row.locator('.tss-select')).toHaveValue('no_show');
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});

test('Escape closes the question and nothing is written', async ({ browser }) => {
  const mock = new SupabaseMock({ teachingHistory: true, awaitingStatus: true, credits: true });
  const { context, page } = await signIn(browser, mock, 'teacher@cosy.test', '/teacher.html');

  const row = page.locator(`.tss-row[data-session-id="${AWAITING_ID}"]`);
  await row.locator('.tss-select').selectOption('completed');
  await row.locator('[data-review]').click();
  await expect(row.locator('.tss-approve')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(row.locator('.tss-approve')).toHaveCount(0);
  expect(chargesFor(mock, AWAITING_ID)).toHaveLength(0);
  await context.close();
});
