(function () {
  'use strict';

  function create(options) {
    const opts = options || {};
    const client = opts.client;
    const intervalMs = Number.isFinite(opts.intervalMs) && opts.intervalMs > 0
      ? opts.intervalMs
      : 60000;
    const schedule = opts.setInterval || window.setInterval.bind(window);
    const cancel = opts.clearInterval || window.clearInterval.bind(window);
    let sessionId = '';
    let roomId = '';
    let heartbeatTimer = null;
    let heartbeatInFlight = false;
    let shuttingDown = false;

    async function rpc(name, args) {
      if (!client || typeof client.rpc !== 'function') {
        throw new Error('Authenticated classroom RPC client is unavailable.');
      }
      const result = await client.rpc(name, args);
      if (!result || result.error) throw (result && result.error) || new Error(`${name} returned no result.`);
      if (typeof opts.onSuccess === 'function') opts.onSuccess(name);
      return result.data;
    }

    function requireSessionId(value, rpcName) {
      if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`${rpcName} did not return a classroom session id.`);
      }
      return value.trim();
    }

    function stopHeartbeat() {
      if (heartbeatTimer !== null) cancel(heartbeatTimer);
      heartbeatTimer = null;
    }

    function startHeartbeat() {
      stopHeartbeat();
      heartbeatTimer = schedule(() => {
        return heartbeat().catch(error => {
          if (typeof opts.onError === 'function') opts.onError('heartbeat', error);
        });
      }, intervalMs);
    }

    async function startHost(room, metadata) {
      if (shuttingDown) throw new Error('Classroom presence tracking is closing.');
      const cleanRoomId = typeof room === 'string' ? room.trim() : '';
      if (!cleanRoomId) throw new Error('A room id is required to start presence tracking.');
      const details = metadata || {};
      const data = await rpc('start_classroom_session', {
        p_room_id: cleanRoomId,
        p_course_id: details.courseId || null,
        p_lesson_id: details.lessonId || null,
        p_lesson_title: details.lessonTitle || null,
        p_provider: details.provider || 'jitsi',
        p_max_participants: details.maxParticipants || 10
      });
      const startedSessionId = requireSessionId(data, 'start_classroom_session');
      if (shuttingDown) {
        await rpc('leave_classroom_session', { p_session_id: startedSessionId });
        return startedSessionId;
      }
      sessionId = startedSessionId;
      roomId = cleanRoomId;
      startHeartbeat();
      return sessionId;
    }

    async function join(room, role) {
      if (shuttingDown) throw new Error('Classroom presence tracking is closing.');
      const cleanRoomId = typeof room === 'string' ? room.trim() : '';
      if (!cleanRoomId) throw new Error('A room id is required to join presence tracking.');
      if (sessionId && roomId !== cleanRoomId) await leaveCurrent();
      const data = await rpc('join_classroom_session', {
        p_room_id: cleanRoomId,
        p_role: role || 'student'
      });
      const joinedSessionId = requireSessionId(data, 'join_classroom_session');
      if (shuttingDown) {
        await rpc('leave_classroom_session', { p_session_id: joinedSessionId });
        return joinedSessionId;
      }
      sessionId = joinedSessionId;
      roomId = cleanRoomId;
      startHeartbeat();
      return sessionId;
    }

    async function heartbeat() {
      if (!sessionId || shuttingDown || heartbeatInFlight) return false;
      heartbeatInFlight = true;
      try {
        await rpc('heartbeat_classroom_session', { p_session_id: sessionId });
        return true;
      } finally {
        heartbeatInFlight = false;
      }
    }

    async function leaveCurrent() {
      stopHeartbeat();
      const leavingSessionId = sessionId;
      sessionId = '';
      roomId = '';
      if (!leavingSessionId) return false;
      await rpc('leave_classroom_session', { p_session_id: leavingSessionId });
      return true;
    }

    async function leave() {
      shuttingDown = true;
      return leaveCurrent();
    }

    // The classroom needs the id for its own records, such as a help request.
    function currentSessionId() {
      return sessionId;
    }

    return { startHost, join, heartbeat, leave, currentSessionId };
  }

  window.CosyClassroomPresence = { create };
})();
