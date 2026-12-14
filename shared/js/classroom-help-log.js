/**
 * Persists classroom help requests next to the realtime packets.
 *
 * The live badge keeps working from the realtime message; this module only
 * records the same request in `classroom_help_requests` so a teacher or a
 * founder can see it after a reload. Every call is best effort: a failed
 * write must never stop a student from asking for help.
 */
(function () {
  'use strict';

  function clientOf(options) {
    const opts = options || {};
    if (opts.client && typeof opts.client.rpc === 'function') return opts.client;
    if (window.CosyAuth && window.CosyAuth.client && typeof window.CosyAuth.client.rpc === 'function') {
      return window.CosyAuth.client;
    }
    return null;
  }

  function warn(message, error) {
    if (typeof console !== 'undefined' && console.warn) console.warn(`[classroom help] ${message}`, error);
  }

  async function record(options) {
    const opts = options || {};
    const client = clientOf(opts);
    const sessionId = typeof opts.sessionId === 'string' ? opts.sessionId.trim() : '';
    if (!client || !sessionId) return null;
    try {
      const { data, error } = await client.rpc('request_classroom_help', {
        p_session_id: sessionId,
        p_message: opts.message || null,
        p_context: opts.context || {},
        p_enrollment_id: opts.enrollmentId || null
      });
      if (error) throw error;
      return typeof data === 'string' && data.trim() ? data.trim() : null;
    } catch (error) {
      warn('could not record the request', error);
      return null;
    }
  }

  async function acknowledge(options) {
    const opts = options || {};
    const client = clientOf(opts);
    const ids = (Array.isArray(opts.ids) ? opts.ids : []).filter(id => typeof id === 'string' && id.trim());
    if (!client || !ids.length) return 0;
    let done = 0;
    for (const id of ids) {
      try {
        const { error } = await client.rpc('acknowledge_classroom_help', { p_help_id: id.trim() });
        if (error) throw error;
        done += 1;
      } catch (error) {
        warn('could not acknowledge a request', error);
      }
    }
    return done;
  }

  // A teacher who reloads should still see the students who were already waiting.
  async function listPending(options) {
    const opts = options || {};
    const client = clientOf(opts);
    const sessionId = typeof opts.sessionId === 'string' ? opts.sessionId.trim() : '';
    if (!client || !sessionId) return [];
    try {
      const { data, error } = await client.rpc('list_session_help_requests', { p_session_id: sessionId });
      if (error) throw error;
      return (Array.isArray(data) ? data : [])
        .filter(row => row && row.status === 'pending')
        .map(row => ({
          helpId: row.help_id || '',
          roomName: (row.context && row.context.roomName) || 'Main Room',
          requestedAt: row.requested_at || '',
          message: row.message || ''
        }));
    } catch (error) {
      warn('could not read the waiting requests', error);
      return [];
    }
  }

  window.CosyClassroomHelpLog = { record, acknowledge, listPending };
})();
