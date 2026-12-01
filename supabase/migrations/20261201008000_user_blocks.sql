-- Blocking is a user safety action, not a moderation decision.
--
-- A block is mutual for visibility and future room/message policies: the
-- helper is_blocked_between() answers either direction. The blocker owns the
-- row and can remove it; the blocked person cannot read it, and a founder can
-- read all rows for moderation without being able to edit someone's block.

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT CHECK (reason IS NULL OR char_length(reason) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx
  ON public.user_blocks (blocked_id);

CREATE UNIQUE INDEX IF NOT EXISTS user_blocks_pair_uidx
  ON public.user_blocks (LEAST(blocker_id, blocked_id), GREATEST(blocker_id, blocked_id));

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own blocks" ON public.user_blocks;
CREATE POLICY "Users read own blocks"
  ON public.user_blocks FOR SELECT TO authenticated
  USING (blocker_id = auth.uid());

DROP POLICY IF EXISTS "Users create own blocks" ON public.user_blocks;
CREATE POLICY "Users create own blocks"
  ON public.user_blocks FOR INSERT TO authenticated
  WITH CHECK (blocker_id = auth.uid() AND blocked_id <> auth.uid());

DROP POLICY IF EXISTS "Users delete own blocks" ON public.user_blocks;
CREATE POLICY "Users delete own blocks"
  ON public.user_blocks FOR DELETE TO authenticated
  USING (blocker_id = auth.uid());

DROP POLICY IF EXISTS "Founders read all blocks" ON public.user_blocks;
CREATE POLICY "Founders read all blocks"
  ON public.user_blocks FOR SELECT TO authenticated
  USING (public.is_founder());

REVOKE ALL ON public.user_blocks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;

CREATE OR REPLACE FUNCTION public.is_blocked_between(p_a UUID, p_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks
    WHERE (blocker_id = p_a AND blocked_id = p_b)
       OR (blocker_id = p_b AND blocked_id = p_a)
  );
$$;

REVOKE ALL ON FUNCTION public.is_blocked_between(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.i_blocked_user(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks
    WHERE blocker_id = auth.uid()
      AND blocked_id = p_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.i_blocked_user(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.i_blocked_user(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.log_user_block_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT;
  v_blocker UUID;
  v_blocked UUID;
  v_reason TEXT;
  v_label TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'user_block.created';
    v_blocker := NEW.blocker_id;
    v_blocked := NEW.blocked_id;
    v_reason := NEW.reason;
  ELSE
    v_action := 'user_block.deleted';
    v_blocker := OLD.blocker_id;
    v_blocked := OLD.blocked_id;
    v_reason := OLD.reason;
  END IF;

  SELECT COALESCE(blocker.display_name, blocker.id::text)
         || ' blocked '
         || COALESCE(blocked.display_name, blocked.id::text)
  INTO v_label
  FROM public.profiles blocker
  JOIN public.profiles blocked ON blocked.id = v_blocked
  WHERE blocker.id = v_blocker;

  INSERT INTO public.admin_audit_log
    (actor_id, action, target_type, target_id, target_label, before_state, after_state)
  VALUES (
    auth.uid(),
    v_action,
    'user_block',
    v_blocker::text || ':' || v_blocked::text,
    v_label,
    CASE WHEN TG_OP = 'DELETE' THEN jsonb_build_object('reason', v_reason) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' THEN jsonb_build_object('reason', v_reason) ELSE NULL END
  );

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS user_blocks_log_change ON public.user_blocks;
CREATE TRIGGER user_blocks_log_change
AFTER INSERT OR DELETE ON public.user_blocks
FOR EACH ROW
EXECUTE FUNCTION public.log_user_block_change();
