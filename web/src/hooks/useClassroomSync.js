import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

export const CLASSROOM_EVENTS = Object.freeze({
  SLIDE_CHANGE: 'SLIDE_CHANGE',
  EXERCISE_INPUT: 'EXERCISE_INPUT',
  HIGHLIGHT_WORD: 'HIGHLIGHT_WORD',
  WORD_SAVED: 'WORD_SAVED',
  REVEAL_ANSWERS: 'REVEAL_ANSWERS',
  SYNC_TOGGLE: 'SYNC_TOGGLE',
  SYNC_REQUEST: 'SYNC_REQUEST',
  SYNC_STATE: 'SYNC_STATE',
  LESSON_END: 'LESSON_END'
});

// Older classroom clients used lower-case event names. Keep listening to them
// so a tab running the previous build can still drive the new one.
const EVENT_ALIASES = Object.freeze({
  'slide-change': CLASSROOM_EVENTS.SLIDE_CHANGE,
  'exercise-input': CLASSROOM_EVENTS.EXERCISE_INPUT,
  'highlight-word': CLASSROOM_EVENTS.HIGHLIGHT_WORD,
  'word-saved': CLASSROOM_EVENTS.WORD_SAVED,
  'answers-reveal': CLASSROOM_EVENTS.REVEAL_ANSWERS,
  'sync-toggle': CLASSROOM_EVENTS.SYNC_TOGGLE,
  'sync-request': CLASSROOM_EVENTS.SYNC_REQUEST,
  'sync-state': CLASSROOM_EVENTS.SYNC_STATE,
  'lesson-end': CLASSROOM_EVENTS.LESSON_END
});

const BROADCAST_EVENTS = [...Object.values(CLASSROOM_EVENTS), ...Object.keys(EVENT_ALIASES)];
const DEFAULT_INPUT_DEBOUNCE_MS = 300;

function readEnv() {
  try {
    const env = import.meta?.env || {};
    return {
      url: env.VITE_SUPABASE_URL || '',
      key: env.VITE_SUPABASE_ANON_KEY || ''
    };
  } catch {
    return { url: '', key: '' };
  }
}

function makeEnvClient(env) {
  if (!env.url || !env.key) return null;
  try {
    return createClient(env.url, env.key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch {
    return null;
  }
}

function guestId() {
  return `guest-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Realtime classroom transport: Supabase Broadcast for state and Presence for
 * the two online badges. With no client and no VITE_SUPABASE_* values the hook
 * runs in Solo / Demo mode, keeping the page fully usable with local state.
 */
export function useClassroomSync({
  client = null,
  roomId = '',
  lessonId = '',
  role = 'student',
  user = null,
  name = 'Guest',
  enabled = true,
  inputDebounceMs = DEFAULT_INPUT_DEBOUNCE_MS
} = {}) {
  const resolvedRoom = roomId || lessonId;
  const env = useMemo(readEnv, []);
  const envClient = useMemo(() => (client ? null : makeEnvClient(env)), [client, env]);
  const realtimeClient = client || envClient;
  const solo = !enabled || !realtimeClient || !resolvedRoom;

  const guestRef = useRef(guestId());
  const channelRef = useRef(null);
  const connectedRef = useRef(false);
  const inputTimerRef = useRef(null);
  const pendingInputRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState({ teacher: 0, student: 0 });
  const [participants, setParticipants] = useState([]);
  const [lastEvent, setLastEvent] = useState(null);

  const localPresence = useMemo(
    () => ({
      teacher: role === 'teacher' || role === 'founder' ? 1 : 0,
      student: role === 'student' ? 1 : 0
    }),
    [role]
  );

  useEffect(() => {
    if (solo) {
      connectedRef.current = false;
      setConnected(false);
      setPresence(localPresence);
      setParticipants(user?.id ? [{ user_id: user.id, name, role }] : []);
      return undefined;
    }

    const key = user?.id || guestRef.current;
    const channel = realtimeClient.channel(`classroom:${resolvedRoom}`, {
      config: { presence: { key } }
    });
    channelRef.current = channel;

    const readPresence = () => {
      const counts = { teacher: 0, student: 0 };
      const people = [];
      for (const entries of Object.values(channel.presenceState() || {})) {
        for (const entry of entries || []) {
          if (entry.role === 'teacher' || entry.role === 'founder') counts.teacher += 1;
          else if (entry.role === 'student') counts.student += 1;
          people.push({
            user_id: entry.user_id || null,
            name: entry.name || 'Guest',
            role: entry.role || 'student',
            online_at: entry.online_at || null
          });
        }
      }
      setPresence(counts);
      setParticipants(people);
    };

    for (const event of BROADCAST_EVENTS) {
      channel.on('broadcast', { event }, ({ payload }) => {
        setLastEvent({ event: EVENT_ALIASES[event] || event, payload: payload || {}, at: Date.now() });
      });
    }
    channel.on('presence', { event: 'sync' }, readPresence);
    channel.on('presence', { event: 'join' }, readPresence);
    channel.on('presence', { event: 'leave' }, readPresence);

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        connectedRef.current = true;
        setConnected(true);
        channel
          .track({
            role,
            name: name || 'Guest',
            user_id: user?.id || null,
            online_at: new Date().toISOString()
          })
          .catch(() => {});
        readPresence();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        connectedRef.current = false;
        setConnected(false);
      }
    });

    return () => {
      connectedRef.current = false;
      channelRef.current = null;
      setConnected(false);
      realtimeClient.removeChannel(channel);
    };
  }, [localPresence, name, realtimeClient, resolvedRoom, role, solo, user?.id]);

  useEffect(() => () => {
    if (inputTimerRef.current) clearTimeout(inputTimerRef.current);
    inputTimerRef.current = null;
    pendingInputRef.current = null;
  }, [resolvedRoom]);

  const send = useCallback(
    (event, payload = {}) => {
      const channel = channelRef.current;
      if (!channel || !connectedRef.current) return false;
      channel
        .send({
          type: 'broadcast',
          event,
          payload: {
            ...payload,
            from: {
              id: user?.id || guestRef.current,
              name: name || 'Guest',
              role
            }
          }
        })
        .catch(() => {});
      return true;
    },
    [name, role, user?.id]
  );

  const sendSlideChange = useCallback(
    (index) => send(CLASSROOM_EVENTS.SLIDE_CHANGE, { index }),
    [send]
  );

  const sendHighlightWord = useCallback(
    (payload) => send(CLASSROOM_EVENTS.HIGHLIGHT_WORD, payload),
    [send]
  );

  const sendWordSaved = useCallback(
    (term) => send(CLASSROOM_EVENTS.WORD_SAVED, { term: String(term || '').trim() }),
    [send]
  );

  const sendRevealAnswers = useCallback(
    (revealed) => send(CLASSROOM_EVENTS.REVEAL_ANSWERS, { revealed: Boolean(revealed) }),
    [send]
  );

  const flushExerciseInput = useCallback(() => {
    if (inputTimerRef.current) {
      clearTimeout(inputTimerRef.current);
      inputTimerRef.current = null;
    }
    const pending = pendingInputRef.current;
    pendingInputRef.current = null;
    if (!pending) return false;
    return send(CLASSROOM_EVENTS.EXERCISE_INPUT, pending);
  }, [send]);

  const sendExerciseInput = useCallback(
    (payload) => {
      pendingInputRef.current = payload;
      if (inputTimerRef.current) clearTimeout(inputTimerRef.current);
      inputTimerRef.current = setTimeout(() => {
        inputTimerRef.current = null;
        const pending = pendingInputRef.current;
        pendingInputRef.current = null;
        if (pending) send(CLASSROOM_EVENTS.EXERCISE_INPUT, pending);
      }, Math.max(0, inputDebounceMs));
    },
    [inputDebounceMs, send]
  );

  return {
    connected,
    solo,
    presence,
    participants,
    lastEvent,
    roomName: resolvedRoom ? `classroom:${resolvedRoom}` : '',
    send,
    sendSlideChange,
    sendExerciseInput,
    flushExerciseInput,
    sendHighlightWord,
    sendWordSaved,
    sendRevealAnswers
  };
}

export default useClassroomSync;
