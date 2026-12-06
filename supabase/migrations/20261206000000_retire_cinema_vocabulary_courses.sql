-- Cinema and vocabulary are not teacher-led course families. Cinema remains a
-- COSYevents format and vocabulary remains a practice/manual track, so remove
-- their catalog rows and let the course foreign keys cascade.
DELETE FROM public.courses
WHERE lower(course_type) IN ('cinema', 'vocabulary')
   OR id ~* '^(cinema|vocabulary)-';
