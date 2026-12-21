#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MIGRATIONS = path.join(ROOT, 'supabase', 'migrations');

const REQUIRED_TABLES = [
  'teacher_students',
  'lesson_progress',
  'lesson_submissions',
  'lesson_authors',
  'lesson_notes',
  'cms_page_overrides',
  'session_content',
  'lesson_content',
  'student_lesson_content',
  'enrollments',
  'teacher_course_scopes',
  'teacher_student_enrollments',
  'daily_challenge_completions',
  'classroom_sessions',
  'classroom_homework',
  'classroom_presence',
  'lesson_recaps',
  'homework_assignments',
  'classroom_help_requests',
  'teaching_sessions'
];

const REQUIRED_FUNCTIONS = [
  'has_active_enrollment',
  'list_my_active_enrollments',
  'teacher_can_access_course',
  'teacher_can_view_enrollment',
  'list_my_teaching_products',
  'fill_learning_record_enrollment',
  'sync_lesson_progress',
  'sync_teacher_student_enrollments_for_student',
  'sync_teacher_student_enrollments_for_teacher',
  'start_classroom_session',
  'save_classroom_lesson',
  'join_classroom_session',
  'heartbeat_classroom_session',
  'leave_classroom_session',
  'end_classroom_session',
  'list_live_rooms',
  'list_session_participants',
  'list_my_lesson_recaps',
  'list_my_homework',
  'list_my_learning_path',
  'request_classroom_help',
  'acknowledge_classroom_help',
  'resolve_classroom_help',
  'list_session_help_requests',
  'student_owns_enrollment',
  'list_my_teaching_sessions',
  'next_teaching_session',
  'publish_lesson_draft',
  'get_published_lesson',
  'list_my_scheduled_sessions'
];

const sql = fs.readdirSync(MIGRATIONS)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => fs.readFileSync(path.join(MIGRATIONS, name), 'utf8'))
  .join('\n');

const missing = REQUIRED_TABLES.filter((table) => {
  const pattern = new RegExp(`CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?public\\.${table}\\b`, 'i');
  return !pattern.test(sql);
});

if (missing.length) {
  console.error('Workspace tables are missing from supabase/migrations:');
  for (const table of missing) console.error(`  public.${table}`);
  console.error('\nA fresh environment would fail when the teacher, student or founder page queries them.');
  process.exit(1);
}

const missingFunctions = REQUIRED_FUNCTIONS.filter((fn) => {
  const pattern = new RegExp(`CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${fn}\\b`, 'i');
  return !pattern.test(sql);
});

if (missingFunctions.length) {
  console.error('Workspace functions are missing from supabase/migrations:');
  for (const fn of missingFunctions) console.error(`  public.${fn}`);
  process.exit(1);
}

if (!/INSERT\s+INTO\s+storage\.buckets[\s\S]*?'submissions'/i.test(sql)) {
  console.error('The private submissions storage bucket is not declared in supabase/migrations.');
  process.exit(1);
}

console.log(`Workspace schema baseline defines ${REQUIRED_TABLES.length} tables and the submissions bucket.`);
