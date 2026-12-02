-- Keep teacher roster links in step with grant, enrollment and scope changes.
--
-- The 20261202001000 migration backfilled teacher_student_enrollments once.
-- Without these triggers a student enrolled after the backfill would never
-- appear on the teacher's roster, and revoking a grant would leave a live link.

CREATE OR REPLACE FUNCTION public.sync_teacher_student_enrollments_for_student(p_student_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_student_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id, status)
  SELECT ts.teacher_id, e.enrollment_id, 'active'
  FROM public.teacher_students ts
  JOIN public.enrollments e ON e.student_id = ts.student_id
  WHERE ts.student_id = p_student_id
    AND ts.status = 'active'
    AND e.status = 'active'
    AND e.valid_from <= CURRENT_DATE
    AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
    AND (e.expires_at IS NULL OR e.expires_at > NOW())
    AND public.teacher_can_access_course(e.course_id, ts.teacher_id)
  ON CONFLICT (teacher_id, enrollment_id) DO UPDATE
  SET status = 'active',
      updated_at = NOW();

  UPDATE public.teacher_student_enrollments tse
  SET status = 'ended',
      updated_at = NOW()
  FROM public.enrollments e
  WHERE tse.enrollment_id = e.enrollment_id
    AND e.student_id = p_student_id
    AND tse.status = 'active'
    AND NOT (
      e.status = 'active'
      AND e.valid_from <= CURRENT_DATE
      AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
      AND (e.expires_at IS NULL OR e.expires_at > NOW())
      AND public.teacher_can_access_course(e.course_id, tse.teacher_id)
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_teacher_student_enrollments_for_teacher(p_teacher_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_teacher_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id, status)
  SELECT ts.teacher_id, e.enrollment_id, 'active'
  FROM public.teacher_students ts
  JOIN public.enrollments e ON e.student_id = ts.student_id
  WHERE ts.teacher_id = p_teacher_id
    AND ts.status = 'active'
    AND e.status = 'active'
    AND e.valid_from <= CURRENT_DATE
    AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
    AND (e.expires_at IS NULL OR e.expires_at > NOW())
    AND public.teacher_can_access_course(e.course_id, ts.teacher_id)
  ON CONFLICT (teacher_id, enrollment_id) DO UPDATE
  SET status = 'active',
      updated_at = NOW();

  UPDATE public.teacher_student_enrollments tse
  SET status = 'ended',
      updated_at = NOW()
  WHERE tse.teacher_id = p_teacher_id
    AND tse.status = 'active'
    AND NOT EXISTS (
      SELECT 1
      FROM public.enrollments e
      JOIN public.teacher_students ts
        ON ts.student_id = e.student_id
       AND ts.teacher_id = p_teacher_id
       AND ts.status = 'active'
      WHERE e.enrollment_id = tse.enrollment_id
        AND e.status = 'active'
        AND e.valid_from <= CURRENT_DATE
        AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
        AND (e.expires_at IS NULL OR e.expires_at > NOW())
        AND public.teacher_can_access_course(e.course_id, p_teacher_id)
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_sync_teacher_student_enrollments_from_enrollment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.sync_teacher_student_enrollments_for_student(OLD.student_id);
    RETURN OLD;
  END IF;

  PERFORM public.sync_teacher_student_enrollments_for_student(NEW.student_id);
  IF TG_OP = 'UPDATE' AND OLD.student_id IS DISTINCT FROM NEW.student_id THEN
    PERFORM public.sync_teacher_student_enrollments_for_student(OLD.student_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_sync_teacher_student_enrollments_from_link()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.sync_teacher_student_enrollments_for_teacher(OLD.teacher_id);
    RETURN OLD;
  END IF;

  PERFORM public.sync_teacher_student_enrollments_for_teacher(NEW.teacher_id);
  IF TG_OP = 'UPDATE' AND OLD.teacher_id IS DISTINCT FROM NEW.teacher_id THEN
    PERFORM public.sync_teacher_student_enrollments_for_teacher(OLD.teacher_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_sync_teacher_student_enrollments_from_scope()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.sync_teacher_student_enrollments_for_teacher(OLD.teacher_id);
    RETURN OLD;
  END IF;
  PERFORM public.sync_teacher_student_enrollments_for_teacher(NEW.teacher_id);
  RETURN NEW;
END;
$$;

-- Reconcile rows created between the one-time backfill in 20261202001000 and
-- this migration, then let the triggers keep them current.
DO $$
DECLARE
  v_teacher UUID;
BEGIN
  FOR v_teacher IN
    SELECT DISTINCT teacher_id FROM public.teacher_students
  LOOP
    PERFORM public.sync_teacher_student_enrollments_for_teacher(v_teacher);
  END LOOP;
END;
$$;

DROP TRIGGER IF EXISTS enrollments_sync_teacher_links ON public.enrollments;
CREATE TRIGGER enrollments_sync_teacher_links
AFTER INSERT OR UPDATE OF student_id, course_id, status, valid_from, valid_until, expires_at
ON public.enrollments
FOR EACH ROW
EXECUTE FUNCTION public.trg_sync_teacher_student_enrollments_from_enrollment();

DROP TRIGGER IF EXISTS teacher_students_sync_teacher_links ON public.teacher_students;
CREATE TRIGGER teacher_students_sync_teacher_links
AFTER INSERT OR UPDATE OF teacher_id, student_id, status
ON public.teacher_students
FOR EACH ROW
EXECUTE FUNCTION public.trg_sync_teacher_student_enrollments_from_link();

DROP TRIGGER IF EXISTS teacher_course_scopes_sync_teacher_links ON public.teacher_course_scopes;
CREATE TRIGGER teacher_course_scopes_sync_teacher_links
AFTER INSERT OR UPDATE OR DELETE
ON public.teacher_course_scopes
FOR EACH ROW
EXECUTE FUNCTION public.trg_sync_teacher_student_enrollments_from_scope();
