/**
 * Breakout panel: the teacher-facing control surface for Jitsi native breakout
 * rooms. The model is pure; `create()` renders it and talks to a small adapter.
 *
 * Adapter contract:
 *   executeCommand(name, ...args)
 *   listBreakoutRooms() -> Promise<map>
 *   getRoomsInfo() -> Promise<array>
 */
(function () {
  'use strict';

  const MAX_ROOMS = 5;
  const MAX_PEOPLE = 10;
  const TIMER_DURATIONS = [5, 10, 15, 20];

  const DEFAULT_LABELS = {
    title: 'Breakout rooms',
    addRoom: 'Add room',
    autoAssign: 'Auto-assign',
    closeAll: 'Close all',
    bringBack: 'Bring everyone back',
    timerTitle: 'Breakout timer',
    timerStart: 'Start timer',
    timerPause: 'Pause',
    timerResume: 'Resume',
    timerAdd: '+1 min',
    timerStop: 'Stop',
    timerDuration: 'Length',
    timerRunning: 'Running',
    timerPaused: 'Paused',
    timerEnded: 'Time is up',
    timerWarningOne: '1 minute left',
    timerWarningFive: '5 minutes left',
    visit: 'Visit',
    close: 'Close',
    remove: 'Remove',
    move: 'Move',
    send: 'Send',
    reassign: 'Assign when back',
    release: 'Release seat',
    returnToRoom: 'Return to room',
    backInMain: 'back in main room',
    noRooms: 'No breakout rooms yet.',
    noParticipants: 'No participants in the main room.',
    noHeld: 'No held seats.',
    held: 'Held seats',
    main: 'Main room',
    mainRoom: 'Back to main room',
    youAreHere: 'You are here',
    room: 'Room',
    people: 'people',
    rooms: 'rooms',
    heldCount: 'held',
    connect: 'Connect Jitsi to manage breakout rooms.',
    limitRooms: 'Maximum 5 breakout rooms.',
    limitPeople: 'The room is capped at 10 people.',
    emptyRoom: 'Empty',
    closed: 'Closed'
  };

  function createModel(options) {
    const input = options || {};
    return {
      maxRooms: Math.min(MAX_ROOMS, Math.max(1, Number(input.maxRooms) || MAX_ROOMS)),
      maxPeople: Math.min(MAX_PEOPLE, Math.max(1, Number(input.maxPeople) || MAX_PEOPLE)),
      rooms: [],
      participants: [],
      heldSeats: [],
      timer: createTimerState(input.timerMinutes || 5),
      teacherRoomId: '',
      nextRoomNumber: 1
    };
  }

  function findParticipant(model, participantId) {
    return model.participants.find((participant) => participant.id === participantId) || null;
  }

  function findRoom(model, roomId) {
    return model.rooms.find((room) => room.id === roomId || room.jid === roomId) || null;
  }

  function roomForParticipant(model, participantId) {
    return model.rooms.find((room) => room.participants.some((participant) => participant.id === participantId)) || null;
  }

  function addRoom(model, name) {
    if (!model || model.rooms.length >= model.maxRooms) return null;
    const room = {
      id: `room-${model.nextRoomNumber}`,
      jid: '',
      jitsiId: '',
      name: name || `Room ${model.rooms.length + 1}`,
      participants: [],
      closed: false
    };
    model.nextRoomNumber += 1;
    model.rooms.push(room);
    return room;
  }

  function removeRoom(model, roomId) {
    const room = findRoom(model, roomId);
    if (!room) return false;
    model.rooms = model.rooms.filter((item) => item !== room);
    if (model.teacherRoomId === room.id) model.teacherRoomId = '';
    return true;
  }

  function closeRoom(model, roomId) {
    const room = findRoom(model, roomId);
    if (!room) return false;
    room.closed = true;
    room.participants = [];
    if (model.teacherRoomId === room.id) model.teacherRoomId = '';
    return true;
  }

  function assignParticipant(model, participantId, roomId) {
    const participant = findParticipant(model, participantId);
    const room = findRoom(model, roomId);
    if (!participant || !room) return false;
    model.rooms.forEach((item) => {
      item.participants = item.participants.filter((person) => person.id !== participantId);
    });
    room.participants.push(participant);
    room.closed = false;
    participant.roomId = room.id;
    return true;
  }

  function moveParticipant(model, participantId, roomId) {
    return assignParticipant(model, participantId, roomId);
  }

  function holdSeat(model, participant) {
    if (!model || !participant || !participant.id) return null;
    const room = roomForParticipant(model, participant.id);
    if (!room) return null;
    room.participants = room.participants.filter((person) => person.id !== participant.id);
    const seat = {
      id: `seat-${participant.id}`,
      participant,
      roomId: room.id,
      roomName: room.name,
      heldAt: Date.now()
    };
    model.heldSeats = model.heldSeats.filter((item) => item.participant.id !== participant.id);
    model.heldSeats.push(seat);
    return seat;
  }

  function reassignHeldSeat(model, seatId, roomId) {
    const seat = model.heldSeats.find((item) => item.id === seatId);
    const room = findRoom(model, roomId);
    if (!seat || !room) return false;
    seat.roomId = room.id;
    seat.roomName = room.name;
    return true;
  }

  function releaseHeldSeat(model, seatId) {
    const before = model.heldSeats.length;
    model.heldSeats = model.heldSeats.filter((item) => item.id !== seatId);
    return model.heldSeats.length !== before;
  }

  function heldSeatFor(model, participant) {
    if (!participant) return null;
    return model.heldSeats.find((seat) => (
      (participant.id && seat.participant.id === participant.id) ||
      (participant.displayName && seat.participant.displayName === participant.displayName)
    )) || null;
  }

  function handleParticipantJoined(model, participant) {
    const seat = heldSeatFor(model, participant);
    if (!seat) return null;
    seat.present = true;
    seat.participant = Object.assign({}, seat.participant, participant);
    const existing = findParticipant(model, participant.id);
    if (!existing) model.participants.push(participant);
    else Object.assign(existing, participant);
    return seat;
  }

  function returnHeldSeat(model, seatId) {
    const seat = model.heldSeats.find((item) => item.id === seatId);
    if (!seat || !seat.present) return null;
    const room = findRoom(model, seat.roomId);
    if (!room) return null;
    const participant = findParticipant(model, seat.participant.id) || seat.participant;
    releaseHeldSeat(model, seat.id);
    assignParticipant(model, participant.id, room.id);
    return { participantId: participant.id, roomId: room.id, roomName: room.name };
  }

  function unassignedParticipants(model) {
    return model.participants.filter((participant) => !roomForParticipant(model, participant.id));
  }

  function applyBreakoutRooms(model, breakoutRooms) {
    if (!model || !breakoutRooms) return model;
    const incoming = Object.values(breakoutRooms).filter((room) => room && !room.isMainRoom);
    incoming.forEach((incomingRoom) => {
      let room = model.rooms.find((item) => (
        (incomingRoom.jid && item.jid === incomingRoom.jid) ||
        (incomingRoom.id && (item.id === incomingRoom.id || item.jid === incomingRoom.id)) ||
        (incomingRoom.name && item.name === incomingRoom.name)
      ));
      if (!room) {
        room = addRoom(model, incomingRoom.name || `Room ${model.rooms.length + 1}`);
      }
      if (room) {
        room.jid = incomingRoom.jid || room.jid;
        room.jitsiId = incomingRoom.id || room.jitsiId;
        room.name = incomingRoom.name || room.name;
        room.closed = false;
      }
    });
    return model;
  }

  function applyRoomsInfo(model, roomsInfo) {
    if (!model || !Array.isArray(roomsInfo)) return model;
    const seen = [];
    roomsInfo.forEach((jitsiRoom) => {
      if (!jitsiRoom || jitsiRoom.isMainRoom) return;
      const room = model.rooms.find((item) => (
        (jitsiRoom.jid && item.jid === jitsiRoom.jid) ||
        (jitsiRoom.id && (item.jitsiId === jitsiRoom.id || item.id === jitsiRoom.id || item.jid === jitsiRoom.id))
      ));
      if (!room) return;
      room.participants = (jitsiRoom.participants || []).map((person) => ({
        id: person.id,
        jid: person.jid,
        displayName: person.displayName || 'Learner',
        role: person.role || 'participant'
      }));
      room.participants.forEach((person) => {
        seen.push(person.id);
        const existing = findParticipant(model, person.id);
        if (!existing) model.participants.push(person);
        else Object.assign(existing, person);
      });
    });
    const main = roomsInfo.find((jitsiRoom) => jitsiRoom && jitsiRoom.isMainRoom);
    if (main) {
      (main.participants || []).forEach((person) => {
        const participant = {
          id: person.id,
          jid: person.jid,
          displayName: person.displayName || 'Learner',
          role: person.role || 'participant'
        };
        seen.push(participant.id);
        const existing = findParticipant(model, participant.id);
        if (!existing) model.participants.push(participant);
        else Object.assign(existing, participant);
      });
    }
    model.participants = model.participants.filter((participant) => seen.includes(participant.id) || roomForParticipant(model, participant.id));
    return model;
  }

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function createTimerState(minutes) {
    const safe = Math.max(1, Math.min(60, Math.round(Number(minutes) || 5)));
    return {
      durationSeconds: safe * 60,
      remainingSeconds: safe * 60,
      phase: 'ready',
      warning: '',
      startedAt: null
    };
  }

  function timerWarning(seconds) {
    if (seconds <= 60) return 'timerWarningOne';
    if (seconds <= 300) return 'timerWarningFive';
    return '';
  }

  function startTimer(model, minutes) {
    if (!model) return null;
    const safe = Math.max(1, Math.min(60, Math.round(Number(minutes) || 5)));
    model.timer = {
      durationSeconds: safe * 60,
      remainingSeconds: safe * 60,
      phase: 'running',
      warning: '',
      startedAt: Date.now()
    };
    return model.timer;
  }

  function pauseTimer(model) {
    if (model && model.timer && model.timer.phase === 'running') {
      model.timer.phase = 'paused';
      model.timer.warning = '';
    }
    return model ? model.timer : null;
  }

  function resumeTimer(model) {
    if (model && model.timer && model.timer.phase === 'paused') {
      model.timer.phase = 'running';
      model.timer.warning = timerWarning(model.timer.remainingSeconds);
    }
    return model ? model.timer : null;
  }

  function addTimerMinutes(model, minutes) {
    if (!model || !model.timer) return null;
    const add = Math.max(0, Math.round(Number(minutes) || 0)) * 60;
    if (!add) return model.timer;
    model.timer.durationSeconds += add;
    model.timer.remainingSeconds += add;
    if (model.timer.phase === 'ended' || model.timer.phase === 'stopped') model.timer.phase = 'paused';
    model.timer.warning = timerWarning(model.timer.remainingSeconds);
    return model.timer;
  }

  function stopTimer(model) {
    if (model && model.timer) {
      model.timer.phase = 'stopped';
      model.timer.remainingSeconds = 0;
      model.timer.warning = '';
    }
    return model ? model.timer : null;
  }

  function tickTimer(model, seconds) {
    if (!model || !model.timer || model.timer.phase !== 'running') return model ? model.timer : null;
    const step = Math.max(0, Number(seconds) || 1);
    model.timer.remainingSeconds = Math.max(0, model.timer.remainingSeconds - step);
    if (model.timer.remainingSeconds === 0) model.timer.phase = 'ended';
    model.timer.warning = timerWarning(model.timer.remainingSeconds);
    return model.timer;
  }

  function timerSnapshot(model) {
    const timer = model && model.timer ? model.timer : createTimerState(5);
    return {
      durationSeconds: timer.durationSeconds,
      remainingSeconds: timer.remainingSeconds,
      phase: timer.phase,
      warning: timer.warning,
      sentAt: Date.now()
    };
  }

  function counts(model) {
    return {
      rooms: model.rooms.length,
      people: model.participants.length,
      held: model.heldSeats.length
    };
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function create(options) {
    const opts = options || {};
    const labels = Object.assign({}, DEFAULT_LABELS, opts.labels || {});
    const adapter = opts.adapter || null;
    const model = createModel(opts);
    const root = document.createElement('section');
    root.className = 'cosy-breakout-panel';
    if (opts.mount) root.classList.add('cosy-breakout-panel--inline');
    if (opts.collapsed) root.classList.add('is-collapsed');
    (opts.mount || document.body).appendChild(root);

    let refreshTimer = null;
    let destroyed = false;
    let lastSignature = '';
    let refreshSeq = 0;

    function roomOptions(selectedId) {
      return model.rooms
        .filter((room) => !room.closed)
        .map((room) => `<option value="${escapeHtml(room.id)}" ${room.id === selectedId ? 'selected' : ''}>${escapeHtml(room.name)}</option>`)
        .join('');
    }

    function renderParticipant(participant, currentRoomId) {
      const options = roomOptions('');
      if (!options) {
        return `
          <div class="cosy-breakout-panel__person" data-participant="${escapeHtml(participant.id)}">
            <span class="cosy-breakout-panel__person-name">${escapeHtml(participant.displayName || 'Learner')}</span>
          </div>
        `;
      }
      return `
        <div class="cosy-breakout-panel__person" data-participant="${escapeHtml(participant.id)}">
          <span class="cosy-breakout-panel__person-name">${escapeHtml(participant.displayName || 'Learner')}</span>
          <select data-move-select="${escapeHtml(participant.id)}" aria-label="${escapeHtml(labels.move)} ${escapeHtml(participant.displayName || 'Learner')}">
            ${options}
          </select>
          <button type="button" data-move="${escapeHtml(participant.id)}" data-from="${escapeHtml(currentRoomId || '')}">${escapeHtml(labels.move)}</button>
        </div>
      `;
    }

    function renderRoom(room) {
      const people = room.participants.map((participant) => renderParticipant(participant, room.id)).join('');
      const visiting = model.teacherRoomId === room.id;
      return `
        <article class="cosy-breakout-panel__room ${room.closed ? 'is-closed' : ''} ${visiting ? 'is-visiting' : ''}" data-room="${escapeHtml(room.id)}">
          <header class="cosy-breakout-panel__room-head">
            <div>
              <h3>${escapeHtml(room.name)} ${visiting ? `<span class="cosy-breakout-panel__you">${escapeHtml(labels.youAreHere)}</span>` : ''}</h3>
              <span>${room.participants.length} ${escapeHtml(labels.people)}</span>
            </div>
            <div class="cosy-breakout-panel__room-actions">
              <button type="button" data-visit="${escapeHtml(room.id)}">${escapeHtml(labels.visit)}</button>
              <button type="button" data-close="${escapeHtml(room.id)}">${escapeHtml(labels.close)}</button>
              <button type="button" data-remove="${escapeHtml(room.id)}">${escapeHtml(labels.remove)}</button>
            </div>
          </header>
          <div class="cosy-breakout-panel__people">${people || `<p class="cosy-breakout-panel__empty">${escapeHtml(labels.emptyRoom)}</p>`}</div>
        </article>
      `;
    }

    function renderHeldSeat(seat) {
      const options = roomOptions(seat.roomId);
      const action = seat.present
        ? `<button type="button" data-return-seat="${escapeHtml(seat.id)}">${escapeHtml(labels.returnToRoom)}</button>`
        : `<select data-seat-room="${escapeHtml(seat.id)}" aria-label="${escapeHtml(labels.reassign)}">${options}</select>
           <button type="button" data-reassign="${escapeHtml(seat.id)}">${escapeHtml(labels.reassign)}</button>`;
      return `
        <div class="cosy-breakout-panel__held" data-seat="${escapeHtml(seat.id)}">
          <div>
            <strong>${escapeHtml(seat.participant.displayName || 'Learner')}</strong>
            <span>${escapeHtml(labels.room)}: ${escapeHtml(seat.roomName)}${seat.present ? ' · ' + escapeHtml(labels.backInMain) : ''}</span>
          </div>
          ${action}
          <button type="button" data-release="${escapeHtml(seat.id)}">${escapeHtml(labels.release)}</button>
        </div>
      `;
    }

    function renderTimer() {
      const timer = model.timer || createTimerState(5);
      const active = timer.phase === 'running' || timer.phase === 'paused';
      const canStart = model.rooms.some((room) => !room.closed);
      const toggleLabel = timer.phase === 'running'
        ? labels.timerPause
        : (timer.phase === 'paused' ? labels.timerResume : labels.timerStart);
      const durationOptions = TIMER_DURATIONS
        .map((minutes) => `<option value="${minutes}" ${Math.round(timer.durationSeconds / 60) === minutes ? 'selected' : ''}>${minutes} min</option>`)
        .join('');
      return `
        <div class="cosy-breakout-panel__timer" data-timer-phase="${escapeHtml(timer.phase)}">
          <div class="cosy-breakout-panel__timer-head">
            <span>${escapeHtml(labels.timerTitle)}</span>
            <strong data-timer-time>${formatClock(timer.remainingSeconds)}</strong>
          </div>
          <p class="cosy-breakout-panel__timer-note" data-timer-warning>${timer.phase === 'ended' ? escapeHtml(labels.timerEnded) : (timer.warning ? escapeHtml(labels[timer.warning]) : '')}</p>
          <div class="cosy-breakout-panel__timer-actions">
            <select data-timer-duration aria-label="${escapeHtml(labels.timerDuration)}" ${active ? 'disabled' : ''}>${durationOptions}</select>
            <button type="button" data-timer-toggle="1" ${(!canStart && !active) ? 'disabled' : ''}>${escapeHtml(toggleLabel)}</button>
            <button type="button" data-timer-add="1" ${active ? '' : 'disabled'}>${escapeHtml(labels.timerAdd)}</button>
            <button type="button" data-timer-stop="1" ${(active || timer.phase === 'ended') ? '' : 'disabled'}>${escapeHtml(labels.timerStop)}</button>
          </div>
        </div>
      `;
    }

    function render(force) {
      const signature = JSON.stringify({
        rooms: model.rooms.map((room) => [room.id, room.name, room.closed, room.participants.map((person) => [person.id, person.displayName || ''])]),
        main: unassignedParticipants(model).map((person) => [person.id, person.displayName || '']),
        held: model.heldSeats.map((seat) => [seat.id, seat.roomId, Boolean(seat.present), seat.participant.displayName || '']),
        timer: [model.timer ? model.timer.phase : 'ready', model.timer ? model.timer.durationSeconds : 0],
        teacherRoomId: model.teacherRoomId || ''
      });
      if (!force && signature === lastSignature) return;
      lastSignature = signature;
      const mainPeople = unassignedParticipants(model);
      const held = model.heldSeats.map(renderHeldSeat).join('');
      root.innerHTML = `
        <header class="cosy-breakout-panel__head">
          <div>
            <p class="cosy-breakout-panel__kicker">${escapeHtml(labels.title)}</p>
            <h2>${counts(model).rooms} / ${model.maxRooms} ${escapeHtml(labels.rooms)}</h2>
          </div>
          <button type="button" class="cosy-breakout-panel__collapse" data-collapse="1" aria-label="Toggle">v</button>
        </header>
        <div class="cosy-breakout-panel__body">
          <p class="cosy-breakout-panel__status">
            ${counts(model).people} / ${model.maxPeople} ${escapeHtml(labels.people)}
            ${counts(model).held ? ` · ${counts(model).held} ${escapeHtml(labels.heldCount)}` : ''}
          </p>
          <div class="cosy-breakout-panel__toolbar">
            <button type="button" data-add="1" ${model.rooms.length >= model.maxRooms ? 'disabled' : ''}>${escapeHtml(labels.addRoom)}</button>
            <button type="button" data-auto="1" ${model.rooms.length ? '' : 'disabled'}>${escapeHtml(labels.autoAssign)}</button>
            <button type="button" data-main-room="1" ${model.teacherRoomId ? '' : 'disabled'}>${escapeHtml(labels.mainRoom)}</button>
            <button type="button" data-close-all="1" ${model.rooms.length ? '' : 'disabled'}>${escapeHtml(labels.bringBack)}</button>
          </div>
          ${renderTimer()}
          <div class="cosy-breakout-panel__rooms">
            ${model.rooms.length ? model.rooms.map(renderRoom).join('') : `<p class="cosy-breakout-panel__empty">${escapeHtml(labels.noRooms)}</p>`}
          </div>
          <div class="cosy-breakout-panel__section">
            <h3>${escapeHtml(labels.main)}</h3>
            ${mainPeople.length ? mainPeople.map((participant) => renderParticipant(participant, '')).join('') : `<p class="cosy-breakout-panel__empty">${escapeHtml(labels.noParticipants)}</p>`}
          </div>
          <div class="cosy-breakout-panel__section">
            <h3>${escapeHtml(labels.held)}</h3>
            ${held || `<p class="cosy-breakout-panel__empty">${escapeHtml(labels.noHeld)}</p>`}
          </div>
        </div>
      `;
    }

    function updateTimerDisplay() {
      if (!model.timer) return;
      const box = root.querySelector('.cosy-breakout-panel__timer');
      const time = root.querySelector('[data-timer-time]');
      const warning = root.querySelector('[data-timer-warning]');
      if (box) box.dataset.timerPhase = model.timer.phase;
      if (time) time.textContent = formatClock(model.timer.remainingSeconds);
      if (warning) {
        warning.textContent = model.timer.phase === 'ended'
          ? labels.timerEnded
          : (model.timer.warning ? labels[model.timer.warning] : '');
      }
    }

    function broadcastTimer() {
      if (typeof opts.onTimerBroadcast === 'function') opts.onTimerBroadcast(timerSnapshot(model));
    }

    async function refresh() {
      if (!adapter || destroyed) return;
      const seq = ++refreshSeq;
      try {
        if (typeof adapter.listBreakoutRooms === 'function') {
          const rooms = await adapter.listBreakoutRooms();
          if (seq !== refreshSeq) return;
          applyBreakoutRooms(model, rooms);
        }
        if (typeof adapter.getRoomsInfo === 'function') {
          const info = await adapter.getRoomsInfo();
          if (seq !== refreshSeq) return;
          applyRoomsInfo(model, info);
        }
        render();
      } catch (err) {
        console.warn('Breakout panel refresh failed:', err);
      }
    }

    function execute(command, ...args) {
      if (!adapter || typeof adapter.executeCommand !== 'function') return;
      refreshSeq += 1;
      try {
        adapter.executeCommand(command, ...args);
      } catch (err) {
        console.warn(`Breakout command ${command} failed:`, err);
      }
    }

    function handleClick(event) {
      const target = event.target.closest('button');
      if (!target) return;
      if (target.dataset.collapse !== undefined) {
        root.classList.toggle('is-collapsed');
        return;
      }
      if (target.dataset.add !== undefined) {
        const room = addRoom(model);
        if (!room) return;
        execute('addBreakoutRoom', room.name);
        render();
        setTimeout(refresh, 600);
        return;
      }
      if (target.dataset.auto !== undefined) {
        execute('autoAssignToBreakoutRooms');
        setTimeout(refresh, 600);
        return;
      }
      if (target.dataset.timerToggle !== undefined) {
        if (model.timer.phase === 'running') pauseTimer(model);
        else if (model.timer.phase === 'paused') resumeTimer(model);
        else {
          const select = root.querySelector('[data-timer-duration]');
          startTimer(model, select ? Number(select.value) : 5);
        }
        broadcastTimer();
        render();
        return;
      }
      if (target.dataset.timerAdd !== undefined) {
        addTimerMinutes(model, 1);
        broadcastTimer();
        render();
        return;
      }
      if (target.dataset.timerStop !== undefined) {
        stopTimer(model);
        broadcastTimer();
        render();
        return;
      }
      if (target.dataset.closeAll !== undefined) {
        stopTimer(model);
        broadcastTimer();
        if (model.teacherRoomId) execute('joinBreakoutRoom');
        model.teacherRoomId = '';
        model.rooms.forEach((room) => execute('closeBreakoutRoom', room.jitsiId || room.id));
        model.rooms.forEach((room) => closeRoom(model, room.id));
        render();
        return;
      }
      if (target.dataset.mainRoom !== undefined) {
        execute('joinBreakoutRoom');
        model.teacherRoomId = '';
        render();
        return;
      }
      if (target.dataset.visit) {
        const room = findRoom(model, target.dataset.visit);
        if (room) {
          execute('joinBreakoutRoom', room.jitsiId || room.id);
          model.teacherRoomId = room.id;
          render();
        }
        return;
      }
      if (target.dataset.close) {
        const room = findRoom(model, target.dataset.close);
        if (room) {
          if (model.teacherRoomId === room.id) execute('joinBreakoutRoom');
          execute('closeBreakoutRoom', room.jitsiId || room.id);
          closeRoom(model, room.id);
          render();
        }
        return;
      }
      if (target.dataset.remove) {
        const room = findRoom(model, target.dataset.remove);
        if (room) {
          if (model.teacherRoomId === room.id) execute('joinBreakoutRoom');
          execute('removeBreakoutRoom', room.jid || room.jitsiId || room.id);
          removeRoom(model, room.id);
          render();
        }
        return;
      }
      if (target.dataset.move) {
        const participantId = target.dataset.move;
        const select = Array.from(root.querySelectorAll('[data-move-select]'))
          .find((element) => element.dataset.moveSelect === participantId);
        const roomId = select ? select.value : '';
        if (!roomId) return;
        const room = findRoom(model, roomId);
        if (!room) return;
        execute('sendParticipantToRoom', participantId, room.jitsiId || room.id);
        assignParticipant(model, participantId, room.id);
        render();
        return;
      }
      if (target.dataset.returnSeat) {
        const result = returnHeldSeat(model, target.dataset.returnSeat);
        if (result) execute('sendParticipantToRoom', result.participantId, (findRoom(model, result.roomId) || {}).jitsiId || result.roomId);
        render();
        return;
      }
      if (target.dataset.reassign) {
        const seatId = target.dataset.reassign;
        const select = Array.from(root.querySelectorAll('[data-seat-room]'))
          .find((element) => element.dataset.seatRoom === seatId);
        const roomId = select ? select.value : '';
        if (!roomId) return;
        reassignHeldSeat(model, seatId, roomId);
        render();
        return;
      }
      if (target.dataset.release) {
        releaseHeldSeat(model, target.dataset.release);
        render();
      }
    }

    root.addEventListener('click', handleClick);
    render();
    refresh();
    refreshTimer = setInterval(refresh, 2500);
    if (refreshTimer && typeof refreshTimer.unref === 'function') refreshTimer.unref();
    const timerTicker = setInterval(() => {
      if (destroyed || !model.timer || model.timer.phase !== 'running') return;
      const before = model.timer.remainingSeconds;
      tickTimer(model, 1);
      updateTimerDisplay();
      if (model.timer.phase === 'ended') {
        broadcastTimer();
        render();
      } else if (before % 5 === 0) {
        broadcastTimer();
      }
    }, 1000);
    if (timerTicker && typeof timerTicker.unref === 'function') timerTicker.unref();

    return {
      element: root,
      model,
      render,
      refresh,
      addRoom: (name) => { const room = addRoom(model, name); if (room) execute('addBreakoutRoom', room.name); render(); return room; },
      autoAssign: () => { execute('autoAssignToBreakoutRooms'); setTimeout(refresh, 600); },
      moveParticipant: (participantId, roomId) => { const room = findRoom(model, roomId); execute('sendParticipantToRoom', participantId, room ? (room.jitsiId || room.id) : roomId); return moveParticipant(model, participantId, roomId); },
      handleParticipantLeft: (participant) => { const seat = holdSeat(model, participant); render(); return seat; },
      handleParticipantJoined: (participant) => {
        const seat = handleParticipantJoined(model, participant);
        render();
        return seat;
      },
      returnHeldSeat: (seatId) => {
        const result = returnHeldSeat(model, seatId);
        if (result) {
          const room = findRoom(model, result.roomId);
          execute('sendParticipantToRoom', result.participantId, room ? (room.jitsiId || room.id) : result.roomId);
        }
        render();
        return result;
      },
      applyBreakoutRooms: (rooms) => { applyBreakoutRooms(model, rooms); render(); },
      applyRoomsInfo: (info) => { applyRoomsInfo(model, info); render(); },
      counts: () => counts(model),
      visitRoom: (roomId) => {
        const room = findRoom(model, roomId);
        if (!room) return false;
        execute('joinBreakoutRoom', room.jitsiId || room.id);
        model.teacherRoomId = room.id;
        render();
        return true;
      },
      returnToMainRoom: () => {
        execute('joinBreakoutRoom');
        model.teacherRoomId = '';
        render();
      },
      startTimer: (minutes) => { const timer = startTimer(model, minutes); broadcastTimer(); render(); return timer; },
      pauseTimer: () => { const timer = pauseTimer(model); broadcastTimer(); render(); return timer; },
      resumeTimer: () => { const timer = resumeTimer(model); broadcastTimer(); render(); return timer; },
      addTimerMinutes: (minutes) => { const timer = addTimerMinutes(model, minutes); broadcastTimer(); render(); return timer; },
      stopTimer: () => { const timer = stopTimer(model); broadcastTimer(); render(); return timer; },
      tickTimer: (seconds) => { const timer = tickTimer(model, seconds); updateTimerDisplay(); return timer; },
      timerSnapshot: () => timerSnapshot(model),
      destroy: () => {
        destroyed = true;
        if (refreshTimer) clearInterval(refreshTimer);
        if (timerTicker) clearInterval(timerTicker);
        refreshTimer = null;
        root.remove();
      }
    };
  }

  window.CosyBreakoutPanel = {
    MAX_ROOMS,
    MAX_PEOPLE,
    create,
    createModel,
    addRoom,
    removeRoom,
    closeRoom,
    assignParticipant,
    moveParticipant,
    holdSeat,
    reassignHeldSeat,
    releaseHeldSeat,
    handleParticipantJoined,
    returnHeldSeat,
    unassignedParticipants,
    applyBreakoutRooms,
    applyRoomsInfo,
    counts,
    formatClock,
    createTimerState,
    startTimer,
    pauseTimer,
    resumeTimer,
    addTimerMinutes,
    stopTimer,
    tickTimer,
    timerSnapshot,
    timerWarning
  };
})();
