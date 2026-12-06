#!/usr/bin/env node

/**
 * Verify that the live catalog matches the visible manifest and roadmap ingest.
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Read-only.
 */

const fs = require('fs');
const path = require('path');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  process.exit(1);
}

const restBase = SUPABASE_URL.replace(/\/+$/, '').replace(/\/rest\/v1$/, '');

function getVisibleManifestIds() {
  const manifestPath = path.join(__dirname, '../shared/js/auth-guard.js');
  const source = fs.readFileSync(manifestPath, 'utf8');
  const start = source.indexOf('window.CosyAuth.FULL_MANIFEST = [');
  const end = source.indexOf('\n];', start);
  if (start === -1 || end === -1) {
    throw new Error(`Could not read FULL_MANIFEST from ${manifestPath}`);
  }
  const entries = JSON.parse(source.slice(source.indexOf('[', start), end + 2));
  return entries.filter(entry => entry.status !== 'not_yet_available').map(entry => entry.id);
}

async function request(table, query = '') {
  const response = await fetch(`${restBase}/rest/v1/${table}?${query}`, {
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Prefer': 'count=exact'
    }
  });
  if (!response.ok) {
    throw new Error(`${table} query failed: ${response.status} ${await response.text()}`);
  }
  return response;
}

async function count(table, filter = '') {
  const response = await request(table, `select=*&limit=1${filter}`);
  const range = response.headers.get('content-range') || '';
  return Number(range.split('/')[1] || 0);
}

async function rows(table, query) {
  const response = await request(table, query);
  return response.json();
}

async function main() {
  const liveIds = getVisibleManifestIds();
  const liveSet = new Set(liveIds);

  const courses = await rows('courses', 'select=id,cefr,total_lessons&limit=1000');
  const courseIds = new Set(courses.map(course => course.id));
  const missingCourses = liveIds.filter(id => !courseIds.has(id));
  const emptyCourses = courses.filter(course => liveSet.has(course.id) && !(Number(course.total_lessons) > 0));
  const extraCourses = [];
  for (const course of courses.filter(item => !liveSet.has(item.id))) {
    const encoded = encodeURIComponent(course.id);
    extraCourses.push({
      id: course.id,
      total_lessons: course.total_lessons,
      placements: await count('course_lessons', `&course_id=eq.${encoded}`),
      grants: await count('access_grants', `&or=(course_id.eq.${encoded},course.eq.${encoded})`)
    });
  }
  const a0Courses = await count('courses', '&or=(cefr.eq.a0,id.ilike.*a0*)');
  const a0Lessons = await count('lessons', '&or=(cefr.eq.a0,id.ilike.*a0*)');
  const a0Placements = await count('course_lessons', '&or=(course_id.ilike.*a0*,lesson_id.ilike.*a0*)');
  const a0StudentBodies = await count('lesson_student_content', '&lesson_id=ilike.*a0*');

  const missingPlacements = [];
  for (const id of liveIds) {
    const placements = await rows('course_lessons', `select=course_id&course_id=eq.${encodeURIComponent(id)}&limit=1`);
    if (placements.length === 0) missingPlacements.push(id);
  }

  const summary = {
    liveManifestCourses: liveIds.length,
    courses: await count('courses'),
    lessons: await count('lessons'),
    courseLessons: await count('course_lessons'),
    lessonStudentContent: await count('lesson_student_content'),
    lessonContent: await count('lesson_content'),
    studentLessonContent: await count('student_lesson_content'),
    missingCourses: missingCourses.length,
    emptyCourses: emptyCourses.length,
    missingPlacements: missingPlacements.length,
    extraCourses,
    a0Courses,
    a0Lessons,
    a0Placements,
    a0StudentBodies
  };

  console.log(JSON.stringify(summary, null, 2));

  const failures = [];
  if (missingCourses.length) failures.push(`missing courses: ${missingCourses.join(', ')}`);
  if (emptyCourses.length) failures.push(`courses with total_lessons=0: ${emptyCourses.map(c => c.id).join(', ')}`);
  if (missingPlacements.length) failures.push(`courses without placements: ${missingPlacements.join(', ')}`);
  if (a0Courses || a0Lessons || a0Placements || a0StudentBodies) failures.push('A0 rows remain');

  if (failures.length) {
    console.error(`Catalog verification failed:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }

  console.log('Catalog verification passed.');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
