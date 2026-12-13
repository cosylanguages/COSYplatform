-- A report is a request for a human decision, not a vote.
--
-- The reporter can create one and read their own reports. Only a founder can
-- change the review state, so a reporter cannot mark their own report resolved
-- or rewrite the evidence. Every state change is copied to admin_audit_log.

CREATE TABLE IF NOT EXISTS public.moderation_reports (
  report_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN (
    'harassment',
    'hate_speech',
    'sexual_content',
    'adult_teen_contact',
    'self_harm',
    'threat',
    'doxxing',
    'spam',
    'impersonation',
    'other'
  )),
  target_type TEXT NOT NULL CHECK (target_type IN (
    'profile',
    'lesson',
    'room',
    'message',
    'magazine_comment'
  )),
  target_id TEXT NOT NULL CHECK (char_length(target_id) BETWEEN 1 AND 200),
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 2000),
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  priority TEXT GENERATED ALWAYS AS (
    CASE
      WHEN category IN ('adult_teen_contact', 'self_harm', 'threat') THEN 'urgent'
      ELSE 'normal'
    END
  ) STORED,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'triaged', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolution_note TEXT CHECK (resolution_note IS NULL OR char_length(resolution_note) <= 2000)
);

CREATE INDEX IF NOT EXISTS moderation_reports_status_idx
  ON public.moderation_reports (status, priority, created_at);

CREATE INDEX IF NOT EXISTS moderation_reports_reporter_idx
  ON public.moderation_reports (reporter_id, created_at DESC);

ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reporters create own reports" ON public.moderation_reports;
CREATE POLICY "Reporters create own reports"
  ON public.moderation_reports FOR INSERT TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND status = 'open'
    AND resolved_at IS NULL
    AND resolved_by IS NULL
    AND target_user_id IS DISTINCT FROM auth.uid()
  );

DROP POLICY IF EXISTS "Reporters read own reports" ON public.moderation_reports;
CREATE POLICY "Reporters read own reports"
  ON public.moderation_reports FOR SELECT TO authenticated
  USING (reporter_id = auth.uid());

DROP POLICY IF EXISTS "Founders read all reports" ON public.moderation_reports;
CREATE POLICY "Founders read all reports"
  ON public.moderation_reports FOR SELECT TO authenticated
  USING (public.is_founder());

DROP POLICY IF EXISTS "Founders review reports" ON public.moderation_reports;
CREATE POLICY "Founders review reports"
  ON public.moderation_reports FOR UPDATE TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.moderation_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.moderation_reports TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_moderation_report_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      NEW.reporter_id := auth.uid();
      NEW.status := 'open';
      NEW.acknowledged_at := NULL;
      NEW.resolved_at := NULL;
      NEW.resolved_by := NULL;
      NEW.resolution_note := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_founder() THEN
    RAISE EXCEPTION 'Only a founder can review a report.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IN ('resolved', 'dismissed') AND OLD.status NOT IN ('resolved', 'dismissed') THEN
    NEW.resolved_at := NOW();
    NEW.resolved_by := auth.uid();
  ELSIF NEW.status NOT IN ('resolved', 'dismissed') THEN
    NEW.resolved_at := NULL;
    NEW.resolved_by := NULL;
  END IF;

  IF NEW.status = 'triaged' AND NEW.acknowledged_at IS NULL THEN
    NEW.acknowledged_at := NOW();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS moderation_reports_guard_write ON public.moderation_reports;
CREATE TRIGGER moderation_reports_guard_write
BEFORE INSERT OR UPDATE ON public.moderation_reports
FOR EACH ROW
EXECUTE FUNCTION public.guard_moderation_report_write();

CREATE OR REPLACE FUNCTION public.log_moderation_report_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT;
  v_label TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'moderation_report.created';
  ELSE
    v_action := 'moderation_report.' || NEW.status;
  END IF;

  SELECT COALESCE(reporter.display_name, reporter.id::text)
         || ' reported '
         || COALESCE(target.display_name, NEW.target_id)
  INTO v_label
  FROM public.profiles reporter
  LEFT JOIN public.profiles target ON target.id = NEW.target_user_id
  WHERE reporter.id = NEW.reporter_id;

  INSERT INTO public.admin_audit_log
    (actor_id, action, target_type, target_id, target_label, before_state, after_state)
  VALUES (
    auth.uid(),
    v_action,
    'moderation_report',
    NEW.report_id::text,
    v_label,
    CASE WHEN TG_OP = 'UPDATE' THEN jsonb_build_object('status', OLD.status) ELSE NULL END,
    jsonb_build_object('status', NEW.status, 'category', NEW.category, 'priority', NEW.priority)
  );

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS moderation_reports_log_change ON public.moderation_reports;
CREATE TRIGGER moderation_reports_log_change
AFTER INSERT OR UPDATE ON public.moderation_reports
FOR EACH ROW
EXECUTE FUNCTION public.log_moderation_report_change();
