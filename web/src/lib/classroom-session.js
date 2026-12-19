import { useCallback, useEffect, useRef, useState } from 'react';

const BROADCAST_EVENTS = [
  'slide-change',
  'sync-toggle',
  'sync-request',
  'sync-state',
  'answers-reveal',
  'lesson-end'
];

/**
 * Supabase Realtime presence + broadcast for one classroom.
 * Presence is ephemeral and needs no table writes; when Realtime is
 * unavailable the hook falls back to the caller's own role so the UI still
 * has an honest, local-only state.
 */
export function useClassroomSession({ client, lessonId, role, user, name }) {
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState({ teacher: 0, student: 0 });
  const [lastEvent, setLastEvent] = useState(null);
  const channelRef = useRef(null);

  const send = useCallback((event, payload = {}) => {
    const channel = channelRef.current;
    if (!channel) return false;
    channel.send({ type: 'broadcast', event, payload }).catch(() => {});
    return true;
  }, []);

  useEffect(() => {
    if (!client || !lessonId) {
      setConnected(false);
      setPresence({
        teacher: role === 'teacher' ? 1 : 0,
        student: role === 'student' ? 1 : 0
      });
      return undefined;
    }

    const key = user?.id || `guest-${Math.random().toString(36).slice(2)}`;
    const channel = client.channel(`cosy-classroom:${lessonId}`, {
      config: { presence: { key } }
    });
    channelRef.current = channel;

    const readPresence = () => {
      const counts = { teacher: 0, student: 0 };
      for (const entries of Object.values(channel.presenceState())) {
        for (const entry of entries) {
          if (entry.role === 'teacher') counts.teacher += 1;
          else counts.student += 1;
        }
      }
      setPresence(counts);
    };

    for (const event of BROADCAST_EVENTS) {
      channel.on('broadcast', { event }, ({ payload }) => {
        setLastEvent({ event, payload, at: Date.now() });
      });
    }
    channel.on('presence', { event: 'sync' }, readPresence);
    channel.on('presence', { event: 'join' }, readPresence);
    channel.on('presence', { event: 'leave' }, readPresence);

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setConnected(true);
        channel.track({
          role,
          name: name || 'Guest',
          online_at: new Date().toISOString()
        }).catch(() => {});
        readPresence();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setConnected(false);
      }
    });

    return () => {
      channelRef.current = null;
      setConnected(false);
      client.removeChannel(channel);
    };
  }, [client, lessonId, role, user?.id, name]);

  return { connected, presence, send, lastEvent };
}
