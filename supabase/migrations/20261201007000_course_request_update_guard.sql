-- The request row is student-owned while pending, but only the status should
-- change when a student withdraws it. Without this guard the UPDATE policy
-- lets a student rewrite the note, the course or the reviewer fields at the
-- same time as cancelling.

ALTER TABLE public.course_access_requests
  DROP CONSTRAINT IF EXISTS course_access_requests_pending_unreviewed;

ALTER TABLE public.course_access_requests
  ADD CONSTRAINT course_access_requests_pending_unreviewed
  CHECK (
    status <> 'pending'
    OR (reviewed_at IS NULL AND reviewed_by IS NULL)
  );

CREATE OR REPLACE FUNCTION public.guard_course_access_request_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- The service role and a founder are allowed to write review fields.
  IF auth.uid() IS NULL OR public.is_founder() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.reviewed_at := NULL;
    NEW.reviewed_by := NULL;
    NEW.review_note := NULL;
    RETURN NEW;
  END IF;

  IF OLD.status = 'pending' AND NEW.status = 'cancelled' THEN
    NEW.request_id := OLD.request_id;
    NEW.student_id := OLD.student_id;
    NEW.course_id := OLD.course_id;
    NEW.note := OLD.note;
    NEW.created_at := OLD.created_at;
    NEW.reviewed_at := NULL;
    NEW.reviewed_by := NULL;
    NEW.review_note := NULL;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Students can only withdraw a pending request.'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS course_access_requests_guard_write ON public.course_access_requests;
CREATE TRIGGER course_access_requests_guard_write
BEFORE INSERT OR UPDATE ON public.course_access_requests
FOR EACH ROW
EXECUTE FUNCTION public.guard_course_access_request_write();
