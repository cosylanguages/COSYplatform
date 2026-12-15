'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

async function signIn(browser, mock) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'student@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForSelector('.cosy-shell__nav a[data-view]');
  return { context, page };
}

test('the student home lists what is waiting, each row with its own verb', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ homework: true, lessonSoon: true }));
  const card = page.locator('#student-attention');
  await expect(card).toBeVisible();

  const rows = card.locator('.student-attention__item');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Open “Riscrivi la storia”');
  await expect(rows.nth(1)).toContainText('Read “Raccontare un episodio”');

  // The lesson keeps its own card below, so the queue never repeats it.
  await expect(page.locator('#student-next')).toContainText('Descrivere una foto');

  // The verbs differ, so the rows are not three doors to the same room.
  const verbs = await rows.locator('.student-attention__action').allTextContents();
  expect(new Set(verbs).size).toBe(verbs.length);

  await context.close();
});

test('a homework row opens the homework itself', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ homework: true }));

  await page.locator('#student-attention [href^="homework.html"]').click();

  await expect(page).toHaveURL(/homework\.html\?/);
  await expect(page).toHaveURL(/homework=dddddddd-dddd-4ddd-8ddd-dddddddddddd/);
  await context.close();
});

test('a recap row swaps to the recaps view without reloading the page', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock());
  // A marker that only survives if the document is never replaced.
  await page.evaluate(() => { window.__stayed = true; });

  await page.locator('#student-attention [data-student-nav="recaps"]').click();

  await expect(page).toHaveURL(/view=recaps/);
  await expect(page.locator('#student-recaps')).toBeVisible();
  expect(await page.evaluate(() => window.__stayed)).toBe(true);
  await context.close();
});

test('a student with nothing booked is offered the one useful next step', async ({ browser }) => {
  const mock = new SupabaseMock();
  mock.recaps = [];
  const { context, page } = await signIn(browser, mock);

  const card = page.locator('#student-attention');
  await expect(card).toBeVisible();
  await expect(card.locator('.student-attention__item')).toHaveCount(1);
  await expect(card.locator('.student-attention__action')).toHaveText('Book a lesson');

  await card.locator('[data-student-nav="schedule"]').click();
  await expect(page).toHaveURL(/view=schedule/);
  await expect(page.locator('#student-upcoming')).toBeVisible();
  await context.close();
});

test('a student with a lesson booked and nothing else is told all clear', async ({ browser }) => {
  const mock = new SupabaseMock();
  mock.recaps = [];
  mock.scheduledSessions = [{
    teaching_session_id: 'session-later-1',
    student_id: '11111111-1111-4111-8111-111111111111',
    course_id: 'general-it-b1',
    course_title: 'Italian B1',
    lesson_id: 'lessons/it-b1/4.json',
    lesson_title: 'Descrivere una foto',
    teacher_name: 'Giulia Rossi',
    room_id: '',
    starts_at: new Date(Date.now() + 20 * 60 * 60 * 1000).toISOString(),
    duration_minutes: 50,
    status: 'scheduled'
  }];
  const { context, page } = await signIn(browser, mock);

  const card = page.locator('#student-attention');
  await expect(card).toBeVisible();
  await expect(card).toContainText('All clear');
  await expect(card.locator('.student-attention__item')).toHaveCount(0);
  await context.close();
});

// The loop the student is in: hand work in, hear nothing, assume it is lost.
test('handed-in homework waits in the queue and in the bell at the same time', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ submittedHomework: true }));
  const card = page.locator('#student-attention');

  const row = card.locator('.student-attention__item').filter({ hasText: 'with your teacher' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Riscrivi la storia');
  await expect(row).toContainText('Open “Riscrivi la storia”');

  // Submitted work is never late, even though its deadline has passed.
  await expect(card).not.toContainText('Overdue');

  // The bell must agree with the queue, or the student trusts neither.
  await page.click('#cosy-shell-bell');
  await expect(page.locator('.cosy-shell__bell-item').filter({ hasText: 'with your teacher' })).toHaveCount(1);

  await context.close();
});

test('the feedback row opens the page where the comment is printed', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ gradedHomework: true, courseAccess: 'general-it-b1' }));

  const row = page.locator('#student-attention .student-attention__item').filter({ hasText: 'Read the feedback' });
  await expect(row).toHaveCount(1);
  await row.click();

  await expect(page).toHaveURL(/homework\.html\?/);
  await expect(page.locator('body')).toContainText('Ottimo uso del passato prossimo.');

  // The comment and the recap are two halves of the same answer, so the page offers both.
  const recapLink = page.locator('.hw-recap-note a');
  await expect(recapLink).toHaveAttribute('href', /student\.html\?view=recaps/);
  await recapLink.click();
  await expect(page).toHaveURL(/student\.html\?view=recaps/);

  await context.close();
});

test('the recap says which homework it answers', async ({ browser }) => {
  const { context, page } = await signIn(browser, new SupabaseMock({ homework: true }));

  const row = page.locator('#student-attention .student-attention__item').filter({ hasText: 'Answers your homework' });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Riscrivi la storia');

  await context.close();
});
