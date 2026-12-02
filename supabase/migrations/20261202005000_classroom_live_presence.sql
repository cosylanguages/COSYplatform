-- Live classroom sessions and presence.
--
-- The classroom page already opens a PeerJS room and a Jitsi call. Neither
-- leaves a server-side record, so the founder portal cannot answer "who is
-- live right now?" or "how many learners are in this room?". This migration
-- adds the durable session and presence rows plus the RPCs the classroom will
-- call on join, heartbeat and leave.
--
-- Presence is a heartbeat model: a row is active while last_seen_at is recent.
-- list_live_rooms() ignores sessions whose last heartbeat is older than ten
-- minutes, so a crashed tab does not appear on the live floor forever.

CREATE TABLE IF NOT EXISTS public.classroom_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  lesson_id TEXT,
  lesson_title TEXT,
  provider TEXT NOT NULL DEFAULT 'jitsi',
  status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'ended')),
  max_participants SMALLINT NOT NULL DEFAULT 10 CHECK (max_participants > 0 AND max_participants <= 100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS lesson_title TEXT;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT 'jitsi';
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'live';
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS max_participants SMALLINT DEFAULT 10;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS last_heartbeat_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS classroom_sessions_room_status_idx
  ON public.classroom_sessions (room_id, status);
CREATE INDEX IF NOT EXISTS classroom_sessions_host_idx
  ON public.classroom_sessions (host_id, started_at DESC);
CREATE INDEX IF NOT EXISTS classroom_sessions_live_idx
  ON public.classroom_sessions (last_heartbeat_at DESC)
  WHERE status = 'live';
CREATE UNIQUE INDEX IF NOT EXISTS classroom_sessions_live_room_uidx
  ON public.classroom_sessions (room_id)
  WHERE status = 'live';

CREATE TABLE IF NOT EXISTS public.classroom_presence (
  presence_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.classroom_sessions(session_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('teacher', 'student', 'founder', 'observer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'left', 'removed')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, user_id)
);

ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'student';
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS left_at TIMESTAMPTZ;
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_presence ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS classroom_presence_session_status_idx
  ON public.classroom_presence (session_id, status);
CREATE INDEX IF NOT EXISTS classroom_presence_user_idx
  ON public.classroom_presence (user_id, last_seen_at DESC);

CREATE OR REPLACE FUNCTION public.touch_classroom_session()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_classroom_session ON public.classroom_sessions;
CREATE TRIGGER touch_classroom_session
  BEFORE UPDATE ON public.classroom_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_classroom_session();

CREATE OR REPLACE FUNCTION public.touch_classroom_presence()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_classroom_presence ON public.classroom_presence;
CREATE TRIGGER touch_classroom_presence
  BEFORE UPDATE ON public.classroom_presence
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_classroom_presence();

-- SECURITY DEFINER so a policy can ask about a session without recursing
-- through the classroom_sessions or classroom_presence RLS.
CREATE OR REPLACE FUNCTION public.is_classroom_session_host(
  p_session_id UUID,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.classroom_sessions
    WHERE session_id = p_session_id
      AND host_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_classroom_session_participant(
  p_session_id UUID,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.classroom_presence
    WHERE session_id = p_session_id
      AND user_id = p_user_id
      AND status = 'active'
      AND last_seen_at > NOW() - INTERVAL '2 minutes'
  );
$$;

CREATE OR REPLACE FUNCTION public.start_classroom_session(
  p_room_id TEXT,
  p_course_id TEXT DEFAULT NULL,
  p_lesson_id TEXT DEFAULT NULL,
  p_lesson_title TEXT DEFAULT NULL,
  p_provider TEXT DEFAULT 'jitsi',
  p_max_participants INT DEFAULT 10
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session UUID;
  v_host UUID;
  v_max SMALLINT;
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF NOT (public.is_teacher() OR public.is_founder()) THEN
    RAISE EXCEPTION 'Only a teacher or founder may host a classroom' USING ERRCODE = '42501';
  END IF;
  IF p_room_id IS NULL OR btrim(p_room_id) = '' THEN
    RAISE EXCEPTION 'room_id is required' USING ERRCODE = '22023';
  END IF;

  v_role := CASE WHEN public.is_founder() THEN 'founder' ELSE 'teacher' END;
  v_max := GREATEST(1, LEAST(COALESCE(p_max_participants, 10), 100))::SMALLINT;

  SELECT session_id, host_id
    INTO v_session, v_host
  FROM public.classroom_sessions
  WHERE room_id = p_room_id
    AND status = 'live'
  ORDER BY started_at DESC
  LIMIT 1;

  IF v_session IS NULL THEN
    INSERT INTO public.classroom_sessions (
      room_id, host_id, course_id, lesson_id, lesson_title, provider, max_participants
    )
    VALUES (
      p_room_id, auth.uid(), p_course_id, p_lesson_id, p_lesson_title,
      COALESCE(NULLIF(p_provider, ''), 'jitsi'), v_max
    )
    RETURNING session_id INTO v_session;
  ELSE
    IF v_host IS DISTINCT FROM auth.uid() AND NOT public.is_founder() THEN
      RAISE EXCEPTION 'This room is already hosted by another teacher' USING ERRCODE = '42501';
    END IF;
    UPDATE public.classroom_sessions
    SET host_id = auth.uid(),
        course_id = COALESCE(p_course_id, course_id),
        lesson_id = COALESCE(p_lesson_id, lesson_id),
        lesson_title = COALESCE(p_lesson_title, lesson_title),
        provider = COALESCE(NULLIF(p_provider, ''), provider),
        max_participants = v_max,
        last_heartbeat_at = NOW()
    WHERE session_id = v_session;
  END IF;

  INSERT INTO public.classroom_presence (session_id, user_id, role, status)
  VALUES (v_session, auth.uid(), v_role, 'active')
  ON CONFLICT (session_id, user_id) DO UPDATE
  SET role = EXCLUDED.role,
      status = 'active',
      left_at = NULL,
      last_seen_at = NOW();

  RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_classroom_session(
  p_room_id TEXT,
  p_role TEXT DEFAULT 'student'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session UUID;
  v_max SMALLINT;
  v_count INT;
  v_role TEXT;
  v_already BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF p_room_id IS NULL OR btrim(p_room_id) = '' THEN
    RAISE EXCEPTION 'room_id is required' USING ERRCODE = '22023';
  END IF;

  SELECT session_id, max_participants
    INTO v_session, v_max
  FROM public.classroom_sessions
  WHERE room_id = p_room_id
    AND status = 'live'
  ORDER BY started_at DESC
  LIMIT 1;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'No live classroom session for this room' USING ERRCODE = 'P0001';
  END IF;

  v_already := public.is_classroom_session_participant(v_session);
  IF NOT v_already THEN
    SELECT COUNT(*) INTO v_count
    FROM public.classroom_presence
    WHERE session_id = v_session
      AND status = 'active';
    IF v_count >= v_max THEN
      RAISE EXCEPTION 'This classroom is full' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF public.is_founder() THEN
    v_role := 'founder';
  ELSIF public.is_teacher() THEN
    v_role := 'teacher';
  ELSE
    v_role := CASE WHEN lower(COALESCE(p_role, 'student')) = 'observer' THEN 'observer' ELSE 'student' END;
  END IF;

  INSERT INTO public.classroom_presence (session_id, user_id, role, status)
  VALUES (v_session, auth.uid(), v_role, 'active')
  ON CONFLICT (session_id, user_id) DO UPDATE
  SET role = EXCLUDED.role,
      status = 'active',
      left_at = NULL,
      last_seen_at = NOW();

  RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION public.heartbeat_classroom_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  UPDATE public.classroom_presence
  SET status = 'active',
      left_at = NULL,
      last_seen_at = NOW()
  WHERE session_id = p_session_id
    AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not a participant in this classroom' USING ERRCODE = '42501';
  END IF;

  UPDATE public.classroom_sessions
  SET last_heartbeat_at = NOW()
  WHERE session_id = p_session_id
    AND status = 'live';
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_classroom_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  UPDATE public.classroom_presence
  SET status = 'left',
      left_at = COALESCE(left_at, NOW()),
      last_seen_at = NOW()
  WHERE session_id = p_session_id
    AND user_id = auth.uid();

  IF public.is_classroom_session_host(p_session_id) THEN
    UPDATE public.classroom_sessions
    SET status = 'ended',
        ended_at = COALESCE(ended_at, NOW())
    WHERE session_id = p_session_id
      AND host_id = auth.uid();

    UPDATE public.classroom_presence
    SET status = 'left',
        left_at = COALESCE(left_at, NOW())
    WHERE session_id = p_session_id
      AND status = 'active';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.end_classroom_session(p_session_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_founder() OR public.is_classroom_session_host(p_session_id)) THEN
    RAISE EXCEPTION 'Only the host or a founder may end this classroom' USING ERRCODE = '42501';
  END IF;

  UPDATE public.classroom_sessions
  SET status = 'ended',
      ended_at = COALESCE(ended_at, NOW())
  WHERE session_id = p_session_id;

  UPDATE public.classroom_presence
  SET status = 'left',
      left_at = COALESCE(left_at, NOW())
  WHERE session_id = p_session_id
    AND status = 'active';
END;
$$;

CREATE OR REPLACE FUNCTION public.list_live_rooms()
RETURNS TABLE (
  session_id UUID,
  room_id TEXT,
  host_id UUID,
  host_name TEXT,
  course_id TEXT,
  course_title TEXT,
  language TEXT,
  cefr TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  provider TEXT,
  started_at TIMESTAMPTZ,
  last_heartbeat_at TIMESTAMPTZ,
  participant_count INT,
  teacher_count INT,
  student_count INT,
  observer_count INT,
  max_participants SMALLINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cs.session_id,
    cs.room_id,
    cs.host_id,
    p.display_name AS host_name,
    cs.course_id,
    COALESCE(c.title, cs.course_id) AS course_title,
    c.language,
    c.cefr,
    cs.lesson_id,
    cs.lesson_title,
    cs.provider,
    cs.started_at,
    cs.last_heartbeat_at,
    (SELECT COUNT(*)::INT FROM public.classroom_presence cp
      WHERE cp.session_id = cs.session_id AND cp.status = 'active'
        AND cp.last_seen_at > NOW() - INTERVAL '2 minutes') AS participant_count,
    (SELECT COUNT(*)::INT FROM public.classroom_presence cp
      WHERE cp.session_id = cs.session_id AND cp.status = 'active' AND cp.role = 'teacher'
        AND cp.last_seen_at > NOW() - INTERVAL '2 minutes') AS teacher_count,
    (SELECT COUNT(*)::INT FROM public.classroom_presence cp
      WHERE cp.session_id = cs.session_id AND cp.status = 'active' AND cp.role = 'student'
        AND cp.last_seen_at > NOW() - INTERVAL '2 minutes') AS student_count,
    (SELECT COUNT(*)::INT FROM public.classroom_presence cp
      WHERE cp.session_id = cs.session_id AND cp.status = 'active' AND cp.role IN ('founder', 'observer')
        AND cp.last_seen_at > NOW() - INTERVAL '2 minutes') AS observer_count,
    cs.max_participants
  FROM public.classroom_sessions cs
  LEFT JOIN public.profiles p ON p.id = cs.host_id
  LEFT JOIN public.courses c ON c.id = cs.course_id
  WHERE cs.status = 'live'
    AND cs.last_heartbeat_at > NOW() - INTERVAL '10 minutes'
    AND (public.is_founder() OR cs.host_id = auth.uid())
  ORDER BY cs.started_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.list_session_participants(p_session_id UUID)
RETURNS TABLE (
  user_id UUID,
  display_name TEXT,
  role TEXT,
  status TEXT,
  joined_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cp.user_id,
    p.display_name,
    cp.role,
    cp.status,
    cp.joined_at,
    cp.last_seen_at
  FROM public.classroom_presence cp
  LEFT JOIN public.profiles p ON p.id = cp.user_id
  WHERE cp.session_id = p_session_id
    AND (
      public.is_founder()
      OR public.is_classroom_session_host(p_session_id)
      OR public.is_classroom_session_participant(p_session_id)
    )
  ORDER BY
    CASE cp.role WHEN 'teacher' THEN 0 WHEN 'founder' THEN 1 WHEN 'student' THEN 2 ELSE 3 END,
    p.display_name;
$$;

ALTER TABLE public.classroom_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_presence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Session host and participants read classroom sessions" ON public.classroom_sessions;
CREATE POLICY "Session host and participants read classroom sessions"
  ON public.classroom_sessions FOR SELECT TO authenticated
  USING (
    public.is_founder()
    OR host_id = auth.uid()
    OR public.is_classroom_session_participant(session_id)
  );

DROP POLICY IF EXISTS "Founder full access on classroom sessions" ON public.classroom_sessions;
CREATE POLICY "Founder full access on classroom sessions"
  ON public.classroom_sessions FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

DROP POLICY IF EXISTS "Participants read classroom presence" ON public.classroom_presence;
CREATE POLICY "Participants read classroom presence"
  ON public.classroom_presence FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_founder()
    OR public.is_classroom_session_host(session_id)
    OR public.is_classroom_session_participant(session_id)
  );

DROP POLICY IF EXISTS "Founder full access on classroom presence" ON public.classroom_presence;
CREATE POLICY "Founder full access on classroom presence"
  ON public.classroom_presence FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.classroom_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.classroom_presence FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.classroom_sessions TO authenticated;
GRANT SELECT ON public.classroom_presence TO authenticated;

REVOKE ALL ON FUNCTION public.is_classroom_session_host(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_classroom_session_participant(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.start_classroom_session(TEXT, TEXT, TEXT, TEXT, TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.join_classroom_session(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.heartbeat_classroom_session(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.leave_classroom_session(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.end_classroom_session(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_live_rooms() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_session_participants(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_classroom_session_host(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_classroom_session_participant(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_classroom_session(TEXT, TEXT, TEXT, TEXT, TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_classroom_session(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat_classroom_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_classroom_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_classroom_session(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_live_rooms() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_session_participants(UUID) TO authenticated;
