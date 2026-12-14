'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('the catalog page stays reachable behind ?view=catalog', () => {
  const html = read('teacher.html');

  for (const marker of [
    'teacher-catalog-panel',
    'teacher-catalog-head',
    'teacher-catalog-language',
    'teacher-catalog-tab',
    'teacher-catalog-search',
    'teacher-catalog-toggle',
    'teacher-catalog-box',
    'teacher-catalog-matrix',
    'teacher-category-card',
    'teacher-course-link'
  ]) {
    assert.ok(html.includes(marker), `${marker} is present`);
  }

  assert.ok(html.includes('renderTeacherCatalogMatrix'));
  assert.ok(html.includes('changeTeacherCatalogLanguage'));
  assert.ok(html.includes('filterTeacherCatalog'));
  assert.ok(html.includes('toggleTeacherCatalogVisibility'));
  assert.ok(html.includes("(viewParam || '').toLowerCase() === 'catalog' || langParam"));
  assert.ok(html.includes('renderTeacherCatalog(authData.profile, fullManifest)'));
  assert.ok(html.includes('renderTeacherOverview(authData.profile, fullManifest)'));
});

test('teacher dashboard view keeps live metrics', () => {
  const html = read('teacher.html');

  for (const marker of [
    'CosyShell.mount(',
    'teacherShellNav',
    'teacher-dashboard-grid',
    'teacher-kpi-grid',
    'teacher-timeline',
    'quality-status-pill',
    'quality-missed-value',
    'quality-missed-bar',
    'Students with progress',
    'data-teacher-nav',
    'kpi-students',
    'kpi-reviews',
    'sidebar-review-count'
  ]) {
    assert.ok(html.includes(marker), `${marker} is present`);
  }

  assert.ok(html.includes('refreshTeacherDashboardMetrics'));
  assert.ok(html.includes("setTeacherText('kpi-students'"));
  assert.ok(html.includes('teacher-week-sessions'));
  assert.ok(html.includes('summariseSessionAttendance(sessions)'));
  assert.ok(html.includes('countWeekSessions(weekSessions)'));
  assert.ok(html.includes('id="teacher-week-sessions">—</strong>'));
  assert.ok(html.includes('id="kpi-sessions">—</strong>'));
  assert.ok(html.includes('Cancelled sessions excluded'));
  assert.ok(!html.includes('Open complaints'));
});

test('class health shows loading and unavailable states instead of false all-clear values', () => {
  const html = read('teacher.html');

  assert.ok(html.includes('id="quality-status-pill" class="teacher-status-pill">Checking…</span>'));
  assert.ok(html.includes('id="quality-unreviewed-value">—</strong>'));
  assert.ok(html.includes('id="quality-attention-value">—</strong>'));
  assert.ok(html.includes("checking: 'Checking…'"));
  assert.ok(html.includes("unavailable: 'Data unavailable'"));
  assert.ok(html.includes("progress: teacherProgressMetricsState"));
  assert.ok(html.includes("submissions: teacherSubmissionMetricsState"));
  assert.ok(html.includes("schedule: teacherScheduleMetricsState"));
  assert.ok(html.includes('attentionContainer.hidden = true'));
  assert.ok(html.includes("updateTeacherScheduleHealth(null, 'error')"));
});

test('teacher weekly schedule reads canonical sessions and exposes load failures', () => {
  const html = read('teacher.html');

  assert.ok(html.includes("client.rpc('list_my_teaching_sessions'"));
  assert.ok(html.includes('normaliseScheduleSession(row, start)'));
  assert.ok(html.includes('Schedule could not be loaded. Please try again.'));
  assert.ok(!html.includes('Valerii'));
  assert.ok(!html.includes('Kirill'));
  assert.ok(!html.includes('confirmTeacherSessionDelete'));
});

test('scheduled session actions preserve student and enrollment context', () => {
  const html = read('teacher.html');

  assert.ok(html.includes("data-student-id=\"' + escapeHtml(event.studentId) + '\""));
  assert.ok(html.includes("data-enrollment-id=\"' + escapeHtml(event.enrollmentId) + '\""));
  assert.ok(html.includes("homeworkParams.set('student', studentId)"));
  assert.ok(html.includes("homeworkParams.set('enrollment', enrollmentId)"));
  assert.ok(html.includes('data-teacher-homework-assign'));
  assert.ok(html.includes("lessonParams.set('durationMinutes', String(Number(duration)))"));
});

test('teacher roster opens student homework only with course and enrollment context', () => {
  const html = read('teacher.html');

  assert.ok(html.includes('.select("student_id, lesson_id, course_id, enrollment_id, answered, correct, incorrect, last_activity")'));
  assert.ok(html.includes("studentHomeworkParams.set('course', r.course_id)"));
  assert.ok(html.includes("studentHomeworkParams.set('lesson', r.lesson_id)"));
  assert.ok(html.includes("studentHomeworkParams.set('enrollment', r.enrollment_id)"));
  assert.ok(html.includes("studentHomeworkParams.set('student', r.student_id)"));
  assert.ok(html.includes('r.course_id && r.lesson_id && r.enrollment_id && r.student_id'));
  assert.ok(html.includes('homework.html?\' + studentHomeworkParams.toString()'));
  assert.ok(html.includes('class="teacher-chip" data-teacher-homework-assign'));
  assert.ok(html.includes('data-student-id="${escapeHtml(r.student_id)}"'));
  assert.ok(html.includes('data-enrollment-id="${escapeHtml(r.enrollment_id)}"'));
  assert.ok(html.includes('data-course-id="${escapeHtml(r.course_id)}"'));
  assert.ok(html.includes('data-lesson-id="${escapeHtml(r.lesson_id)}"'));
});

test('teacher roster includes linked learners without adding them to progress metrics', () => {
  const html = read('teacher.html');

  assert.ok(html.includes('window.myStudentsRosterData = isFounder ? [] : Object.values(studentsMap)'));
  assert.ok(html.includes('const progressStudentIds = new Set(rows.map(row => row.student_id).filter(Boolean))'));
  assert.ok(html.includes('.filter(profile => profile && profile.id && !progressStudentIds.has(profile.id))'));
  assert.ok(html.includes('no_progress: true'));
  assert.ok(html.includes('progressRows: window.myStudentsProgressData'));

  for (const locale of ['en', 'fr', 'it', 'el', 'ru']) {
    const messages = JSON.parse(read(`shared/i18n/${locale}.json`));
    assert.ok(messages['teacher.noLessonActivity'], `${locale} has the no-activity label`);
  }
});

test('teacher dashboard shows daily challenge completions', () => {
  const teacher = read('teacher.html');

  for (const marker of [
    'daily-practice-section',
    'teacher-daily-table-container',
    'loadTeacherDailyPractice',
    'renderTeacherDailyPractice',
    'teacherDailyStreak'
  ]) {
    assert.ok(teacher.includes(marker), `${marker} is present`);
  }

  assert.ok(teacher.includes(".from('daily_challenge_completions')"));
  assert.ok(teacher.includes('.in(\'student_id\', targetStudentIds)'));
});

test('teacher roster does not invent lesson totals or scheduled times', () => {
  const html = read('teacher.html');

  assert.ok(!html.includes('Math.max(1, Math.floor((answered || 0) / 4) + 2)'));
  assert.ok(!html.includes('Wed, 18:00 (UTC+2)'));
  assert.ok(!html.includes('Lessons Together'));
  assert.ok(!html.includes('Next Scheduled'));
});

test('workspace guards keep student, teacher and founder data separate', () => {
  const teacher = read('teacher.html');
  assert.ok(teacher.includes("requireRole(['teacher', 'founder'])"));
  assert.ok(teacher.includes("serverProfile.role !== 'teacher' && serverProfile.role !== 'founder'"));
  assert.ok(teacher.includes('.eq("role", "student")'));
  assert.ok(!teacher.includes('.neq("role", "founder")'));

  const student = read('student.html');
  assert.ok(student.includes("requireRole(['student', 'founder'])"));
  assert.ok(!student.includes("requireRole(['student', 'teacher', 'founder'])"));
  assert.ok(student.includes("!['student', 'founder'].includes(serverProfile.role)"));

  const founder = read('founder.html');
  assert.ok(founder.includes("requireRole(['founder'])"));
  assert.ok(founder.includes("serverProfile.role !== 'founder'"));
});

test('lesson studio is hidden until a teacher or founder is verified', () => {
  const studio = read('lesson-studio.html');
  assert.ok(studio.includes("requireRole(['teacher', 'founder'])"));
  assert.ok(studio.includes('data-auth-pending'));
});

test('founder profile saves sync teacher_languages for canonical access', () => {
  const founder = read('founder.html');
  assert.ok(founder.includes('syncTeacherLanguages'));
  assert.ok(founder.includes("from('teacher_languages')"));
});

test('the teacher workspace reads both teacher_languages identity columns', () => {
  const teacher = read('teacher.html');
  assert.ok(teacher.includes(".or('user_id.eq.' + authData.user.id + ',teacher_id.eq.' + authData.user.id)"));
});

test('student and profile pages tolerate more than one active teacher link', () => {
  const student = read('student.html');
  const profile = read('profile.html');
  assert.ok(student.includes(".eq('status', 'active')"));
  assert.ok(student.includes('.limit(1)'));
  assert.ok(profile.includes(".eq('status', 'active')"));
  assert.ok(profile.includes('.limit(1)'));
  assert.ok(!student.includes(".from('teacher_students')\n          .select('teacher_id')\n          .eq('student_id', userId)\n          .maybeSingle()"));
});
