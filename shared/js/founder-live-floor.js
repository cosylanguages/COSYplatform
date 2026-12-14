(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function elapsedLabel(startedAt, now = Date.now()) {
    const started = startedAt ? new Date(startedAt).getTime() : 0;
    if (!started || Number.isNaN(started)) return '—';
    const minutes = Math.max(0, Math.floor((now - started) / 60000));
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
  }

  function normaliseRoom(row) {
    if (!row) return null;
    return {
      sessionId: row.session_id || '',
      roomId: row.room_id || '',
      hostName: row.host_name || 'Unknown host',
      courseTitle: row.course_title || row.course_id || 'Course not set',
      language: row.language || '',
      cefr: row.cefr || '',
      lessonTitle: row.lesson_title || 'Lesson not set',
      startedAt: row.started_at || '',
      participantCount: Number(row.participant_count || 0),
      teacherCount: Number(row.teacher_count || 0),
      studentCount: Number(row.student_count || 0),
      observerCount: Number(row.observer_count || 0),
      maxParticipants: Number(row.max_participants || 10),
      pendingHelpCount: Number(row.pending_help_count || row.pendingHelpCount || 0)
    };
  }

  function renderSummary(rooms) {
    const live = Array.isArray(rooms) ? rooms : [];
    const hosts = new Set(live.map(room => room.hostName)).size;
    const participants = live.reduce((sum, room) => sum + room.participantCount, 0);
    const waitingHelp = live.reduce((sum, room) => sum + (room.pendingHelpCount || room.pending_help_count || 0), 0);
    return {
      rooms: live.length,
      hosts,
      participants,
      waitingHelp
    };
  }

  function render(rooms, options) {
    const opts = options || {};
    const now = opts.now || Date.now();
    const live = (Array.isArray(rooms) ? rooms : []).map(normaliseRoom).filter(Boolean);
    const summary = renderSummary(live);

    const items = live.length ? live.map(room => {
      const course = [room.language, room.cefr].filter(Boolean).join(' · ');
      return `
        <div class="founder-live-floor__room">
          <span class="founder-live-floor__status" aria-label="Live"><span aria-hidden="true"></span> Live</span>
          <span class="founder-live-floor__identity">
            <strong>${escapeHtml(room.lessonTitle)}</strong>
            <small>${escapeHtml(room.hostName)} · ${escapeHtml(room.courseTitle)}${course ? ' · ' + escapeHtml(course) : ''}</small>
          </span>
          <span class="founder-live-floor__counts">
            <strong>${room.participantCount}/${room.maxParticipants}</strong>
            <small>${room.studentCount} students · ${room.teacherCount} teachers${room.observerCount ? ' · ' + room.observerCount + ' observers' : ''}</small>
            ${room.pendingHelpCount ? `<em class="founder-live-floor__help">${room.pendingHelpCount} waiting for help</em>` : ''}
          </span>
          <span class="founder-live-floor__elapsed">${escapeHtml(elapsedLabel(room.startedAt, now))}</span>
        </div>`;
    }).join('') : `
      <div class="founder-live-floor__empty">
        <span aria-hidden="true">${window.CosyIcons && window.CosyIcons.svg ? window.CosyIcons.svg('check', 'cosy-icon founder-live-floor__glyph') : ''}</span>
        <div><strong>No live rooms</strong><small>When a classroom starts, it will appear here.</small></div>
      </div>`;

    return `
      <section class="portal-section founder-live-floor" aria-labelledby="founder-live-floor-title">
        <div class="founder-live-floor__head">
          <div>
            <p class="founder-live-floor__eyebrow">Live now</p>
            <h2 id="founder-live-floor-title">Live classrooms</h2>
          </div>
          <div class="founder-live-floor__summary" aria-label="${summary.rooms} rooms, ${summary.hosts} hosts, ${summary.participants} participants">
            <span><strong>${summary.rooms}</strong> rooms</span>
            <span><strong>${summary.hosts}</strong> hosts</span>
            <span><strong>${summary.participants}</strong> people</span>
            ${summary.waitingHelp ? `<span class="founder-live-floor__summary-help"><strong>${summary.waitingHelp}</strong> waiting for help</span>` : ''}
          </div>
        </div>
        <div class="founder-live-floor__list">${items}</div>
      </section>`;
  }

  // Founders may read any room's help history, so the floor asks per room rather
  // than widening list_live_rooms(). A failed read leaves the count at zero.
  async function attachHelpCounts(client, rooms) {
    const live = Array.isArray(rooms) ? rooms : [];
    if (!client || typeof client.rpc !== 'function' || !live.length) return live;
    return Promise.all(live.map(async room => {
      const sessionId = room && (room.sessionId || room.session_id);
      if (!sessionId) return room;
      try {
        const { data, error } = await client.rpc('list_session_help_requests', { p_session_id: sessionId });
        if (error) throw error;
        const pending = (Array.isArray(data) ? data : []).filter(row => row && row.status === 'pending').length;
        return Object.assign({}, room, { pendingHelpCount: pending });
      } catch (error) {
        return room;
      }
    }));
  }

  function mount(options) {
    const opts = options || {};
    if (!opts.container) return;
    opts.container.innerHTML = render(opts.rooms || [], opts);
    opts.container.hidden = false;
  }

  window.CosyFounderLiveFloor = {
    attachHelpCounts,
    elapsedLabel,
    normaliseRoom,
    renderSummary,
    render,
    mount
  };
})();
