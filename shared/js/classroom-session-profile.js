/**
 * Session profile: the shape of a live room, derived from session type and length.
 * It is pure data and never touches the DOM or the media stack.
 */
(function () {
  'use strict';

  const TYPES = {
    spoken: {
      label: 'Spoken course',
      mode: 'lesson',
      defaultDuration: 30,
      tools: ['speaking-turns', 'pronunciation', 'chat', 'reactions']
    },
    general: {
      label: 'General course',
      mode: 'lesson',
      defaultDuration: 60,
      tools: ['lesson-stage', 'board', 'answers', 'chat', 'notes']
    },
    'speaking-club': {
      label: 'Speaking club',
      mode: 'event',
      defaultDuration: 60,
      tools: ['host-stage', 'hand-raise', 'reactions', 'breakouts', 'chat']
    },
    exam: {
      label: 'Exam course',
      mode: 'lesson',
      defaultDuration: 90,
      tools: ['exam-timer', 'screen-share', 'board', 'chat']
    },
    'long-event': {
      label: 'Long event',
      mode: 'event',
      defaultDuration: 120,
      tools: ['host-stage', 'screen-share', 'reactions', 'hand-raise', 'chat', 'moderation']
    }
  };

  const ALIASES = {
    spoken: 'spoken',
    speaking: 'spoken',
    conversation: 'spoken',
    'spoken-course': 'spoken',
    general: 'general',
    'general-course': 'general',
    lesson: 'general',
    'speaking-club': 'speaking-club',
    'speakingclub': 'speaking-club',
    club: 'speaking-club',
    exam: 'exam',
    'exam-course': 'exam',
    'exam-prep': 'exam',
    'long-event': 'long-event',
    'longevent': 'long-event',
    event: 'long-event',
    'game-evening': 'long-event',
    'cinema-evening': 'long-event'
  };

  function normalizeType(value) {
    const key = String(value || '').trim().toLowerCase().replace(/[_\s]+/g, '-');
    return ALIASES[key] || '';
  }

  function normalizeDuration(value, fallback) {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number) || number <= 0) return fallback;
    return Math.min(480, Math.max(5, number));
  }

  function normalizeGrouping(value, groupSize) {
    const key = String(value || '').trim().toLowerCase().replace(/[_\s]+/g, '-');
    if (key === 'one-to-one' || key === 'one-to-1' || key === '1-1' || key === '1:1' || key === 'solo') {
      return 'one-to-one';
    }
    if (key === 'group' || key === 'small-group') return 'group';
    return groupSize > 1 ? 'group' : 'one-to-one';
  }

  function breaksFor(type, duration) {
    if (type === 'spoken') return [];
    if (type === 'general') {
      if (duration >= 120) {
        return [
          { afterMinutes: 40, minutes: 10, label: 'Break' },
          { afterMinutes: 85, minutes: 10, label: 'Break' }
        ];
      }
      if (duration >= 90) return [{ afterMinutes: 45, minutes: 5, label: 'Break' }];
      if (duration >= 60) return [{ afterMinutes: 30, minutes: 5, label: 'Break' }];
      return [];
    }
    if (type === 'speaking-club') {
      return duration >= 90 ? [{ afterMinutes: 45, minutes: 5, label: 'Stretch' }] : [];
    }
    if (type === 'exam') {
      if (duration >= 120) {
        return [
          { afterMinutes: 40, minutes: 5, label: 'Break' },
          { afterMinutes: 85, minutes: 10, label: 'Break' }
        ];
      }
      if (duration >= 90) return [{ afterMinutes: 45, minutes: 5, label: 'Break' }];
      return [];
    }
    const every = duration >= 240 ? 45 : 50;
    const breaks = [];
    for (let at = every; at < duration - 15; at += every) {
      breaks.push({ afterMinutes: at, minutes: 10, label: 'Break' });
    }
    return breaks;
  }

  function cameraFor(type, duration) {
    if (type === 'spoken') return 'optional';
    if (type === 'general') return duration >= 90 ? 'on-for-tasks' : 'on';
    if (type === 'speaking-club') return 'audio-first';
    if (type === 'exam') return 'on-for-speaking';
    return 'audio-first';
  }

  function layoutFor(type, duration) {
    if (type === 'spoken') return 'stage-focus';
    if (type === 'general') return duration >= 90 ? 'stage-focus' : 'side-by-side';
    if (type === 'speaking-club') return 'gallery';
    if (type === 'exam') return 'stage-focus';
    return 'screen-share';
  }

  function breakoutPlan(grouping, groupSize, durationMinutes) {
    const base = {
      enabled: false,
      rooms: 0,
      maxRooms: 5,
      minRooms: 2,
      allowedRooms: [2, 3, 4, 5],
      maxPerRoom: 0,
      timerMinutes: 0,
      assignment: 'auto',
      returnToMain: true,
      hostControl: true,
      moveBetweenRooms: true,
      reassignOnLeave: true,
      rejoinPolicy: 'main-room'
    };
    if (grouping !== 'group' || groupSize < 4) return base;
    const rooms = Math.min(5, Math.max(2, Math.ceil(groupSize / 2)));
    const timerMinutes = durationMinutes <= 30 ? 5 : durationMinutes <= 60 ? 8 : durationMinutes <= 90 ? 10 : 12;
    return Object.assign({}, base, {
      enabled: true,
      rooms,
      maxPerRoom: Math.ceil(groupSize / rooms),
      timerMinutes
    });
  }

  function resolveSessionProfile(options) {
    const input = options || {};
    const type = normalizeType(input.type) || 'general';
    const base = TYPES[type];
    const durationMinutes = normalizeDuration(input.durationMinutes, base.defaultDuration);
    const groupSize = Math.min(10, Math.max(1, Math.floor(Number(input.groupSize) || (input.grouping === 'group' ? 4 : 1))));
    const grouping = normalizeGrouping(input.grouping, groupSize);
    const eventMode = base.mode === 'event';
    const breakouts = breakoutPlan(grouping, groupSize, durationMinutes);
    const tools = base.tools.slice();
    if (breakouts.enabled && !tools.includes('breakouts')) tools.push('breakouts');
    return {
      type,
      label: base.label,
      mode: base.mode,
      eventMode,
      durationMinutes,
      grouping,
      groupSize,
      camera: cameraFor(type, durationMinutes),
      layout: layoutFor(type, durationMinutes),
      tools,
      breakouts,
      breaks: breaksFor(type, durationMinutes),
      clock: {
        warnAtMinutes: [10, 5, 1],
        pauseOnBreak: true,
        shared: true
      }
    };
  }

  window.CosyClassroomSessionProfile = {
    types: Object.keys(TYPES),
    resolve: resolveSessionProfile
  };
})();
