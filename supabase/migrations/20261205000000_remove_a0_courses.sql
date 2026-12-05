-- A0 is folded into A1 across the curriculum. Remove the legacy A0 course rows
-- and any lesson metadata that still carries an A0 id or CEFR band.
DELETE FROM public.courses
WHERE lower(cefr) = 'a0'
   OR id ~* '(^|-)a0($|-)';

DELETE FROM public.lessons
WHERE lower(cefr) = 'a0'
   OR id ~* '(^|-)a0($|-)'
   OR slug ~* '(^|-)a0($|-)';
