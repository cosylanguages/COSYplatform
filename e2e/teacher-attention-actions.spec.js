'use strict';

const { test, expect } = require('@playwright/test');
const { SupabaseMock } = require('./support/supabase-mock');

const STUDENT = '11111111-1111-4111-8111-111111111111';
const DAY = 24 * 60 * 60 * 1000;

// The queue is built from the dashboard's own loads, so the fixture is a student who has gone
// quiet: the same row a teacher would see for someone who stopped practising.
function quietStudentMock() {
  const mock = new SupabaseMock();
  mock.progress = [{
    student_id: STUDENT,
    lesson_id: 'EN-A1-001',
    answered: 10,
    correct: 8,
    incorrect: 2,
    last_activity: new Date(Date.now() - 30 * DAY).toISOString()
  }];
  return mock;
}

async function openTeacher(browser, mock) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await mock.install(page);
  await page.goto('/login.html');
  await page.fill('#email', 'teacher@cosy.test');
  await page.fill('#password', 'cosy-test');
  await page.click('#submit-btn');
  await page.waitForURL(/\/teacher\.html/);
  await page.waitForSelector('.cosy-shell__side');
  return { context, page };
}

test('a queue row names its verb, and one student lands on that student', async ({ browser }) => {
  const { context, page } = await openTeacher(browser, quietStudentMock());

  const row = page.locator('#teacher-attention [data-teacher-student]');
  await expect(row).toHaveCount(1);
  await expect(row.locator('.teacher-attention__action')).toHaveText('See Test Student’s progress');
  await expect(row).toHaveAttribute('data-teacher-student', STUDENT);
  // A row about a person is not a shortcut to a section, so it must not wear that marker.
  await expect(row).not.toHaveAttribute('data-teacher-nav', /.*/);

  await row.click();

  // The teacher sees that student's progress row, marked, not a safeguarding form.
  const studentRow = page.locator(`#my-students-table-container [data-student-row="${STUDENT}"]`);
  await expect(studentRow).toHaveCount(1);
  await expect(studentRow).toHaveClass(/teacher-student-row--focus/);
  await expect(studentRow).toBeInViewport();
  await expect(page.locator('#teacher-report-panel')).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`student=${STUDENT}`));

  await context.close();
});

test('the same landing works as a link somebody can send', async ({ browser }) => {
  const { context, page } = await openTeacher(browser, quietStudentMock());

  await page.goto(`/teacher.html?view=students&student=${STUDENT}`);

  const studentRow = page.locator(`#my-students-table-container [data-student-row="${STUDENT}"]`);
  await expect(studentRow).toHaveCount(1);
  await expect(studentRow).toHaveClass(/teacher-student-row--focus/);
  await expect(page.locator('#teacher-report-panel')).toBeHidden();

  await context.close();
});

test('a queue of several students keeps the plural verb and opens no single report', async ({ browser }) => {
  const mock = quietStudentMock();
  mock.progress = [
    ...mock.progress,
    {
      student_id: '33333333-3333-4333-8333-333333333333',
      lesson_id: 'EN-A1-002',
      answered: 10,
      correct: 6,
      incorrect: 4,
      last_activity: new Date(Date.now() - 40 * DAY).toISOString()
    }
  ];
  mock.teacherStudents.push({
    teacher_id: '22222222-2222-4222-8222-222222222222',
    student_id: '33333333-3333-4333-8333-333333333333',
    status: 'active'
  });
  mock.profiles.push({
    id: '33333333-3333-4333-8333-333333333333',
    role: 'student',
    display_name: 'Second Student',
    language_access: ['en'],
    course_level: ['a1'],
    ui_lang: 'en',
    email: 'second@cosy.test'
  });

  const { context, page } = await openTeacher(browser, mock);
  const quietRow = page.locator('#teacher-attention .teacher-attention__item').first();

  await expect(quietRow.locator('.teacher-attention__action')).toHaveText('See their progress');
  await expect(page.locator('#teacher-attention [data-teacher-student]')).toHaveCount(0);

  await context.close();
});
