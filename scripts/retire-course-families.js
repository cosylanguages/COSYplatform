#!/usr/bin/env node
/**
 * Remove retired course families from the live catalog.
 *
 * Cinema is an event format and vocabulary is a practice track, so neither is
 * a teacher-led course. Refuse to delete a row that still has learner or
 * teacher data attached; those need a migration decision, not a silent cascade.
 */

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const restBase = (SUPABASE_URL || '').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const RETIRED_TYPES = ['cinema', 'vocabulary'];
const GUARD_TABLES = [
  'enrollments',
  'access_grants',
  'course_access_requests',
  'teacher_course_scopes',
  'lesson_recaps',
  'homework_assignments',
  'lesson_answers',
  'lesson_progress',
  'lesson_submissions'
];

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  process.exit(1);
}

async function rest(path, options = {}) {
  const response = await fetch(`${restBase}${path}`, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers
    }
  });
  if (!response.ok) {
    throw new Error(`${options.method || 'GET'} ${path} failed: ${response.status} ${await response.text()}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function main() {
  const typeFilter = RETIRED_TYPES.map(type => `course_type.eq.${type}`).join(',');
  const courses = await rest(`/rest/v1/courses?select=id,course_type&or=(${typeFilter})`);
  if (!courses.length) {
    console.log('No cinema or vocabulary course rows found.');
    return;
  }

  const ids = courses.map(course => course.id);
  const idFilter = `in.(${ids.join(',')})`;
  const blocked = [];
  for (const table of GUARD_TABLES) {
    try {
      const query = table === 'access_grants'
        ? `select=course_id,course&or=(course_id.${idFilter},course.${idFilter})&limit=1`
        : `select=course_id&course_id=${idFilter}&limit=1`;
      const rows = await rest(`/rest/v1/${table}?${query}`);
      if (rows.length) blocked.push(`${table}:${rows[0].course_id || rows[0].course}`);
    } catch (error) {
      if (!/PGRST205/.test(error.message)) throw error;
      console.warn(`Guard table ${table} is not deployed; skipping it.`);
    }
  }
  if (blocked.length) {
    console.error(`Refusing to retire referenced courses: ${blocked.join(', ')}`);
    process.exit(1);
  }

  await rest(`/rest/v1/courses?id=${idFilter}`, {
    method: 'DELETE',
    headers: { Prefer: 'return=minimal' }
  });
  console.log(`Retired ${ids.length} course rows: ${ids.join(', ')}`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
