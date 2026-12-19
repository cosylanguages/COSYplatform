'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const requested = fs.readFileSync(path.join(ROOT, 'supabase/migrations/001_classroom_tables.sql'), 'utf8');
const canonical = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/20261215000000_classroom_tables.sql'),
  'utf8'
);

test('001_classroom_tables.sql declares the requested classroom tables and RLS', () => {
  assert.match(requested, /CREATE TABLE IF NOT EXISTS public\.classroom_sessions/i);
  assert.match(requested, /CREATE TABLE IF NOT EXISTS public\.classroom_homework/i);
  assert.match(requested, /saved_words JSONB/i);
  assert.match(requested, /slide_ids JSONB/i);
  assert.match(requested, /ENABLE ROW LEVEL SECURITY/i);
  assert.match(requested, /CREATE POLICY/i);
});

test('the canonical migration adds the RPC, foreign keys and student/teacher policies', () => {
  assert.match(canonical, /CREATE OR REPLACE FUNCTION public\.save_classroom_lesson/i);
  assert.match(canonical, /classroom_homework_student_id_fkey/i);
  assert.match(canonical, /Teachers read assigned classroom homework/i);
  assert.match(canonical, /protect_classroom_homework_update/i);
});
