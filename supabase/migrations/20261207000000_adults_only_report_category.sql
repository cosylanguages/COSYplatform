-- The platform is adults-only, so the report category that described
-- adult-to-teen contact no longer applies. The same conduct is now reported as
-- a boundary violation: unwanted sexual or romantic attention, or inappropriate
-- contact. The value stays urgent.
--
-- `priority` is a GENERATED STORED column derived from `category`, so it has to
-- be dropped and re-added when the category set changes.

DROP INDEX IF EXISTS public.moderation_reports_status_idx;

ALTER TABLE public.moderation_reports
  DROP COLUMN IF EXISTS priority;

UPDATE public.moderation_reports
   SET category = 'boundary_violation'
 WHERE category = 'adult_teen_contact';

ALTER TABLE public.moderation_reports
  DROP CONSTRAINT IF EXISTS moderation_reports_category_check;

ALTER TABLE public.moderation_reports
  ADD CONSTRAINT moderation_reports_category_check CHECK (category IN (
    'harassment',
    'hate_speech',
    'sexual_content',
    'boundary_violation',
    'self_harm',
    'threat',
    'doxxing',
    'spam',
    'impersonation',
    'other'
  ));

ALTER TABLE public.moderation_reports
  ADD COLUMN priority TEXT GENERATED ALWAYS AS (
    CASE
      WHEN category IN ('boundary_violation', 'self_harm', 'threat') THEN 'urgent'
      ELSE 'normal'
    END
  ) STORED;

CREATE INDEX IF NOT EXISTS moderation_reports_status_idx
  ON public.moderation_reports (status, priority, created_at);

COMMENT ON COLUMN public.moderation_reports.category IS
  'boundary_violation replaces the former adult_teen_contact category.';
