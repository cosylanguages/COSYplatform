-- Founder-managed course access.
--
-- access_grants is the authoritative student entitlement table, but the founder
-- portal had no write path for it. Add the audit column, the lookup index and
-- the table privileges the authenticated founder needs to create and revoke a
-- grant. RLS still restricts every write to public.is_founder().

ALTER TABLE public.access_grants
  ADD COLUMN IF NOT EXISTS granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS access_grants_student_course_idx
  ON public.access_grants (COALESCE(student_id, user_id), course_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.access_grants TO authenticated;
