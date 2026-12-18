-- Work that was graded, and recaps that were written, before the migrations ran. The
-- migrations have to repair this history, not only handle what happens next.
\set ON_ERROR_STOP on

INSERT INTO public.profiles (id, display_name, role) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Student', 'student'),
  ('22222222-2222-4222-8222-222222222222', 'Teacher', 'teacher');

INSERT INTO public.courses (id, title) VALUES ('general-it-b1', 'Italian B1');

-- Graded last week, and the student's homework row never heard about it.
INSERT INTO public.lesson_submissions
  (id, student_id, lesson_id, field_key, status, feedback, reviewed_by, reviewed_at)
VALUES
  ('bbbbbbbb-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'lessons/it-b1/3.json', 'homework:writing', 'reviewed',
   'Ottimo uso del passato prossimo.', '22222222-2222-4222-8222-222222222222',
   NOW() - INTERVAL '7 days');

INSERT INTO public.homework_assignments
  (homework_id, student_id, teacher_id, course_id, lesson_id, title, status)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/3.json',
   'Riscrivi la storia', 'submitted');

-- A recap already written for that same lesson, with no link to the homework.
INSERT INTO public.lesson_recaps
  (recap_id, student_id, teacher_id, course_id, lesson_id, lesson_title, covered)
VALUES
  ('cccccccc-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/3.json',
   'Raccontare un episodio', '["passato prossimo"]'::jsonb);
