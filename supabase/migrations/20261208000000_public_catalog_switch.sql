-- Make `courses.is_public_preview` usable by the catalog page.
--
-- The catalog is a static manifest, so the page cannot tell which courses the
-- founder has taken out of the public preview: row level security hides those
-- rows from anon entirely. This function returns the ids only, which the
-- manifest already lists, so nothing new leaves the database.

CREATE OR REPLACE FUNCTION public.hidden_course_ids()
RETURNS TABLE (course_id TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.id
  FROM public.courses c
  WHERE c.is_public_preview = false
  ORDER BY c.id;
$$;

REVOKE ALL ON FUNCTION public.hidden_course_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hidden_course_ids() TO anon, authenticated;

-- Anonymous visitors never read answers. The grant was dead weight because RLS
-- already returned no rows, but it should not exist.
REVOKE SELECT ON public.lesson_answers FROM anon;

COMMENT ON FUNCTION public.hidden_course_ids() IS
  'Course ids the founder has removed from the public preview. Used by the catalog page to hide them from visitors.';
