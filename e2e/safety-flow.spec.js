'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

// Every dashboard section lives in its own sidebar view, so a person opens the view first.
async function openView(page, id) {
  const link = page.locator(`.cosy-shell__nav a[data-view="${id}"]`);
  await link.click();
  await expect(link).toHaveAttribute('aria-current', 'page');
}

test('student requests access, reports and blocks; founder approves and resolves', async ({ browser }) => {
  const mock = new SupabaseMock();

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await mock.install(studentPage);

  await studentPage.goto('/login.html?redirect=student.html');
  await studentPage.fill('#email', 'student@cosy.test');
  await studentPage.fill('#password', 'cosy-test');
  await studentPage.click('#submit-btn');
  await studentPage.waitForURL(/\/student\.html/);

  await openView(studentPage, 'catalog');
  const offered = await studentPage.locator('#course-request-select option').evaluateAll(
    options => options.map(option => option.value)
  );
  expect(offered).toContain('general-fr-a1');
  expect(offered).not.toContain('general-de-a1');

  await studentPage.selectOption('#course-request-select', 'general-fr-a1');
  await studentPage.fill('#course-request-note', 'Please add me to French A1.');
  await studentPage.click('#course-request-submit');
  await expect(studentPage.locator('#course-request-status')).toContainText('Request sent');
  expect(mock.requests).toHaveLength(1);
  expect(mock.requests[0]).toMatchObject({
    student_id: '11111111-1111-4111-8111-111111111111',
    course_id: 'general-fr-a1',
    status: 'pending'
  });

  await openView(studentPage, 'teacher');
  await expect(studentPage.locator('#assigned-teacher-name')).toHaveText('Test Teacher');
  await expect(studentPage.locator('#report-teacher-btn')).toBeVisible();
  await studentPage.click('#report-teacher-btn');
  await expect(studentPage.locator('#report-teacher-panel')).toBeVisible();
  await studentPage.selectOption('#report-teacher-category', 'harassment');
  await studentPage.fill('#report-teacher-note', 'A repeated unwanted message.');
  await studentPage.click('#report-teacher-panel button:has-text("Send report")');
  await expect(studentPage.locator('#report-teacher-status')).toContainText('Report sent');
  expect(mock.reports).toHaveLength(1);
  expect(mock.reports[0]).toMatchObject({
    reporter_id: '11111111-1111-4111-8111-111111111111',
    target_user_id: '22222222-2222-4222-8222-222222222222',
    category: 'harassment',
    status: 'open',
    evidence: { surface: 'student_teacher_card' }
  });

  studentPage.once('dialog', dialog => dialog.accept());
  await studentPage.click('#block-teacher-btn');
  await expect(studentPage.locator('#student-blocks-card')).toBeVisible();
  expect(mock.blocks).toHaveLength(1);
  expect(mock.blocks[0]).toMatchObject({
    blocker_id: '11111111-1111-4111-8111-111111111111',
    blocked_id: '22222222-2222-4222-8222-222222222222'
  });

  await studentPage.click('#student-blocks-list button:has-text("Unblock")');
  await expect(studentPage.locator('#student-blocks-card')).toBeHidden();
  expect(mock.blocks).toHaveLength(0);

  const founderContext = await browser.newContext();
  const founderPage = await founderContext.newPage();
  await mock.install(founderPage);
  founderPage.on('dialog', async dialog => {
    if (dialog.type() === 'prompt') await dialog.accept('Handled in E2E');
    else await dialog.accept();
  });

  await founderPage.goto('/login.html?redirect=founder.html');
  await founderPage.fill('#email', 'founder@cosy.test');
  await founderPage.fill('#password', 'cosy-test');
  await founderPage.click('#submit-btn');
  await founderPage.waitForURL(/\/founder\.html/);

  await openView(founderPage, 'access');
  await expect(founderPage.locator('#access-requests-container')).toContainText('Test Student → General French A1');
  await founderPage.click('#access-requests-container button:has-text("Approve")');
  await expect(founderPage.locator('#access-requests-container')).toContainText('No pending requests.');
  expect(mock.requests[0].status).toBe('approved');
  expect(mock.grants).toHaveLength(1);
  expect(mock.grants[0]).toMatchObject({ student_id: '11111111-1111-4111-8111-111111111111', course_id: 'general-fr-a1' });

  await openView(founderPage, 'moderation');
  await expect(founderPage.locator('#moderation-reports-container')).toContainText('Harassment');
  await expect(founderPage.locator('#moderation-reports-container')).toContainText('Test Student → Test Teacher');
  await founderPage.click('#moderation-reports-container button:has-text("Resolve")');
  await expect(founderPage.locator('#moderation-reports-container')).toContainText('No reports match this filter.');
  expect(mock.reports[0].status).toBe('resolved');
  expect(mock.reports[0].resolution_note).toBe('Handled in E2E');

  await studentContext.close();
  await founderContext.close();
});

test('teacher reports a student from the progress table', async ({ browser }) => {
  const mock = new SupabaseMock();
  const context = await browser.newContext();
  const page = await context.newPage();
  await mock.install(page);

  await page.goto('/login.html?redirect=teacher.html%3Fview%3Dstudents');
  await page.fill('#email', 'teacher@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForURL(/\/teacher\.html\?view=students/);

  await expect(page.locator('#my-students-table-container')).toContainText('Test Student');
  await page.click('#my-students-table-container button:has-text("Report")');
  await expect(page.locator('#teacher-report-panel')).toBeVisible();
  await page.selectOption('#teacher-report-category', 'spam');
  await page.fill('#teacher-report-note', 'Repeated advertising in class.');
  await page.click('#teacher-report-panel button:has-text("Send report")');
  await expect(page.locator('#teacher-report-status')).toContainText('Report sent');

  expect(mock.reports).toHaveLength(1);
  expect(mock.reports[0]).toMatchObject({
    reporter_id: '22222222-2222-4222-8222-222222222222',
    target_user_id: '11111111-1111-4111-8111-111111111111',
    category: 'spam',
    evidence: { surface: 'teacher_student_progress' }
  });

  page.once('dialog', dialog => dialog.accept());
  await page.click('#my-students-table-container button:has-text("Block")');
  await expect(page.locator('#teacher-blocks-card')).toBeVisible();
  expect(mock.blocks).toHaveLength(1);
  expect(mock.blocks[0]).toMatchObject({
    blocker_id: '22222222-2222-4222-8222-222222222222',
    blocked_id: '11111111-1111-4111-8111-111111111111'
  });

  page.once('dialog', dialog => dialog.accept());
  await page.click('#teacher-blocks-list button:has-text("Unblock")');
  await expect(page.locator('#teacher-blocks-card')).toBeHidden();
  expect(mock.blocks).toHaveLength(0);

  await context.close();
});
