-- A founder action that changes access should leave a record.
--
-- access_grants already carries granted_by/revoked_by. Profiles and
-- teacher_students did not, so a role or language change had no history. The
-- log is append-only for the browser: triggers write it, founders read it.

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_label TEXT,
  before_state JSONB,
  after_state JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_audit_log_created_idx
  ON public.admin_audit_log (created_at DESC);

CREATE INDEX IF NOT EXISTS admin_audit_log_target_idx
  ON public.admin_audit_log (target_type, target_id);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Founders read admin audit log" ON public.admin_audit_log;
CREATE POLICY "Founders read admin audit log"
  ON public.admin_audit_log FOR SELECT TO authenticated
  USING (public.is_founder());

REVOKE ALL ON public.admin_audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_audit_log TO authenticated;

CREATE OR REPLACE FUNCTION public.log_profile_access_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS NOT DISTINCT FROM OLD.role
     AND NEW.language_access IS NOT DISTINCT FROM OLD.language_access
     AND NEW.course_level IS NOT DISTINCT FROM OLD.course_level
     AND NEW.hosted_sessions IS NOT DISTINCT FROM OLD.hosted_sessions THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.admin_audit_log
    (actor_id, action, target_type, target_id, target_label, before_state, after_state)
  VALUES (
    auth.uid(),
    'profile.access_changed',
    'profile',
    NEW.id::text,
    COALESCE(NEW.display_name, NEW.id::text),
    jsonb_build_object(
      'role', OLD.role,
      'language_access', OLD.language_access,
      'course_level', OLD.course_level,
      'hosted_sessions', OLD.hosted_sessions
    ),
    jsonb_build_object(
      'role', NEW.role,
      'language_access', NEW.language_access,
      'course_level', NEW.course_level,
      'hosted_sessions', NEW.hosted_sessions
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_log_access_change ON public.profiles;
CREATE TRIGGER profiles_log_access_change
AFTER UPDATE OF role, language_access, course_level, hosted_sessions ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.log_profile_access_change();

CREATE OR REPLACE FUNCTION public.log_teacher_link_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT;
  v_teacher_id UUID;
  v_student_id UUID;
  v_before JSONB;
  v_after JSONB;
  v_label TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'teacher_link.created';
    v_teacher_id := NEW.teacher_id;
    v_student_id := NEW.student_id;
    v_after := jsonb_build_object(
      'teacher_id', NEW.teacher_id,
      'student_id', NEW.student_id,
      'status', NEW.status
    );
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'teacher_link.deleted';
    v_teacher_id := OLD.teacher_id;
    v_student_id := OLD.student_id;
    v_before := jsonb_build_object(
      'teacher_id', OLD.teacher_id,
      'student_id', OLD.student_id,
      'status', OLD.status
    );
  ELSE
    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
      RETURN NEW;
    END IF;
    v_action := 'teacher_link.status_changed';
    v_teacher_id := NEW.teacher_id;
    v_student_id := NEW.student_id;
    v_before := jsonb_build_object(
      'teacher_id', OLD.teacher_id,
      'student_id', OLD.student_id,
      'status', OLD.status
    );
    v_after := jsonb_build_object(
      'teacher_id', NEW.teacher_id,
      'student_id', NEW.student_id,
      'status', NEW.status
    );
  END IF;

  SELECT COALESCE(student.display_name, student.id::text)
         || ' with '
         || COALESCE(teacher.display_name, teacher.id::text)
  INTO v_label
  FROM public.profiles student
  JOIN public.profiles teacher ON teacher.id = v_teacher_id
  WHERE student.id = v_student_id;

  INSERT INTO public.admin_audit_log
    (actor_id, action, target_type, target_id, target_label, before_state, after_state)
  VALUES (
    auth.uid(),
    v_action,
    'teacher_link',
    v_teacher_id::text || ':' || v_student_id::text,
    v_label,
    v_before,
    v_after
  );

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS teacher_students_log_change ON public.teacher_students;
CREATE TRIGGER teacher_students_log_change
AFTER INSERT OR UPDATE OR DELETE ON public.teacher_students
FOR EACH ROW
EXECUTE FUNCTION public.log_teacher_link_change();
