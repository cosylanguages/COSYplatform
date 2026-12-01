-- Students can ask for a course; a founder reviews the request.
--
-- The request is deliberately separate from access_grants. A pending request
-- is not an entitlement, and an approved request leaves a record even after
-- the grant is later revoked.

CREATE TABLE IF NOT EXISTS public.course_access_requests (
  request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 500),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_note TEXT CHECK (review_note IS NULL OR char_length(review_note) <= 500)
);

CREATE UNIQUE INDEX IF NOT EXISTS course_access_requests_one_pending_idx
  ON public.course_access_requests (student_id, course_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS course_access_requests_status_idx
  ON public.course_access_requests (status, created_at);

ALTER TABLE public.course_access_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students create own course access requests" ON public.course_access_requests;
CREATE POLICY "Students create own course access requests"
  ON public.course_access_requests FOR INSERT TO authenticated
  WITH CHECK (
    public.is_student()
    AND student_id = auth.uid()
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "Students read own course access requests" ON public.course_access_requests;
CREATE POLICY "Students read own course access requests"
  ON public.course_access_requests FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students cancel own pending requests" ON public.course_access_requests;
CREATE POLICY "Students cancel own pending requests"
  ON public.course_access_requests FOR UPDATE TO authenticated
  USING (student_id = auth.uid() AND status = 'pending')
  WITH CHECK (student_id = auth.uid() AND status = 'cancelled');

DROP POLICY IF EXISTS "Founder full access on course access requests" ON public.course_access_requests;
CREATE POLICY "Founder full access on course access requests"
  ON public.course_access_requests FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.course_access_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.course_access_requests TO authenticated;

-- Approval stamps the reviewer, not the browser, and closes the request in
-- the same transaction that writes the grant.
CREATE OR REPLACE FUNCTION public.stamp_course_access_request_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('approved', 'declined') AND OLD.status = 'pending' THEN
    NEW.reviewed_at := NOW();
    NEW.reviewed_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS course_access_requests_stamp_review ON public.course_access_requests;
CREATE TRIGGER course_access_requests_stamp_review
BEFORE UPDATE ON public.course_access_requests
FOR EACH ROW
EXECUTE FUNCTION public.stamp_course_access_request_review();

CREATE OR REPLACE FUNCTION public.approve_course_access_request(
  p_request_id UUID,
  p_valid_until DATE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_request public.course_access_requests%ROWTYPE;
  v_grant_id UUID;
BEGIN
  IF v_uid IS NULL OR NOT public.is_founder() THEN
    RAISE EXCEPTION 'Only a founder can approve course access requests.' USING ERRCODE = '42501';
  END IF;
  IF p_valid_until IS NOT NULL AND p_valid_until < CURRENT_DATE THEN
    RAISE EXCEPTION 'The access window cannot end in the past.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_request
  FROM public.course_access_requests
  WHERE request_id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course access request not found.' USING ERRCODE = 'P0002';
  END IF;
  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Only a pending request can be approved.' USING ERRCODE = '22023';
  END IF;

  SELECT grant_id INTO v_grant_id
  FROM public.access_grants
  WHERE (user_id = v_request.student_id OR student_id = v_request.student_id)
    AND (course_id = v_request.course_id OR course = v_request.course_id)
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_grant_id IS NULL THEN
    INSERT INTO public.access_grants
      (user_id, student_id, course_id, course, valid_from, valid_until, granted_by)
    VALUES
      (v_request.student_id, v_request.student_id, v_request.course_id, v_request.course_id,
       CURRENT_DATE, p_valid_until, v_uid)
    RETURNING grant_id INTO v_grant_id;
  ELSE
    UPDATE public.access_grants
    SET valid_from = CURRENT_DATE,
        valid_until = p_valid_until,
        expires_at = NULL,
        revoked_at = NULL,
        revoked_by = NULL,
        revoke_reason = NULL
    WHERE grant_id = v_grant_id;
  END IF;

  UPDATE public.course_access_requests
  SET status = 'approved'
  WHERE request_id = p_request_id;

  RETURN v_grant_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_course_access_request(UUID, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_course_access_request(UUID, DATE) TO authenticated;

CREATE OR REPLACE FUNCTION public.decline_course_access_request(
  p_request_id UUID,
  p_review_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.is_founder() THEN
    RAISE EXCEPTION 'Only a founder can decline course access requests.' USING ERRCODE = '42501';
  END IF;

  UPDATE public.course_access_requests
  SET status = 'declined',
      review_note = left(p_review_note, 500)
  WHERE request_id = p_request_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only a pending request can be declined.' USING ERRCODE = '22023';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.decline_course_access_request(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decline_course_access_request(UUID, TEXT) TO authenticated;
