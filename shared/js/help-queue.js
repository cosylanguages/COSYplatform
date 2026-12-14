/**
 * Students raising a hand inside a live room.
 *
 * The floor and the teacher both need the same answer — how many people are
 * waiting, and for how long — so the rule lives here once. A request is pending
 * until it is acknowledged or resolved, and it turns urgent after two minutes,
 * which is long enough that a teacher who is mid-explanation is not nagged and
 * short enough that a student is not left alone.
 */
(function () {
  'use strict';

  const WAITING_MS = 2 * 60 * 1000;

  function requestedAt(row) {
    return new Date(
      (row && (row.requested_at || row.requestedAt || row.created_at || row.createdAt)) || NaN
    ).getTime();
  }

  function pendingRequests(rows) {
    return (Array.isArray(rows) ? rows : []).filter(row => {
      if (!row) return false;
      const status = String(row.status || '').toLowerCase();
      if (status) return status === 'pending';
      return !row.acknowledged_at && !row.acknowledgedAt;
    });
  }

  // requests: rows shaped like list_session_help_requests, optionally carrying
  // the session they came from.
  function summarise(requests, now, thresholdMs) {
    const at = Number.isFinite(now) ? now : Date.now();
    const limit = Number.isFinite(thresholdMs) ? thresholdMs : WAITING_MS;
    const pending = pendingRequests(requests);
    const stamps = pending.map(requestedAt).filter(value => Number.isFinite(value));
    const oldest = stamps.length ? Math.min.apply(null, stamps) : 0;
    const waitingMs = oldest ? Math.max(0, at - oldest) : 0;
    return {
      count: pending.length,
      oldest,
      waitingMs,
      overdue: waitingMs >= limit,
      requests: pending
    };
  }

  function shape(room, row) {
    return {
      sessionId: room.session_id || room.sessionId || '',
      roomId: room.room_id || room.roomId || '',
      lesson: room.lesson_title || room.lessonTitle || '',
      studentId: row.student_id || row.studentId || '',
      studentName: row.student_name || row.studentName || '',
      message: row.message || row.note || '',
      requestedAt: requestedAt(row)
    };
  }

  // list_live_rooms() already narrows to the rooms this account may see: every
  // room for a founder, their own rooms for a teacher.
  async function load(client, options) {
    const opts = options || {};
    if (!client || typeof client.rpc !== 'function') {
      throw new Error('The classroom client is unavailable.');
    }
    const { data, error } = await client.rpc('list_live_rooms');
    if (error) throw error;
    const rooms = Array.isArray(data) ? data : [];

    const perRoom = await Promise.all(rooms.map(async room => {
      const sessionId = room.session_id || room.sessionId;
      if (!sessionId) return [];
      try {
        const { data: rows, error: helpError } = await client.rpc('list_session_help_requests', {
          p_session_id: sessionId
        });
        if (helpError) throw helpError;
        return pendingRequests(rows).map(row => shape(room, row));
      } catch (error) {
        return [];
      }
    }));

    const summary = summarise(perRoom.flat(), opts.now, opts.thresholdMs);
    return Object.assign({ rooms: rooms.length }, summary);
  }

  window.CosyHelpQueue = { WAITING_MS, pendingRequests, requestedAt, summarise, load };
})();
